# Trial Simulation - Feature Gaps vs Specification

**Generated:** 2025-12-06
**Purpose:** Prototype feature completeness checklist
**Focus:** Feature functionality only (excludes production/security concerns)

---

## Executive Summary

**Current Spec Compliance: ~60%**

Core simulation mechanics are functional. Primary gaps are in:
- Case input structure
- Scoring/verdict calculation complexity
- Jury feedback visibility
- Metrics tracking

---

## 1. Case Input System ❌ MISSING

### Current State
- Users input freeform "background_facts" text field
- No structure, validation, or case database

### Spec Requirement (lines 97-104)
Each case should contain:
- ✅ Fact narrative (exists as freeform text)
- ❌ **Key witnesses** (not structured)
- ❌ **Known contradictions** (not tracked)
- ❌ **Depositions / affidavits** (not available)
- ❌ **"Weak points"** (not defined)
- ❌ **"Truth anchors"** (not defined)

### Required Implementation

**Backend: Create structured case model**
```python
# backend/models/case.py
class CaseWitness(BaseModel):
    name: str
    role: str  # "defendant", "expert", "eyewitness"
    deposition_summary: str

class CaseContradiction(BaseModel):
    statement_1: str
    statement_2: str
    source_1: str  # e.g., "deposition page 12"
    source_2: str
    severity: str  # "minor", "major", "critical"

class StructuredCase(BaseModel):
    case_name: str
    fact_narrative: str
    witnesses: List[CaseWitness]
    known_contradictions: List[CaseContradiction]
    weak_points: List[str]  # Vulnerable areas for defense
    truth_anchors: List[str]  # Undisputed facts
```

**Frontend: Rich case creation form**
- Wizard-style multi-step form
- Ability to add/remove witnesses
- Contradiction builder UI
- Or: Use Gemini to parse a case description and generate structured JSON

**Impact:** HIGH - This is core to making realistic trial scenarios

---

## 2. Random Jury Generation ⚠️ HARDCODED

### Current State
`backend/main.py:49-87` - All trials get identical 6-juror panel

### Spec Requirement (line 73)
> "Defaults to randomly generated but user can modify."

### Required Implementation

**Backend: Random jury generator**
```python
# backend/services/jury_generator.py
import random

def generate_random_jury(size: int = 6) -> List[JurorPersona]:
    """Generate diverse jury with randomized traits"""
    jurors = []
    for i in range(size):
        jurors.append(JurorPersona(
            id=i+1,
            name=f"Juror {i+1}",
            analytical_vs_emotional=random.uniform(0, 1),
            trust_in_authority=random.uniform(0, 1),
            bias=random.uniform(-1, 1),  # Full range
            reaction_to_aggression=random.uniform(0, 1),
            likeability_sensitivity=random.uniform(0, 1),
            memory_retention=random.uniform(0.3, 1.0)  # Avoid completely forgetful jurors
        ))
    return jurors
```

**Frontend: Jury customization UI (optional)**
- Show generated jury before trial starts
- Allow user to regenerate or manually adjust sliders
- Preview juror personas

**Impact:** MEDIUM - Increases replayability and realism

---

## 3. Multi-Factor Verdict Scoring ❌ OVERSIMPLIFIED

### Current State
`backend/models/jury.py:30` - Simple persuasion threshold:
```python
guilty_votes = sum(1 for j in self.jurors if j.persuasion_level > 0.6)
```

### Spec Requirement (lines 133-149)

**Scoring Dimensions with Weights:**
| Dimension | Weight | Status |
|-----------|--------|--------|
| Witness credibility shift | 35% | ❌ Not tracked |
| Factual contradictions exposed | 25% | ❌ Not counted |
| Question structure quality | 15% | ❌ Not measured |
| Emotional control | 15% | ❌ Not scored |
| Objection losses | -10% | ⚠️ Tracked but not applied |

**Sentencing Formula:**
```
Base sentencing guideline
× Jury sympathy factor
× Credibility outcome
× Judicial discretion modifier
```

