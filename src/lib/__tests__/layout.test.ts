import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { computeLayerZones, layoutDiagramWithDagre } from '../layout.ts';
import type { DiagramEdgeData, DiagramNodeData } from '../types.ts';

describe('layoutDiagramWithDagre', () => {
  it('assigns finite non-overlapping coordinates and filters invalid edges', () => {
    const nodes: DiagramNodeData[] = [
      {
        id: 'N1',
        label: 'Web Client',
        category: 'frontend',
        filePath: 'src/app/page.tsx',
        summary: 'Entry page',
        keyFunctions: ['Home'],
      },
      {
        id: 'N2',
        label: 'API Route',
        category: 'backend',
        filePath: 'src/app/api/generate/route.ts',
        summary: 'Handles requests',
        keyFunctions: ['POST'],
      },
      {
        id: 'N3',
        label: 'Isolated Config',
        category: 'config',
        filePath: 'next.config.ts',
        summary: 'App config',
        keyFunctions: [],
      },
    ];

    const edges: DiagramEdgeData[] = [
      { source: 'N1', target: 'N2', label: 'POST', dataType: 'JSON' },
      { source: 'N1', target: 'MISSING', label: 'bad', dataType: 'HTTP' },
    ];

    const { flowNodes, flowEdges } = layoutDiagramWithDagre(nodes, edges);

    assert.equal(flowNodes.length, 3);
    assert.equal(flowEdges.length, 1);

    const coords = new Set<string>();
    for (const node of flowNodes) {
      assert.ok(Number.isFinite(node.position.x));
      assert.ok(Number.isFinite(node.position.y));
      const key = `${Math.round(node.position.x)}:${Math.round(node.position.y)}`;
      assert.ok(!coords.has(key), `Duplicate coordinate detected: ${key}`);
      coords.add(key);
    }

    const zones = computeLayerZones(flowNodes, 'LR');
    assert.ok(zones.length >= 1);
    for (const zone of zones) {
      assert.equal(zone.type, 'layerZone');
      assert.ok((zone.style?.width as number) > 250);
      assert.ok((zone.style?.height as number) > 120);
    }
  });
});
