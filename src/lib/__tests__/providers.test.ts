import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildProviderCandidates,
  extractJsonObject,
  normalizeGeneratedDiagram,
} from '../providers.ts';

describe('buildProviderCandidates', () => {
  it('orders primary provider first and appends configured fallbacks', () => {
    const candidates = buildProviderCandidates(
      {
        provider: 'omniroute',
        geminiApiKey: 'gem-test-key',
        groqApiKey: 'groq-test-key',
      },
      { VERCEL: undefined }
    );

    assert.equal(candidates[0]?.id, 'omniroute');
    assert.ok(candidates.some((c) => c.id === 'gemini'));
    assert.ok(candidates.some((c) => c.id === 'groq'));
  });

  it('skips loopback endpoints when running in Vercel cloud environment', () => {
    const candidates = buildProviderCandidates(
      {
        provider: 'omniroute',
        omnirouteBaseUrl: 'http://127.0.0.1:20128/v1',
        ollamaBaseUrl: 'http://localhost:11434/v1',
        geminiApiKey: 'gem-test-key',
      },
      { VERCEL: '1' }
    );

    assert.equal(candidates.length, 1);
    assert.equal(candidates[0]?.id, 'gemini');
  });
});

describe('extractJsonObject & normalizeGeneratedDiagram', () => {
  it('extracts JSON wrapped in markdown fences and normalizes Mermaid code', () => {
    const raw = `Here is the architecture:\n\`\`\`json\n{
      "repoSummary": "A Next.js web app.",
      "mermaidCode": "flowchart TD\\n  N1[\\"UI (Client)\\"] --> N2[\\"API\\"]",
      "nodes": [
        {
          "id": "N1",
          "label": "UI",
          "category": "frontend",
          "filePath": "src/app/page.tsx",
          "summary": "Main workspace",
          "keyFunctions": ["HomePage"]
        },
        {
          "id": "N2",
          "label": "API",
          "category": "backend",
          "filePath": "src/app/api/generate/route.ts",
          "summary": "Generates diagram",
          "keyFunctions": ["POST"]
        }
      ],
      "edges": [
        { "source": "N1", "target": "N2", "label": "POST /api/generate", "dataType": "JSON" }
      ],
      "tourSteps": [
        { "nodeId": "N1", "title": "Start", "narration": "User enters repo URL." }
      ]
    }\n\`\`\``;

    const parsed = extractJsonObject(raw);
    const diagram = normalizeGeneratedDiagram(parsed, 'gemini', 'gemini-2.5-flash');
    assert.equal(diagram.providerUsed, 'gemini');
    assert.equal(diagram.nodes.length, 2);
    assert.equal(diagram.edges.length, 1);
    assert.ok(diagram.mermaidCode.startsWith('flowchart TD'));
  });
});
