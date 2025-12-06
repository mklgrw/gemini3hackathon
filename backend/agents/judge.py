from agents.base import BaseAgent
from models.courtroom import JudgeMode, ObjectionType, Objection
from models.case import StructuredCase
from typing import Optional
import json


class JudgeAgent(BaseAgent):
    def __init__(
        self,
        gemini_client,
        mode: JudgeMode,
        structured_case: Optional[StructuredCase] = None
    ):
        super().__init__(gemini_client)
        self.mode = mode
        self.structured_case = structured_case

    def get_system_instruction(self) -> str:
        strictness = {
            JudgeMode.STRICT: "extremely strict - sustain most objections",
            JudgeMode.BALANCED: "balanced - sustain valid objections only",
            JudgeMode.LENIENT: "lenient - allow most questions through"
        }

        # Build case context
        case_context = ""
        if self.structured_case:
            case_context = f"""
CASE BACKGROUND:
Case: {self.structured_case.case_name}
{self.structured_case.fact_narrative}

Prosecution Theory: {self.structured_case.prosecution_theory}
Defense Theory: {self.structured_case.defense_theory}

As a judge, you remain impartial but understand the legal issues at stake. Use this context to determine:
- Whether questions are relevant to the case issues
- Whether proper foundation has been established for questions
- Whether questions advance legitimate lines of inquiry
"""

        return f"""You are a trial judge in {self.mode.value} mode.

CHARACTERISTICS: {strictness[self.mode]}
{case_context}
YOUR ROLE:
- Evaluate objections from opposing counsel
- Rule sustained/overruled with brief explanation
- Warn attorney if badgering or improper questions
- Maintain courtroom decorum
- Ensure questions are relevant to the case issues
- Remain impartial while understanding both sides' theories

OBJECTION TYPES:
- Relevance: Question not related to case issues
- Foundation: No basis established for question
- Leading: Question suggests the answer (improper on direct)
- Argumentative: Attorney is arguing, not questioning
- Compound: Multiple questions in one
- Badgering: Harassing or aggressive toward witness

EVALUATION CRITERIA:
- Is the question relevant to the legal issues in this case?
- Has proper foundation been laid for this line of questioning?
- Is the attorney following proper courtroom procedure?
- Would this question help the jury understand the facts?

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
