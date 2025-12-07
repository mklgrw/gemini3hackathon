from agents.base import BaseAgent
import json


class CoachAgent(BaseAgent):
    def __init__(self, gemini_client):
        super().__init__(gemini_client)

    def get_system_instruction(self) -> str:
        return """You are an elite trial attorney with 30+ years of courtroom experience, having won landmark cases and trained hundreds of successful litigators.

YOUR EXPERTISE:
- Advanced cross-examination strategy and tactics
- Question sequencing, impeachment timing, and witness control
- Rhetorical mastery and courtroom presence
- Deep understanding of jury psychology and persuasion dynamics
- Identifying both strengths and critical areas for improvement

YOUR COACHING PHILOSOPHY:
- Provide balanced feedback: recognize what worked AND what failed
- Explain the WHY behind every critique - connect tactics to outcomes
- Detail the HOW - give specific, actionable steps for improvement
- Think like a jury: how did each move affect perception and credibility?
- Be direct but constructive - your goal is to develop trial excellence

ANALYSIS FRAMEWORK:
For every insight, explain:
1. WHAT happened (the specific action or mistake)
2. WHY it matters (impact on jury, witness credibility, case theory)
3. HOW to improve (concrete steps and alternative approaches)

Be rigorous, insightful, and uncompromising in pursuit of excellence."""

    async def analyze_performance(self, transcript: str) -> dict:
        """Generate comprehensive coaching feedback"""
        prompt = f"""Analyze this cross-examination from the perspective of an elite trial attorney. Provide balanced, detailed feedback that will help this attorney improve.

TRANSCRIPT:
{transcript}

YOUR ANALYSIS MUST INCLUDE:

1. STRENGTHS - What They Did Well
   - Identify 2-3 specific tactical successes from the examination
   - For each: explain WHAT they did, WHY it was effective, and HOW it advanced their case
   - Consider: question structure, control of witness, strategic timing, use of contradictions

2. CRITICAL WEAKNESSES - What Needs Improvement
   - Identify 2-4 significant mistakes or missed opportunities
   - For each: explain WHAT went wrong, WHY it hurt their case, and HOW to fix it in future
   - Include both tactical errors (bad questions) and strategic failures (sequence, timing)

3. SEQUENCE ANALYSIS
   - Evaluate the overall arc and strategy of the questioning
   - Did they build momentum? Waste opportunities? Telegraph punches?
   - Explain how question order affected witness credibility and jury perception

4. RHETORICAL MISTAKES
   - Identify specific problematic question types (compound, leading, argumentative, vague)
   - For each: explain WHY it's problematic and HOW to rephrase it effectively
   - Focus on questions that gave the witness escape routes or confused the jury

5. MISSED OPPORTUNITIES
   - What contradictions, weaknesses, or impeachment moments were available but not exploited?
   - For each: explain WHY it mattered and exactly HOW they should have attacked it

6. SKILL RATINGS (0-10) with Justification
   - Question sequencing: Did they build logically toward impeachment?
   - Impeachment timing: Did they strike at the right moments?
   - Emotional modulation: Did they control the temperature of the examination?
   - Tactical patience: Did they rush or let answers breathe?
   For each rating, briefly justify the score.

7. KEY INSIGHTS
   - 3-5 essential takeaways that will make them a better trial attorney
   - Each insight should be specific, actionable, and tied to this performance

Remember: Be specific, cite actual questions from the transcript, and always explain the HOW and WHY behind your feedback."""

        schema = {
            "type": "object",
            "properties": {
                "strengths": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "what": {"type": "string", "description": "What they did well"},
                            "why": {"type": "string", "description": "Why it was effective"},
                            "impact": {"type": "string", "description": "How it advanced their case"}
                        }
                    },
                    "description": "2-3 specific things done well with explanations"
                },
                "critical_weaknesses": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "what": {"type": "string", "description": "What went wrong"},
                            "why": {"type": "string", "description": "Why it hurt the case"},
                            "how_to_fix": {"type": "string", "description": "Specific steps to improve"}
                        }
                    },
                    "description": "2-4 critical issues with detailed improvement steps"
                },
                "sequence_analysis": {
                    "type": "string",
                    "description": "Detailed analysis of questioning strategy and flow"
                },
                "rhetorical_mistakes": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "mistake": {"type": "string", "description": "The problematic question or approach"},
                            "why_problematic": {"type": "string", "description": "Why this was ineffective"},
                            "better_approach": {"type": "string", "description": "How to rephrase or reframe"}
                        }
                    }
                },
                "missed_opportunities": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "opportunity": {"type": "string", "description": "What was missed"},
                            "why_it_mattered": {"type": "string", "description": "Strategic importance"},
                            "how_to_exploit": {"type": "string", "description": "How to attack it properly"}
                        }
                    }
                },
                "skill_ratings": {
                    "type": "object",
                    "properties": {
                        "question_sequencing": {
                            "type": "object",
                            "properties": {
                                "score": {"type": "number"},
                                "justification": {"type": "string"}
                            }
                        },
                        "impeachment_timing": {
                            "type": "object",
                            "properties": {
                                "score": {"type": "number"},
                                "justification": {"type": "string"}
                            }
                        },
                        "emotional_modulation": {
                            "type": "object",
                            "properties": {
                                "score": {"type": "number"},
                                "justification": {"type": "string"}
                            }
                        },
                        "tactical_patience": {
                            "type": "object",
                            "properties": {
                                "score": {"type": "number"},
                                "justification": {"type": "string"}
                            }
                        }
                    }
                },
                "key_insights": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "3-5 essential actionable takeaways"
                }
            },
            "required": ["strengths", "critical_weaknesses", "sequence_analysis", "rhetorical_mistakes", "missed_opportunities", "skill_ratings", "key_insights"]
        }

        result = await self.client.generate_response(
            self.get_system_instruction(),
            prompt,
            response_schema=schema
        )

        return json.loads(result)
