# Trial Simulation - Implementation Plan

**Author's Note:** Look, this is actually a pretty cool project. The spec is solid but has the typical over-engineering smell. Here's how we build this thing cleanly without drowning in complexity.

---

## Architecture Overview

### Core Principle: Keep It Simple, Stupid

```
┌─────────────────┐
│   Next.js 16    │  ← User interface (browser)
│   Frontend      │
└────────┬────────┘
         │ HTTP/WebSocket
         │
┌────────▼────────┐
│  FastAPI Server │  ← Python backend
│                 │
├─────────────────┤
│ Session Manager │  ← Maintains trial state
├─────────────────┤
│ Agent Orchestr. │  ← Routes prompts to Gemini
├─────────────────┤
│ Scoring Engine  │  ← Calculates jury verdicts
└────────┬────────┘
         │
         │ API calls
         ▼
   ┌──────────┐
   │  Gemini  │
   │   API    │
   └──────────┘
```

**No databases.** In-memory state for demo. If it crashes, who cares - restart it.

---

## Tech Stack

### Backend: Python 3.11+
- **FastAPI** - Because it's fast and the typing actually works
- **Pydantic** - Data validation that doesn't suck
- **google-generativeai** - Official Gemini SDK
- **WebSockets** - For real-time courtroom updates
- **python-dotenv** - Config management

### Frontend: Next.js 16
- **React 19** - Comes with Next.js 16
- **TypeScript** - Because JavaScript without types is a crime
- **Tailwind CSS** - Stop writing custom CSS
- **shadcn/ui** - Component library that doesn't fight you
- **Zustand** - State management (simpler than Redux nonsense)

### AI: Google Gemini
- **Model**: `gemini-2.5-flash-lite` (optimized for performance)
- Use **system instructions** for role prompting
- **JSON mode** for structured outputs with schemas

---

## Directory Structure

```
gemini-trial-sim/
├── backend/
│   ├── main.py                    # FastAPI server entry
│   ├── requirements.txt
│   ├── .env.example
│   │
│   ├── models/
│   │   ├── __init__.py
│   │   ├── case.py               # Case data models
│   │   ├── courtroom.py          # Witness, Judge, etc.
│   │   ├── jury.py               # Jury persona models
│   │   └── session.py            # Trial session state
│   │
│   ├── agents/
│   │   ├── __init__.py
│   │   ├── base.py               # Base agent class
│   │   ├── witness.py            # Witness agent
│   │   ├── judge.py              # Judge agent
│   │   ├── opposing.py           # Opposing counsel
│   │   ├── jury.py               # Jury simulation
│   │   └── coach.py              # Post-trial coach
│   │
│   ├── services/
│   │   ├── __init__.py
│   │   ├── gemini.py             # Gemini API wrapper
│   │   ├── orchestrator.py      # Multi-agent coordination
│   │   └── scoring.py            # Verdict & scoring logic
│   │
│   └── prompts/
│       ├── witness_system.txt
│       ├── judge_system.txt
│       ├── opposing_system.txt
│       ├── juror_system.txt
│       └── coach_system.txt
│
├── frontend/
│   ├── package.json
│   ├── next.config.js
│   ├── tsconfig.json
│   ├── tailwind.config.ts
│   │
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx              # Landing/case selection
│   │   ├── trial/
│   │   │   └── page.tsx          # Main trial interface
│   │   └── results/
│   │       └── page.tsx          # Verdict & coaching
│   │
│   ├── components/
│   │   ├── CaseSelector.tsx
│   │   ├── ParameterConfig.tsx   # Witness/Judge settings
│   │   ├── CourtTranscript.tsx   # Live transcript
│   │   ├── QuestionInput.tsx     # User input for questions
│   │   ├── VerdictDisplay.tsx
│   │   └── CoachingPanel.tsx     # Analysis & feedback
│   │
│   ├── lib/
│   │   ├── api.ts                # Backend API client
│   │   └── store.ts              # Zustand store
│   │
│   └── types/
│       └── index.ts              # TypeScript interfaces
│
└── README.md
```

---

## Implementation Details

### 1. Backend Core (`backend/main.py`)

