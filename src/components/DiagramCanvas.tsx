'use client';

import '@xyflow/react/dist/style.css';
import {
  Background,
  BackgroundVariant,
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
  Handle,
  MiniMap,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesInitialized,
  useNodesState,
  useReactFlow,
  useViewport,
  type Edge,
  type EdgeProps,
  type EdgeTypes,
  type Node,
  type NodeProps,
  type NodeTypes,
} from '@xyflow/react';
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Bot,
  Cog,
  Database,
  Globe,
  LayoutGrid,
  Map as MapIcon,
  Maximize2,
  Minus,
  Plus,
  Search,
  Server,
  X,
} from 'lucide-react';
import {
  computeLayerZones,
  layoutDiagramWithDagre,
  NODE_HEIGHT,
  NODE_WIDTH,
  type ArchitectureEdgeData,
  type FlowArchNodeData,
  type LayerZoneData,
} from '@/lib/layout';
import { CATEGORY_META, DIFF_META } from '@/lib/styles';
import type {
  DiagramEdgeData,
  DiagramNodeData,
  NodeCategory,
} from '@/lib/types';

const FILTER_CATEGORIES: NodeCategory[] = [
  'frontend',
  'backend',
  'database',
  'ai',
  'config',
];

function CategoryIcon({
  category,
  className,
}: {
  category: NodeCategory;
  className?: string;
}) {
  switch (category) {
    case 'frontend':
      return <LayoutGrid className={className} />;
    case 'backend':
      return <Server className={className} />;
    case 'database':
      return <Database className={className} />;
    case 'ai':
      return <Bot className={className} />;
    case 'external':
      return <Globe className={className} />;
    default:
      return <Cog className={className} />;
  }
}

const ArchitectureNode = memo(function ArchitectureNode({
  data,
  selected,
  sourcePosition,
  targetPosition,
}: NodeProps) {
  const typedData = data as FlowArchNodeData;
  const { node, isHighlighted, isDimmed, isTourActive } = typedData;
  const catMeta = CATEGORY_META[node.category] ?? CATEGORY_META.config;
  const diffMeta =
    node.diffStatus && node.diffStatus !== 'unchanged'
      ? DIFF_META[node.diffStatus]
      : null;

  const isExternalActor = node.category === 'external';

  if (isExternalActor) {
    return (
      <div
        style={{ width: NODE_WIDTH, minHeight: NODE_HEIGHT }}
        className={[
          'group relative flex cursor-pointer items-center justify-center text-center',
          isDimmed ? 'opacity-40' : 'opacity-100',
        ].join(' ')}
      >
        <div
          className={[
            'gg-key relative flex h-[64px] min-w-[144px] max-w-[192px] flex-col items-center justify-center rounded-full border bg-gradient-to-b px-4 transition-[border-color,box-shadow,opacity] duration-150 ease-out',
            catMeta.cardLightStyle,
            catMeta.cardDarkStyle,
            selected || isTourActive ? 'ring-2 ring-[var(--gg-accent)]' : '',
            isHighlighted && !selected && !isTourActive
              ? 'ring-2 ring-[var(--gg-accent)]/55'
              : '',
          ].join(' ')}
        >
          <Handle
            type="target"
            position={targetPosition ?? Position.Top}
            className="!h-2 !w-2 !border-2 !border-card !bg-[var(--gg-accent)]"
          />
          <span className="truncate text-[12px] font-semibold tracking-tight text-foreground">
            {node.label}
          </span>
          <span className="truncate font-mono text-[9.5px] text-muted-foreground">
            {node.filePath.split('/').pop()}
          </span>
          <Handle
            type="source"
            position={sourcePosition ?? Position.Bottom}
            className="!h-2 !w-2 !border-2 !border-card !bg-[var(--gg-accent)]"
          />
        </div>
      </div>
    );
  }

  return (
    <div
      style={{ width: NODE_WIDTH, minHeight: NODE_HEIGHT }}
      className={[
        'gg-key group relative flex cursor-pointer flex-col justify-center overflow-hidden rounded-xl border bg-gradient-to-b px-3 py-2 text-left',
        'transition-[border-color,box-shadow,opacity] duration-150 ease-out',
        catMeta.cardLightStyle,
        catMeta.cardDarkStyle,
        diffMeta ? diffMeta.cardRingClass : '',
        selected ? 'ring-2 ring-[var(--gg-accent)]' : '',
        isHighlighted && !selected ? 'ring-2 ring-[var(--gg-accent)]/55' : '',
        isTourActive ? 'ring-2 ring-[var(--gg-accent)]' : '',
        isDimmed ? 'opacity-40' : 'opacity-100',
      ].join(' ')}
    >
      <Handle
        type="target"
        position={targetPosition ?? Position.Top}
        className="!h-2 !w-2 !border-2 !border-card !bg-[var(--gg-accent)]"
      />

      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <span
            className={`h-2 w-2 shrink-0 rounded-full ${catMeta.dotClass}`}
          />
          <h3 className="truncate text-[13px] font-semibold tracking-[-0.01em] text-foreground">
            {node.label}
          </h3>
        </div>
        {diffMeta ? (
          <span
            className={`inline-flex shrink-0 items-center rounded border px-1 py-0.5 text-[9px] font-semibold ${diffMeta.badgeClass}`}
          >
            {diffMeta.label}
          </span>
        ) : (
          <span className="shrink-0 font-mono text-[10px] text-[var(--gg-accent)] opacity-0 transition-opacity duration-150 group-hover:opacity-100">
            →
          </span>
        )}
      </div>

      <div className="mt-1.5 flex items-center justify-between gap-2">
        <span className="min-w-0 flex-1 truncate font-mono text-[10px] text-muted-foreground">
          {node.filePath}
        </span>
        <CategoryIcon
          category={node.category}
          className={`h-3 w-3 shrink-0 opacity-75 ${catMeta.textClass}`}
        />
      </div>

      <Handle
        type="source"
        position={sourcePosition ?? Position.Bottom}
        className="!h-2 !w-2 !border-2 !border-card !bg-[var(--gg-accent)]"
      />
    </div>
  );
});

