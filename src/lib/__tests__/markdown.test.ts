import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { formatDiagramAsMarkdown } from '../markdown.ts';

describe('formatDiagramAsMarkdown', () => {
  it('formats repo summary, Mermaid block, module/edge tables, and escapes pipes', () => {
    const md = formatDiagramAsMarkdown(
      {
        repoName: 'acme/demo',
        branch: 'main',
        stats: { totalFiles: 12, packedFiles: 5, totalChars: 4200 },
      },
      {
        repoSummary: 'Clean demo service.',
        mermaidCode: 'flowchart LR\n  N1["API"] --> N2["DB"]',
        nodes: [
          {
            id: 'N1',
            label: 'API | Gateway',
            category: 'backend',
            filePath: 'src/api.ts',
            summary: 'Handles HTTP | REST',
            keyFunctions: ['handler'],
          },
          {
            id: 'N2',
            label: 'Database',
            category: 'database',
            filePath: 'src/db.ts',
            summary: 'Stores records',
            keyFunctions: ['query'],
          },
        ],
        edges: [
          { source: 'N1', target: 'N2', label: 'reads | writes', dataType: 'SQL' },
        ],
        tourSteps: [
          { nodeId: 'N1', title: 'Start at API', narration: 'Requests enter here.' },
        ],
        providerUsed: 'static-analyzer',
        modelUsed: 'ast-import-graph',
      },
      'https://gitgraph-studio.vercel.app'
    );

    assert.match(md, /^# acme\/demo — Architecture Blueprint/m);
    assert.match(md, /```mermaid\nflowchart LR\n  N1\["API"\] --> N2\["DB"\]\n```/);
    assert.match(md, /API \\\| Gateway/);
    assert.match(md, /Handles HTTP \\\| REST/);
    assert.match(md, /reads \\\| writes/);
    assert.match(md, /1\. \*\*Start at API\*\*: Requests enter here\./);
    assert.match(md, /https:\/\/gitgraph-studio\.vercel\.app\/acme\/demo/);
  });
});
