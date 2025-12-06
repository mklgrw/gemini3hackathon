# Agents package
from agents.base import BaseAgent
from agents.witness import WitnessAgent
from agents.judge import JudgeAgent
from agents.opposing import OpposingCounselAgent
from agents.coach import CoachAgent

__all__ = [
    "BaseAgent",
    "WitnessAgent",
    "JudgeAgent",
    "OpposingCounselAgent",
    "CoachAgent",
]