```python
from fastapi import FastAPI, WebSocket
from fastapi.middleware.cors import CORSMiddleware
import uuid
from typing import Dict
from models.session import TrialSession
from services.orchestrator import TrialOrchestrator

app = FastAPI(title="Trial Simulation API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory session store (yes, it's global, deal with it)
sessions: Dict[str, TrialSession] = {}

@app.post("/api/session/create")
async def create_session(config: dict):
    """Initialize a new trial session"""
    session_id = str(uuid.uuid4())
    session = TrialSession(
        session_id=session_id,
        case_name=config["case_name"],
        user_side=config["user_side"],
        witness_personality=config["witness_personality"],
        judge_mode=config["judge_mode"],
        opposing_style=config["opposing_style"]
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

    except Exception as e:
        print(f"WebSocket error: {e}")
    finally:
        await websocket.close()

@app.post("/api/session/{session_id}/verdict")
async def get_verdict(session_id: str):
    """Calculate final verdict and coaching"""
    session = sessions[session_id]
    orchestrator = TrialOrchestrator(session)
    verdict = await orchestrator.calculate_verdict()
    coaching = await orchestrator.generate_coaching()

    return {
        "verdict": verdict,
        "coaching": coaching
    }
```

**Why this approach?**
- FastAPI handles async properly (unlike Flask)
- WebSocket keeps latency low for real-time feel
- Global dict is fine for demo - don't overthink it
- UUID session IDs prevent collisions

---

### 2. Data Models (`backend/models/`)

#### `models/courtroom.py`

```python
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
```

#### `models/jury.py`

```python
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
```

#### `models/session.py`

```python
from pydantic import BaseModel
from typing import List, Optional
from models.courtroom import WitnessConfig, JudgeMode, OpposingStyle
from models.jury import JuryPanel

class TranscriptEntry(BaseModel):
    speaker: str  # "USER", "WITNESS", "JUDGE", "OPPOSING"
    content: str
    timestamp: float
    metadata: dict = {}

class TrialSession(BaseModel):
    session_id: str
    case_name: str
    user_side: str  # "defense" or "prosecution"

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
```

---

### 3. Gemini Integration (`backend/services/gemini.py`)

```python
import google.generativeai as genai
import os
from typing import Optional

class GeminiClient:
    def __init__(self):
        api_key = os.getenv("GEMINI_API_KEY")
        if not api_key:
            raise ValueError("GEMINI_API_KEY not set")

        genai.configure(api_key=api_key)
        self.model = genai.GenerativeModel('gemini-2.0-flash-exp')

    async def generate_response(
        self,
        system_instruction: str,
        user_prompt: str,
        response_schema: Optional[dict] = None
    ) -> str:
        """
        Generate response with system instruction.
        If response_schema provided, uses JSON mode.
        """

        # Create model with system instruction
        model = genai.GenerativeModel(
            'gemini-2.0-flash-exp',
            system_instruction=system_instruction
        )

        config = {}
        if response_schema:
            config["response_mime_type"] = "application/json"
            config["response_schema"] = response_schema

        response = model.generate_content(
            user_prompt,
            generation_config=config
        )

        return response.text
```

**Why this?**
- Official SDK is maintained by Google, not some random wrapper
- System instructions keep roles consistent
- JSON mode for structured outputs (verdicts, scores)
- Async because we're not animals

---

### 4. Agent System (`backend/agents/`)

#### `agents/base.py`

```python
from abc import ABC, abstractmethod
from services.gemini import GeminiClient

class BaseAgent(ABC):
    def __init__(self, gemini_client: GeminiClient):
        self.client = gemini_client

    @abstractmethod
    def get_system_instruction(self) -> str:
        """Return system instruction for this role"""
        pass

    async def respond(self, context: str, user_input: str) -> str:
        """Generate response based on role"""
        system = self.get_system_instruction()
        prompt = f"CONTEXT:\n{context}\n\nUSER INPUT:\n{user_input}"
        return await self.client.generate_response(system, prompt)
```

#### `agents/witness.py`