### Required Implementation

**Backend: Add metrics tracking to TrialSession**
```python
# backend/models/session.py
class TrialSession(BaseModel):
    # ... existing fields ...

    # New scoring metrics
    contradictions_exposed: int = 0
    witness_initial_credibility: float = 0.5
    witness_final_credibility: float = 0.5
    question_quality_scores: List[float] = []
    emotional_control_score: float = 1.0  # 1.0 = perfect, 0.0 = lost control
```

**Backend: Enhanced orchestrator tracking**
```python
# backend/services/orchestrator.py

async def process_question(self, question: str):
    # ... existing flow ...

    # NEW: Evaluate question quality
    quality = await self._evaluate_question_quality(question)
    self.session.question_quality_scores.append(quality)

    # NEW: Detect contradictions in witness response
    if self._detect_contradiction(witness_response):
        self.session.contradictions_exposed += 1

    # NEW: Track emotional control (penalize aggressive questions)
    if "badgering" in objection_check.get("objection_type", ""):
        self.session.emotional_control_score *= 0.9

async def _evaluate_question_quality(self, question: str) -> float:
    """Score question structure (0-1): leading, compound, clarity"""
    # Use Gemini to evaluate question quality
    pass

def _detect_contradiction(self, response: str) -> bool:
    """Check if witness contradicts prior statements"""
    # Compare against case contradictions and prior transcript
    pass
```

**Backend: Apply weighted formula in verdict**
```python
# backend/models/jury.py

def calculate_verdict_with_factors(
    self,
    credibility_shift: float,
    contradictions_exposed: int,
    avg_question_quality: float,
    emotional_control: float,
    objection_losses: int
) -> dict:
    """Calculate verdict using spec-defined weights"""

    # Base persuasion from jury scoring
    base_persuasion = sum(j.persuasion_level for j in self.jurors) / len(self.jurors)

    # Apply weighted factors
    credibility_component = credibility_shift * 0.35
    contradiction_component = min(contradictions_exposed / 5, 1.0) * 0.25
    quality_component = avg_question_quality * 0.15
    emotional_component = emotional_control * 0.15
    objection_penalty = objection_losses * 0.10

    final_score = (
        credibility_component +
        contradiction_component +
        quality_component +
        emotional_component -
        objection_penalty
    )

    # Adjust individual juror persuasion based on final score
    # (jurors weight different factors based on their personas)
    ...
```

**Impact:** HIGH - This is the core differentiator in the spec

---

## 4. Jury Reaction Heatmap ❌ MISSING

### Current State
- Juror scores are calculated but never shown to user
- No per-juror breakdown in results

### Spec Requirement (lines 179-183)
> "Per-juror feedback:
> - Juror #2 lost trust when aggression spiked.
> - Juror #5 was persuaded by contradiction exposure.
> - Juror #1 disengaged when pacing slowed."

### Required Implementation

**Backend: Return per-juror analysis**
```python
# backend/services/orchestrator.py

async def generate_coaching(self) -> dict:
    # ... existing coaching ...

    # NEW: Per-juror reaction analysis
    juror_reactions = await self._analyze_juror_reactions()

    return {
        # ... existing fields ...
        "juror_reactions": juror_reactions
    }

async def _analyze_juror_reactions(self) -> List[dict]:
    """Generate narrative for each juror's reaction"""
    reactions = []

    for juror in self.session.jury.jurors:
        prompt = f"""Based on this transcript and Juror #{juror.id}'s persona:
        - Analytical: {juror.analytical_vs_emotional}
        - Bias: {juror.bias}
        - Aggression sensitivity: {juror.reaction_to_aggression}

        Explain in 1-2 sentences:
        1. What specific moments swayed this juror?
        2. What turned them off?

        Transcript: {self.get_transcript_context(last_n=0)}
        """

        reaction = await self.gemini.generate_response(
            "You analyze jury psychology.",
            prompt
        )

        reactions.append({
            "juror_id": juror.id,
            "juror_name": juror.name,
            "final_persuasion": juror.persuasion_level,
            "vote": "GUILTY" if juror.persuasion_level > 0.6 else "NOT GUILTY",
            "reaction_narrative": reaction,
            "key_trait_impact": f"Bias: {juror.bias:+.2f}"
        })

    return reactions
```

