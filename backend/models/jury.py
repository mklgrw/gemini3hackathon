from pydantic import BaseModel
from typing import List


class JurorPersona(BaseModel):
    id: int
    name: str
    analytical_vs_emotional: float  # 0-1
    trust_in_authority: float  # 0-1
    bias: float  # -1 (defense) to +1 (prosecution)
    reaction_to_aggression: float  # 0-1
    likeability_sensitivity: float  # 0-1
    memory_retention: float  # 0-1

    # Hidden state during trial
    witness_credibility_score: float = 0.5
    lawyer_performance_score: float = 0.5
    persuasion_level: float = 0.5


class JuryPanel(BaseModel):
    jurors: List[JurorPersona]

    def calculate_verdict(self) -> dict:
        """Aggregate jury votes"""
        total_persuasion = sum(j.persuasion_level for j in self.jurors)
        avg_persuasion = total_persuasion / len(self.jurors)

        # Simple threshold: >0.6 = conviction
        guilty_votes = sum(1 for j in self.jurors if j.persuasion_level > 0.6)

        return {
            "guilty_votes": guilty_votes,
            "not_guilty_votes": len(self.jurors) - guilty_votes,
            "verdict": "GUILTY" if guilty_votes >= 4 else "NOT GUILTY",
            "avg_persuasion": avg_persuasion
        }
