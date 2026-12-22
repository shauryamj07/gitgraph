import { rankFilePath, sanitizeMermaidCode } from './parser.ts';
import type {
  DiagramEdgeData,
  DiagramNodeData,
  DiffStatus,
  GeneratedDiagram,
  NodeCategory,
  TourStep,
} from './types.ts';

function hasPathToken(filePath: string, tokens: string[]): boolean {
  const normalized = filePath.toLowerCase();
  return tokens.some((tok) =>
    new RegExp(`(^|[/_.\\-])${tok}([/_.\\-]|$)`).test(normalized)
  );
}

function inferCategory(filePath: string): NodeCategory {
  const p = filePath.toLowerCase();
  if (
    hasPathToken(p, [
      'api',
      'route',
      'server',
      'backend',
      'controller',
      'worker',
      'adapter',
      'adapters',
      'automation',
      'service',
      'services',
      'core',
      'daemon',
    ]) ||
    p.includes('/api/')
  ) {
    return 'backend';
  }
  if (
    hasPathToken(p, [
      'db',
      'database',
      'storage',
      'redis',
      'prisma',
      'sql',
      'sqlite',
      'cache',
      'vault',
      'store',
      'schema',
    ])
  ) {
    return 'database';
  }
  if (
    hasPathToken(p, [
      'ai',
      'llm',
      'openai',
      'gemini',
      'groq',
      'claude',
      'agent',
      'prompt',
      'intelligence',
      'voice',
      'speech',
      'whisper',
      'tts',
      'stt',
      'rag',
      'embed',
      'reconciler',
      'scheduler',
    ])
  ) {
    return 'ai';
  }
  if (
    p.endsWith('.tsx') ||
    p.endsWith('.jsx') ||
    p.endsWith('.html') ||
    p.endsWith('.css') ||
    p.endsWith('.vue') ||
    p.endsWith('.svelte') ||
    hasPathToken(p, ['component', 'components', 'hook', 'hooks', 'page', 'client', 'dom', 'dashboard', 'ui'])
  ) {
    return 'frontend';
  }
  if (
    p.endsWith('.json') ||
    p.endsWith('.md') ||
    p.endsWith('.yaml') ||
    p.endsWith('.yml') ||
    p.endsWith('.toml') ||
    p.endsWith('.txt') ||
    p.endsWith('.xml') ||
    p.includes('.env') ||
    hasPathToken(p, ['config', 'auth', 'settings'])
  ) {
    return 'config';
  }
  if (
    p.endsWith('.py') ||
    p.endsWith('.go') ||
    p.endsWith('.rs') ||
    p.endsWith('.java') ||
    p.endsWith('.rb') ||
    p.endsWith('.php') ||
    p.endsWith('.swift') ||
    p.endsWith('.sh')
  ) {
    return 'backend';
  }
  return 'frontend';
}

