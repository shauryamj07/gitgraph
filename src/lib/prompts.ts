import type { ArchitecturePreset } from './types';

const PRESET_FOCUS: Record<ArchitecturePreset, string> = {
  system:
    'Map the high-level system architecture: UI entry points, API routes/controllers, core business/AI logic, databases/caches, config, and external services.',
  'data-flow':
    'Map the end-to-end data & API request flow: user actions, HTTP/RPC payloads, validation, transformation pipelines, storage writes/reads, and responses.',
  dependencies:
    'Map the primary file and module dependency graph: entry modules, shared libraries, hooks/components, utilities, and configuration imports.',
  'branch-diff':
    'Map the architectural impact of this branch diff: highlight every added, modified, or removed component using diffStatus ("added" | "modified" | "removed" | "unchanged") and explain how unchanged neighbors interact with the changes.',
};

export function buildArchitectureSystemPrompt(
  preset: ArchitecturePreset,
  mode: 'repo' | 'local' | 'diff',
  customFocus?: string
): string {
  const effectivePreset: ArchitecturePreset =
    mode === 'diff' ? 'branch-diff' : preset;

  const focusInstruction = customFocus?.trim()
    ? `\nCUSTOM USER FOCUS (highest priority): ${customFocus.trim()}`
    : '';

  return `You are a principal software architect generating an interactive codebase architecture map.
Analyze the provided repository tree and source files, then return STRICT, VALID JSON ONLY (no markdown, no explanation outside JSON).

ANALYSIS OBJECTIVE:
${PRESET_FOCUS[effectivePreset]}${focusInstruction}

REQUIRED JSON SCHEMA:
{
  "repoSummary": "2-sentence plain-English overview of the repository (or architectural summary of changes in diff mode).",
  "mermaidCode": "Valid Mermaid v11 flowchart TD string using strictly alphanumeric node IDs (N1, N2, N3...) and double-quoted labels without nested double quotes or parentheses, e.g.:\\nflowchart TD\\n  N1[\\"Next.js UI\\"] -->|POST /api/generate| N2[\\"AI Router\\"]",
  "nodes": [
    {
      "id": "N1",
      "label": "Short readable name (2-4 words)",
      "category": "frontend" | "backend" | "database" | "ai" | "config" | "external",
      "diffStatus": "added" | "modified" | "removed" | "unchanged",
      "filePath": "exact/relative/path/from/repo.ts",
      "summary": "1-2 concise sentences explaining this component's responsibility.",
      "keyFunctions": ["functionOrExport1", "functionOrExport2"]
    }
  ],
  "edges": [
    {
      "source": "N1",
      "target": "N2",
      "label": "Short verb/route label",
      "dataType": "JSON | HTTP | SQL | Props | Events"
    }
  ],
  "tourSteps": [
    {
      "nodeId": "N1",
      "title": "Short step title",
      "narration": "1-2 spoken sentences explaining this step in a guided tour from entry point to storage."
    }
  ]
}

CRITICAL RULES:
1. Create 6 to 14 high-signal nodes. Every node id MUST be strictly alphanumeric (N1..N14).
2. Every edge source and target MUST reference an existing node id in nodes[].
3. Every tourStep.nodeId MUST reference an existing node id in nodes[]. Provide 5 to 8 tourSteps walking logically from entry point to backend/storage.
4. Every node.filePath MUST match a real path from the provided repository files whenever possible.
5. In mermaidCode, ALWAYS start with "flowchart TD" and group related nodes into clean Mermaid subgraphs (e.g. subgraph Client["Client Layer"] ... end, subgraph Backend["API & Services"] ... end, subgraph Storage["Data & External"] ... end). Use strictly alphanumeric node IDs (N1..N14) and N1["Label"] syntax. Never use spaces, hyphens, or dots in node IDs, and never put unescaped quotes or parentheses inside ["..."].`;
}

export function buildRepairPrompt(
  mermaidCode: string,
  errorMessage: string
): string {
  return `You are a Mermaid v11 syntax repair tool.
Fix the Mermaid flowchart below so it parses cleanly in Mermaid v11+.

EXACT PARSER ERROR:
${errorMessage}

BROKEN MERMAID CODE:
${mermaidCode}

RULES:
- Keep the exact nodes and relationships.
- Start with "flowchart TD".
- Use strictly alphanumeric node IDs (N1, N2, ...).
- Put every node label inside double quotes like N1["Clean Label"], with NO nested double quotes, NO parentheses (), and NO square brackets [] inside the label text.
- Return STRICT JSON ONLY: { "mermaidCode": "..." }`;
}
