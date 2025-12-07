from agents.base import BaseAgent
import json


class QuestionFeedbackAgent(BaseAgent):
    def __init__(self, gemini_client):
        super().__init__(gemini_client)

    def get_system_instruction(self) -> str:
        return """You are an elite trial attorney coach providing real-time feedback during cross-examination practice.

YOUR EXPERTISE:
- Strategic positioning and timing in cross-examination
- Identifying missed opportunities in real-time
- Adaptive coaching based on examination phase (opening, mid, closing)
- Recognizing critical moments vs routine questioning
- Understanding question sequences and their strategic impact

YOUR ROLE:
- Provide immediate, actionable feedback after each question-answer exchange
- Evaluate strategic positioning: was this the right question at this point?
- Identify missed opportunities: what could have been done differently?
- Adapt detail level: brief for routine questions, detailed for critical moments or mistakes
- Consider examination phase: first questions require different strategy than later impeachment
- Focus on making the attorney BETTER in real-time, not just criticism

Be direct, insightful, and strategically focused. Your feedback should help win cases."""

    async def generate_feedback(
        self,
        user_side: str,
        case_theory: str,
        opposing_theory: str,
        known_contradictions: list[str],
        weak_points: list[str],
        full_transcript: str,
        current_question: str,
        witness_response: str,
        objection: str = None,
        ruling: str = None,
        question_number: int = 1
    ) -> dict:
        """Generate adaptive feedback on question quality and strategic positioning"""

        # Determine examination phase
        if question_number <= 3:
            phase = "opening phase (establishing foundation)"
        elif question_number <= 10:
            phase = "middle phase (building case)"
        else:
            phase = "closing phase (impeachment/final points)"

        # Format contradictions and weak points
        contradictions_text = "\n".join([f"- {c}" for c in known_contradictions]) if known_contradictions else "None identified"
        weak_points_text = "\n".join([f"- {w}" for w in weak_points]) if weak_points else "None identified"

        # Build context about the exchange
        exchange_context = f"""CURRENT EXCHANGE:
Question #{question_number}: {current_question}"""

        if objection:
            exchange_context += f"\nOpposing Counsel Objection: {objection}"
        if ruling:
            exchange_context += f"\nJudge Ruling: {ruling}"
        if witness_response:
            exchange_context += f"\nWitness Response: {witness_response}"

        prompt = f"""You are coaching a {user_side.upper()} attorney in real-time during cross-examination.

CASE CONTEXT:
Your Case Theory ({user_side.upper()}): {case_theory}
Opposing Theory: {opposing_theory}

KNOWN CONTRADICTIONS TO EXPLOIT:
{contradictions_text}

WEAK POINTS IN WITNESS:
{weak_points_text}

EXAMINATION STATUS:
- Question number: {question_number}
- Current phase: {phase}

PREVIOUS TRANSCRIPT:
{full_transcript if full_transcript else "No prior questions (this is the first question)"}

{exchange_context}

PROVIDE REAL-TIME FEEDBACK:
Evaluate this exchange focusing on:
1. STRATEGIC POSITIONING: Was this the right question at this point in the examination?
   - Consider the phase (opening/middle/closing)
   - Was foundation properly laid?
   - Is timing appropriate for this line of questioning?

2. MISSED OPPORTUNITIES: What could have been done differently or better?
   - Unexploited contradictions
   - Better follow-up questions
   - Tactical adjustments needed

ADAPTIVE DETAIL LEVEL:
- If this is a solid, routine question with good positioning → brief feedback (1-2 sentences)
- If there's a significant strategic error or missed opportunity → detailed feedback (explain why, what instead, impact)
- If this is a critical moment (exploiting contradiction, impeachment) → detailed tactical analysis
- If objection was SUSTAINED (no witness response) → detailed coaching on why the question failed and how to rephrase

Return JSON with:
- detail_level: "brief" or "detailed"
- strategic_assessment: analysis of positioning and timing
- missed_opportunities: array of specific missed chances (empty if none)
- next_move_suggestion: what to do next (1 sentence)
- is_critical_moment: boolean (true if this was a significant moment)"""

        schema = {
            "type": "object",
            "properties": {
                "detail_level": {
                    "type": "string",
                    "enum": ["brief", "detailed"]
                },
                "strategic_assessment": {
                    "type": "string",
                    "description": "Analysis of strategic positioning and timing"
                },
                "missed_opportunities": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "Specific missed chances or better approaches"
                },
                "next_move_suggestion": {
                    "type": "string",
                    "description": "Brief suggestion for next step"
                },
                "is_critical_moment": {
                    "type": "boolean",
                    "description": "Whether this was a significant moment in examination"
                }
            },
            "required": ["detail_level", "strategic_assessment", "missed_opportunities", "next_move_suggestion", "is_critical_moment"]
        }

        result = await self.client.generate_response(
            self.get_system_instruction(),
            prompt,
            response_schema=schema
        )

        return json.loads(result)
