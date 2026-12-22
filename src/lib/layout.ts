import dagre from '@dagrejs/dagre';
import { MarkerType, Position, type Edge, type Node } from '@xyflow/react';
import { CATEGORY_META } from './styles.ts';
import type { DiagramEdgeData, DiagramNodeData } from './types.ts';

export const NODE_WIDTH = 256;
export const NODE_HEIGHT = 76;

export interface FlowArchNodeData extends Record<string, unknown> {
  node: DiagramNodeData;
  isHighlighted?: boolean;
  isDimmed?: boolean;
  isTourActive?: boolean;
}

export interface ArchitectureEdgeData extends Record<string, unknown> {
  edgeLabel: string;
  accentColor: string;
  siblingIndex: number;
  siblingCount: number;
  isActive?: boolean;
  isDimmed?: boolean;
}

export function layoutDiagramWithDagre(
  nodes: DiagramNodeData[],
  edges: DiagramEdgeData[],
  direction: 'TB' | 'LR' = 'LR'
): { flowNodes: Node<FlowArchNodeData>[]; flowEdges: Edge<ArchitectureEdgeData>[] } {
  const g = new dagre.graphlib.Graph();
  g.setGraph({
    rankdir: direction,
    nodesep: direction === 'LR' ? 60 : 84,
    ranksep: direction === 'LR' ? 176 : 122,
    marginx: 48,
    marginy: 48,
  });
  g.setDefaultEdgeLabel(() => ({}));

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  for (const node of nodes) {
    g.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
  }

  const validEdges = edges.filter(
    (e) => nodeMap.has(e.source) && nodeMap.has(e.target) && e.source !== e.target
  );

  for (const edge of validEdges) {
    g.setEdge(edge.source, edge.target);
  }

  dagre.layout(g);

  const isHorizontal = direction === 'LR';

  const flowNodes: Node<FlowArchNodeData>[] = nodes.map((node, index) => {
    const layouted = g.node(node.id);
    const centerX = Number.isFinite(layouted?.x) ? layouted.x : index * 300;
    const centerY = Number.isFinite(layouted?.y) ? layouted.y : 0;

    return {
      id: node.id,
      type: 'architectureNode',
      position: {
        x: centerX - NODE_WIDTH / 2,
        y: centerY - NODE_HEIGHT / 2,
      },
      sourcePosition: isHorizontal ? Position.Right : Position.Bottom,
      targetPosition: isHorizontal ? Position.Left : Position.Top,
      data: {
        node,
      },
    };
  });

  const siblingCounts = new Map<string, number>();
  for (const edge of validEdges) {
    siblingCounts.set(edge.source, (siblingCounts.get(edge.source) ?? 0) + 1);
  }
  const seenPerSource = new Map<string, number>();

  const flowEdges: Edge<ArchitectureEdgeData>[] = validEdges.map((edge, idx) => {
    const targetNode = nodeMap.get(edge.target);
    const sourceNode = nodeMap.get(edge.source);
    const edgeColor =
      CATEGORY_META[targetNode?.category ?? sourceNode?.category ?? 'config']
        ?.accent ?? '#818cf8';
    const siblingIndex = seenPerSource.get(edge.source) ?? 0;
    seenPerSource.set(edge.source, siblingIndex + 1);
    const siblingCount = siblingCounts.get(edge.source) ?? 1;

    return {
      id: `${edge.source}-${edge.target}-${idx}`,
      source: edge.source,
      target: edge.target,
      type: 'architectureEdge',
      label: edge.label,
      animated: false,
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color: edgeColor,
        width: 16,
        height: 16,
      },
      style: {
        stroke: edgeColor,
        strokeWidth: 1.85,
        opacity: 0.85,
      },
      data: {
        edgeLabel: edge.label,
        accentColor: edgeColor,
        siblingIndex,
        siblingCount,
      },
    };
  });

  return { flowNodes, flowEdges };
}

export interface LayerZoneData extends Record<string, unknown> {
  title: string;
  subtitle: string;
  tierIndex: number;
  count: number;
  accent: string;
}

/**
 * Groups laid-out diagram nodes by their dagre tier (columns in LR, rows in TB)
 * into non-overlapping milled subsystem backdrop zones.
 */
export function computeLayerZones(
  flowNodes: Node<FlowArchNodeData>[],
  direction: 'TB' | 'LR' = 'LR'
): Node<LayerZoneData>[] {
  if (flowNodes.length === 0) return [];

  const isHorizontal = direction === 'LR';
  const sorted = [...flowNodes].sort((a, b) =>
    isHorizontal ? a.position.x - b.position.x : a.position.y - b.position.y
  );

  // Cluster nodes sharing essentially the same dagre rank axis coordinate
  const groups: Node<FlowArchNodeData>[][] = [];
  const axisTolerance = 48;

  for (const node of sorted) {
    const coord = isHorizontal ? node.position.x : node.position.y;
    const lastGroup = groups[groups.length - 1];
    if (!lastGroup) {
      groups.push([node]);
      continue;
    }
    const refCoord = isHorizontal ? lastGroup[0].position.x : lastGroup[0].position.y;
    if (Math.abs(coord - refCoord) <= axisTolerance) {
      lastGroup.push(node);
    } else {
      groups.push([node]);
    }
  }

  const padX = 32;
  const padTop = 44;
  const padBottom = 22;

  return groups.map((group, idx) => {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    const categoryCounts = new Map<string, number>();

    for (const item of group) {
      minX = Math.min(minX, item.position.x);
      minY = Math.min(minY, item.position.y);
      maxX = Math.max(maxX, item.position.x + NODE_WIDTH);
      maxY = Math.max(maxY, item.position.y + NODE_HEIGHT);

      const cat = item.data.node.category;
      categoryCounts.set(cat, (categoryCounts.get(cat) ?? 0) + 1);
    }

    const rankedCats = [...categoryCounts.entries()].sort((a, b) => b[1] - a[1]);
    const dominantCat = (rankedCats[0]?.[0] ?? 'config') as keyof typeof CATEGORY_META;
    const dominantMeta = CATEGORY_META[dominantCat] ?? CATEGORY_META.config;
    const tierNumber = String(idx + 1).padStart(2, '0');
    const secondaryCat = rankedCats[1]?.[0] as keyof typeof CATEGORY_META | undefined;
    const layerName = secondaryCat
      ? `${dominantMeta.shortLabel} & ${CATEGORY_META[secondaryCat].shortLabel}`
      : dominantMeta.shortLabel;

    const spanX = maxX - minX;
    const width = Math.max(328, Math.round(spanX + padX * 2));
    const centeredX = Math.round(minX - (width - spanX) / 2);
    const height = Math.max(
      NODE_HEIGHT + padTop + padBottom,
      Math.round(maxY - minY + padTop + padBottom)
    );

    return {
      id: `zone-${idx + 1}`,
      type: 'layerZone',
      position: {
        x: centeredX,
        y: Math.round(minY - padTop),
      },
      draggable: false,
      selectable: false,
      focusable: false,
      zIndex: -1,
      style: {
        width,
        height,
      },
      data: {
        title: `TIER ${tierNumber} · ${layerName.toUpperCase()}`,
        subtitle: `${group.length} ${group.length === 1 ? 'module' : 'modules'}`,
        tierIndex: idx,
        count: group.length,
        accent: dominantMeta.accent,
      },
    };
  });
}
