# Interactive Trial Simulation - Product Specification

## High-Level Product

An interactive trial simulation where the user plays Defense (or Prosecution), conducts a cross-examination, and Gemini plays:
- **Witness**
- **Opposing Counsel**
- **Judge**
- **Jury** (multi-persona, hidden scoring)
- **Teacher/Evaluator** (post-trial debrief + strategy coaching)

The system produces derivatives:
1. Cross-exam scripts & branching witness responses
2. Skill rubrics and scoring models
3. Jury reaction models
4. Personalized coaching curriculum

---

## Finished Project Scope

### 1. Actors (Fixed Simulation Roles)

#### Core 5 Parties

#### 1. Judge
Enforces rules of evidence (relevance objections, badgering, hearsay flags).
- Can sustain/overrule objections automatically
- Penalizes poor questioning behaviors

**Modes:**
- Strict procedural purist
- Balanced realist
- Lenient flow-first

---

#### 2. Witness
Randomized parameters per run:
- **Personality:** evasive, cooperative, arrogant, nervous, rehearsed
- **Truthfulness:** honest, partially deceptive, fully deceptive
- **Memory:** precise, blurry, inconsistent
- **Hostility:** friendly, defensive, antagonistic

Responds only to questions asked.

---

#### 3. Opposing Attorney
Injects strategic friction:
- Objections (foundation, relevance, form, argumentative)
- Redirect tactics that try to repair damage from cross

**Modes:**
- Aggressive bulldog
- Polished tactician
- Underqualified rookie

---

#### 4. User — Trial Attorney
User attempts:
- Opening cross examination
- Adaptive follow-ups
- Sequencing traps
- Closing impeachment moments

User receives no help mid-cross — full immersion.

---

#### 5. Jury (6 Independent Personas)
Defaults to randomly generated but user can modify.

Each juror tracks:

| Dimension | Range |
|-----------|-------|
| Analytical vs Emotional | 0–1 |
| Trust in Authority | 0–1 |
| Bias toward defense/prosecution | -1 to +1 |
| Reaction to aggression | 0–1 |
| Likeability sensitivity | 0–1 |
| Memory retention | 0–1 |

Each juror independently:
- Scores credibility of witness
- Scores lawyer performance
- Updates persuasion threshold

**Verdict = weighted aggregate of jury belief states**

---

### 2. Inputs

User specifies a case (for example Heard vs Depp, Elizabeth Holmes / Theranos vs US, etc.) which then leverages Google Gemini to provide a structured JSON output.

#### Each case contains:
- Fact narrative
- Key witnesses
- Known contradictions
- Depositions / affidavits
- "Weak points" and "truth anchors"

#### User chooses:
- Case
- Side to represent
- Witness personality style
- Opposing counsel style
- Judge strictness

---

### 3. Simulation Outputs (Primary Deliverables)

#### A. Live Roleplay

User performs cross-examination.

**Output:**
- Witness responses
- Objections & rulings
- Visible courtroom transcript

---

#### B. Verdict & Sentence Engine

After cross completes:
**Jury votes → Verdict → Sentencing heuristic**

##### Scoring inputs:

| Dimension | Weight |
|-----------|--------|
| Witness credibility shift | 35% |
| Factual contradictions exposed | 25% |
| Question structure quality | 15% |
| Emotional control | 15% |
| Objection losses | -10% penalties |

**Formula:**
```
Base sentencing guideline
× Jury sympathy factor
× Credibility outcome
× Judicial discretion modifier
```

---

#### C. Teaching Output (Core Gemini Differentiator)

**This is your killer feature.**

##### 1. Forensic Cross-Exam Breakdown
Gemini generates:
- **Sequence analysis**
  - Identifies weak question chains
  - Flags wasted lines of attack
- **Psychological reads**
  - Mismatch between style & witness personality
- **Rhetorical mistakes**
  - Leading overload
  - Compound questions
  - Telegraphing intent

##### 2. Missed Opportunity Detector
Gemini highlights:

> "You could have impeached on contradiction here but didn't."

Each missed opportunity shows:
- Actual contradiction
- Suggested trap question
- Predicted witness response

##### 3. Jury Reaction Heatmap
Per-juror feedback:
- Juror #2 lost trust when aggression spiked.
- Juror #5 was persuaded by contradiction exposure.
- Juror #1 disengaged when pacing slowed.

##### 4. Skill Rating
Gemini outputs a multi-axis skill model:

| Skill | Score |
|-------|-------|
| Question sequencing | 7/10 |
| Impeachment timing | 4/10 |
| Emotional modulation | 5/10 |
| Tactical patience | 6/10 |

---

### 4. System Architecture (Conceptual)

**Emphasize in demo that Gemini does all four roles simultaneously:**

| Layer | Gemini Function |
|-------|----------------|
| **Simulator** | Witness + Judge + Opposing Counsel agents |
| **Evaluator** | Jury vote modeling + skill scoring |
| **Coach** | Debrief analysis |

---

## Key Features Summary

### Core Differentiators
1. **Multi-role AI**: Single Gemini instance manages all courtroom actors
2. **Adaptive witness behavior**: Personality-driven responses
3. **Hidden jury scoring**: Realistic verdict uncertainty
4. **Post-trial coaching**: Detailed performance analysis and improvement suggestions

### Educational Value
- Real-time courtroom simulation
- Evidence rule enforcement
- Strategic questioning practice
- Personalized skill development
- Missed opportunity identification

### Technical Innovation
- Complex multi-agent orchestration
- Dynamic personality modeling
- Multi-dimensional scoring system
- Branching narrative engine
- Context-aware coaching feedback
