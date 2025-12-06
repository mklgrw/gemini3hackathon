# Trial Simulation Backend

FastAPI-based backend for AI-powered trial simulation using Google Gemini.

## Setup

1. **Create virtual environment**
```bash
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

2. **Install dependencies**
```bash
pip install -r requirements.txt
```

3. **Configure environment**
```bash
cp .env.example .env
# Edit .env and add your GEMINI_API_KEY
```

4. **Run the server**
```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

## API Endpoints

- `POST /api/session/create` - Create a new trial session
- `WS /ws/{session_id}` - WebSocket for real-time trial interaction
- `POST /api/session/{session_id}/verdict` - Get final verdict and coaching
- `GET /api/health` - Health check

## Architecture

```
backend/
├── main.py                    # FastAPI server entry
├── requirements.txt
├── .env.example
│
├── models/                    # Data models
│   ├── courtroom.py          # Witness, Judge, Objection models
│   ├── jury.py               # Jury persona models
│   └── session.py            # Trial session state
│
├── agents/                    # AI agents
│   ├── base.py               # Base agent class
│   ├── witness.py            # Witness agent
│   ├── judge.py              # Judge agent
│   ├── opposing.py           # Opposing counsel
│   └── coach.py              # Post-trial coach
│
└── services/                  # Core services
    ├── gemini.py             # Gemini API wrapper
    └── orchestrator.py       # Multi-agent coordination
```

## Model Used

- **gemini-2.5-flash-lite** - Optimized for performance and low latency