function extractReadableSummary(filePath: string, content: string): string {
  if (filePath.toLowerCase().endsWith('.html')) {
    const titleMatch = content.match(/<title>([^<]+)<\/title>/i);
    if (titleMatch?.[1]?.trim()) {
      return titleMatch[1].trim().slice(0, 110);
    }
  }

  const lines = content.split('\n').map((l) => l.trim());
  for (const rawLine of lines) {
    if (!rawLine || rawLine.startsWith('#!')) continue;
    const stripped = rawLine
      .replace(/^\/\*\*?/, '')
      .replace(/^\*+\/?/, '')
      .replace(/^\/\/\s?/, '')
      .replace(/^#\s?/, '')
      .replace(/^"""|'''/g, '')
      .trim();

    if (
      !stripped ||
      stripped.length < 8 ||
      stripped.startsWith('use client') ||
      stripped.startsWith("'use client") ||
      stripped.startsWith('"use client') ||
      stripped.startsWith('use server') ||
      stripped.startsWith('import ') ||
      stripped.startsWith('from ') ||
      stripped.startsWith('<!DOCTYPE') ||
      stripped.startsWith('<html') ||
      stripped.startsWith('<head') ||
      stripped.startsWith('<meta') ||
      stripped.startsWith('<link') ||
      stripped.startsWith('{') ||
      stripped.startsWith('}') ||
      /copyright\b/i.test(stripped) ||
      /^@license/i.test(stripped) ||
      /^\*\//.test(stripped)
    ) {
      continue;
    }

    return stripped.slice(0, 110);
  }

  return `Core module at ${filePath}`;
}

function extractSymbols(content: string): string[] {
  const found = new Set<string>();
  const patterns = [
    /export\s+(?:default\s+)?(?:async\s+)?(?:function|class|const)\s+([A-Za-z0-9_]+)/g,
    /(?:^|\n)\s*(?:def|class)\s+([A-Za-z0-9_]+)/g,
    /(?:^|\n)\s*(?:async\s+)?function\s+([A-Za-z0-9_]+)/g,
  ];
  for (const regex of patterns) {
    let match: RegExpExecArray | null;
    while ((match = regex.exec(content)) !== null) {
      if (match[1] && match[1].length > 1) {
        found.add(match[1]);
        if (found.size >= 5) return Array.from(found);
      }
    }
  }
  return Array.from(found);
}

function formatReadableLabel(filePath: string): string {
  const parts = filePath.split('/');
  const file = parts[parts.length - 1] ?? filePath;
  const stem = file.replace(/\.[A-Za-z0-9]+$/, '');
  if (
    parts.length > 1 &&
    (stem === 'index' || stem === 'route' || stem === 'page')
  ) {
    const parent = parts[parts.length - 2] ?? stem;
    return `${parent}/${file}`.slice(0, 34);
  }
  if (parts.length === 1 && stem === 'index') {
    return file;
  }
  return stem
    .replace(/[-_]/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .slice(0, 34);
}

function extractFileMapFromPackedContext(
  packedContext: string
): Record<string, string> {
  const result: Record<string, string> = {};
  const regex = /=== FILE: ([^\n=]+?) ===\n([\s\S]*?)(?=\n=== FILE: |$)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(packedContext)) !== null) {
    const rawPath = match[1].replace(/\s+\[(ADDED|MODIFIED|REMOVED|UNCHANGED)\]$/i, '').trim();
    result[rawPath] = match[2].trim();
  }
  return result;
}

export function buildStaticDiagramFromContext(params: {
  repoName: string;
  mode: 'repo' | 'local' | 'diff';
  packedContext: string;
  fileMap?: Record<string, string>;
  diffStatuses?: Record<string, DiffStatus>;
}): GeneratedDiagram {
  const files =
    params.fileMap && Object.keys(params.fileMap).length > 0
      ? params.fileMap
      : extractFileMapFromPackedContext(params.packedContext);

  const allPaths = Object.keys(files);
  const codeOnlyPaths = allPaths.filter(
    (p) =>
      /\.(ts|tsx|js|jsx|mjs|cjs|py|go|rs|java|rb|php|sql|prisma|html|htm|vue|svelte|astro)$/i.test(
        p
      )
  );
  const candidatePool = codeOnlyPaths.length >= 4 ? codeOnlyPaths : allPaths;

  const rankedPaths = candidatePool
    .sort((a, b) => rankFilePath(b) - rankFilePath(a))
    .slice(0, 10);

  if (rankedPaths.length === 0) {
    return {
      repoSummary: `Analyzed ${params.repoName}.`,
      mermaidCode: 'flowchart TD\n  N1["Repository Root"]',
      nodes: [
        {
          id: 'N1',
          label: params.repoName,
          category: 'config',
          filePath: 'README.md',
          summary: 'Repository entry module.',
          keyFunctions: [],
        },
      ],
      edges: [],
      tourSteps: [
        {
          nodeId: 'N1',
          title: params.repoName,
          narration: `Overview of ${params.repoName}.`,
        },
      ],
      providerUsed: 'static-analyzer',
      modelUsed: 'ast-import-graph',
    };
  }

  const nodes: DiagramNodeData[] = rankedPaths.map((filePath, idx) => {
    const content = files[filePath] ?? '';
    const keyFunctions = extractSymbols(content);
    const category = inferCategory(filePath);
    const cleanSummary = extractReadableSummary(filePath, content);

    return {
      id: `N${idx + 1}`,
      label: formatReadableLabel(filePath),
      category,
      ...(params.diffStatuses?.[filePath]
        ? { diffStatus: params.diffStatuses[filePath] }
        : {}),
      filePath,
      summary:
        keyFunctions.length > 0
          ? `Defines ${keyFunctions.slice(0, 3).join(', ')} (${cleanSummary.slice(0, 56)}).`
          : cleanSummary,
      keyFunctions,
    };
  });

  const edges: DiagramEdgeData[] = [];
  const edgeKeys = new Set<string>();

  for (let i = 0; i < nodes.length; i++) {
    const sourceNode = nodes[i];
    const sourceCode = files[sourceNode.filePath] ?? '';
    for (let j = 0; j < nodes.length; j++) {
      if (i === j) continue;
      const targetNode = nodes[j];
      const stem = targetNode.filePath
        .split('/')
        .pop()
        ?.replace(/\.[A-Za-z0-9]+$/, '');
      if (
        stem &&
        stem.length > 2 &&
        stem !== 'index' &&
        sourceCode.includes(stem)
      ) {
        const key = `${sourceNode.id}->${targetNode.id}`;
        const reverseKey = `${targetNode.id}->${sourceNode.id}`;
        if (!edgeKeys.has(key) && !edgeKeys.has(reverseKey)) {
          edgeKeys.add(key);
          edges.push({
            source: sourceNode.id,
            target: targetNode.id,
            label: `uses ${stem}`.slice(0, 26),
            dataType: 'Import',
          });
        }
      }
    }
  }

  // Connect isolated nodes or disconnected subgraphs into a balanced 3-tier DAG
  // without reverse back-edges so layer zones and edge labels stay collision-free.
  if (nodes.length > 1) {
    const entryNode =
      nodes.find((n) => n.category === 'frontend') ??
      nodes.find((n) => n.category === 'ai') ??
      nodes.find((n) => n.category === 'backend') ??
      nodes[0];
    const remaining = nodes.filter((n) => n.id !== entryNode.id);
    const hubCount = Math.min(3, Math.max(1, Math.floor(remaining.length / 3)));
    const hubs = remaining.slice(0, hubCount);
    const leaves = remaining.slice(hubCount);

    const addStructuralEdge = (
      source: DiagramNodeData,
      target: DiagramNodeData
    ) => {
      if (source.id === target.id) return;
      const key = `${source.id}->${target.id}`;
      const reverseKey = `${target.id}->${source.id}`;
      if (edgeKeys.has(key) || edgeKeys.has(reverseKey)) return;
      edgeKeys.add(key);
      edges.push({
        source: source.id,
        target: target.id,
        label:
          target.category === 'backend'
            ? 'API call'
            : target.category === 'database'
              ? 'reads/writes'
              : 'uses',
        dataType: 'Module',
      });
    };

    for (const hub of hubs) {
      const hubHasEdge = edges.some(
        (e) => e.source === hub.id || e.target === hub.id
      );
      if (!hubHasEdge) {
        addStructuralEdge(entryNode, hub);
      }
    }

    leaves.forEach((leaf, leafIdx) => {
      const leafHasEdge = edges.some(
        (e) => e.source === leaf.id || e.target === leaf.id
      );
      if (!leafHasEdge) {
        const parentHub = hubs[leafIdx % hubs.length] ?? entryNode;
        addStructuralEdge(parentHub, leaf);
      }
    });
  }

  const mermaidLines = [
    'flowchart LR',
    '  classDef frontend fill:#0c4a6e,stroke:#38bdf8,stroke-width:2px,color:#e0f2fe',
    '  classDef backend fill:#064e3b,stroke:#34d399,stroke-width:2px,color:#d1fae5',
    '  classDef database fill:#78350f,stroke:#fbbf24,stroke-width:2px,color:#fef3c7',
    '  classDef ai fill:#4c1d95,stroke:#c084fc,stroke-width:2px,color:#f3e8ff',
    '  classDef config fill:#1e1b4b,stroke:#818cf8,stroke-width:2px,color:#e0e7ff',
    ...nodes.map(
      (n) => `  ${n.id}["${n.label.replace(/"/g, "'")}"]:::${n.category === 'external' ? 'config' : n.category}`
    ),
    ...edges.map(
      (e) => `  ${e.source} -->|${e.label.replace(/\|/g, '/')}| ${e.target}`
    ),
  ];

  const tourSteps: TourStep[] = [];
  const stepCount = Math.min(6, nodes.length);
  for (let i = 0; i < stepCount; i++) {
    const node = nodes[i];
    tourSteps.push({
      nodeId: node.id,
      title: node.label,
      narration: node.summary,
    });
  }

  return {
    repoSummary: `Mapped ${nodes.length} high-signal modules from ${params.repoName} using static import and symbol analysis (connect OmniRoute, Gemini, or Groq in API Settings for LLM narration).`,
    mermaidCode: sanitizeMermaidCode(mermaidLines.join('\n')),
    nodes,
    edges,
    tourSteps,
    providerUsed: 'static-analyzer',
    modelUsed: 'ast-import-graph',
  };
}