const LayerZoneNode = memo(function LayerZoneNode({ data }: NodeProps) {
  const zone = data as LayerZoneData;
  return (
    <div
      style={{
        backgroundColor: `color-mix(in oklab, var(--gg-pocket), ${zone.accent} 13%)`,
      }}
      className="gg-pocket pointer-events-none h-full w-full select-none rounded-[20px] border border-border/80"
    >
      <div className="flex items-center justify-between gap-3 px-3.5 pt-2.5">
        <span className="inline-flex min-w-0 items-center gap-1.5 truncate whitespace-nowrap font-mono text-[9.5px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
          <span
            className="h-1.5 w-1.5 shrink-0 rounded-full"
            style={{ backgroundColor: zone.accent }}
          />
          <span className="truncate">{zone.title}</span>
        </span>
        <span className="shrink-0 whitespace-nowrap font-mono text-[9.5px] text-muted-foreground/80">
          {zone.subtitle}
        </span>
      </div>
    </div>
  );
});

const ArchitectureEdge = memo(function ArchitectureEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style,
  markerEnd,
  data,
}: EdgeProps<Edge<ArchitectureEdgeData>>) {
  const siblingIndex = data?.siblingIndex ?? 0;
  const siblingCount = data?.siblingCount ?? 1;
  const spread = siblingCount > 1 ? siblingIndex / (siblingCount - 1) - 0.5 : 0;
  const stepPosition = Math.min(0.72, Math.max(0.28, 0.5 + spread * 0.28));

  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    borderRadius: 10,
    stepPosition,
  });

  const isActive = Boolean(data?.isActive);
  const isDimmed = Boolean(data?.isDimmed);
  const labelText = data?.edgeLabel ?? '';

  return (
    <>
      <BaseEdge id={id} path={edgePath} style={style} markerEnd={markerEnd} />
      {labelText ? (
        <EdgeLabelRenderer>
          <div
            style={{
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            }}
            className={[
              'nodrag nopan pointer-events-none absolute whitespace-nowrap rounded-md border px-1.5 py-0.5 font-mono text-[9.5px] font-medium leading-none transition-opacity duration-150',
              isActive
                ? 'z-30 border-[var(--gg-accent)]/70 bg-[var(--gg-slab)] text-[var(--gg-accent)] opacity-100'
                : isDimmed
                  ? 'z-10 border-border/60 bg-[var(--gg-slab)] text-muted-foreground opacity-50'
                  : 'z-20 border-border/80 bg-[var(--gg-slab)] text-foreground/85 opacity-95',
            ].join(' ')}
          >
            {labelText}
          </div>
        </EdgeLabelRenderer>
      ) : null}
    </>
  );
});

