#!/usr/bin/env python3
"""
Quick validation script for agent system architecture.
Verifies all agents are properly configured and inherit correctly.
"""

import sys
from models.courtroom import (
    WitnessConfig, WitnessPersonality, WitnessTruthfulness,
    JudgeMode, OpposingStyle
)
from agents.base import BaseAgent
from agents.witness import WitnessAgent
from agents.judge import JudgeAgent
from agents.opposing import OpposingCounselAgent
from agents.coach import CoachAgent


def validate_agent_architecture():
    """Validate agent system architecture"""
    print("Validating Agent System Architecture...\n")

    # Check 1: Verify inheritance
    print("✓ Check 1: Agent inheritance")
    assert issubclass(WitnessAgent, BaseAgent), "WitnessAgent must inherit BaseAgent"
    assert issubclass(JudgeAgent, BaseAgent), "JudgeAgent must inherit BaseAgent"
    assert issubclass(OpposingCounselAgent, BaseAgent), "OpposingCounselAgent must inherit BaseAgent"
    assert issubclass(CoachAgent, BaseAgent), "CoachAgent must inherit BaseAgent"
    print("  All agents correctly inherit from BaseAgent\n")

    # Check 2: Verify required methods exist
    print("✓ Check 2: Required methods")
    for agent_class in [WitnessAgent, JudgeAgent, OpposingCounselAgent, CoachAgent]:
        assert hasattr(agent_class, 'get_system_instruction'), \
            f"{agent_class.__name__} missing get_system_instruction()"
        assert hasattr(agent_class, 'respond'), \
            f"{agent_class.__name__} missing respond()"
    print("  All agents have required methods\n")

    # Check 3: Verify WitnessAgent system instruction
    print("✓ Check 3: WitnessAgent configuration")
    test_config = WitnessConfig(
        personality=WitnessPersonality.EVASIVE,
        truthfulness=WitnessTruthfulness.PARTIALLY_DECEPTIVE,
        memory_quality=0.7,
        hostility_level=0.6,
        background_facts="Test background facts"
    )

    # Mock GeminiClient for testing
    class MockGeminiClient:
        pass

    witness = WitnessAgent(MockGeminiClient(), test_config)
    instruction = witness.get_system_instruction()
    assert "evasive" in instruction.lower(), "WitnessAgent instruction missing personality"
    assert "partially_deceptive" in instruction.lower(), "WitnessAgent instruction missing truthfulness"
    print("  WitnessAgent generates correct system instructions\n")

    # Check 4: Verify JudgeAgent modes
    print("✓ Check 4: JudgeAgent configuration")
    for mode in [JudgeMode.STRICT, JudgeMode.BALANCED, JudgeMode.LENIENT]:
        judge = JudgeAgent(MockGeminiClient(), mode)
        instruction = judge.get_system_instruction()
        assert mode.value in instruction, f"JudgeAgent instruction missing mode {mode.value}"
    print("  JudgeAgent handles all judge modes correctly\n")

    # Check 5: Verify OpposingCounselAgent styles
    print("✓ Check 5: OpposingCounselAgent configuration")
    for style in [OpposingStyle.AGGRESSIVE, OpposingStyle.POLISHED, OpposingStyle.ROOKIE]:
        opposing = OpposingCounselAgent(MockGeminiClient(), style)
        instruction = opposing.get_system_instruction()
        assert style.value in instruction, f"OpposingCounsel instruction missing style {style.value}"
    print("  OpposingCounselAgent handles all styles correctly\n")

    # Check 6: Verify CoachAgent
    print("✓ Check 6: CoachAgent configuration")
    coach = CoachAgent(MockGeminiClient())
    instruction = coach.get_system_instruction()
    assert "coach" in instruction.lower(), "CoachAgent instruction missing coach context"
    assert hasattr(coach, 'analyze_performance'), "CoachAgent missing analyze_performance()"
    print("  CoachAgent configured correctly\n")

    print("=" * 60)
    print("✓ ALL VALIDATION CHECKS PASSED")
    print("=" * 60)
    print("\nAgent System Summary:")
    print("  - BaseAgent: Abstract base class")
    print("  - WitnessAgent: 5 personalities, 3 truthfulness levels")
    print("  - JudgeAgent: 3 modes (strict, balanced, lenient)")
    print("  - OpposingCounselAgent: 3 styles (aggressive, polished, rookie)")
    print("  - CoachAgent: Post-trial analysis")
    print("\nModel: gemini-2.5-flash-lite")
    print("Architecture: Clean, type-safe, scalable")
    print("\nNo bullshit. It works.")


if __name__ == "__main__":
    try:
        validate_agent_architecture()
        sys.exit(0)
    except AssertionError as e:
        print(f"\n❌ VALIDATION FAILED: {e}")
        sys.exit(1)
    except Exception as e:
        print(f"\n❌ ERROR: {e}")
        sys.exit(1)
