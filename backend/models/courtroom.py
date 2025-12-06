from pydantic import BaseModel
from enum import Enum


class WitnessPersonality(str, Enum):
    EVASIVE = "evasive"
    COOPERATIVE = "cooperative"
    ARROGANT = "arrogant"
    NERVOUS = "nervous"
    REHEARSED = "rehearsed"


class WitnessTruthfulness(str, Enum):
    HONEST = "honest"
    PARTIALLY_DECEPTIVE = "partially_deceptive"
    FULLY_DECEPTIVE = "fully_deceptive"


class JudgeMode(str, Enum):
    STRICT = "strict_procedural"
    BALANCED = "balanced_realist"
    LENIENT = "lenient_flow"


class OpposingStyle(str, Enum):
    AGGRESSIVE = "aggressive_bulldog"
    POLISHED = "polished_tactician"
    ROOKIE = "underqualified_rookie"


class WitnessConfig(BaseModel):
    personality: WitnessPersonality
    truthfulness: WitnessTruthfulness
    memory_quality: float  # 0-1
    hostility_level: float  # 0-1
    background_facts: str


class ObjectionType(str, Enum):
    RELEVANCE = "relevance"
    FOUNDATION = "foundation"
    LEADING = "leading"
    ARGUMENTATIVE = "argumentative"
    COMPOUND = "compound"
    BADGERING = "badgering"


class Objection(BaseModel):
    type: ObjectionType
    reason: str
    sustained: bool
    judge_comment: str | None = None