**Frontend: Jury heatmap visualization**
```tsx
// frontend/app/results/[sessionId]/page.tsx

<div className="mb-8">
  <h3 className="text-xl font-bold mb-4">Jury Reaction Breakdown</h3>
  <div className="grid grid-cols-2 gap-4">
    {coaching.juror_reactions.map((juror) => (
      <div key={juror.juror_id} className="bg-white/5 rounded-lg p-4 border-l-4"
           style={{
             borderColor: juror.final_persuasion > 0.6 ? '#ef4444' : '#22c55e'
           }}>
        <div className="flex justify-between mb-2">
          <span className="font-bold">{juror.juror_name}</span>
          <span className={`px-2 py-1 rounded text-sm ${
            juror.vote === 'GUILTY' ? 'bg-red-600' : 'bg-green-600'
          }`}>
            {juror.vote}
          </span>
        </div>
        <div className="text-sm text-slate-400 mb-2">{juror.key_trait_impact}</div>
        <p className="text-sm text-slate-200">{juror.reaction_narrative}</p>
        <div className="mt-2 w-full bg-slate-700 rounded-full h-1.5">
          <div className="bg-gradient-to-r from-green-500 to-red-500 h-1.5 rounded-full"
               style={{ width: `${juror.final_persuasion * 100}%` }} />
        </div>
      </div>
    ))}
  </div>
</div>
```

**Impact:** HIGH - This is described as the "killer feature" in spec

---

## 5. Contradiction Detection System ❌ NOT IMPLEMENTED

### Current State
- No tracking of contradictions during trial
- Missed opportunities in coaching are generic, not based on actual contradictions

### Spec Requirement (lines 169-177)
> "Gemini highlights: 'You could have impeached on contradiction here but didn't.'
>
> Each missed opportunity shows:
> - Actual contradiction
> - Suggested trap question
> - Predicted witness response"

### Required Implementation

**Backend: Real-time contradiction detection**
```python
# backend/services/orchestrator.py

async def process_question(self, question: str):
    # ... get witness response ...

    # NEW: Check for contradictions
    contradiction = await self._check_for_contradictions(witness_response)
    if contradiction:
        self.session.potential_contradictions.append({
            "transcript_index": len(self.session.transcript),
            "contradiction": contradiction,
            "exploited": False  # Track if user impeached on this
        })

    return response

async def _check_for_contradictions(self, current_response: str) -> dict | None:
    """Compare current response against case contradictions and prior statements"""

    # Check against known case contradictions
    for known_contra in self.session.case.known_contradictions:
        if self._semantic_match(current_response, known_contra.statement_1):
            return {
                "type": "case_contradiction",
                "current_statement": current_response,
                "contradicts": known_contra.statement_2,
                "source": known_contra.source_2
            }

    # Check against prior witness statements in transcript
    prior_statements = [
        e.content for e in self.session.transcript
        if e.speaker == "WITNESS"
    ]

    # Use Gemini to detect semantic contradictions
    if len(prior_statements) > 0:
        prompt = f"""Does this new statement contradict any prior statements?

        Prior: {prior_statements}
        Current: {current_response}

        Return JSON with contradiction details or null."""

        # ... Gemini analysis ...

    return None
```

**Backend: Enhanced missed opportunities**
```python
# backend/agents/coach.py

async def analyze_performance(self, transcript: str, contradictions: List[dict]) -> dict:
    # ... existing analysis ...

    # NEW: Generate trap questions for missed contradictions
    missed_opps = []
    for contra in contradictions:
        if not contra["exploited"]:
            trap_question = await self._generate_trap_question(contra)
            missed_opps.append({
                "contradiction": f"{contra['current_statement']} contradicts {contra['contradicts']}",
                "suggested_question": trap_question,
                "why_it_works": f"Would have locked witness into prior statement before revealing contradiction"
            })

    return {
        # ... existing fields ...
        "missed_opportunities": missed_opps  # Now structured, not just strings
    }
```

