'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ChevronDown,
  FolderOpen,
  GitBranch,
  GitCompare,
  History,
  Loader2,
  Moon,
  Settings,
  Star,
  Sun,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SponsorSlot } from '@/components/SponsorSlot';
import {
  SHOWCASE_REPOS,
  type PreviewNodeSpec,
  type ShowcaseRepoItem,
} from '@/lib/showcase';
import type { GenerationStage } from '@/components/CommandBar';

const TONE_VARS: Record<
  PreviewNodeSpec['tone'],
  { accent: string; darkBg: string; lightBg: string }
> = {
  blue: {
    accent: '#3b82f6',
    darkBg: 'rgba(59, 130, 246, 0.14)',
    lightBg: 'rgba(59, 130, 246, 0.11)',
  },
  mint: {
    accent: '#10b981',
    darkBg: 'rgba(16, 185, 129, 0.14)',
    lightBg: 'rgba(16, 185, 129, 0.11)',
  },
  amber: {
    accent: '#f59e0b',
    darkBg: 'rgba(245, 158, 11, 0.14)',
    lightBg: 'rgba(245, 158, 11, 0.11)',
  },
  cyan: {
    accent: '#06b6d4',
    darkBg: 'rgba(6, 182, 212, 0.14)',
    lightBg: 'rgba(6, 182, 212, 0.11)',
  },
  indigo: {
    accent: '#6366f1',
    darkBg: 'rgba(99, 102, 241, 0.14)',
    lightBg: 'rgba(99, 102, 241, 0.11)',
  },
  rose: {
    accent: '#f43f5e',
    darkBg: 'rgba(244, 63, 94, 0.14)',
    lightBg: 'rgba(244, 63, 94, 0.11)',
  },
};

