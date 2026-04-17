export interface BookConfig {
  id: string;
  title: string;
  genre: string;
  theme?: string;
  narrativePerspective?: string;
  targetChapters: number;
  targetWords?: number;
  targetWordsPerChapter?: number;
  synopsis?: string;
  protagonistId?: string;
  styleGuide?: string;
  customForbiddenWords?: string[];
  status?: string;
  createdAt: string;
}

export interface BookSummary {
  id: string;
  title: string;
  genre: string;
  theme?: string;
  targetChapters: number;
  targetWords?: number;
  targetWordsPerChapter?: number;
}

export interface LlmProviderSettings {
  provider: "deepseek" | "openai-compatible" | "ollama";
  baseUrl?: string;
  apiKey?: string;
  model: string;
}

export interface SavedModelSettings extends LlmProviderSettings {
  updatedAt: string;
}

export interface LlmMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface LlmGenerationResult {
  content: string;
  model: string;
}

export type SetupType = "characters" | "world" | "events";

export interface ChapterOutlineItem {
  chapter: number;
  title: string;
  purpose: string;
  dramaticFunction: string;
  summary: string;
}

export interface ChapterRecord {
  chapter: number;
  status: "draft" | "final";
  updatedAt: string;
  title: string;
}

export interface ChapterContent {
  chapter: number;
  title: string;
  content: string;
  status: "draft" | "final";
  updatedAt: string;
}

export interface AuditIssue {
  level: "critical" | "warning";
  message: string;
}

export interface AuditReport {
  chapter: number;
  score: number;
  issues: AuditIssue[];
  updatedAt: string;
}

export interface TimelineEvent {
  chapter: number;
  type: "conflict" | "emotion" | "info" | "position" | "key" | "other";
  title: string;
  detail: string;
}

export interface ExportResult {
  format: "txt" | "md";
  path: string;
}

export interface CausalLink {
  id: string;
  chapter: number;
  cause: string;
  event: string;
  consequence: string;
}

export interface EmotionalArc {
  characterId: string;
  chapter: number;
  emotion: string;
  intensity: number;
}

export interface HookItem {
  id: string;
  title: string;
  plantedChapter: number;
  expectedResolutionChapter?: number;
  status: "open" | "resolved";
}

export interface RelationshipItem {
  source: string;
  target: string;
  value: number;
  note?: string;
}

export interface ThreadItem {
  id: string;
  title: string;
  type: "main" | "subplot" | "parallel" | "flashback";
  status: "active" | "dormant" | "resolved";
  lastChapter: number;
  povCharacterId?: string;
  weight?: number;
  goal?: string;
}

export interface DetailedOutlineItem {
  chapter: number;
  sceneBeats: string[];
  characterGoals: string[];
  conflictPoint: string;
}
