from agents.base import BaseAgent
from models.case import StructuredCase, CaseWitness, CaseContradiction
from typing import List
import json


class CaseParserAgent(BaseAgent):
    """Agent that parses case names into structured case data"""

    def get_system_instruction(self) -> str:
        return """You are a legal case analyst. Given a case name or description, you extract and structure all relevant trial information.

Your task is to analyze the case and provide:
1. Complete fact narrative
2. All key witnesses with their roles
3. Known contradictions in testimony or evidence
4. Weak points in the case (vulnerabilities)
5. Truth anchors (undisputed facts)
6. Prosecution and defense theories

For famous cases, use actual trial details. For fictional cases, generate realistic courtroom scenarios."""

    async def parse_case(self, case_input: str) -> StructuredCase:
        """Parse a case name/description into structured case data"""

        schema = {
            "type": "object",
            "properties": {
                "case_name": {"type": "string"},
                "fact_narrative": {"type": "string"},
                "witnesses": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "name": {"type": "string"},
                            "role": {"type": "string"},
                            "deposition_summary": {"type": "string"}
                        },
                        "required": ["name", "role", "deposition_summary"]
                    }
                },
                "known_contradictions": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "statement_1": {"type": "string"},
                            "statement_2": {"type": "string"},
                            "source_1": {"type": "string"},
                            "source_2": {"type": "string"},
                            "severity": {"type": "string", "enum": ["minor", "major", "critical"]}
                        },
                        "required": ["statement_1", "statement_2", "source_1", "source_2", "severity"]
                    }
                },
                "weak_points": {
                    "type": "array",
                    "items": {"type": "string"}
                },
                "truth_anchors": {
                    "type": "array",
                    "items": {"type": "string"}
                },
                "prosecution_theory": {"type": "string"},
                "defense_theory": {"type": "string"}
            },
            "required": [
                "case_name", "fact_narrative", "witnesses", "known_contradictions",
                "weak_points", "truth_anchors", "prosecution_theory", "defense_theory"
            ]
        }

        prompt = f"""Analyze this case: "{case_input}"

Provide complete trial information including:
- Factual narrative of events
- All key witnesses (minimum 3-4 witnesses with different roles: defendants, victims, experts, eyewitnesses)
- Known contradictions in statements (minimum 2-3 contradictions)
- Weak points in the case for both sides (2-3 points)
- Truth anchors - undisputed facts everyone agrees on (2-3 facts)
- Prosecution theory of the case
- Defense theory of the case

Return detailed, realistic information suitable for a cross-examination simulation."""

        response = await self.client.generate_response(
            self.get_system_instruction(),
            prompt,
            response_schema=schema
        )

        # Parse JSON response into StructuredCase model
        data = json.loads(response)
        return StructuredCase(**data)