**Frontend: Rich missed opportunity display**
```tsx
{coaching.missed_opportunities.map((opp, i) => (
  <div key={i} className="bg-yellow-900/20 border border-yellow-700/50 rounded-lg p-6">
    <div className="font-bold text-yellow-300 mb-2">Missed Impeachment #{i+1}</div>
    <div className="mb-3">
      <span className="text-slate-400">Contradiction: </span>
      <span className="text-slate-200">{opp.contradiction}</span>
    </div>
    <div className="mb-3 bg-black/30 p-3 rounded">
      <div className="text-xs text-slate-500 mb-1">Suggested trap question:</div>
      <div className="text-green-300 italic">"{opp.suggested_question}"</div>
    </div>
    <div className="text-sm text-slate-300">
      <span className="text-slate-500">Why this works: </span>
      {opp.why_it_works}
    </div>
  </div>
))}
```

**Impact:** HIGH - Core educational value

---

## 6. Question Quality Measurement ❌ NOT TRACKED

### Current State
- Questions are accepted and processed
- No evaluation of question structure

### Spec Requirement (lines 160-167)
> "Rhetorical mistakes:
> - Leading overload
> - Compound questions
> - Telegraphing intent"

### Required Implementation

**Backend: Real-time question analysis**
```python
# backend/agents/question_evaluator.py

class QuestionEvaluatorAgent(BaseAgent):
    async def evaluate_structure(self, question: str) -> dict:
        """Analyze question for structural quality"""

        schema = {
            "type": "object",
            "properties": {
                "is_leading": {"type": "boolean"},
                "is_compound": {"type": "boolean"},
                "telegraphs_intent": {"type": "boolean"},
                "is_argumentative": {"type": "boolean"},
                "clarity_score": {"type": "number", "min": 0, "max": 1},
                "quality_score": {"type": "number", "min": 0, "max": 1},
                "issues": {"type": "array", "items": {"type": "string"}}
            }
        }

        prompt = f"""Evaluate this cross-examination question:
        "{question}"

        Analyze for:
        - Leading (suggests answer)
        - Compound (multiple questions in one)
        - Telegraphing (reveals strategy too early)
        - Argumentative (making statements, not asking)
        - Clarity (clear and concise?)

        Return JSON."""

        result = await self.client.generate_response(
            "You are a trial advocacy expert.",
            prompt,
            response_schema=schema
        )

        return json.loads(result)
```

**Backend: Track in session**
```python
# backend/models/session.py

class QuestionAnalysis(BaseModel):
    question: str
    quality_score: float
    issues: List[str]

class TrialSession(BaseModel):
    # ... existing ...
    question_analyses: List[QuestionAnalysis] = []
```

**Backend: Use in coaching**
```python
# backend/agents/coach.py

async def analyze_performance(self, transcript: str, question_analyses: List[QuestionAnalysis]) -> dict:
    # Extract rhetorical mistakes from question analyses
    rhetorical_mistakes = []

    for i, analysis in enumerate(question_analyses):
        if analysis.quality_score < 0.6:
            rhetorical_mistakes.append({
                "question_number": i + 1,
                "question": analysis.question,
                "issues": analysis.issues,
                "better_version": await self._suggest_better_question(analysis)
            })

    return {
        # ... existing ...
        "rhetorical_mistakes": rhetorical_mistakes
    }
```

**Impact:** MEDIUM - Improves educational feedback quality

---

## 7. Objection Loss Penalties ⚠️ TRACKED BUT NOT APPLIED

### Current State
`backend/models/session.py` - `objection_losses` is incremented but never used in verdict

### Spec Requirement (line 141)
> "Objection losses: -10% penalties"

### Required Implementation

