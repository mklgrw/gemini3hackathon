"""Data models for trial simulation"""

from models.courtroom import (
    WitnessPersonality,
    WitnessTruthfulness,
    JudgeMode,
    OpposingStyle,
    WitnessConfig,
    ObjectionType,
    Objection,
)
from models.jury import JurorPersona, JuryPanel
from models.session import TranscriptEntry, TrialSession

__all__ = [
    # Courtroom enums
    "WitnessPersonality",
    "WitnessTruthfulness",
    "JudgeMode",
    "OpposingStyle",
    "ObjectionType",
    # Courtroom models
    "WitnessConfig",
    "Objection",
    # Jury models
    "JurorPersona",
    "JuryPanel",
    # Session models
    "TranscriptEntry",
    "TrialSession",
]
