// Case structure types
export interface CaseWitness {
  name: string;
  role: string;
  deposition_summary: string;
}

export interface CaseContradiction {
  statement_1: string;
  statement_2: string;
  source_1: string;
  source_2: string;
  severity: 'minor' | 'major' | 'critical';
}

export interface StructuredCase {
  case_name: string;
  fact_narrative: string;
  witnesses: CaseWitness[];
  known_contradictions: CaseContradiction[];
  weak_points: string[];
  truth_anchors: string[];
  prosecution_theory: string;
  defense_theory: string;
}

// Core trial types
export interface TranscriptEntry {
  speaker: 'USER' | 'WITNESS' | 'JUDGE' | 'OPPOSING' | 'SYSTEM';
  content: string;
  timestamp: number;
}

export interface SessionConfig {
  case_name: string;
  user_side: 'defense' | 'prosecution';
  structured_case?: StructuredCase;  // Full case context for AI agents
  selected_witness: CaseWitness;  // Which witness to cross-examine
  witness_personality: 'evasive' | 'cooperative' | 'arrogant' | 'nervous' | 'rehearsed';
  witness_truthfulness?: 'honest' | 'partially_deceptive' | 'fully_deceptive';
  memory_quality?: number;
  hostility_level?: number;
  background_facts?: string;
  judge_mode: 'strict_procedural' | 'balanced_realist' | 'lenient_flow';
  opposing_style: 'aggressive_bulldog' | 'polished_tactician' | 'underqualified_rookie';
}

export interface Objection {
  type: 'relevance' | 'foundation' | 'leading' | 'argumentative' | 'compound' | 'badgering';
  reason: string;
}

export interface JudgeRuling {
  sustained: boolean;
  comment: string;
}

export interface QuestionFeedback {
  detail_level: 'brief' | 'detailed';
  strategic_assessment: string;
  missed_opportunities: string[];
  next_move_suggestion: string;
  is_critical_moment: boolean;
  error?: string;
}

export interface TrialMessage {
  witness_response: string | null;
  objection: Objection | null;
  judge_ruling: JudgeRuling | null;
  feedback?: QuestionFeedback;
  updates: Record<string, any>;
  error?: string;
}

export interface Verdict {
  guilty_votes: number;
  not_guilty_votes: number;
  verdict: 'GUILTY' | 'NOT GUILTY' | 'ERROR';
  avg_persuasion: number;
  error?: string;
}

export interface SkillRating {
  score: number;
  justification: string;
}

export interface SkillRatings {
  question_sequencing: SkillRating;
  impeachment_timing: SkillRating;
  emotional_modulation: SkillRating;
  tactical_patience: SkillRating;
}

export interface Strength {
  what: string;
  why: string;
  impact: string;
}

export interface CriticalWeakness {
  what: string;
  why: string;
  how_to_fix: string;
}

export interface RhetoricalMistake {
  mistake: string;
  why_problematic: string;
  better_approach: string;
}

export interface MissedOpportunity {
  opportunity: string;
  why_it_mattered: string;
  how_to_exploit: string;
}

export interface Coaching {
  strengths: Strength[];
  critical_weaknesses: CriticalWeakness[];
  sequence_analysis: string;
  missed_opportunities: MissedOpportunity[];
  rhetorical_mistakes: RhetoricalMistake[];
  skill_ratings: SkillRatings;
  key_insights: string[];
  error?: string;
}

export interface VerdictResponse {
  verdict: Verdict;
  coaching: Coaching;
}