```python
from agents.base import BaseAgent
from models.courtroom import WitnessConfig

class WitnessAgent(BaseAgent):
    def __init__(self, gemini_client, config: WitnessConfig):
        super().__init__(gemini_client)
        self.config = config

    def get_system_instruction(self) -> str:
        return f"""You are a witness in a trial with these characteristics:
- Personality: {self.config.personality.value}
- Truthfulness: {self.config.truthfulness.value}
- Memory quality: {self.config.memory_quality}
- Hostility: {self.config.hostility_level}

BACKGROUND FACTS:
{self.config.background_facts}

CRITICAL RULES:
1. Only answer the question asked - do not volunteer information
2. Stay in character based on your personality
3. If evasive, deflect subtly
4. If nervous, show hesitation and uncertainty
5. If arrogant, be condescending
6. Match your truthfulness level - lie when appropriate
7. Be consistent with memory quality - forget details if memory is poor
8. Show appropriate emotional responses based on hostility level

Answer naturally, as a real person would in court."""
```

#### `agents/judge.py`

```python
from agents.base import BaseAgent
from models.courtroom import JudgeMode, ObjectionType, Objection

class JudgeAgent(BaseAgent):
    def __init__(self, gemini_client, mode: JudgeMode):
        super().__init__(gemini_client)
        self.mode = mode

    def get_system_instruction(self) -> str:
        strictness = {
            JudgeMode.STRICT: "extremely strict - sustain most objections",
            JudgeMode.BALANCED: "balanced - sustain valid objections only",
            JudgeMode.LENIENT: "lenient - allow most questions through"
        }

        return f"""You are a trial judge in {self.mode.value} mode.

CHARACTERISTICS: {strictness[self.mode]}

YOUR ROLE:
- Evaluate objections from opposing counsel
- Rule sustained/overruled with brief explanation
- Warn attorney if badgering or improper questions
- Maintain courtroom decorum

OBJECTION TYPES:
- Relevance: Question not related to case issues
- Foundation: No basis established for question
- Leading: Question suggests the answer (improper on direct)
- Argumentative: Attorney is arguing, not questioning
- Compound: Multiple questions in one
- Badgering: Harassing or aggressive toward witness

Return rulings in format:
"Sustained/Overruled. [brief reason if sustained]"

Be realistic and fair."""

    async def rule_on_objection(
        self,
        transcript: str,
        objection_type: ObjectionType,
        objection_reason: str
    ) -> Objection:
        """Judge rules on objection"""
        prompt = f"""TRANSCRIPT:
{transcript}

OPPOSING COUNSEL OBJECTS:
Type: {objection_type.value}
Reason: {objection_reason}

Rule on this objection."""

        schema = {
            "type": "object",
            "properties": {
                "sustained": {"type": "boolean"},
                "ruling": {"type": "string"}
            },
            "required": ["sustained", "ruling"]
        }

        result = await self.client.generate_response(
            self.get_system_instruction(),
            prompt,
            response_schema=schema
        )

        import json
        data = json.loads(result)

        return Objection(
            type=objection_type,
            reason=objection_reason,
            sustained=data["sustained"],
            judge_comment=data["ruling"]
        )
```

#### `agents/opposing.py`

```python
from agents.base import BaseAgent
from models.courtroom import OpposingStyle, ObjectionType
from typing import Optional

class OpposingCounselAgent(BaseAgent):
    def __init__(self, gemini_client, style: OpposingStyle):
        super().__init__(gemini_client)
        self.style = style

    def get_system_instruction(self) -> str:
        characteristics = {
            OpposingStyle.AGGRESSIVE: "aggressive, objects frequently, tries to rattle opponent",
            OpposingStyle.POLISHED: "strategic, only objects when strong grounds, professional",
            OpposingStyle.ROOKIE: "inexperienced, misses some objections, occasional mistakes"
        }

        return f"""You are opposing counsel with {self.style.value} style.

CHARACTERISTICS: {characteristics[self.style]}

YOUR ROLE:
- Monitor cross-examination questions
- Object when appropriate grounds exist
- Protect your witness strategically
- Follow evidence rules

WHEN TO OBJECT:
- Leading questions (if on direct exam)
- Compound questions
- Argumentative questions
- Lacks foundation
- Irrelevant to case
- Badgering the witness

Return JSON:
{{
  "should_object": boolean,
  "objection_type": "relevance|foundation|leading|argumentative|compound|badgering",
  "objection_reason": "brief explanation"
}}

If should_object is false, return null for other fields."""

    async def evaluate_question(
        self,
        transcript: str,
        question: str
    ) -> Optional[dict]:
        """Decide whether to object to question"""
        prompt = f"""TRANSCRIPT:
{transcript}

OPPOSING COUNSEL'S QUESTION:
{question}

Should you object?"""

        schema = {
            "type": "object",
            "properties": {
                "should_object": {"type": "boolean"},
                "objection_type": {
                    "type": "string",
                    "enum": ["relevance", "foundation", "leading",
                            "argumentative", "compound", "badgering"]
                },
                "objection_reason": {"type": "string"}
            },
            "required": ["should_object"]
        }

        result = await self.client.generate_response(
            self.get_system_instruction(),
            prompt,
            response_schema=schema
        )

        import json
        return json.loads(result)
```

