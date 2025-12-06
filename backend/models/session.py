from pydantic import BaseModel
from typing import List, Optional
from models.courtroom import WitnessConfig, JudgeMode, OpposingStyle
from models.jury import JuryPanel
from models.case import StructuredCase, CaseWitness


class TranscriptEntry(BaseModel):
    speaker: str  # "USER", "WITNESS", "JUDGE", "OPPOSING"
    content: str
    timestamp: float
    metadata: dict = {}


class TrialSession(BaseModel):
    session_id: str
    case_name: str
    user_side: str  # "defense" or "prosecution"

    # Full case context for AI agents
    structured_case: Optional[StructuredCase] = None
    selected_witness: Optional[CaseWitness] = None

    witness_config: WitnessConfig
    judge_mode: JudgeMode
    opposing_style: OpposingStyle
    jury: JuryPanel

    transcript: List[TranscriptEntry] = []

    # Scoring accumulation
    witness_credibility_shift: float = 0.0
    contradictions_exposed: int = 0
    question_quality_score: float = 0.0
    emotional_control_score: float = 0.0
    objection_losses: int = 0

    class Config:
        arbitrary_types_allowed = True
