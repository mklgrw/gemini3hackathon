from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
import uuid
import logging
import os
from typing import Dict
from models.session import TrialSession
from models.courtroom import WitnessConfig, WitnessPersonality, WitnessTruthfulness, JudgeMode, OpposingStyle
from models.jury import JuryPanel, JurorPersona
from models.case import StructuredCase
from services.orchestrator import TrialOrchestrator
from services.gemini import GeminiClient
from agents.case_parser import CaseParserAgent
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Configure logging
logger = logging.getLogger(__name__)

app = FastAPI(title="Trial Simulation API")

# CORS configuration from environment variable
cors_origins = os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in cors_origins],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory session store (yes, it's global, deal with it)
sessions: Dict[str, TrialSession] = {}


@app.post("/api/case/parse")
async def parse_case(request: dict) -> StructuredCase:
    """Parse a case name into structured case data using Gemini"""
    case_input = request.get("case_input")
    if not case_input:
        return {"error": "case_input is required"}

    gemini_client = GeminiClient()
    parser = CaseParserAgent(gemini_client)
    structured_case = await parser.parse_case(case_input)

    return structured_case


@app.post("/api/session/create")
async def create_session(config: dict):
    """Initialize a new trial session"""
    session_id = str(uuid.uuid4())

    # Parse structured case and selected witness if provided
    from models.case import CaseWitness
    structured_case = config.get("structured_case")
    selected_witness_data = config.get("selected_witness")

    selected_witness = None
    if selected_witness_data:
        selected_witness = CaseWitness(**selected_witness_data)

    # Create witness config
    witness_config = WitnessConfig(
        personality=WitnessPersonality(config["witness_personality"]),
        truthfulness=WitnessTruthfulness(config.get("witness_truthfulness", "honest")),
        memory_quality=config.get("memory_quality", 0.8),
        hostility_level=config.get("hostility_level", 0.3),
        background_facts=config.get("background_facts", "")
    )

    # Create default jury panel (6 jurors with varied personas)
    jurors = [
        JurorPersona(
            id=1, name="Juror 1",
            analytical_vs_emotional=0.8, trust_in_authority=0.6,
            bias=0.1, reaction_to_aggression=0.3,
            likeability_sensitivity=0.5, memory_retention=0.7
        ),
        JurorPersona(
            id=2, name="Juror 2",
            analytical_vs_emotional=0.3, trust_in_authority=0.8,
            bias=-0.1, reaction_to_aggression=0.7,
            likeability_sensitivity=0.9, memory_retention=0.5
        ),
        JurorPersona(
            id=3, name="Juror 3",
            analytical_vs_emotional=0.6, trust_in_authority=0.4,
            bias=0.2, reaction_to_aggression=0.5,
            likeability_sensitivity=0.4, memory_retention=0.8
        ),
        JurorPersona(
            id=4, name="Juror 4",
            analytical_vs_emotional=0.5, trust_in_authority=0.5,
            bias=0.0, reaction_to_aggression=0.6,
            likeability_sensitivity=0.6, memory_retention=0.6
        ),
        JurorPersona(
            id=5, name="Juror 5",
            analytical_vs_emotional=0.7, trust_in_authority=0.3,
            bias=-0.2, reaction_to_aggression=0.4,
            likeability_sensitivity=0.3, memory_retention=0.9
        ),
        JurorPersona(
            id=6, name="Juror 6",
            analytical_vs_emotional=0.4, trust_in_authority=0.7,
            bias=0.15, reaction_to_aggression=0.8,
            likeability_sensitivity=0.7, memory_retention=0.4
        ),
    ]
    jury = JuryPanel(jurors=jurors)

    session = TrialSession(
        session_id=session_id,
        case_name=config["case_name"],
        user_side=config["user_side"],
        structured_case=StructuredCase(**structured_case) if structured_case else None,
        selected_witness=selected_witness,
        witness_config=witness_config,
        judge_mode=JudgeMode(config["judge_mode"]),
        opposing_style=OpposingStyle(config["opposing_style"]),
        jury=jury
    )
    sessions[session_id] = session
    return {"session_id": session_id}


@app.websocket("/ws/{session_id}")
async def trial_websocket(websocket: WebSocket, session_id: str):
    """Real-time trial interaction"""
    await websocket.accept()

    if session_id not in sessions:
        await websocket.send_json({"error": "Invalid session"})
        return

    session = sessions[session_id]
    orchestrator = TrialOrchestrator(session)

    try:
        while True:
            # User sends question
            data = await websocket.receive_json()
            question = data.get("question")

            # Process through orchestrator
            response = await orchestrator.process_question(question)

            # Send back: witness answer, objections, judge ruling
            await websocket.send_json(response)

    except WebSocketDisconnect:
        logger.info(f"WebSocket disconnected for session {session_id}")
    except Exception as e:
        logger.error(f"WebSocket error: {e}", exc_info=True)
        await websocket.send_json({"error": str(e)})
    finally:
        await websocket.close()


@app.post("/api/session/{session_id}/verdict")
async def get_verdict(session_id: str):
    """Calculate final verdict and coaching"""
    if session_id not in sessions:
        return {"error": "Invalid session"}

    session = sessions[session_id]
    orchestrator = TrialOrchestrator(session)
    verdict = await orchestrator.calculate_verdict()
    coaching = await orchestrator.generate_coaching()

    return {
        "verdict": verdict,
        "coaching": coaching
    }


@app.get("/api/session/{session_id}/suggest-questions")
async def suggest_questions(session_id: str):
    """Generate strategic question suggestions based on current trial state"""
    if session_id not in sessions:
        return {"error": "Invalid session"}

    session = sessions[session_id]
    orchestrator = TrialOrchestrator(session)
    suggestions = await orchestrator.generate_question_suggestions()

    return {"suggestions": suggestions}


@app.get("/api/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