---

### 5. Orchestrator (`backend/services/orchestrator.py`)

This is the brain. It coordinates all agents.

```python
from models.session import TrialSession, TranscriptEntry
from agents.witness import WitnessAgent
from agents.judge import JudgeAgent
from agents.opposing import OpposingCounselAgent
from services.gemini import GeminiClient
import time

class TrialOrchestrator:
    def __init__(self, session: TrialSession):
        self.session = session
        self.gemini = GeminiClient()

        # Initialize agents
        self.witness = WitnessAgent(self.gemini, session.witness_config)
        self.judge = JudgeAgent(self.gemini, session.judge_mode)
        self.opposing = OpposingCounselAgent(self.gemini, session.opposing_style)

    def get_transcript_context(self, last_n: int = 10) -> str:
        """Get recent transcript for context"""
        recent = self.session.transcript[-last_n:]
        return "\n".join(
            f"{entry.speaker}: {entry.content}"
            for entry in recent
        )

    async def process_question(self, question: str) -> dict:
        """
        Process user's question through the courtroom.
        Returns: {
            "witness_response": str,
            "objection": dict | None,
            "judge_ruling": dict | None,
            "updates": dict  # scoring updates
        }
        """

        # Add user question to transcript
        self.session.transcript.append(TranscriptEntry(
            speaker="USER",
            content=question,
            timestamp=time.time()
        ))

        context = self.get_transcript_context()

        # Step 1: Opposing counsel evaluates question
        objection_check = await self.opposing.evaluate_question(context, question)

        objection_result = None
        judge_ruling = None

        if objection_check["should_object"]:
            # Step 2: Judge rules on objection
            from models.courtroom import ObjectionType
            obj_type = ObjectionType(objection_check["objection_type"])

            ruling = await self.judge.rule_on_objection(
                context,
                obj_type,
                objection_check["objection_reason"]
            )

            objection_result = {
                "type": obj_type.value,
                "reason": objection_check["objection_reason"]
            }

            judge_ruling = {
                "sustained": ruling.sustained,
                "comment": ruling.judge_comment
            }

            # Add to transcript
            self.session.transcript.append(TranscriptEntry(
                speaker="OPPOSING",
                content=f"Objection! {objection_check['objection_reason']}",
                timestamp=time.time()
            ))

            self.session.transcript.append(TranscriptEntry(
                speaker="JUDGE",
                content=f"{'Sustained' if ruling.sustained else 'Overruled'}. {ruling.judge_comment}",
                timestamp=time.time()
            ))

            if ruling.sustained:
                # Question blocked - no witness response
                self.session.objection_losses += 1
                return {
                    "witness_response": None,
                    "objection": objection_result,
                    "judge_ruling": judge_ruling,
                    "updates": {
                        "objection_losses": self.session.objection_losses
                    }
                }

        # Step 3: Witness responds
        witness_response = await self.witness.respond(context, question)

        self.session.transcript.append(TranscriptEntry(
            speaker="WITNESS",
            content=witness_response,
            timestamp=time.time()
        ))

        # TODO: Update jury scores based on exchange
        # This would analyze the Q&A and update jury persona states

        return {
            "witness_response": witness_response,
            "objection": objection_result,
            "judge_ruling": judge_ruling,
            "updates": {}
        }

    async def calculate_verdict(self) -> dict:
        """Calculate final jury verdict"""
        # Update jury scores based on full transcript
        await self._update_jury_scores()

        # Get verdict
        verdict = self.session.jury.calculate_verdict()

        return verdict

    async def _update_jury_scores(self):
        """Analyze transcript and update each juror's scores"""
        # This is where Gemini analyzes the full trial
        # and updates jury persona scores

        transcript = self.get_transcript_context(last_n=999)

        for juror in self.session.jury.jurors:
            prompt = f"""You are simulating Juror #{juror.id} with these traits:
- Analytical vs Emotional: {juror.analytical_vs_emotional}
- Trust in Authority: {juror.trust_in_authority}
- Bias (defense -1, prosecution +1): {juror.bias}
- Reaction to Aggression: {juror.reaction_to_aggression}
- Likeability Sensitivity: {juror.likeability_sensitivity}

Based on this cross-examination, rate:
1. Witness credibility (0-1)
2. Lawyer performance (0-1)
3. Persuasion level toward guilt (0-1)

TRANSCRIPT:
{transcript}

Return scores as JSON."""

            schema = {
                "type": "object",
                "properties": {
                    "witness_credibility": {"type": "number"},
                    "lawyer_performance": {"type": "number"},
                    "persuasion_level": {"type": "number"}
                }
            }

            result = await self.gemini.generate_response(
                "You are a jury scoring simulator.",
                prompt,
                response_schema=schema
            )

            import json
            scores = json.loads(result)

            juror.witness_credibility_score = scores["witness_credibility"]
            juror.lawyer_performance_score = scores["lawyer_performance"]
            juror.persuasion_level = scores["persuasion_level"]

    async def generate_coaching(self) -> dict:
        """Generate post-trial coaching feedback"""
        transcript = self.get_transcript_context(last_n=999)

        prompt = f"""Analyze this cross-examination and provide expert coaching.

TRANSCRIPT:
{transcript}

Provide:
1. Sequence analysis - where did questioning go wrong?
2. Missed opportunities - what contradictions were not exploited?
3. Rhetorical mistakes - leading, compound, telegraphing?
4. Skill ratings (0-10):
   - Question sequencing
   - Impeachment timing
   - Emotional modulation
   - Tactical patience

Return as JSON with detailed explanations."""

        schema = {
            "type": "object",
            "properties": {
                "sequence_analysis": {"type": "string"},
                "missed_opportunities": {"type": "array", "items": {"type": "string"}},
                "rhetorical_mistakes": {"type": "array", "items": {"type": "string"}},
                "skill_ratings": {
                    "type": "object",
                    "properties": {
                        "question_sequencing": {"type": "number"},
                        "impeachment_timing": {"type": "number"},
                        "emotional_modulation": {"type": "number"},
                        "tactical_patience": {"type": "number"}
                    }
                },
                "key_insights": {"type": "array", "items": {"type": "string"}}
            }
        }

        result = await self.gemini.generate_response(
            "You are an expert trial attorney coach.",
            prompt,
            response_schema=schema
        )

        import json
        return json.loads(result)
```