function ZoomControls() {
  const { zoom } = useViewport();
  const { zoomIn, zoomOut, zoomTo, fitView } = useReactFlow();

  return (
    <div className="pointer-events-auto absolute bottom-16 left-3 z-20 flex items-center gap-0.5 rounded-xl border border-border/80 bg-card/95 p-1 shadow-md sm:bottom-4 sm:left-4">
      <button
        type="button"
        onClick={() => void zoomOut({ duration: 160 })}
        disabled={zoom <= 0.22}
        aria-label="Zoom out diagram"
        title="Zoom out"
        className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-secondary hover:text-foreground disabled:opacity-40"
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={() => void zoomTo(1, { duration: 200 })}
        aria-label="Reset zoom to 100%"
        title="Reset zoom to 100%"
        className="inline-flex h-7 min-w-[46px] items-center justify-center rounded-lg px-1.5 font-mono text-[11px] font-medium text-foreground transition hover:bg-secondary"
      >
        {Math.round(zoom * 100)}%
      </button>
      <button
        type="button"
        onClick={() => void zoomIn({ duration: 160 })}
        disabled={zoom >= 2.45}
        aria-label="Zoom in diagram"
        title="Zoom in"
        className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-secondary hover:text-foreground disabled:opacity-40"
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
      <div className="mx-0.5 h-4 w-px bg-border" />
      <button
        type="button"
        onClick={() =>
          void fitView({ padding: 0.16, maxZoom: 1.0, duration: 250 })
        }
        aria-label="Fit diagram to screen"
        title="Fit View"
        className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-secondary hover:text-foreground"
      >
        <Maximize2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

const nodeTypes: NodeTypes = {
  architectureNode: ArchitectureNode,
  layerZone: LayerZoneNode,
};

const edgeTypes: EdgeTypes = {
  architectureEdge: ArchitectureEdge,
};

interface DiagramCanvasProps {
  nodes: DiagramNodeData[];
  edges: DiagramEdgeData[];
  selectedNodeId: string | null;
  activeTourNodeId: string | null;
  repoName: string;
  isDark: boolean;
  onSelectNode: (node: DiagramNodeData) => void;
  exportContainerRef: React.RefObject<HTMLDivElement | null>;
}

function DiagramCanvasInner({
  nodes,
  edges,
  selectedNodeId,
  activeTourNodeId,
  repoName,
  isDark,
  onSelectNode,
  exportContainerRef,
}: DiagramCanvasProps) {
  const reactFlow = useReactFlow();
  const reactFlowRef = useRef(reactFlow);
  reactFlowRef.current = reactFlow;
  const nodesInitialized = useNodesInitialized();
  const hasFittedKeyRef = useRef<string>('');
  const lastCenteredTargetRef = useRef<string>('');
  const [direction, setDirection] = useState<'TB' | 'LR'>('TB');
  const [showMiniMap, setShowMiniMap] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [enabledCategories, setEnabledCategories] = useState<Set<NodeCategory>>(
    () => new Set(['frontend', 'backend', 'database', 'ai', 'config', 'external'])
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<NodeCategory, number> = {
      frontend: 0,
      backend: 0,
      database: 0,
      ai: 0,
      config: 0,
      external: 0,
    };
    for (const node of nodes) {
      counts[node.category] = (counts[node.category] ?? 0) + 1;
    }
    return counts;
  }, [nodes]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;
      if (e.key === '/' && !isTyping) {
        e.preventDefault();
        e.stopPropagation();
        window.requestAnimationFrame(() => {
          searchInputRef.current?.focus();
        });
      } else if (e.key === 'Escape') {
        setSearchQuery('');
        setHoveredNodeId(null);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const visibleRawNodes = useMemo(
    () => nodes.filter((n) => enabledCategories.has(n.category)),
    [nodes, enabledCategories]
  );

  const layouted = useMemo(
    () => layoutDiagramWithDagre(visibleRawNodes, edges, direction),
    [visibleRawNodes, edges, direction]
  );

  const layerZones = useMemo(
    () => computeLayerZones(layouted.flowNodes, direction),
    [layouted.flowNodes, direction]
  );

  const [flowNodes, setFlowNodes, onNodesChange] = useNodesState<
    Node<FlowArchNodeData | LayerZoneData>
  >([...layerZones, ...layouted.flowNodes]);
  const [flowEdges, setFlowEdges, onEdgesChange] = useEdgesState(
    layouted.flowEdges
  );

  const trimmedQuery = searchQuery.trim().toLowerCase();

  const hoverConnectedIds = useMemo(() => {
    if (!hoveredNodeId) return null;
    const connected = new Set<string>([hoveredNodeId]);
    for (const edge of layouted.flowEdges) {
      if (edge.source === hoveredNodeId) connected.add(edge.target);
      if (edge.target === hoveredNodeId) connected.add(edge.source);
    }
    return connected;
  }, [hoveredNodeId, layouted.flowEdges]);

  // Only recompute node positions when graph structure / filter / direction changes
  useEffect(() => {
    setFlowNodes([...layerZones, ...layouted.flowNodes]);
    setFlowEdges(layouted.flowEdges);
  }, [layouted, layerZones, setFlowNodes, setFlowEdges]);

  // Apply hover/selection/search/tour visual highlights without overwriting user-dragged positions
  useEffect(() => {
    setFlowNodes((prevNodes) =>
      prevNodes.map((rfNode) => {
        if (rfNode.type !== 'architectureNode') return rfNode;
        const arch = (rfNode.data as FlowArchNodeData).node;
        const matchesSearch =
          trimmedQuery.length > 0 &&
          (arch.label.toLowerCase().includes(trimmedQuery) ||
            arch.filePath.toLowerCase().includes(trimmedQuery) ||
            arch.summary.toLowerCase().includes(trimmedQuery));
        const isHoverConnected = hoverConnectedIds?.has(arch.id) ?? false;
        const isSearchActive = trimmedQuery.length > 0;
        const isHoverActive = !isSearchActive && hoverConnectedIds !== null;

        return {
          ...rfNode,
          selected: arch.id === selectedNodeId,
          data: {
            ...(rfNode.data as FlowArchNodeData),
            isHighlighted: isSearchActive
              ? matchesSearch
              : isHoverActive && (arch.id === hoveredNodeId || isHoverConnected),
            isDimmed: isSearchActive ? !matchesSearch : false,
            isTourActive: arch.id === activeTourNodeId,
          },
        };
      })
    );

    setFlowEdges(
      layouted.flowEdges.map((edge) => {
        const isEdgeActive =
          hoveredNodeId !== null &&
          (edge.source === hoveredNodeId || edge.target === hoveredNodeId);
        const isEdgeDimmed = hoveredNodeId !== null && !isEdgeActive;
        const baseWidth = Number(edge.style?.strokeWidth ?? 1.85);

        return {
          ...edge,
          style: {
            ...edge.style,
            strokeWidth: isEdgeActive ? 2.4 : baseWidth,
            opacity: isEdgeActive ? 1 : isEdgeDimmed ? 0.4 : 0.85,
          },
          data: {
            ...(edge.data as ArchitectureEdgeData),
            isActive: isEdgeActive,
            isDimmed: isEdgeDimmed,
          },
        };
      })
    );
  }, [
    layouted.flowEdges,
    selectedNodeId,
    activeTourNodeId,
    trimmedQuery,
    hoveredNodeId,
    hoverConnectedIds,
    isDark,
    setFlowNodes,
    setFlowEdges,
  ]);

  const fitKey = `${repoName}:${nodes.map((n) => n.id).join(',')}:${direction}`;
  const layoutedNodesRef = useRef(layouted.flowNodes);
  layoutedNodesRef.current = layouted.flowNodes;

  useEffect(() => {
    if (!nodesInitialized || hasFittedKeyRef.current === fitKey) return;
    hasFittedKeyRef.current = fitKey;
    const timer = window.setTimeout(() => {
      if (typeof window !== 'undefined' && window.innerWidth < 640) {
        const archNodes = layoutedNodesRef.current.filter(
          (n) => n.type === 'architectureNode'
        );
        const entry =
          archNodes.reduce<(typeof archNodes)[number] | undefined>(
            (best, curr) => {
              if (!best) return curr;
              return curr.position.y < best.position.y ||
                (curr.position.y === best.position.y &&
                  curr.position.x < best.position.x)
                ? curr
                : best;
            },
            undefined
          ) ?? archNodes[0];

        if (entry) {
          void reactFlowRef.current.setCenter(
            entry.position.x + NODE_WIDTH / 2,
            entry.position.y + NODE_HEIGHT + 56,
            { zoom: 0.68, duration: 200 }
          );
          return;
        }
      }

      void reactFlowRef.current.fitView({
        padding: 0.16,
        maxZoom: 1.0,
        duration: 200,
      });
    }, 50);
    return () => window.clearTimeout(timer);
  }, [nodesInitialized, fitKey]);

  useEffect(() => {
    const centerKey = activeTourNodeId
      ? `tour:${activeTourNodeId}`
      : selectedNodeId
        ? `select:${selectedNodeId}`
        : '';

    if (!centerKey) {
      lastCenteredTargetRef.current = '';
      return;
    }
    if (lastCenteredTargetRef.current === centerKey) return;
    lastCenteredTargetRef.current = centerKey;

    const targetId = activeTourNodeId || selectedNodeId;
    const targetNode = layoutedNodesRef.current.find((n) => n.id === targetId);
    if (!targetNode) return;

    const timer = window.setTimeout(() => {
      const currentZoom = reactFlowRef.current.getZoom();
      const targetZoom = activeTourNodeId
        ? 1.12
        : Math.max(currentZoom, 1.05);
      void reactFlowRef.current.setCenter(
        targetNode.position.x + NODE_WIDTH / 2,
        targetNode.position.y + NODE_HEIGHT / 2,
        { zoom: targetZoom, duration: 420 }
      );
    }, 60);
    return () => window.clearTimeout(timer);
  }, [activeTourNodeId, selectedNodeId]);

  const toggleCategory = (category: NodeCategory) => {
    setEnabledCategories((prev) => {
      const next = new Set(prev);
      if (next.has(category)) {
        if (next.size > 1) next.delete(category);
      } else {
        next.add(category);
      }
      return next;
    });
  };

  const allCategoriesEnabled = FILTER_CATEGORIES.every((c) =>
    enabledCategories.has(c)
  );

  return (
    <div className="relative flex min-h-0 w-full flex-1 flex-col bg-background">
      {/* Slim Non-Overlapping Sub-Bar */}
      <div className="z-20 flex flex-wrap items-center justify-between gap-2 border-b border-border/80 bg-card/95 px-3 py-1.5 sm:px-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {FILTER_CATEGORIES.map((cat) => {
            const meta = CATEGORY_META[cat];
            const active = enabledCategories.has(cat);
            const count = categoryCounts[cat] ?? 0;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                onClick={() => toggleCategory(cat)}
                className={[
                  'inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-xs font-medium transition',
                  active
                    ? meta.pillActiveClass
                    : 'border-border bg-background/80 text-muted-foreground hover:text-foreground',
                  count === 0 ? 'opacity-45' : '',
                ].join(' ')}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    active ? meta.dotClass : 'bg-muted-foreground/40'
                  }`}
                />
                <span>{meta.shortLabel}</span>
                <span className="font-mono text-[10px] opacity-70">{count}</span>
              </button>
            );
          })}
          {!allCategoriesEnabled ? (
            <button
              type="button"
              onClick={() =>
                setEnabledCategories(
                  new Set(['frontend', 'backend', 'database', 'ai', 'config', 'external'])
                )
              }
              className="rounded-lg border border-border bg-background px-2 py-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
            >
              Show all
            </button>
          ) : null}
          <span className="hidden border-l border-border/80 pl-2 font-mono text-[11px] text-muted-foreground lg:inline">
            {repoName} · {visibleRawNodes.length}/{nodes.length}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search nodes ( / )"
              aria-label="Search diagram nodes"
              className="h-7 w-40 rounded-lg border border-border/80 bg-background/85 pl-7 pr-6 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary sm:w-48"
            />
            {searchQuery ? (
              <button
                type="button"
                aria-label="Clear node search"
                onClick={() => setSearchQuery('')}
                className="absolute right-1.5 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3 w-3" />
              </button>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => setDirection((d) => (d === 'TB' ? 'LR' : 'TB'))}
            aria-label="Toggle layout direction"
            title="Toggle Horizontal / Vertical layout"
            className="inline-flex h-7 items-center gap-1 rounded-lg border border-border/80 bg-background/85 px-2 text-xs font-medium text-foreground transition hover:bg-secondary"
          >
            <ArrowLeftRight className="h-3.5 w-3.5 text-muted-foreground" />
            {direction}
          </button>

          <button
            type="button"
            onClick={() => setShowMiniMap((v) => !v)}
            aria-label="Toggle MiniMap"
            aria-pressed={showMiniMap}
            title="Toggle MiniMap"
            className={[
              'hidden h-7 items-center gap-1 rounded-lg border px-2 text-xs font-medium transition sm:inline-flex',
              showMiniMap
                ? 'border-primary/50 bg-primary/10 text-primary'
                : 'border-border/80 bg-background/85 text-muted-foreground hover:bg-secondary hover:text-foreground',
            ].join(' ')}
          >
            <MapIcon className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Full-Bleed Atmospheric Architectural Canvas */}
      <div
        className="relative min-h-0 flex-1 overflow-hidden"
        ref={exportContainerRef}
      >
        <div className="absolute inset-x-0 top-0 bottom-12">
          <ReactFlow
            nodes={flowNodes}
            edges={flowEdges}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onNodeClick={(_event, rfNode) => {
              if (rfNode.type !== 'architectureNode') return;
              const arch = (rfNode.data as FlowArchNodeData | undefined)?.node;
              if (arch) onSelectNode(arch);
            }}
            onNodeMouseEnter={(_event, rfNode) => {
              if (rfNode.type === 'architectureNode') {
                setHoveredNodeId(rfNode.id);
              }
            }}
            onNodeMouseLeave={(_event, rfNode) => {
              if (rfNode.type === 'architectureNode') {
                setHoveredNodeId((prev) => (prev === rfNode.id ? null : prev));
              }
            }}
            className="h-full w-full"
            style={{ width: '100%', height: '100%', backgroundColor: 'transparent' }}
            fitView
            fitViewOptions={{ padding: 0.16, maxZoom: 1.0 }}
            zoomOnScroll
            zoomOnPinch
            zoomOnDoubleClick
            panOnDrag
            minZoom={0.2}
            maxZoom={2.5}
            proOptions={{ hideAttribution: true }}
          >
            <Background
              variant={BackgroundVariant.Dots}
              bgColor="transparent"
              color={isDark ? '#27272a' : '#cbd5e1'}
              gap={22}
              size={1.25}
            />
            <ZoomControls />
            {showMiniMap ? (
              <MiniMap
                pannable
                zoomable
                maskColor={
                  isDark ? 'rgba(9, 9, 11, 0.78)' : 'rgba(248, 250, 252, 0.78)'
                }
                className="!bottom-4 !right-3 !hidden !rounded-xl !border !border-border/80 !bg-card/95 !shadow-md sm:!bottom-4 sm:!right-4 sm:!block"
                nodeColor={(rfNode) => {
                  if (rfNode.type !== 'architectureNode') return 'transparent';
                  const arch = (rfNode.data as FlowArchNodeData | undefined)
                    ?.node;
                  return arch
                    ? CATEGORY_META[arch.category]?.accent ?? '#6366f1'
                    : '#6366f1';
                }}
              />
            ) : null}
          </ReactFlow>
        </div>
      </div>
    </div>
  );
}

export function DiagramCanvas(props: DiagramCanvasProps) {
  return (
    <ReactFlowProvider>
      <DiagramCanvasInner {...props} />
    </ReactFlowProvider>
  );
}
