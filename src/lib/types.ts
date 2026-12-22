export type NodeCategory =
  | 'frontend'
  | 'backend'
  | 'database'
  | 'ai'
  | 'config'
  | 'external';

export type DiffStatus = 'added' | 'modified' | 'removed' | 'unchanged';

export type ArchitecturePreset =
  | 'system'
  | 'data-flow'
  | 'dependencies'
  | 'branch-diff';

export type AIProviderId = 'omniroute' | 'gemini' | 'groq' | 'ollama';
export type DiagramProviderOrigin = AIProviderId | 'static-analyzer';

export interface ProviderConfig {
  provider: AIProviderId;
  omnirouteBaseUrl?: string;
  omnirouteApiKey?: string;
  omnirouteModel?: string;
  geminiApiKey?: string;
  geminiModel?: string;
  groqApiKey?: string;
  groqModel?: string;
  ollamaBaseUrl?: string;
  ollamaModel?: string;
  githubToken?: string;
}

export interface DiagramNodeData {
  id: string;
  label: string;
  category: NodeCategory;
  diffStatus?: DiffStatus;
  filePath: string;
  summary: string;
  keyFunctions: string[];
}

export interface DiagramEdgeData {
  source: string;
  target: string;
  label: string;
  dataType: string;
}

export interface TourStep {
  nodeId: string;
  title: string;
  narration: string;
}

export interface GeneratedDiagram {
  repoSummary: string;
  mermaidCode: string;
  nodes: DiagramNodeData[];
  edges: DiagramEdgeData[];
  tourSteps: TourStep[];
  providerUsed?: DiagramProviderOrigin;
  modelUsed?: string;
}

export interface IngestedRepo {
  repoName: string;
  branch?: string;
  mode: 'repo' | 'local' | 'diff';
  baseRef?: string;
  headRef?: string;
  packedContext: string;
  fileMap: Record<string, string>;
  patchMap?: Record<string, string>;
  diffStatuses?: Record<string, DiffStatus>;
  stats: {
    totalFiles: number;
    packedFiles: number;
    totalChars: number;
  };
}

export interface CachedDiagramRecord {
  id: string;
  repoName: string;
  mode: 'repo' | 'local' | 'diff';
  preset: ArchitecturePreset;
  baseRef?: string;
  headRef?: string;
  createdAt: number;
  ingested: IngestedRepo;
  diagram: GeneratedDiagram;
}