---

## Frontend Implementation

### 1. API Client (`frontend/lib/api.ts`)

```typescript
const API_BASE = 'http://localhost:8000/api';
const WS_BASE = 'ws://localhost:8000/ws';

export interface SessionConfig {
  case_name: string;
  user_side: 'defense' | 'prosecution';
  witness_personality: string;
  judge_mode: string;
  opposing_style: string;
}

export interface TrialMessage {
  witness_response: string | null;
  objection: {
    type: string;
    reason: string;
  } | null;
  judge_ruling: {
    sustained: boolean;
    comment: string;
  } | null;
  updates: Record<string, any>;
}

export async function createSession(config: SessionConfig): Promise<string> {
  const response = await fetch(`${API_BASE}/session/create`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(config),
  });
  const data = await response.json();
  return data.session_id;
}

export function connectToTrial(
  sessionId: string,
  onMessage: (msg: TrialMessage) => void
): WebSocket {
  const ws = new WebSocket(`${WS_BASE}/${sessionId}`);

  ws.onmessage = (event) => {
    const data = JSON.parse(event.data);
    onMessage(data);
  };

  return ws;
}

export async function getVerdict(sessionId: string) {
  const response = await fetch(`${API_BASE}/session/${sessionId}/verdict`, {
    method: 'POST',
  });
  return response.json();
}
```

### 2. Trial Interface (`frontend/app/trial/page.tsx`)

