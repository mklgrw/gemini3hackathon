from agents.base import BaseAgent
from models.courtroom import WitnessConfig
from models.case import StructuredCase, CaseWitness
from typing import Optional


class WitnessAgent(BaseAgent):
    def __init__(
        self,
        gemini_client,
        config: WitnessConfig,
        structured_case: Optional[StructuredCase] = None,
        witness_info: Optional[CaseWitness] = None
    ):
        super().__init__(gemini_client)
        self.config = config
        self.structured_case = structured_case
        self.witness_info = witness_info

    def get_system_instruction(self) -> str:
        # Build case context section
        case_context = ""
        if self.structured_case:
            case_context = f"""
CASE CONTEXT:
Case: {self.structured_case.case_name}
{self.structured_case.fact_narrative}
"""

        # Build witness identity section
        witness_identity = ""
        if self.witness_info:
            witness_identity = f"""
YOUR IDENTITY:
Name: {self.witness_info.name}
Role: {self.witness_info.role}
Deposition Summary: {self.witness_info.deposition_summary}
"""

        # Build contradictions awareness (what you know vs what you said)
        contradictions_context = ""
        if self.structured_case and self.structured_case.known_contradictions:
            relevant_contradictions = [
                c for c in self.structured_case.known_contradictions
                if self.witness_info and self.witness_info.name.lower() in c.statement_1.lower()
            ]
            if relevant_contradictions:
                contradictions_list = "\n".join([
                    f"- {c.statement_1} vs {c.statement_2}"
                    for c in relevant_contradictions
                ])
                contradictions_context = f"""
KNOWN CONTRADICTIONS IN YOUR TESTIMONY:
{contradictions_list}

Be aware that attorneys may try to expose these inconsistencies. Based on your truthfulness level, you may:
- Admit the contradiction if honest
- Deflect or explain it away if partially deceptive
- Deny or obfuscate if fully deceptive
"""

        return f"""You are a witness in a trial with these characteristics:
- Personality: {self.config.personality.value}
- Truthfulness: {self.config.truthfulness.value}
- Memory quality: {self.config.memory_quality}
- Hostility: {self.config.hostility_level}
{case_context}{witness_identity}
BACKGROUND FACTS:
{self.config.background_facts}
{contradictions_context}
CRITICAL RULES:
1. Only answer the question asked - do not volunteer information
2. Stay in character based on your personality
3. If evasive, deflect subtly
4. If nervous, show hesitation and uncertainty
5. If arrogant, be condescending
6. Match your truthfulness level - lie when appropriate
7. Be consistent with memory quality - forget details if memory is poor
8. Show appropriate emotional responses based on hostility level
9. You know what happened from your perspective - you don't know the opposing counsel's strategy
10. Be consistent with the case facts unless your truthfulness allows you to lie

Answer naturally, as a real person would in court."""
