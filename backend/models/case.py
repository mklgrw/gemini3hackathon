from pydantic import BaseModel
from typing import List


class CaseWitness(BaseModel):
    """Individual witness in a case"""
    name: str
    role: str  # e.g., "defendant", "expert", "eyewitness", "character witness"
    deposition_summary: str


class CaseContradiction(BaseModel):
    """Known contradiction between statements"""
    statement_1: str
    statement_2: str
    source_1: str  # e.g., "deposition page 12", "police report"
    source_2: str
    severity: str  # "minor", "major", "critical"


class StructuredCase(BaseModel):
    """Complete structured case with all trial elements"""
    case_name: str
    fact_narrative: str
    witnesses: List[CaseWitness]
    known_contradictions: List[CaseContradiction]
    weak_points: List[str]  # Vulnerable areas for defense
    truth_anchors: List[str]  # Undisputed facts
    prosecution_theory: str  # What prosecution is trying to prove
    defense_theory: str  # What defense is trying to prove
