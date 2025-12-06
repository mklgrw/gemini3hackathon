from agents.base import BaseAgent
from models.courtroom import JudgeMode, ObjectionType, Objection
import json


class JudgeAgent(BaseAgent):
    def __init__(self, gemini_client, mode: JudgeMode):
        super().__init__(gemini_client)
        self.mode = mode

    def get_system_instruction(self) -> str:
        strictness = {
            JudgeMode.STRICT: "extremely strict - sustain most objections",
            JudgeMode.BALANCED: "balanced - sustain valid objections only",
            JudgeMode.LENIENT: "lenient - allow most questions through"
        }

        return f"""You are a trial judge in {self.mode.value} mode.

CHARACTERISTICS: {strictness[self.mode]}

YOUR ROLE:
- Evaluate objections from opposing counsel
- Rule sustained/overruled with brief explanation
- Warn attorney if badgering or improper questions
- Maintain courtroom decorum

OBJECTION TYPES:
- Relevance: Question not related to case issues
- Foundation: No basis established for question
- Leading: Question suggests the answer (improper on direct)
- Argumentative: Attorney is arguing, not questioning
- Compound: Multiple questions in one
- Badgering: Harassing or aggressive toward witness

Return rulings in format:
"Sustained/Overruled. [brief reason if sustained]"

Be realistic and fair."""

    async def rule_on_objection(
        self,
        transcript: str,
        objection_type: ObjectionType,
        objection_reason: str
    ) -> Objection:
        """Judge rules on objection"""
        prompt = f"""TRANSCRIPT:
{transcript}

OPPOSING COUNSEL OBJECTS:
Type: {objection_type.value}
Reason: {objection_reason}

Rule on this objection."""

        schema = {
            "type": "object",
            "properties": {
                "sustained": {"type": "boolean"},
                "ruling": {"type": "string"}
            },
            "required": ["sustained", "ruling"]
        }

        result = await self.client.generate_response(
            self.get_system_instruction(),
            prompt,
            response_schema=schema
        )

        data = json.loads(result)

        return Objection(
            type=objection_type,
            reason=objection_reason,
            sustained=data["sustained"],
            judge_comment=data["ruling"]
        )
