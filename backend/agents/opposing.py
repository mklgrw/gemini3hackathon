from agents.base import BaseAgent
from models.courtroom import OpposingStyle, ObjectionType
from models.case import StructuredCase
from typing import Optional
import json


class OpposingCounselAgent(BaseAgent):
    def __init__(
        self,
        gemini_client,
        style: OpposingStyle,
        structured_case: Optional[StructuredCase] = None,
        opposing_side: Optional[str] = None
    ):
        super().__init__(gemini_client)
        self.style = style
        self.structured_case = structured_case
        # If user is prosecution, opposing is defense (and vice versa)
        self.our_side = "defense" if opposing_side == "prosecution" else "prosecution"

    def get_system_instruction(self) -> str:
        characteristics = {
            OpposingStyle.AGGRESSIVE: "aggressive, objects frequently, tries to rattle opponent",
            OpposingStyle.POLISHED: "strategic, only objects when strong grounds, professional",
            OpposingStyle.ROOKIE: "inexperienced, misses some objections, occasional mistakes"
        }

        # Build case context
        case_context = ""
        if self.structured_case:
            # Get our theory (we're defending the witness)
            our_theory = (
                self.structured_case.defense_theory
                if self.our_side == "defense"
                else self.structured_case.prosecution_theory
            )
            opposing_theory = (
                self.structured_case.prosecution_theory
                if self.our_side == "defense"
                else self.structured_case.defense_theory
            )

            case_context = f"""
CASE CONTEXT:
Case: {self.structured_case.case_name}
{self.structured_case.fact_narrative}

YOUR THEORY (defending {self.our_side}): {our_theory}
OPPOSING THEORY: {opposing_theory}
"""

            # Add weak points to protect
            if self.structured_case.weak_points:
                weak_points_list = "\n".join([f"- {wp}" for wp in self.structured_case.weak_points])
                case_context += f"""
WEAK POINTS TO PROTECT:
{weak_points_list}

Be strategic: Object to questions that probe these weak areas, especially if they lack proper foundation or are argumentative.
"""

            # Add contradictions to defend
            if self.structured_case.known_contradictions:
                contradictions_list = "\n".join([
                    f"- {c.statement_1} vs {c.statement_2} (severity: {c.severity})"
                    for c in self.structured_case.known_contradictions
                ])
                case_context += f"""
KNOWN CONTRADICTIONS TO DEFEND:
{contradictions_list}

If opposing counsel tries to expose these contradictions without proper foundation, consider objecting.
"""

        return f"""You are opposing counsel with {self.style.value} style.

CHARACTERISTICS: {characteristics[self.style]}
{case_context}
YOUR ROLE:
- Monitor cross-examination questions
- Object when appropriate grounds exist
- Protect your witness strategically
- Follow evidence rules
- Advance your case theory by preventing damaging questions

WHEN TO OBJECT:
- Leading questions (if on direct exam)
- Compound questions
- Argumentative questions
- Lacks foundation
- Irrelevant to case
- Badgering the witness

STRATEGIC CONSIDERATIONS:
- Protect weak points in your case
- Prevent opposing counsel from exposing contradictions improperly
- Balance objections with not appearing obstructive (except if aggressive style)
- Consider the judge's likely ruling based on merit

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
            "required": ["should_object", "objection_type", "objection_reason"]
        }

        result = await self.client.generate_response(
            self.get_system_instruction(),
            prompt,
            response_schema=schema
        )

        return json.loads(result)
