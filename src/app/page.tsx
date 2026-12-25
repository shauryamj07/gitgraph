'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { flushSync } from 'react-dom';
import { FolderUp } from 'lucide-react';
import { toast } from 'sonner';
import type { GenerationStage } from '@/components/CommandBar';
import { HeroStage } from '@/components/HeroStage';

const CommandBar = dynamic(
  () => import('@/components/CommandBar').then((m) => m.CommandBar),
  { ssr: false }
);
const DiagramCanvas = dynamic(
  () => import('@/components/DiagramCanvas').then((m) => m.DiagramCanvas),
  { ssr: false }
);
const MermaidSplitView = dynamic(
  () => import('@/components/MermaidSplitView').then((m) => m.MermaidSplitView),
  { ssr: false }
);
const CodeDrawer = dynamic(
  () => import('@/components/CodeDrawer').then((m) => m.CodeDrawer),
  { ssr: false }
);
const SettingsDialog = dynamic(
  () => import('@/components/SettingsDialog').then((m) => m.SettingsDialog),
  { ssr: false }
);
const VoiceTour = dynamic(
  () => import('@/components/VoiceTour').then((m) => m.VoiceTour),
  { ssr: false }
);
import {
  DEFAULT_PROVIDER_SETTINGS,
  deleteCachedDiagram,
  listCachedDiagrams,
  loadProviderSettings,
  sanitizeProviderOverrideForAi,
  saveCachedDiagram,
  saveProviderSettings,
} from '@/lib/cache';
import { extractDroppedFiles, ingestLocalFiles } from '@/lib/parser';
import { SAMPLE_DIAGRAM, SAMPLE_REPO_INGESTED } from '@/lib/sample-repo';
import {
  buildReadmeBadgeMarkdown,
  buildShareUrl,
  parseShareParams,
} from '@/lib/share';
import type { ShowcaseRepoItem } from '@/lib/showcase';
import {
  computeWaveFrame,
  THEME_WAVE_VARIANTS,
} from '@/lib/theme-waves';
import type {
  ArchitecturePreset,
  CachedDiagramRecord,
  DiagramNodeData,
  GeneratedDiagram,
  IngestedRepo,
  ProviderConfig,
} from '@/lib/types';

function downloadTextFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function HomePage() {
  const [mode, setMode] = useState<'repo' | 'diff'>('repo');
  const [repoUrl, setRepoUrl] = useState(SAMPLE_REPO_INGESTED.repoName);
  const [baseBranch, setBaseBranch] = useState('main');
  const [headBranch, setHeadBranch] = useState('dev');
  const [preset, setPreset] = useState<ArchitecturePreset>('system');
  const [customFocus, setCustomFocus] = useState('');

  const [providerSettings, setProviderSettings] = useState<ProviderConfig>(
    DEFAULT_PROVIDER_SETTINGS
  );
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Pre-loaded immediately with real 10-node architecture of gitdiagram-pro
  const [ingestedRepo, setIngestedRepo] = useState<IngestedRepo>(
    SAMPLE_REPO_INGESTED
  );
  const [diagram, setDiagram] = useState<GeneratedDiagram>(SAMPLE_DIAGRAM);
  const [mermaidCode, setMermaidCode] = useState(SAMPLE_DIAGRAM.mermaidCode);
  const [activeTab, setActiveTab] = useState<'canvas' | 'mermaid'>('canvas');
  const [stage, setStage] = useState<GenerationStage>(null);

  const [selectedNode, setSelectedNode] = useState<DiagramNodeData | null>(
    null
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeTourNodeId, setActiveTourNodeId] = useState<string | null>(null);
  const [view, setView] = useState<'home' | 'workspace'>('home');
  const [isDark, setIsDark] = useState(false);
  const [isDraggingFolder, setIsDraggingFolder] = useState(false);
  const [history, setHistory] = useState<CachedDiagramRecord[]>([]);

  const canvasExportRef = useRef<HTMLDivElement | null>(null);
  const mermaidSvgRef = useRef<HTMLDivElement | null>(null);
  const waveOverlayRef = useRef<HTMLDivElement | null>(null);
  const waveOuterPathRef = useRef<SVGPathElement | null>(null);
  const waveCorePathRef = useRef<SVGPathElement | null>(null);
  const waveStyleRef = useRef<HTMLStyleElement | null>(null);
  const waveRafRef = useRef<number | null>(null);
  const waveVariantIndexRef = useRef(0);
  const transitionIdRef = useRef(0);
  const autoLoadedShareRef = useRef(false);

  useEffect(() => {
    setProviderSettings(loadProviderSettings());
    void listCachedDiagrams().then(setHistory);
    const savedTheme = window.localStorage.getItem('gitgraph:theme');
    if (savedTheme === 'dark') {
      document.documentElement.classList.add('dark');
      setIsDark(true);
    } else {
      document.documentElement.classList.remove('dark');
      setIsDark(false);
    }
  }, []);

  const toggleTheme = (event?: React.MouseEvent<HTMLButtonElement>) => {
    const nextDark = !isDark;

    const applyTheme = () => {
      document.documentElement.classList.toggle('dark', nextDark);
      window.localStorage.setItem('gitgraph:theme', nextDark ? 'dark' : 'light');
      setIsDark(nextDark);
    };

    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => {
        ready: Promise<void>;
        finished: Promise<void>;
      };
    };

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!doc.startViewTransition || prefersReducedMotion) {
      applyTheme();
      return;
    }

    const rect = event?.currentTarget?.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const x = rect ? rect.left + rect.width / 2 : vw - 48;
    const y = rect ? rect.top + rect.height / 2 : 36;
    const maxRadius = Math.hypot(Math.max(x, vw - x), Math.max(y, vh - y));
    const variant =
      THEME_WAVE_VARIANTS[waveVariantIndexRef.current % THEME_WAVE_VARIANTS.length];
    waveVariantIndexRef.current += 1;

    const myTransitionId = ++transitionIdRef.current;
    if (waveRafRef.current !== null) {
      window.cancelAnimationFrame(waveRafRef.current);
      waveRafRef.current = null;
    }

    const getOrCreateWaveStyle = () => {
      if (waveStyleRef.current && waveStyleRef.current.isConnected) {
        return waveStyleRef.current;
      }
      const styleEl = document.createElement('style');
      styleEl.id = 'gg-vt-wave-style';
      document.head.appendChild(styleEl);
      waveStyleRef.current = styleEl;
      return styleEl;
    };

    const overlayEl = waveOverlayRef.current as (HTMLDivElement & {
      showPopover?: () => void;
      hidePopover?: () => void;
    }) | null;
    const hideOverlay = () => {
      if (overlayEl) {
        try {
          overlayEl.hidePopover?.();
        } catch {
          // ignore if not currently shown in top layer
        }
        overlayEl.style.display = 'none';
      }
    };

    const cleanup = () => {
      if (myTransitionId !== transitionIdRef.current) return;
      if (waveRafRef.current !== null) {
        window.cancelAnimationFrame(waveRafRef.current);
        waveRafRef.current = null;
      }
      waveStyleRef.current?.remove();
      waveStyleRef.current = null;
      hideOverlay();
    };

    const applyFrame = (progress: number) => {
      const frame = computeWaveFrame({
        cx: x,
        cy: y,
        viewportWidth: vw,
        viewportHeight: vh,
        maxRadius,
        progress,
        nextDark,
        variant,
      });
      styleEl.textContent = frame.clipCss;
      if (waveOuterPathRef.current && waveCorePathRef.current) {
        const strokeUrl = `url(#${frame.gradientId})`;
        waveOuterPathRef.current.setAttribute('d', frame.svgPath);
        waveOuterPathRef.current.setAttribute('stroke', strokeUrl);
        waveOuterPathRef.current.setAttribute('stroke-width', String(frame.outerStrokeWidth));
        waveOuterPathRef.current.setAttribute(
          'stroke-opacity',
          (frame.strokeOpacity * 0.42).toFixed(3)
        );
        waveCorePathRef.current.setAttribute('d', frame.svgPath);
        waveCorePathRef.current.setAttribute('stroke', strokeUrl);
        waveCorePathRef.current.setAttribute('stroke-width', String(frame.coreStrokeWidth));
        waveCorePathRef.current.setAttribute(
          'stroke-opacity',
          frame.strokeOpacity.toFixed(3)
        );
      }
    };

    // Seed frame 0 before snapshots render so neither old nor new flashes unclipped
    const styleEl = getOrCreateWaveStyle();
    hideOverlay();
    applyFrame(0);

    const transition = doc.startViewTransition(() => {
      flushSync(applyTheme);
    });

    void transition.ready
      .then(() => {
        if (myTransitionId !== transitionIdRef.current) return;
        const duration = 1650;
        const startedAt = performance.now();

        if (overlayEl) {
          overlayEl.style.display = 'block';
          try {
            overlayEl.showPopover?.();
          } catch {
            // fallback to fixed high z-index if popover unsupported
          }
        }

        const tick = (now: number) => {
          if (myTransitionId !== transitionIdRef.current) return;
          const progress = Math.min(1, (now - startedAt) / duration);
          applyFrame(progress);
          if (progress < 1) {
            waveRafRef.current = window.requestAnimationFrame(tick);
          } else {
            waveRafRef.current = null;
          }
        };

        waveRafRef.current = window.requestAnimationFrame(tick);
      })
      .catch(cleanup);

    void transition.finished.finally(cleanup).catch(cleanup);
  };

  const refreshHistory = useCallback(async () => {
    const items = await listCachedDiagrams();
    setHistory(items);
  }, []);

  const persistDiagram = useCallback(
    async (
      ingested: IngestedRepo,
      generated: GeneratedDiagram,
      usedPreset: ArchitecturePreset
    ) => {
      const record: CachedDiagramRecord = {
        id: `${ingested.repoName}:${ingested.mode}:${ingested.baseRef ?? ''}:${ingested.headRef ?? ''}:${usedPreset}`,
        repoName: ingested.repoName,
        mode: ingested.mode,
        preset: usedPreset,
        baseRef: ingested.baseRef,
        headRef: ingested.headRef,
        createdAt: Date.now(),
        ingested,
        diagram: generated,
      };
      await saveCachedDiagram(record);
      await refreshHistory();
    },
    [refreshHistory]
  );

  const generateFromIngested = useCallback(
    async (
      ingested: IngestedRepo,
      usedPreset: ArchitecturePreset,
      focusText: string
    ) => {
      setStage('Ranking Files');
      await new Promise((r) => window.setTimeout(r, 60));
      setStage('Mapping Architecture');

      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          repoName: ingested.repoName,
          mode: ingested.mode,
          packedContext: ingested.packedContext,
          fileMap: ingested.fileMap,
          diffStatuses: ingested.diffStatuses,
          preset: usedPreset,
          customFocus: focusText,
          providerOverride: sanitizeProviderOverrideForAi(providerSettings),
        }),
      });

      const data = (await res.json()) as GeneratedDiagram & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate architecture map.');
      }

      setStage('Rendering Canvas');
      setIngestedRepo(ingested);
      setDiagram(data);
      setMermaidCode(data.mermaidCode);
      setSelectedNode(null);
      setDrawerOpen(false);
      setView('workspace');
      if (ingested.mode !== 'local') {
        const nextShareUrl = buildShareUrl('', {
          repo: ingested.repoName,
          mode: ingested.mode === 'diff' ? 'diff' : 'repo',
          base: ingested.baseRef,
          head: ingested.headRef,
          preset: usedPreset,
        });
        window.history.replaceState(null, '', nextShareUrl);
      }
      await persistDiagram(ingested, data, usedPreset);
      toast.success(
        `Mapped ${ingested.repoName} (${data.providerUsed ?? providerSettings.provider})`
      );
    },
    [persistDiagram, providerSettings]
  );

  const runGenerateWithParams = useCallback(
    async (opts?: {
      overrideRepoUrl?: string;
      overrideMode?: 'repo' | 'diff';
      overrideBase?: string;
      overrideHead?: string;
      overridePreset?: ArchitecturePreset;
      overrideSettings?: ProviderConfig;
    }) => {
      const effectiveMode = opts?.overrideMode ?? mode;
      const effectiveBase = opts?.overrideBase ?? baseBranch;
      const effectiveHead = opts?.overrideHead ?? headBranch;
      const effectivePreset = opts?.overridePreset ?? preset;
      const effectiveSettings = opts?.overrideSettings ?? providerSettings;
      const trimmedUrl = (opts?.overrideRepoUrl ?? repoUrl).trim();

      if (effectiveMode === 'diff' && !trimmedUrl) {
        toast.error('Enter a GitHub repository URL to compare branches.');
        return;
      }
      if (!trimmedUrl && ingestedRepo.mode !== 'local') {
        toast.error('Enter a GitHub repository URL or load a local folder.');
        return;
      }

      try {
        let targetIngested: IngestedRepo;
        const isSampleAlias =
          trimmedUrl.toLowerCase() === SAMPLE_REPO_INGESTED.repoName.toLowerCase();

        if (ingestedRepo.mode === 'local' && !trimmedUrl) {
          targetIngested = ingestedRepo;
        } else if (isSampleAlias) {
          if (effectiveMode === 'diff') {
            toast.error(
              'Enter a real public GitHub repository (e.g. facebook/react) to compare branches.'
            );
            return;
          }
          targetIngested = SAMPLE_REPO_INGESTED;
        } else {
          setStage('Fetching Tree');
          const endpoint = effectiveMode === 'diff' ? '/api/diff' : '/api/github';
          const payload =
            effectiveMode === 'diff'
              ? {
                  url: trimmedUrl,
                  base: effectiveBase,
                  head: effectiveHead,
                  githubToken: effectiveSettings.githubToken,
                }
              : {
                  url: trimmedUrl,
                  githubToken: effectiveSettings.githubToken,
                };

          const ingestRes = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          const ingestData = (await ingestRes.json()) as IngestedRepo & {
            error?: string;
          };
          if (!ingestRes.ok) {
            throw new Error(
              ingestData.error || 'Failed to ingest repository from GitHub.'
            );
          }
          targetIngested = ingestData;
        }

        const finalPreset = effectiveMode === 'diff' ? 'branch-diff' : effectivePreset;
        await generateFromIngested(targetIngested, finalPreset, customFocus);
      } catch (err) {
        toast.error(
          err instanceof Error ? err.message : 'Diagram generation failed.'
        );
      } finally {
        setStage(null);
      }
    },
    [
      baseBranch,
      customFocus,
      generateFromIngested,
      headBranch,
      ingestedRepo,
      mode,
      preset,
      providerSettings,
      repoUrl,
    ]
  );

  const handleGenerate = async (overrideRepoUrl?: string) => {
    await runGenerateWithParams(
      overrideRepoUrl !== undefined ? { overrideRepoUrl } : undefined
    );
  };

  useEffect(() => {
    if (autoLoadedShareRef.current) return;
    autoLoadedShareRef.current = true;
    const share = parseShareParams(window.location.search);
    if (!share) return;

    const loadedSettings = loadProviderSettings();
    setMode(share.mode);
    setRepoUrl(share.repo);
    if (share.base) setBaseBranch(share.base);
    if (share.head) setHeadBranch(share.head);
    if (share.preset) setPreset(share.preset);

    void runGenerateWithParams({
      overrideRepoUrl: share.repo,
      overrideMode: share.mode,
      overrideBase: share.base,
      overrideHead: share.head,
      overridePreset: share.preset,
      overrideSettings: loadedSettings,
    });
  }, [runGenerateWithParams]);

  const handleLocalFiles = async (
    files: FileList | File[],
    folderNameOverride?: string
  ) => {
    try {
      setStage('Ranking Files');
      const localIngested = await ingestLocalFiles(files, folderNameOverride);
      if (localIngested.stats.packedFiles === 0) {
        toast.error('No readable source files found in that folder.');
        setStage(null);
        return;
      }
      setRepoUrl('');
      setMode('repo');
      await generateFromIngested(localIngested, preset, customFocus);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Local folder ingestion failed.'
      );
    } finally {
      setStage(null);
    }
  };

  const handleOpenShowcase = useCallback((showcase: ShowcaseRepoItem) => {
    setMode('repo');
    setRepoUrl(showcase.repoName);
    setIngestedRepo(showcase.ingested);
    setDiagram(showcase.diagram);
    setMermaidCode(showcase.diagram.mermaidCode);
    setSelectedNode(null);
    setDrawerOpen(false);
    setView('workspace');
    toast.success(`Loaded ${showcase.repoName} blueprint`);
  }, []);

  const handleSelectNode = useCallback((node: DiagramNodeData) => {
    setSelectedNode(node);
    setDrawerOpen(true);
  }, []);

  const handleExportPng = async () => {
    const target =
      activeTab === 'canvas' ? canvasExportRef.current : mermaidSvgRef.current;
    if (!target) return;
    try {
      const { toBlob } = await import('html-to-image');
      const blob = await toBlob(target, {
        backgroundColor: isDark ? '#111620' : '#f5f8fc',
        pixelRatio: 2,
        skipFonts: true,
      });
      if (!blob) throw new Error('Empty PNG output');
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.download = `${ingestedRepo.repoName.replace(/\//g, '-')}.png`;
      anchor.href = url;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success('Downloaded PNG diagram.');
    } catch {
      toast.error('Could not export PNG from the current view.');
    }
  };

  const handleExportSvg = () => {
    const svgEl =
      mermaidSvgRef.current?.querySelector('svg') ||
      canvasExportRef.current?.querySelector('svg');
    if (!svgEl) {
      toast.info('Switch to Mermaid SVG tab to download a vector SVG.');
      return;
    }
    const serialized = new XMLSerializer().serializeToString(svgEl);
    downloadTextFile(
      `${ingestedRepo.repoName.replace(/\//g, '-')}.svg`,
      serialized,
      'image/svg+xml'
    );
    toast.success('Downloaded SVG diagram.');
  };

  const handleCopyMermaid = async () => {
    if (!mermaidCode) return;
    await navigator.clipboard.writeText(mermaidCode);
    toast.success('Copied Mermaid .mmd code.');
  };

  const handleDownloadMermaid = () => {
    if (!mermaidCode) return;
    downloadTextFile(
      `${ingestedRepo.repoName.replace(/\//g, '-')}.mmd`,
      mermaidCode,
      'text/plain;charset=utf-8'
    );
  };

  const getShareOrigin = () =>
    (process.env.NEXT_PUBLIC_SITE_URL ?? '').trim() || window.location.origin;

  const handleCopyShareLink = async () => {
    if (ingestedRepo.mode === 'local') {
      toast.info('Share links work with GitHub repositories and branch diffs.');
      return;
    }
    const shareUrl = buildShareUrl(getShareOrigin(), {
      repo: ingestedRepo.repoName,
      mode: ingestedRepo.mode === 'diff' ? 'diff' : 'repo',
      base: ingestedRepo.baseRef,
      head: ingestedRepo.headRef,
      preset,
    });
    await navigator.clipboard.writeText(shareUrl);
    toast.success('Copied shareable repository link.');
  };

  const handleCopyReadmeBadge = async () => {
    if (ingestedRepo.mode === 'local') {
      toast.info('README badges work with GitHub repositories.');
      return;
    }
    const markdown = buildReadmeBadgeMarkdown(getShareOrigin(), {
      repo: ingestedRepo.repoName,
      mode: ingestedRepo.mode === 'diff' ? 'diff' : 'repo',
      base: ingestedRepo.baseRef,
      head: ingestedRepo.headRef,
      preset,
    });
    await navigator.clipboard.writeText(markdown);
    toast.success('Copied GitGraph README badge Markdown.');
  };

  const activeProviderLabel =
    diagram.modelUsed === 'preloaded-snapshot'
      ? 'Preloaded Snapshot'
      : `${diagram.providerUsed ?? providerSettings.provider} · ${diagram.modelUsed ?? 'auto'}`;

  return (
    <div
      className="gg-table-bg relative flex min-h-dvh flex-col overflow-x-hidden"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingFolder(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsDraggingFolder(false);
        }
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDraggingFolder(false);
        void extractDroppedFiles(e.dataTransfer).then(
          ({ files, folderNameOverride }) => {
            if (files.length > 0) {
              void handleLocalFiles(files, folderNameOverride);
            } else {
              toast.error('No readable files found in that drop target.');
            }
          }
        );
      }}
    >
      {isDraggingFolder ? (
        <div className="fixed inset-4 z-50 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[var(--gg-accent)] bg-background/95 text-center backdrop-blur-sm">
          <FolderUp className="h-9 w-9 text-[var(--gg-accent)]" />
          <p className="mt-3 text-sm font-semibold">
            Drop folder to analyze locally in browser
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Noise & binary files are stripped before ranking.
          </p>
        </div>
      ) : null}

      {view === 'home' ? (
        <HeroStage
          repoUrl={repoUrl}
          onRepoUrlChange={setRepoUrl}
          mode={mode}
          onModeChange={setMode}
          baseBranch={baseBranch}
          onBaseBranchChange={setBaseBranch}
          headBranch={headBranch}
          onHeadBranchChange={setHeadBranch}
          stage={stage}
          historyCount={history.length}
          isDark={isDark}
          onToggleTheme={toggleTheme}
          onGenerate={(url) => void handleGenerate(url)}
          onLocalFolderSelected={(files) => void handleLocalFiles(files)}
          onOpenStudioWithShowcase={handleOpenShowcase}
          onOpenWorkspace={() => setView('workspace')}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      ) : (
        <div className="flex h-dvh min-h-0 flex-1 flex-col overflow-hidden">
          <CommandBar
            mode={mode}
            onModeChange={setMode}
            repoUrl={repoUrl}
            onRepoUrlChange={setRepoUrl}
            baseBranch={baseBranch}
            onBaseBranchChange={setBaseBranch}
            headBranch={headBranch}
            onHeadBranchChange={setHeadBranch}
            preset={preset}
            onPresetChange={setPreset}
            customFocus={customFocus}
            onCustomFocusChange={setCustomFocus}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            activeProviderLabel={activeProviderLabel}
            stage={stage}
            history={history}
            repoSummary={diagram.repoSummary}
            isDark={isDark}
            onToggleTheme={toggleTheme}
            onGoHome={() => {
              window.history.replaceState(null, '', '/');
              setView('home');
            }}
            onLocalFolderSelected={(files) => void handleLocalFiles(files)}
            onLoadSample={() => {
              setMode('repo');
              setRepoUrl(SAMPLE_REPO_INGESTED.repoName);
              setIngestedRepo(SAMPLE_REPO_INGESTED);
              setDiagram(SAMPLE_DIAGRAM);
              setMermaidCode(SAMPLE_DIAGRAM.mermaidCode);
              setSelectedNode(null);
              setDrawerOpen(false);
              toast.success('Loaded instant sample workspace (gitgraph/workspace)');
            }}
            onQuickSelectRepo={(sampleRepo) => {
              setMode('repo');
              setRepoUrl(sampleRepo);
              void handleGenerate(sampleRepo);
            }}
            onGenerate={() => void handleGenerate()}
            onOpenSettings={() => setSettingsOpen(true)}
            onSelectHistory={(record) => {
              setIngestedRepo(record.ingested);
              setDiagram(record.diagram);
              setMermaidCode(record.diagram.mermaidCode);
              setRepoUrl(record.mode === 'local' ? '' : record.repoName);
              setMode(record.mode === 'diff' ? 'diff' : 'repo');
              setView('workspace');
              toast.success(`Restored ${record.repoName} from cache`);
            }}
            onDeleteHistory={(id) => {
              void deleteCachedDiagram(id).then(refreshHistory);
            }}
            onExportPng={() => void handleExportPng()}
            onExportSvg={handleExportSvg}
            onCopyMermaid={() => void handleCopyMermaid()}
            onDownloadMermaid={handleDownloadMermaid}
            onCopyShareLink={() => void handleCopyShareLink()}
            onCopyReadmeBadge={() => void handleCopyReadmeBadge()}
          />

          <main className="relative flex min-h-0 flex-1 flex-col overflow-hidden p-2 sm:p-3">
            <div className="gg-slab relative flex min-h-0 w-full flex-1 flex-col overflow-hidden rounded-[24px]">
              {activeTab === 'canvas' ? (
                <div className="relative flex min-h-0 w-full flex-1 flex-col overflow-hidden">
                  <DiagramCanvas
                    nodes={diagram.nodes}
                    edges={diagram.edges}
                    selectedNodeId={selectedNode?.id ?? null}
                    activeTourNodeId={activeTourNodeId}
                    repoName={ingestedRepo.repoName}
                    isDark={isDark}
                    onSelectNode={handleSelectNode}
                    exportContainerRef={canvasExportRef}
                  />
                  <VoiceTour
                    steps={diagram.tourSteps}
                    onActiveNodeChange={setActiveTourNodeId}
                  />
                </div>
              ) : (
                <div className="flex min-h-0 w-full flex-1 flex-col overflow-hidden">
                  <MermaidSplitView
                    initialCode={diagram.mermaidCode}
                    code={mermaidCode}
                    onChangeCode={setMermaidCode}
                    providerSettings={providerSettings}
                    isDark={isDark}
                    svgRef={mermaidSvgRef}
                  />
                </div>
              )}
            </div>
          </main>
        </div>
      )}

      {drawerOpen || selectedNode ? (
        <CodeDrawer
          open={drawerOpen}
          onOpenChange={(nextOpen) => {
            setDrawerOpen(nextOpen);
            if (!nextOpen) setSelectedNode(null);
          }}
          node={selectedNode}
          allNodes={diagram.nodes}
          edges={diagram.edges}
          fileMap={ingestedRepo.fileMap}
          patchMap={ingestedRepo.patchMap}
          isDark={isDark}
          onSelectNeighbor={(neighbor) => {
            setSelectedNode(neighbor);
            setDrawerOpen(true);
          }}
        />
      ) : null}

      {settingsOpen ? (
        <SettingsDialog
          open={settingsOpen}
          onOpenChange={setSettingsOpen}
          settings={providerSettings}
          onSave={(next, persistKeysAcrossSessions) => {
            setProviderSettings(next);
            saveProviderSettings(next, persistKeysAcrossSessions);
            toast.success(
              persistKeysAcrossSessions
                ? 'Settings saved in this browser.'
                : 'Keys saved for this tab session only.'
            );
          }}
        />
      ) : null}

      {/* Ephemeral Top-Layer SVG chromatic wave ring active only during 1.65s transition */}
      <div
        ref={waveOverlayRef}
        popover="manual"
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[2147483647] m-0 h-screen w-screen overflow-visible border-0 bg-transparent p-0"
        style={{ display: 'none' }}
      >
        <svg className="h-full w-full overflow-visible">
          <defs>
            <linearGradient id="gg-wave-grad-symbiote" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#2563eb" />
              <stop offset="28%" stopColor="#06b6d4" />
              <stop offset="56%" stopColor="#6366f1" />
              <stop offset="82%" stopColor="#10b981" />
              <stop offset="100%" stopColor="#38bdf8" />
            </linearGradient>
            <linearGradient id="gg-wave-grad-tide" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#10b981" />
              <stop offset="30%" stopColor="#06b6d4" />
              <stop offset="62%" stopColor="#0ea5e9" />
              <stop offset="100%" stopColor="#6366f1" />
            </linearGradient>
            <linearGradient id="gg-wave-grad-vortex" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#3b82f6" />
              <stop offset="32%" stopColor="#8b5cf6" />
              <stop offset="65%" stopColor="#ec4899" />
              <stop offset="100%" stopColor="#06b6d4" />
            </linearGradient>
          </defs>
          <path
            ref={waveOuterPathRef}
            d=""
            fill="none"
            stroke="url(#gg-wave-grad-symbiote)"
            strokeWidth="0"
            strokeOpacity="0"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            ref={waveCorePathRef}
            d=""
            fill="none"
            stroke="url(#gg-wave-grad-symbiote)"
            strokeWidth="0"
            strokeOpacity="0"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  );
}
