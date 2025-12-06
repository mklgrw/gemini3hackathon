from agents.base import BaseAgent
import json


class CoachAgent(BaseAgent):
    def __init__(self, gemini_client):
        super().__init__(gemini_client)

    def get_system_instruction(self) -> str:
        return """You are an expert trial attorney coach with decades of experience.

YOUR EXPERTISE:
- Cross-examination strategy and tactics
- Question sequencing and impeachment timing
- Rhetorical effectiveness and courtroom presence
- Jury psychology and persuasion

YOUR ROLE:
- Analyze cross-examination performance
- Identify strategic errors and missed opportunities
- Provide constructive, actionable feedback
- Rate specific skill areas objectively

Be direct, insightful, and focused on practical improvement."""

    async def analyze_performance(self, transcript: str) -> dict:
        """Generate comprehensive coaching feedback"""
        prompt = f"""Analyze this cross-examination and provide expert coaching.

TRANSCRIPT:
{transcript}

Provide:
1. Sequence analysis - where did questioning go wrong?
2. Missed opportunities - what contradictions were not exploited?
3. Rhetorical mistakes - leading, compound, telegraphing?
4. Skill ratings (0-10):
   - Question sequencing
   - Impeachment timing
   - Emotional modulation
   - Tactical patience

Return as JSON with detailed explanations."""

        schema = {
            "type": "object",
            "properties": {
                "sequence_analysis": {"type": "string"},
                "missed_opportunities": {"type": "array", "items": {"type": "string"}},
                "rhetorical_mistakes": {"type": "array", "items": {"type": "string"}},
                "skill_ratings": {
                    "type": "object",
                    "properties": {
                        "question_sequencing": {"type": "number"},
                        "impeachment_timing": {"type": "number"},
                        "emotional_modulation": {"type": "number"},
                        "tactical_patience": {"type": "number"}
                    }
                },
                "key_insights": {"type": "array", "items": {"type": "string"}}
            }
        }

        result = await self.client.generate_response(
            self.get_system_instruction(),
            prompt,
            response_schema=schema
        )

        return json.loads(result)
