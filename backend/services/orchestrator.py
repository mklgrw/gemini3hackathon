from models.session import TrialSession, TranscriptEntry
from agents.witness import WitnessAgent
from agents.judge import JudgeAgent
from agents.opposing import OpposingCounselAgent
from agents.coach import CoachAgent
from services.gemini import GeminiClient
from models.courtroom import ObjectionType
import time
import json
import asyncio
import logging

logger = logging.getLogger(__name__)


class TrialOrchestrator:
    """
    Brain of the trial simulation. Coordinates all agents and maintains state.

    This is the only class that should touch the TrialSession directly.
    All agent coordination flows through here.
    """

    def __init__(self, session: TrialSession):
        self.session = session
        self.gemini = GeminiClient()

        # Initialize agents
        self.witness = WitnessAgent(self.gemini, session.witness_config)
        self.judge = JudgeAgent(self.gemini, session.judge_mode)
        self.opposing = OpposingCounselAgent(self.gemini, session.opposing_style)
        self.coach = CoachAgent(self.gemini)

        logger.info(f"Orchestrator initialized for session {session.session_id}")

    def get_transcript_context(self, last_n: int = 10) -> str:
        """Get recent transcript for context"""
        if last_n <= 0 or last_n >= len(self.session.transcript):
            # Just get everything, don't be cute with slicing
            entries = self.session.transcript
        else:
            entries = self.session.transcript[-last_n:]

        return "\n".join(
            f"{entry.speaker}: {entry.content}"
            for entry in entries
        )

    async def process_question(self, question: str) -> dict:
        """
        Process user's question through the courtroom.

        Flow:
        1. Add question to transcript
        2. Opposing counsel evaluates for objections
        3. If objection, judge rules
        4. If not sustained, witness responds
        5. Return results to frontend

        Returns: {
            "witness_response": str | None,
            "objection": dict | None,
            "judge_ruling": dict | None,
            "updates": dict
        }
        """
        try:
            # Add user question to transcript
            self.session.transcript.append(TranscriptEntry(
                speaker="USER",
                content=question,
                timestamp=time.time()
            ))

            context = self.get_transcript_context()

            # Step 1: Opposing counsel evaluates question
            objection_check = await self.opposing.evaluate_question(context, question)

            objection_result = None
            judge_ruling = None

            if objection_check.get("should_object"):
                # Step 2: Judge rules on objection
                obj_type = ObjectionType(objection_check["objection_type"])

                ruling = await self.judge.rule_on_objection(
                    context,
                    obj_type,
                    objection_check["objection_reason"]
                )

                objection_result = {
                    "type": obj_type.value,
                    "reason": objection_check["objection_reason"]
                }

                judge_ruling = {
                    "sustained": ruling.sustained,
                    "comment": ruling.judge_comment
                }

                # Add to transcript
                self.session.transcript.append(TranscriptEntry(
                    speaker="OPPOSING",
                    content=f"Objection! {objection_check['objection_reason']}",
                    timestamp=time.time()
                ))

                self.session.transcript.append(TranscriptEntry(
                    speaker="JUDGE",
                    content=f"{'Sustained' if ruling.sustained else 'Overruled'}. {ruling.judge_comment}",
                    timestamp=time.time()
                ))

                if ruling.sustained:
                    # Question blocked - no witness response
                    self.session.objection_losses += 1
                    logger.info(f"Objection sustained: {obj_type.value}")
                    return {
                        "witness_response": None,
                        "objection": objection_result,
                        "judge_ruling": judge_ruling,
                        "updates": {
                            "objection_losses": self.session.objection_losses
                        }
                    }

            # Step 3: Witness responds (no sustained objection)
            witness_response = await self.witness.respond(context, question)

            self.session.transcript.append(TranscriptEntry(
                speaker="WITNESS",
                content=witness_response,
                timestamp=time.time()
            ))

            logger.debug(f"Question processed: {len(question)} chars -> {len(witness_response)} chars")

            return {
                "witness_response": witness_response,
                "objection": objection_result,
                "judge_ruling": judge_ruling,
                "updates": {}
            }

        except Exception as e:
            logger.error(f"Error processing question: {e}", exc_info=True)
            # Don't crash the whole trial - return error state
            return {
                "witness_response": None,
                "objection": None,
                "judge_ruling": None,
                "updates": {},
                "error": str(e)
            }

    async def calculate_verdict(self) -> dict:
        """
        Calculate final jury verdict.

        Updates all jury scores then aggregates their verdict.
        Returns verdict data including vote breakdown.
        """
        try:
            logger.info("Calculating verdict...")

            # Update jury scores based on full transcript
            await self._update_jury_scores()

            # Get aggregated verdict
            verdict = self.session.jury.calculate_verdict()

            logger.info(f"Verdict: {verdict['verdict']} ({verdict['guilty_votes']}-{verdict['not_guilty_votes']})")

            return verdict

        except Exception as e:
            logger.error(f"Error calculating verdict: {e}", exc_info=True)
            # Return default verdict on error
            return {
                "guilty_votes": 0,
                "not_guilty_votes": len(self.session.jury.jurors),
                "verdict": "ERROR",
                "avg_persuasion": 0.5,
                "error": str(e)
            }

    async def _update_jury_scores(self):
        """
        Analyze transcript and update each juror's scores.

        Runs scoring for all jurors in parallel for performance.
        Each juror evaluates the trial based on their persona.
        """
        transcript = self.get_transcript_context(last_n=0)  # Get full transcript

        if not transcript:
            logger.warning("Empty transcript - cannot update jury scores")
            return

        async def score_juror(juror):
            """Score a single juror"""
            try:
                prompt = f"""You are simulating Juror #{juror.id} - {juror.name} with these traits:
- Analytical vs Emotional: {juror.analytical_vs_emotional} (0=analytical, 1=emotional)
- Trust in Authority: {juror.trust_in_authority}
- Bias: {juror.bias} (-1=defense, 0=neutral, +1=prosecution)
- Reaction to Aggression: {juror.reaction_to_aggression}
- Likeability Sensitivity: {juror.likeability_sensitivity}
- Memory Retention: {juror.memory_retention}

Based on this cross-examination transcript, rate:
1. Witness credibility (0-1): How believable is the witness?
2. Lawyer performance (0-1): How effective was the questioning attorney?
3. Persuasion level toward guilt (0-1): How convinced are you of guilt?

Consider your persona traits when scoring. An emotional juror might weight demeanor more.
A biased juror starts with their baseline bias. High likeability sensitivity cares about charm.

TRANSCRIPT:
{transcript}

Return scores as JSON matching the schema."""

                schema = {
                    "type": "object",
                    "properties": {
                        "witness_credibility": {"type": "number", "minimum": 0, "maximum": 1},
                        "lawyer_performance": {"type": "number", "minimum": 0, "maximum": 1},
                        "persuasion_level": {"type": "number", "minimum": 0, "maximum": 1}
                    },
                    "required": ["witness_credibility", "lawyer_performance", "persuasion_level"]
                }

                result = await self.gemini.generate_response(
                    "You are a jury scoring simulator. Analyze the transcript from the juror's perspective.",
                    prompt,
                    response_schema=schema
                )

                scores = json.loads(result)

                # Update juror state
                juror.witness_credibility_score = scores["witness_credibility"]
                juror.lawyer_performance_score = scores["lawyer_performance"]
                juror.persuasion_level = scores["persuasion_level"]

                logger.debug(f"Juror {juror.id} scored: persuasion={scores['persuasion_level']:.2f}")

            except Exception as e:
                logger.error(f"Error scoring juror {juror.id}: {e}")
                # Keep default scores on error

        # Score all jurors in parallel for performance
        await asyncio.gather(*[score_juror(juror) for juror in self.session.jury.jurors])

    async def generate_coaching(self) -> dict:
        """
        Generate post-trial coaching feedback.

        Analyzes the full trial performance and provides expert feedback.
        Returns structured coaching data.
        """
        try:
            logger.info("Generating coaching feedback...")

            transcript = self.get_transcript_context(last_n=0)  # Full transcript

            if not transcript:
                logger.warning("Empty transcript - cannot generate coaching")
                return {
                    "sequence_analysis": "No questions were asked during this trial.",
                    "missed_opportunities": [],
                    "rhetorical_mistakes": [],
                    "skill_ratings": {
                        "question_sequencing": 0,
                        "impeachment_timing": 0,
                        "emotional_modulation": 0,
                        "tactical_patience": 0
                    },
                    "key_insights": []
                }

            coaching = await self.coach.analyze_performance(transcript)

            logger.info("Coaching generated successfully")

            return coaching

        except Exception as e:
            logger.error(f"Error generating coaching: {e}", exc_info=True)
            return {
                "sequence_analysis": f"Error analyzing trial: {str(e)}",
                "missed_opportunities": [],
                "rhetorical_mistakes": [],
                "skill_ratings": {
                    "question_sequencing": 5,
                    "impeachment_timing": 5,
                    "emotional_modulation": 5,
                    "tactical_patience": 5
                },
                "key_insights": ["An error occurred during analysis."],
                "error": str(e)
            }
