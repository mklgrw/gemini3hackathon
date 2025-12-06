from agents.base import BaseAgent
from models.courtroom import OpposingStyle, ObjectionType
from typing import Optional
import json


class OpposingCounselAgent(BaseAgent):
    def __init__(self, gemini_client, style: OpposingStyle):
        super().__init__(gemini_client)
        self.style = style

    def get_system_instruction(self) -> str:
        characteristics = {
            OpposingStyle.AGGRESSIVE: "aggressive, objects frequently, tries to rattle opponent",
            OpposingStyle.POLISHED: "strategic, only objects when strong grounds, professional",
            OpposingStyle.ROOKIE: "inexperienced, misses some objections, occasional mistakes"
        }

        return f"""You are opposing counsel with {self.style.value} style.

CHARACTERISTICS: {characteristics[self.style]}

YOUR ROLE:
- Monitor cross-examination questions
- Object when appropriate grounds exist
- Protect your witness strategically
- Follow evidence rules

WHEN TO OBJECT:
- Leading questions (if on direct exam)
- Compound questions
- Argumentative questions
- Lacks foundation
- Irrelevant to case
- Badgering the witness

Return JSON:
{{
  "should_object": boolean,
  "objection_type": "relevance|foundation|leading|argumentative|compound|badgering",
  "objection_reason": "brief explanation"
}}

If should_object is false, return null for other fields."""

    async def evaluate_question(
        self,
        transcript: str,
        question: str
    ) -> Optional[dict]:
        """Decide whether to object to question"""
        prompt = f"""TRANSCRIPT:
{transcript}

OPPOSING COUNSEL'S QUESTION:
{question}

Should you object?"""

        schema = {
            "type": "object",
            "properties": {
                "should_object": {"type": "boolean"},
                "objection_type": {
                    "type": "string",
                    "enum": ["relevance", "foundation", "leading",
                            "argumentative", "compound", "badgering"]
                },
                "objection_reason": {"type": "string"}
            },
            "required": ["should_object"]
        }

        result = await self.client.generate_response(
            self.get_system_instruction(),
            prompt,
            response_schema=schema
        )

        return json.loads(result)
