export const PIPELINE_STAGES = [
  "topic_analysis",
  "narrative_angle",
  "research_brief",
  "story_blueprint",
  "script_draft",
  "editorial_review",
  "final_rewrite",
  "quality_score",
] as const;
export type PipelineStage = (typeof PIPELINE_STAGES)[number];

export const PIPELINE_STATUSES = [
  "idle",
  "running",
  "completed",
  "failed",
] as const;
export type PipelineStatus = (typeof PIPELINE_STATUSES)[number];

export interface TopicAnalysis {
  coreConcept: string;
  domain: string;
  subTopics: string[];
  commonMisconceptions: string[];
  keyTension: string;
  audienceAssumptions: string;
  complexityLevel: "introductory" | "intermediate" | "advanced";
  relatedDebates: string[];
  whyItMatters: string;
}

export interface NarrativeAngleCandidate {
  thesis: string;
  hook: string;
  perspective: string;
  strengthNote: string;
}

export interface NarrativeAngle {
  chosen: NarrativeAngleCandidate;
  centralQuestion: string;
  emotionalArc: string;
  avoidances: string[];
  alternatives: NarrativeAngleCandidate[];
}

export interface ResearchFact {
  claim: string;
  detail: string;
  confidence: "established" | "likely" | "debated" | "speculative";
}

export interface TimelineEvent {
  date: string;
  event: string;
  significance: string;
}

export interface KeyFigure {
  name: string;
  role: string;
  relevance: string;
}

export interface ResearchBrief {
  keyFacts: ResearchFact[];
  timeline: TimelineEvent[];
  keyFigures: KeyFigure[];
  mechanisms: string[];
  openQuestions: string[];
  commonCliches: string[];
  surprisingDetails: string[];
}

export interface SectionPlan {
  order: number;
  title: string;
  purpose: string;
  keyPoints: string[];
  factsToUse: string[];
  emotionalBeat: string;
  transitionFrom: string | null;
  transitionTo: string | null;
  targetWords: number;
}

export interface StoryBlueprint {
  angle: string;
  sections: SectionPlan[];
  narrativeArc: {
    setup: string;
    tension: string;
    climax: string;
    resolution: string;
  };
  totalTargetWords: number;
  openingStrategy: string;
  closingStrategy: string;
}

export interface DraftSection {
  order: number;
  title: string;
  content: string;
  wordCount: number;
}

export interface ScriptDraft {
  sections: DraftSection[];
  fullText: string;
  wordCount: number;
}

export type EditorialIssueSeverity = "critical" | "major" | "minor" | "suggestion";

export type EditorialIssueType =
  | "repetition"
  | "vagueness"
  | "cliche"
  | "weak_transition"
  | "weak_hook"
  | "factual_overreach"
  | "no_progression"
  | "unnecessary_section"
  | "ai_voice"
  | "padding"
  | "false_profundity"
  | "overconfident";

export interface EditorialIssue {
  sectionOrder: number;
  type: EditorialIssueType;
  severity: EditorialIssueSeverity;
  description: string;
  suggestion: string;
  quote?: string;
}

export interface EditorialReview {
  overallAssessment: string;
  issues: EditorialIssue[];
  strengths: string[];
  sectionsToRevise: number[];
}

export interface QualityDimensions {
  narrativeStrength: number;
  specificity: number;
  originality: number;
  clarity: number;
  factualGrounding: number;
  pacing: number;
  slopRisk: number;
}

export interface QualityScore {
  overall: number;
  dimensions: QualityDimensions;
  passed: boolean;
  feedback: string;
  flaggedPhrases: string[];
}

export interface PipelineContext {
  projectId: string;
  topic: string;
  tone: string;
  targetDurationMin: number;
  totalTargetWords: number;

  topicAnalysis?: TopicAnalysis;
  narrativeAngle?: NarrativeAngle;
  researchBrief?: ResearchBrief;
  storyBlueprint?: StoryBlueprint;
  scriptDraft?: ScriptDraft;
  editorialReview?: EditorialReview;
  finalDraft?: ScriptDraft;
  qualityScore?: QualityScore;
}

export interface PipelineState {
  status: PipelineStatus;
  currentStage: PipelineStage | null;
  completedStages: PipelineStage[];
  context: PipelineContext;
  retryCount: number;
  error?: string;
  startedAt: string;
  updatedAt: string;
  completedAt?: string;
}

export interface PipelineConfig {
  maxRetries: number;
  qualityThreshold: number;
  slopThreshold: number;
}

export const DEFAULT_PIPELINE_CONFIG: PipelineConfig = {
  maxRetries: 2,
  qualityThreshold: 6.0,
  slopThreshold: 5.0,
};
