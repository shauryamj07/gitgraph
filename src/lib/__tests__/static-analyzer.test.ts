import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildStaticDiagramFromContext } from '../static-analyzer.ts';

describe('buildStaticDiagramFromContext', () => {
  it('builds real nodes, edges, valid Mermaid code, and 6 tour steps from fetched files', () => {
    const fileMap: Record<string, string> = {
      'README.md': '# React\nA JavaScript library for building user interfaces.',
      'package.json': '{"name":"react"}',
      'packages/react/index.js': "import { createElement } from './src/ReactElement';\nexport function useState() {}\nexport { createElement };",
      'packages/react/src/ReactElement.js': 'export function createElement(type, config, children) { return { type, props: config }; }',
      'packages/react-dom/src/client/ReactDOMRoot.js': "import { createRoot } from './ReactDOMClient';\nexport function render() {}",
      'packages/react-dom/src/client/ReactDOMClient.js': 'export function createRoot(container) {}',
      'packages/react-reconciler/src/ReactFiberWorkLoop.js': 'export function scheduleUpdateOnFiber() {}\nexport function performSyncWorkOnRoot() {}',
      'packages/scheduler/src/forks/Scheduler.js': 'export function unstable_scheduleCallback() {}',
    };

    const result = buildStaticDiagramFromContext({
      repoName: 'facebook/react',
      mode: 'repo',
      fileMap,
      packedContext: '',
    });

    assert.ok(result.nodes.length >= 6 && result.nodes.length <= 12);
    assert.ok(result.edges.length >= 1);
    assert.equal(result.tourSteps.length, 6);
    assert.match(result.mermaidCode, /^flowchart (TD|LR)/);
    for (const node of result.nodes) {
      assert.ok(fileMap[node.filePath] !== undefined, `Missing filePath ${node.filePath}`);
      assert.notEqual(node.summary.trim(), '/**');
    }
  });

  it('accurately categorizes Python/HTML repos and strips doc openers', () => {
    const fileMap: Record<string, string> = {
      'README.md': '# JARVIS\nNative macOS assistant.',
      'main.py': '#!/usr/bin/env python3\n"""Main orchestrator loop."""\ndef run():\n  pass',
      'adaptive_intelligence.py': '#!/usr/bin/env python3\ndef predict_intent():\n  pass',
      'app_automation.py': '#!/usr/bin/env python3\ndef check_permission():\n  pass',
      'cloud_vault.py': '#!/usr/bin/env python3\ndef save_secret():\n  pass',
      'index.html': '<!DOCTYPE html>\n<html><head><title>Type Garden</title></head><body></body></html>',
    };

    const result = buildStaticDiagramFromContext({
      repoName: 'JARVIS',
      mode: 'local',
      fileMap,
      packedContext: '',
    });

    const byPath = new Map(result.nodes.map((n) => [n.filePath, n]));
    assert.equal(byPath.get('main.py')?.category, 'backend');
    assert.equal(byPath.get('adaptive_intelligence.py')?.category, 'ai');
    assert.equal(byPath.get('cloud_vault.py')?.category, 'database');
    assert.equal(byPath.get('index.html')?.category, 'frontend');
    assert.equal(byPath.get('index.html')?.label, 'index.html');
    assert.equal(byPath.get('index.html')?.summary, 'Type Garden');
    assert.ok(!byPath.get('main.py')?.summary.includes('!/usr/bin'));
    assert.equal(result.tourSteps.length, 5);

    const edgeSet = new Set(result.edges.map((e) => `${e.source}->${e.target}`));
    for (const edge of result.edges) {
      assert.equal(
        edgeSet.has(`${edge.target}->${edge.source}`),
        false,
        `Unexpected bidirectional edge ${edge.source} <-> ${edge.target}`
      );
    }
  });
});