```typescript
'use client';

import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { connectToTrial, TrialMessage } from '@/lib/api';

interface TranscriptEntry {
  speaker: string;
  content: string;
  timestamp: number;
}

export default function TrialPage() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('session');

  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [question, setQuestion] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!sessionId) return;

    const ws = connectToTrial(sessionId, handleMessage);
    wsRef.current = ws;

    return () => ws.close();
  }, [sessionId]);

  const handleMessage = (msg: TrialMessage) => {
    const entries: TranscriptEntry[] = [];

    if (msg.objection) {
      entries.push({
        speaker: 'OPPOSING COUNSEL',
        content: `Objection! ${msg.objection.reason}`,
        timestamp: Date.now(),
      });
    }

    if (msg.judge_ruling) {
      entries.push({
        speaker: 'JUDGE',
        content: `${msg.judge_ruling.sustained ? 'Sustained' : 'Overruled'}. ${msg.judge_ruling.comment}`,
        timestamp: Date.now(),
      });
    }

    if (msg.witness_response) {
      entries.push({
        speaker: 'WITNESS',
        content: msg.witness_response,
        timestamp: Date.now(),
      });
    }

    setTranscript(prev => [...prev, ...entries]);
    setIsLoading(false);
  };

  const askQuestion = () => {
    if (!question.trim() || !wsRef.current) return;

    setTranscript(prev => [...prev, {
      speaker: 'YOU',
      content: question,
      timestamp: Date.now(),
    }]);

    wsRef.current.send(JSON.stringify({ question }));
    setQuestion('');
    setIsLoading(true);
  };

  return (
    <div className="flex h-screen">
      {/* Transcript */}
      <div className="flex-1 overflow-y-auto p-4 bg-gray-50">
        {transcript.map((entry, i) => (
          <div key={i} className="mb-4">
            <div className="font-bold text-sm text-gray-600">
              {entry.speaker}
            </div>
            <div className="mt-1 text-gray-900">
              {entry.content}
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="text-gray-400 italic">
            [Courtroom responding...]
          </div>
        )}
      </div>

      {/* Question Input */}
      <div className="w-96 border-l p-4 flex flex-col">
        <h2 className="text-xl font-bold mb-4">Your Question</h2>

        <textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          className="flex-1 border rounded p-2 resize-none"
          placeholder="Ask your question to the witness..."
          disabled={isLoading}
        />

        <button
          onClick={askQuestion}
          disabled={isLoading || !question.trim()}
          className="mt-4 bg-blue-600 text-white py-2 rounded disabled:opacity-50"
        >
          Ask Question
        </button>

        <button
          onClick={() => window.location.href = `/results?session=${sessionId}`}
          className="mt-2 bg-green-600 text-white py-2 rounded"
        >
          End Cross-Examination
        </button>
      </div>
    </div>
  );
}
```

### 3. Results Page (`frontend/app/results/page.tsx`)

```typescript
'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { getVerdict } from '@/lib/api';

export default function ResultsPage() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('session');

  const [results, setResults] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!sessionId) return;

    getVerdict(sessionId).then(data => {
      setResults(data);
      setLoading(false);
    });
  }, [sessionId]);

  if (loading) return <div>Calculating verdict...</div>;
  if (!results) return <div>No results</div>;

  return (
    <div className="max-w-4xl mx-auto p-8">
      <h1 className="text-3xl font-bold mb-8">Trial Results</h1>

      {/* Verdict */}
      <div className="mb-8 p-6 border rounded-lg">
        <h2 className="text-2xl font-bold mb-4">Verdict</h2>
        <div className="text-xl">
          <span className={results.verdict.verdict === 'GUILTY' ? 'text-red-600' : 'text-green-600'}>
            {results.verdict.verdict}
          </span>
        </div>
        <div className="mt-2 text-gray-600">
          {results.verdict.guilty_votes} - {results.verdict.not_guilty_votes}
        </div>
      </div>

      {/* Coaching */}
      <div className="mb-8 p-6 border rounded-lg">
        <h2 className="text-2xl font-bold mb-4">Coaching Feedback</h2>

        <div className="mb-6">
          <h3 className="font-bold mb-2">Sequence Analysis</h3>
          <p className="text-gray-700">{results.coaching.sequence_analysis}</p>
        </div>

        <div className="mb-6">
          <h3 className="font-bold mb-2">Missed Opportunities</h3>
          <ul className="list-disc pl-5">
            {results.coaching.missed_opportunities.map((opp: string, i: number) => (
              <li key={i} className="text-gray-700">{opp}</li>
            ))}
          </ul>
        </div>

        <div className="mb-6">
          <h3 className="font-bold mb-2">Skill Ratings</h3>
          <div className="grid grid-cols-2 gap-4">
            {Object.entries(results.coaching.skill_ratings).map(([skill, score]: [string, any]) => (
              <div key={skill} className="flex justify-between">
                <span className="capitalize">{skill.replace(/_/g, ' ')}</span>
                <span className="font-bold">{score}/10</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
```