function ShowcaseMiniDiagram({
  showcase,
  isDark,
  onInspectShowcase,
}: {
  showcase: ShowcaseRepoItem;
  isDark: boolean;
  onInspectShowcase: (item: ShowcaseRepoItem) => void;
}) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const { actors, groups, nodes, edges } = showcase.preview;

  const allNodes = [...actors, ...nodes];
  const colPositions = [20, 232, 444];
  const rowPositions = [10, 134, 278, 416];
  const nodeW = 166;
  const nodeH = 54;
  const circleD = 66;
  const stageWidth = 630;

  const boxOf = (n: PreviewNodeSpec) => {
    const x =
      n.shape === 'circle'
        ? colPositions[n.col] + (nodeW - circleD) / 2
        : colPositions[n.col];
    const y = rowPositions[n.row];
    const w = n.shape === 'circle' ? circleD : nodeW;
    const h = n.shape === 'circle' ? circleD : nodeH;
    return { x, y, w, h, cx: x + w / 2, top: y, bottom: y + h };
  };

  const nodeMap = new Map(allNodes.map((n) => [n.id, n]));
  const hasRow3 = nodes.some((n) => n.row >= 3);
  const stageHeight = hasRow3 ? 492 : 374;

  const placedPills: Array<{ x: number; y: number; w: number }> = [];
  const edgeGeometries = edges
    .map((edge, idx) => {
      const fromNode = nodeMap.get(edge.from);
      const toNode = nodeMap.get(edge.to);
      if (!fromNode || !toNode) return null;
      const b1 = boxOf(fromNode);
      const b2 = boxOf(toNode);
      const active = hoveredId === edge.from || hoveredId === edge.to;

      let channelY: number;
      let startY: number;
      let endY: number;
      if (fromNode.row === toNode.row) {
        startY = b1.bottom;
        endY = b2.bottom + 5;
        channelY = Math.max(b1.bottom, b2.bottom) + 18;
      } else if (fromNode.row < toNode.row) {
        startY = b1.bottom;
        endY = b2.top - 5;
        channelY = rowPositions[toNode.row] - 38;
      } else {
        startY = b1.top;
        endY = b2.bottom + 5;
        channelY = rowPositions[fromNode.row] - 38;
      }

      const midX = (b1.cx + b2.cx) / 2;
      const pillW = Math.max(58, edge.label.length * 6.4 + 16);
      if (
        placedPills.some(
          (p) =>
            Math.abs(p.y - channelY) < 16 &&
            Math.abs(p.x - midX) < (p.w + pillW) / 2 + 10
        )
      ) {
        channelY += fromNode.row === toNode.row ? 18 : -17;
      }
      placedPills.push({ x: midX, y: channelY, w: pillW });

      const d =
        b1.cx === b2.cx && Math.abs(fromNode.row - toNode.row) === 1
          ? `M ${b1.cx} ${startY} L ${b2.cx} ${endY}`
          : `M ${b1.cx} ${startY} L ${b1.cx} ${channelY} L ${b2.cx} ${channelY} L ${b2.cx} ${endY}`;

      return { edge, idx, d, midX, channelY, pillW, active };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const arrowId = `gg-mini-arrow-${showcase.id}`;
  const arrowActiveId = `gg-mini-arrow-active-${showcase.id}`;

  return (
    <div className="relative flex w-full flex-col overflow-hidden rounded-[22px] p-4 gg-pocket">
      <div className="mb-2 flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          <span className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
            {showcase.repoName}
          </span>
        </div>
        <button
          type="button"
          onClick={() => onInspectShowcase(showcase)}
          className="gg-key inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2.5 text-[11px] font-semibold text-foreground hover:text-[var(--gg-accent)]"
        >
          Open in Studio
          <ArrowRight className="h-3 w-3" />
        </button>
      </div>

      <div className="relative w-full overflow-x-auto pb-1 lg:flex lg:min-h-[486px] lg:items-center">
        <div
          className="relative mx-auto"
          style={{ width: stageWidth, height: stageHeight }}
        >
          {/* SVG Connectors & Crisp Arrowheads (terminate cleanly at node borders) */}
          <svg
            width={stageWidth}
            height={stageHeight}
            className="pointer-events-none absolute inset-0 z-10"
          >
            <defs>
              <marker
                id={arrowId}
                viewBox="0 0 10 10"
                refX="7"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto-start-reverse"
              >
                <path
                  d="M 1 1.5 L 8.5 5 L 1 8.5 z"
                  fill={isDark ? 'rgba(148,163,184,0.68)' : 'rgba(15,28,56,0.48)'}
                />
              </marker>
              <marker
                id={arrowActiveId}
                viewBox="0 0 10 10"
                refX="7"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="var(--gg-accent)" />
              </marker>
            </defs>
            {edgeGeometries.map(({ edge, idx, d, active }) => (
              <path
                key={`path-${edge.from}-${edge.to}-${idx}`}
                d={d}
                fill="none"
                stroke={
                  active
                    ? 'var(--gg-accent)'
                    : isDark
                      ? 'rgba(148,163,184,0.38)'
                      : 'rgba(15,28,56,0.3)'
                }
                strokeWidth={active ? 1.85 : 1.35}
                strokeLinecap="round"
                strokeLinejoin="round"
                markerEnd={`url(#${active ? arrowActiveId : arrowId})`}
                className="transition-colors duration-150"
              />
            ))}
          </svg>

          {/* SVG Edge Labels (above pockets & nodes in open channels) */}
          <svg
            width={stageWidth}
            height={stageHeight}
            className="pointer-events-none absolute inset-0 z-30"
          >
            {edgeGeometries.map(({ edge, idx, midX, channelY, pillW, active }) => (
              <g key={`label-${edge.from}-${edge.to}-${idx}`}>
                <rect
                  x={midX - pillW / 2}
                  y={channelY - 8}
                  width={pillW}
                  height={16}
                  rx={5}
                  fill={isDark ? '#0e131e' : '#eaf0f8'}
                  stroke={
                    active
                      ? 'rgba(59,130,246,0.45)'
                      : isDark
                        ? 'rgba(255,255,255,0.08)'
                        : 'rgba(15,28,56,0.08)'
                  }
                  strokeWidth={0.75}
                />
                <text
                  x={midX}
                  y={channelY + 3}
                  textAnchor="middle"
                  fill={
                    active
                      ? isDark
                        ? '#93c5fd'
                        : '#1d4ed8'
                      : isDark
                        ? '#94a3b8'
                        : '#52627a'
                  }
                  fontSize={9}
                  fontFamily="var(--font-mono)"
                >
                  {edge.label}
                </text>
              </g>
            ))}
          </svg>

          {/* Tinted Subgraph Pockets */}
          {groups.map((group) => {
            const members = nodes.filter((n) => group.nodeIds.includes(n.id));
            if (members.length === 0) return null;
            const minX = Math.min(...members.map((m) => colPositions[m.col])) - 10;
            const maxX =
              Math.max(...members.map((m) => colPositions[m.col] + nodeW)) + 10;
            const minY = Math.min(...members.map((m) => rowPositions[m.row])) - 24;
            const maxY =
              Math.max(...members.map((m) => rowPositions[m.row] + nodeH)) + 10;
            const tone = TONE_VARS[group.tone];

            return (
              <div
                key={group.id}
                style={{
                  left: minX,
                  top: minY,
                  width: maxX - minX,
                  height: maxY - minY,
                  backgroundColor: isDark ? tone.darkBg : tone.lightBg,
                }}
                className="pointer-events-none absolute rounded-2xl border border-border/80"
              >
                <span className="relative z-[15] mx-2 mt-1 inline-block rounded bg-[var(--gg-pocket)] px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                  {group.label}
                </span>
              </div>
            );
          })}

          {/* Circular Actors */}
          {actors.map((actor) => {
            const cx = colPositions[actor.col] + (nodeW - circleD) / 2;
            const cy = rowPositions[actor.row];
            const tone = TONE_VARS[actor.tone];
            const isHovered = hoveredId === actor.id;
            return (
              <button
                key={actor.id}
                type="button"
                onMouseEnter={() => setHoveredId(actor.id)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={() => onInspectShowcase(showcase)}
                style={{
                  left: cx,
                  top: cy,
                  width: circleD,
                  height: circleD,
                  borderColor: isHovered ? tone.accent : `${tone.accent}55`,
                }}
                className={[
                  'gg-key absolute z-20 flex flex-col items-center justify-center rounded-full border text-center transition-[border-color,box-shadow] duration-150 ease-out',
                  isHovered ? 'ring-2 ring-[var(--gg-accent)]/55' : '',
                ].join(' ')}
              >
                <span className="text-[11px] font-semibold leading-tight text-foreground">
                  {actor.title}
                </span>
              </button>
            );
          })}

          {/* Compact Raised Tiles */}
          {nodes.map((node) => {
            const x = colPositions[node.col];
            const y = rowPositions[node.row];
            const tone = TONE_VARS[node.tone];
            const isHovered = hoveredId === node.id;

            return (
              <button
                key={node.id}
                type="button"
                onMouseEnter={() => setHoveredId(node.id)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={() => onInspectShowcase(showcase)}
                style={{
                  left: x,
                  top: y,
                  width: nodeW,
                  height: nodeH,
                  borderLeftWidth: 3,
                  borderLeftColor: tone.accent,
                }}
                className={[
                  'gg-key absolute z-20 flex flex-col justify-center rounded-xl px-3 text-left transition-[border-color,box-shadow] duration-150 ease-out',
                  isHovered ? 'ring-2 ring-[var(--gg-accent)]/60' : '',
                ].join(' ')}
              >
                <span className="truncate text-[12px] font-semibold tracking-tight text-foreground">
                  {node.title}
                </span>
                <span className="mt-0.5 truncate font-mono text-[9.5px] text-muted-foreground">
                  {node.file}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

interface HeroStageProps {
  repoUrl: string;
  onRepoUrlChange: (val: string) => void;
  mode: 'repo' | 'diff';
  onModeChange: (mode: 'repo' | 'diff') => void;
  baseBranch: string;
  onBaseBranchChange: (val: string) => void;
  headBranch: string;
  onHeadBranchChange: (val: string) => void;
  stage: GenerationStage;
  historyCount: number;
  isDark: boolean;
  onToggleTheme: (event?: React.MouseEvent<HTMLButtonElement>) => void;
  onGenerate: (overrideUrl?: string) => void;
  onLocalFolderSelected: (files: FileList) => void;
  onOpenStudioWithShowcase: (showcase: ShowcaseRepoItem) => void;
  onOpenWorkspace: () => void;
  onOpenSettings: () => void;
}

export function HeroStage({
  repoUrl,
  onRepoUrlChange,
  mode,
  onModeChange,
  baseBranch,
  onBaseBranchChange,
  headBranch,
  onHeadBranchChange,
  stage,
  historyCount,
  isDark,
  onToggleTheme,
  onGenerate,
  onLocalFolderSelected,
  onOpenStudioWithShowcase,
  onOpenWorkspace,
  onOpenSettings,
}: HeroStageProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isAutoCycling, setIsAutoCycling] = useState(false);
  const [isHoveredPreview, setIsHoveredPreview] = useState(false);
  const chipHoverTimerRef = useRef<number | null>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const filesInputRef = useRef<HTMLInputElement>(null);
  const isBusy = stage !== null;

  useEffect(() => {
    return () => {
      if (chipHoverTimerRef.current !== null) {
        window.clearTimeout(chipHoverTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isAutoCycling || isHoveredPreview) return;
    const timer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      setActiveIndex((prev) => (prev + 1) % SHOWCASE_REPOS.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [isAutoCycling, isHoveredPreview]);

  const activeShowcase = SHOWCASE_REPOS[activeIndex] ?? SHOWCASE_REPOS[0];

  return (
    <div className="min-h-dvh flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-primary-foreground"
      >
        Skip to content
      </a>
      {/* Top Minimal Navbar over Grainy Mineral Table */}
      <header className="mx-auto flex h-[72px] w-full max-w-[1440px] items-center justify-between px-4 sm:px-7">
        <div className="flex items-center gap-6 sm:gap-9">
          <div className="flex items-center gap-2.5">
            <div className="gg-key-primary flex h-7 w-7 items-center justify-center rounded-lg">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-3.5 w-3.5"
                aria-hidden="true"
              >
                <circle cx="6" cy="6" r="2.5" />
                <circle cx="18" cy="7" r="2.5" />
                <circle cx="12" cy="18" r="2.5" />
                <path d="M8.2 7.2 15.5 7.1" />
                <path d="M7.4 8.1 10.8 15.7" />
                <path d="M16.7 9.2 13.3 15.8" />
              </svg>
            </div>
            <span className="text-[17px] font-[650] tracking-tight text-foreground">
              GitGraph
            </span>
          </div>

          <nav className="hidden items-center gap-6 text-[14px] font-medium text-muted-foreground sm:flex">
            <button
              type="button"
              onClick={onOpenWorkspace}
              className="transition hover:text-foreground"
            >
              Studio Canvas
            </button>
            <button
              type="button"
              onClick={() => onModeChange(mode === 'diff' ? 'repo' : 'diff')}
              className="transition hover:text-foreground"
            >
              Branch Diff
            </button>
            <button
              type="button"
              onClick={onOpenWorkspace}
              className="transition hover:text-foreground"
            >
              History ({historyCount})
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="transition hover:text-foreground"
            >
              AI Keys
            </button>
          </nav>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={onOpenWorkspace}
            aria-label={`Open cached history (${historyCount})`}
            className="gg-key inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-foreground sm:hidden"
          >
            <History className="h-3.5 w-3.5 text-muted-foreground" />
            <span>{historyCount}</span>
          </button>

          <a
            href="https://github.com/shauryamj07/gitgraph"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Star GitGraph on GitHub"
            className="gg-key inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-foreground transition hover:text-[var(--gg-accent)] sm:px-3"
          >
            <Star className="h-3.5 w-3.5 text-amber-500" />
            <span className="hidden sm:inline">Star</span>
          </a>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open API Settings"
            className="gg-key inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-foreground sm:px-3"
          >
            <Settings className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="hidden sm:inline">API Settings</span>
          </button>

          {/* Tactile 58x30 Hardware Theme Pill Switch */}
          <button
            type="button"
            role="switch"
            aria-checked={isDark}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            onClick={(e) => onToggleTheme(e)}
            className="gg-well relative inline-flex h-[30px] w-[58px] items-center rounded-full p-1 transition"
          >
            <span
              className={[
                'gg-key inline-flex h-[22px] w-[22px] items-center justify-center rounded-full transition-transform duration-150',
                isDark ? 'translate-x-[28px]' : 'translate-x-0',
              ].join(' ')}
            >
              {isDark ? (
                <Moon className="h-3 w-3 text-blue-400" />
              ) : (
                <Sun className="h-3 w-3 text-amber-500" />
              )}
            </span>
          </button>
        </div>
      </header>

      {/* Main Tactile Hero Slab */}
      <main
        id="main-content"
        className="mx-auto w-full max-w-[1440px] flex-1 px-4 pb-8 pt-1 sm:px-7"
      >
        <section className="gg-slab grid grid-cols-1 gap-8 rounded-[28px] p-6 sm:p-10 lg:grid-cols-[1.02fr_1.08fr] lg:items-center lg:gap-10">
          {/* Left Hero Column */}
          <div className="flex min-w-0 flex-col gap-5">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-border bg-background/60 px-3 py-1 font-mono text-[11px] font-medium text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              100% Free · Local OmniRoute, Gemini, Groq & Offline AST
            </div>

            <div>
              <h1
                className="text-4xl font-[660] leading-[0.98] tracking-[-0.035em] text-foreground sm:text-5xl xl:text-[62px]"
                style={{ fontVariationSettings: '"wdth" 108' }}
              >
                Codebase to{' '}
                <span className="text-[var(--gg-accent)]">architecture.</span>
              </h1>
              <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-muted-foreground sm:text-[16px]">
                Map any public GitHub repository, private local folder, or branch
                diff into an interactive system blueprint with Shiki code inspection
                and guided tours.
              </p>
            </div>

            {/* Tactile Recessed Omnibox Well */}
            <div className="flex flex-col gap-2.5">
              <div className="gg-well flex h-[54px] items-center gap-1.5 rounded-2xl py-1.5 pl-3 pr-1.5 focus-within:ring-2 focus-within:ring-[var(--gg-accent)]/60 sm:h-[60px] sm:gap-2 sm:py-2 sm:pl-4 sm:pr-2">
                <GitBranch className="h-4 w-4 shrink-0 text-muted-foreground" />
                <input
                  value={repoUrl}
                  onChange={(e) => onRepoUrlChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !isBusy) onGenerate();
                  }}
                  placeholder="GitHub URL or owner/repo"
                  aria-label="GitHub repository URL"
                  className="h-full min-w-0 flex-1 bg-transparent font-mono text-[13px] text-foreground placeholder:text-muted-foreground/70 focus:outline-none sm:text-[14px]"
                />
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onGenerate()}
                  className="gg-key-primary inline-flex h-[40px] shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-[13px] font-semibold sm:h-[44px] sm:px-5 sm:text-[14px]"
                >
                  {isBusy ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span className="max-w-[96px] truncate sm:max-w-none">{stage}</span>
                    </>
                  ) : (
                    <>
                      Diagram
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </div>

              {mode === 'diff' ? (
                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-1 sm:flex sm:flex-wrap">
                  <span className="col-span-3 font-mono text-[11px] font-semibold text-[var(--gg-accent)] sm:col-span-1">
                    Compare:
                  </span>
                  <input
                    value={baseBranch}
                    onChange={(e) => onBaseBranchChange(e.target.value)}
                    placeholder="base (main)"
                    aria-label="Base branch or commit"
                    className="gg-well h-8 min-w-0 rounded-lg px-2.5 font-mono text-xs text-foreground focus:outline-none sm:w-32"
                  />
                  <span className="text-center text-xs text-muted-foreground">...</span>
                  <input
                    value={headBranch}
                    onChange={(e) => onHeadBranchChange(e.target.value)}
                    placeholder="head (dev)"
                    aria-label="Head branch or commit"
                    className="gg-well h-8 min-w-0 rounded-lg px-2.5 font-mono text-xs text-foreground focus:outline-none sm:w-32"
                  />
                </div>
              ) : null}

              {/* Quick Local Folder + Branch Diff Triggers */}
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <input
                  ref={folderInputRef}
                  type="file"
                  multiple
                  webkitdirectory=""
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      onLocalFolderSelected(e.target.files);
                      e.target.value = '';
                    }
                  }}
                />
                <input
                  ref={filesInputRef}
                  type="file"
                  multiple
                  aria-label="Select local source files"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      onLocalFolderSelected(e.target.files);
                      e.target.value = '';
                    }
                  }}
                />
                <div className="gg-key inline-flex h-8 items-center overflow-hidden rounded-lg">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => folderInputRef.current?.click()}
                    className="inline-flex h-full items-center px-3 text-xs font-semibold text-foreground"
                  >
                    <FolderOpen className="mr-1.5 h-3.5 w-3.5 text-[var(--gg-accent)]" />
                    Load Local Folder
                  </button>
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <button
                          type="button"
                          disabled={isBusy}
                          aria-label="Local upload options"
                          className="inline-flex h-full items-center border-l border-border px-1.5 text-muted-foreground hover:text-foreground"
                        />
                      }
                    >
                      <ChevronDown className="h-3.5 w-3.5" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="w-48">
                      <DropdownMenuItem
                        onClick={() => folderInputRef.current?.click()}
                        className="text-xs"
                      >
                        Choose Folder (recursive)
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => filesInputRef.current?.click()}
                        className="text-xs"
                      >
                        Select Files (multi-file)
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                <button
                  type="button"
                  aria-pressed={mode === 'diff'}
                  onClick={() => onModeChange(mode === 'diff' ? 'repo' : 'diff')}
                  className={[
                    'gg-key inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold',
                    mode === 'diff'
                      ? 'ring-2 ring-[var(--gg-accent)] text-[var(--gg-accent)]'
                      : 'text-foreground',
                  ].join(' ')}
                >
                  <GitCompare className="h-3.5 w-3.5" />
                  Branch Diff
                </button>
              </div>
            </div>

            {/* Cycling Showcase Repo Chips */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Try Example Architectures
                </span>
                <button
                  type="button"
                  onClick={() => onOpenStudioWithShowcase(activeShowcase)}
                  className="inline-flex min-h-6 shrink-0 items-center whitespace-nowrap font-mono text-[11px] font-semibold text-[var(--gg-accent)] hover:underline"
                >
                  Open {activeShowcase.chipLabel} →
                </button>
              </div>
              <div
                className="flex flex-wrap items-center gap-2"
                onMouseEnter={() => setIsHoveredPreview(true)}
                onMouseLeave={() => setIsHoveredPreview(false)}
              >
                {SHOWCASE_REPOS.map((item, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        if (chipHoverTimerRef.current !== null) {
                          window.clearTimeout(chipHoverTimerRef.current);
                        }
                        setActiveIndex(idx);
                        onOpenStudioWithShowcase(item);
                      }}
                      onMouseEnter={() => {
                        if (chipHoverTimerRef.current !== null) {
                          window.clearTimeout(chipHoverTimerRef.current);
                        }
                        chipHoverTimerRef.current = window.setTimeout(() => {
                          setActiveIndex(idx);
                        }, 90);
                      }}
                      onMouseLeave={() => {
                        if (chipHoverTimerRef.current !== null) {
                          window.clearTimeout(chipHoverTimerRef.current);
                          chipHoverTimerRef.current = null;
                        }
                      }}
                      className={[
                        'gg-key inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-[13px] font-semibold transition-[border-color,box-shadow] duration-150',
                        isActive
                          ? 'ring-2 ring-[var(--gg-accent)]/60 text-[var(--gg-accent)]'
                          : 'text-foreground',
                      ].join(' ')}
                    >
                      <span>{item.chipLabel}</span>
                      <span className="text-xs opacity-70">→</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Real Configurable Sponsorship Card */}
            <SponsorSlot />
          </div>

          {/* Right Architectural Preview Stage (static idle by default; click chips/dots or toggle Auto) */}
          <div
            className="flex flex-col gap-3"
            onMouseEnter={() => setIsHoveredPreview(true)}
            onMouseLeave={() => setIsHoveredPreview(false)}
          >
            <ShowcaseMiniDiagram
              showcase={activeShowcase}
              isDark={isDark}
              onInspectShowcase={onOpenStudioWithShowcase}
            />

            <div className="flex items-center justify-between gap-3 px-1">
              <p className="truncate text-xs text-muted-foreground">
                {activeShowcase.tagline}
              </p>
              <div className="flex shrink-0 items-center gap-0.5">
                <button
                  type="button"
                  aria-pressed={isAutoCycling}
                  onClick={() => setIsAutoCycling((v) => !v)}
                  className={[
                    'mr-1 inline-flex h-6 items-center rounded border px-2 font-mono text-[10px] font-medium transition-colors',
                    isAutoCycling
                      ? 'border-[var(--gg-accent)]/50 text-[var(--gg-accent)]'
                      : 'border-border text-muted-foreground hover:text-foreground',
                  ].join(' ')}
                >
                  {isAutoCycling ? 'Auto On' : 'Auto'}
                </button>
                {SHOWCASE_REPOS.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-label={`Preview ${item.chipLabel}`}
                    aria-pressed={idx === activeIndex}
                    onClick={() => setActiveIndex(idx)}
                    className="group inline-flex h-6 min-w-6 items-center justify-center rounded-full"
                  >
                    <span
                      className={[
                        'block h-2 rounded-full transition-all',
                        idx === activeIndex
                          ? 'w-5 bg-[var(--gg-accent)]'
                          : 'w-2 bg-muted-foreground/40 group-hover:bg-muted-foreground/70',
                      ].join(' ')}
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Clean Open-Source Footer on Mineral Table */}
      <footer className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 pb-6 pt-1 text-xs text-muted-foreground sm:px-7">
        <span>GitGraph · Open-source zero-cost architecture studio</span>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <button
            type="button"
            onClick={onOpenWorkspace}
            className="inline-flex min-h-6 items-center hover:text-foreground"
          >
            Studio Canvas
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex min-h-6 items-center hover:text-foreground"
          >
            Providers &amp; Keys
          </button>
          <a
            href="https://github.com/shauryamj07/gitgraph"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-6 items-center hover:text-foreground"
          >
            GitHub
          </a>
          <Link href="/privacy" className="inline-flex min-h-6 items-center hover:text-foreground">
            Privacy
          </Link>
          <Link href="/terms" className="inline-flex min-h-6 items-center hover:text-foreground">
            Terms
          </Link>
        </div>
      </footer>
    </div>
  );
}
