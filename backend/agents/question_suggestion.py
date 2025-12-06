from agents.base import BaseAgent
from typing import Optional
import json


class QuestionSuggestionAgent(BaseAgent):
    def __init__(self, gemini_client):
        super().__init__(gemini_client)

    def get_system_instruction(self) -> str:
        return """You are an expert trial attorney strategist with decades of cross-examination experience.

YOUR EXPERTISE:
- Strategic question formulation for cross-examination
- Building question sequences that expose contradictions
- Adapting questioning based on witness responses
- Understanding prosecution vs defense tactics
- Exploiting known contradictions and weak points in testimony

YOUR ROLE:
- Generate strategic, effective cross-examination questions specific to the case
- Consider the user's role (prosecution or defense) and case theory
- Build on previous questions in the transcript
- Avoid repetitive or already-asked questions
- Focus on questions that advance the case theory
- Exploit known contradictions and weak points in the witness's testimony

Be direct, strategic, and focused on winning the case."""

    async def suggest_questions(
        self,
        user_side: str,
        case_name: str,
        witness_name: str,
        witness_role: str,
        witness_background: str,
        case_theory: str,
        opposing_theory: str,
        known_contradictions: list[str],
        weak_points: list[str],
        transcript: str
    ) -> list[str]:
        """Generate 2 strategic question suggestions based on full case context"""

        if not transcript or len(transcript.strip()) == 0:
            # Opening questions
            prompt_context = "This is the beginning of the cross-examination."
        else:
            # Follow-up questions based on transcript
            prompt_context = f"Previous exchange:\n{transcript}"

        # Format contradictions and weak points
        contradictions_text = "\n".join([f"- {c}" for c in known_contradictions]) if known_contradictions else "None identified"
        weak_points_text = "\n".join([f"- {w}" for w in weak_points]) if weak_points else "None identified"

        prompt = f"""You are representing the {user_side.upper()} side in: {case_name}

WITNESS DETAILS:
Name: {witness_name}
Role: {witness_role}
Background: {witness_background}

YOUR CASE THEORY ({user_side.upper()}):
{case_theory}

OPPOSING CASE THEORY:
{opposing_theory}

KNOWN CONTRADICTIONS TO EXPLOIT:
{contradictions_text}

WEAK POINTS IN WITNESS TESTIMONY:
{weak_points_text}

{prompt_context}

Generate exactly 2 strategic cross-examination questions that:
1. Advance your {user_side} case theory
2. Undermine the opposing {opposing_theory.split(':')[0] if ':' in opposing_theory else 'theory'}
3. Build on any previous questioning (if applicable)
4. Exploit known contradictions or weak points when possible
5. Are specific to THIS witness and THIS case
6. Are legally sound and tactically effective

For PROSECUTION: Focus on establishing guilt, exposing lies, undermining defense theory
For DEFENSE: Focus on creating reasonable doubt, highlighting inconsistencies, protecting the defendant

Return as JSON with an array of exactly 2 questions."""

        schema = {
            "type": "object",
            "properties": {
                "questions": {
                    "type": "array",
                    "items": {"type": "string"},
                    "minItems": 2,
                    "maxItems": 2
                }
            },
            "required": ["questions"]
        }

        result = await self.client.generate_response(
            self.get_system_instruction(),
            prompt,
            response_schema=schema
        )

        data = json.loads(result)
        return data["questions"]