**Backend: Apply penalty in verdict calculation**
```python
# backend/models/jury.py

def calculate_verdict(self, objection_losses: int) -> dict:
    # ... existing calculation ...

    # Apply objection penalty
    objection_penalty = objection_losses * 0.10

    # Reduce each juror's persuasion by penalty
    for juror in self.jurors:
        juror.persuasion_level = max(0, juror.persuasion_level - objection_penalty)

    # Then calculate votes
    guilty_votes = sum(1 for j in self.jurors if j.persuasion_level > 0.6)

    return {
        "guilty_votes": guilty_votes,
        "not_guilty_votes": len(self.jurors) - guilty_votes,
        "verdict": "GUILTY" if guilty_votes >= 4 else "NOT GUILTY",
        "avg_persuasion": sum(j.persuasion_level for j in self.jurors) / len(self.jurors),
        "objection_penalty_applied": objection_penalty
    }
```

**Impact:** LOW - Minor scoring adjustment

---

## Priority Implementation Order

### Phase 1: Core Scoring (Week 1)
1. ✅ **Multi-factor verdict scoring** (#3) - Implement weighted formula
2. ✅ **Contradiction detection** (#5) - Real-time tracking
3. ✅ **Question quality measurement** (#6) - Evaluate structure

**Why first:** These are the analytical engine that makes the simulation educational.

### Phase 2: Jury Visibility (Week 1)
4. ✅ **Jury reaction heatmap** (#4) - Per-juror feedback
5. ✅ **Objection penalties** (#7) - Apply to verdict

**Why second:** Makes the verdict meaningful and shows "why" the jury decided.

### Phase 3: Content Depth (Week 2)
6. ✅ **Random jury generation** (#2) - Increase replayability
7. ✅ **Structured case input** (#1) - Rich case scenarios

**Why last:** These improve variety but aren't core to the simulation loop.

---

## Estimated Development Time

| Feature | Backend | Frontend | Total |
|---------|---------|----------|-------|
| Multi-factor scoring | 6h | 2h | 8h |
| Contradiction detection | 8h | 3h | 11h |
| Question quality | 4h | 2h | 6h |
| Jury heatmap | 4h | 4h | 8h |
| Objection penalties | 1h | 1h | 2h |
| Random jury | 2h | 3h | 5h |
| Structured cases | 8h | 6h | 14h |
| **TOTAL** | **33h** | **21h** | **54h** |

**Sprint estimate:** ~1.5 weeks of focused development

---

## Quick Wins (Can Demo in 1 Day)

If you need to show progress fast:

1. **Random jury generation** (5h) - Immediate replayability boost
2. **Objection penalties** (2h) - Shows scoring sophistication
3. **Jury heatmap** (8h) - Visual impact, high demo value

**Total: 15 hours** → Can ship meaningful improvements in a weekend.

---

## Testing Checklist

Once features are implemented, test these scenarios:

### Contradiction Detection
- [ ] Witness contradicts prior testimony → System flags it
- [ ] User asks follow-up question exploiting contradiction → Marked as "exploited"
- [ ] Coaching shows missed contradictions with trap questions

### Multi-Factor Scoring
- [ ] Trial with many objection losses → Lower verdict score
- [ ] Trial exposing contradictions → Higher prosecution score
- [ ] Trial with poor question quality → Lower lawyer performance

### Jury Heatmap
- [ ] Emotional juror reacts to aggressive questioning
- [ ] Analytical juror focuses on contradictions
- [ ] Biased juror shows baseline preference

### Question Quality
- [ ] Compound question → Flagged in coaching
- [ ] Leading question → Noted as rhetorical mistake
- [ ] Clear, concise question → High quality score

---

## Success Metrics

Once all features are implemented, the simulation should:

1. ✅ Generate different outcomes for same questions with different juries
2. ✅ Penalize poor questioning technique in verdict
3. ✅ Reward contradiction exploitation
4. ✅ Provide specific, actionable coaching feedback
5. ✅ Show per-juror reasoning for their vote
6. ✅ Track and display case-specific contradictions

**This will be 100% spec-compliant.**