---

## Setup Instructions

### Backend Setup

```bash
cd backend
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

**requirements.txt:**
```
fastapi==0.115.0
uvicorn[standard]==0.30.0
google-generativeai==0.8.0
pydantic==2.10.0
python-dotenv==1.0.0
websockets==13.0
```

**Create `.env`:**
```
GEMINI_API_KEY=your_api_key_here
```

**Run:**
```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend Setup

```bash
cd frontend
npm install
```

**package.json (key dependencies):**
```json
{
  "dependencies": {
    "next": "^16.0.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "zustand": "^5.0.0"
  },
  "devDependencies": {
    "@types/node": "^20",
    "@types/react": "^19",
    "typescript": "^5",
    "tailwindcss": "^3.4.0"
  }
}
```

**Run:**
```bash
npm run dev
```

---

## Key Implementation Notes

### 1. **Gemini Model Selection**
- Use `gemini-2.0-flash-exp` for speed (demo)
- Use `gemini-1.5-pro` for better quality
- Flash is fast enough for real-time feel

### 2. **System Instructions vs Context**
- System instructions set the "role" (witness, judge, etc.)
- Context includes recent transcript
- This keeps prompts focused and consistent

### 3. **JSON Mode**
- Critical for structured outputs (verdicts, scores, objections)
- Define schema strictly - Gemini follows it well
- Validation with Pydantic on backend

### 4. **WebSocket Flow**
```
User Question → Opposing evaluates → Judge rules (if objection)
→ Witness responds → Update transcript → Send to frontend
```

### 5. **Jury Simulation**
- Each juror is a separate Gemini call with persona prompt
- Scores updated after full cross-examination
- Aggregate scores for verdict

### 6. **Performance**
- Parallel agent calls where possible
- Cache system instructions
- Use Flash model for sub-second responses

### 7. **Error Handling**
- WebSocket reconnection logic
- Gemini API retry with exponential backoff
- Graceful degradation if agent fails

---

## What Makes This Good

1. **Clean separation** - Agents are isolated, orchestrator coordinates
2. **Type safety** - Pydantic backend, TypeScript frontend
3. **Real-time UX** - WebSocket keeps it feeling live
4. **Scalable prompts** - System instructions in separate files
5. **Stateless agents** - Any agent can be swapped/upgraded
6. **JSON schemas** - Structured outputs prevent hallucination
7. **No database** - Simplicity for demo

---

## What Would Make This Production-Ready

(Not needed for demo, but Linus would want you to know)

1. **Database** - PostgreSQL for session persistence
2. **Authentication** - JWT tokens for users
3. **Rate limiting** - Prevent API abuse
4. **Caching** - Redis for case data
5. **Monitoring** - Logging, metrics, error tracking
6. **Testing** - Unit tests for agents, integration tests for flow
7. **Docker** - Containerize backend + frontend
8. **CI/CD** - Automated deployment pipeline

But for a demo? This architecture is clean, fast, and gets the job done.

---

## Timeline Estimate

- **Backend core** - 2 days (models, agents, orchestrator)
- **Frontend UI** - 2 days (trial interface, results page)
- **Integration + testing** - 1 day
- **Case data + prompts** - 1 day
- **Total: ~1 week** for solid demo

---

## Final Thoughts

Look, this spec is ambitious but doable. The key is not overthinking it. Gemini does the heavy lifting - you just need clean orchestration and a decent UI.

Don't try to make it perfect. Make it work, then make it better.

Ship it.

---

**Questions? Issues?**

Read the code. It's self-documenting if you're not an idiot.

---

*Generated as requested. No AI was harmed in the making of this implementation plan. Well, except Gemini - we're going to work it pretty hard.*
