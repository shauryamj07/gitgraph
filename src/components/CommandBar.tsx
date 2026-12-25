'use client';

import { useRef, useState } from 'react';
import {
  ChevronDown,
  Download,
  FolderOpen,
  GitBranch,
  GitCompare,
  History,
  Info,
  Loader2,
  Moon,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Star,
  Sun,
  Trash2,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { ArchitecturePreset, CachedDiagramRecord } from '@/lib/types';

export type GenerationStage =
  | null
  | 'Fetching Tree'
  | 'Ranking Files'
  | 'Mapping Architecture'
  | 'Rendering Canvas';

const PRESET_LABELS: Record<ArchitecturePreset, string> = {
  system: 'System Architecture',
  'data-flow': 'Data & API Flow',
  dependencies: 'File & Module Dependencies',
  'branch-diff': 'Branch Diff Architecture',
};

interface CommandBarProps {
  mode: 'repo' | 'diff';
  onModeChange: (mode: 'repo' | 'diff') => void;
  repoUrl: string;
  onRepoUrlChange: (value: string) => void;
  baseBranch: string;
  onBaseBranchChange: (value: string) => void;
  headBranch: string;
  onHeadBranchChange: (value: string) => void;
  preset: ArchitecturePreset;
  onPresetChange: (value: ArchitecturePreset) => void;
  customFocus: string;
  onCustomFocusChange: (value: string) => void;
  activeTab: 'canvas' | 'mermaid';
  onTabChange: (tab: 'canvas' | 'mermaid') => void;
  activeProviderLabel: string;
  stage: GenerationStage;
  history: CachedDiagramRecord[];
  repoSummary?: string;
  isDark: boolean;
  onToggleTheme: (event?: React.MouseEvent<HTMLButtonElement>) => void;
  onGoHome?: () => void;
  onLocalFolderSelected: (files: FileList) => void;
  onLoadSample: () => void;
  onQuickSelectRepo: (repo: string) => void;
  onGenerate: () => void;
  onOpenSettings: () => void;
  onSelectHistory: (record: CachedDiagramRecord) => void;
  onDeleteHistory: (id: string) => void;
  onExportPng: () => void;
  onExportSvg: () => void;
  onCopyMermaid: () => void;
  onDownloadMermaid: () => void;
  onCopyShareLink: () => void;
  onCopyReadmeBadge: () => void;
}

export function CommandBar({
  mode,
  onModeChange,
  repoUrl,
  onRepoUrlChange,
  baseBranch,
  onBaseBranchChange,
  headBranch,
  onHeadBranchChange,
  preset,
  onPresetChange,
  customFocus,
  onCustomFocusChange,
  activeTab,
  onTabChange,
  activeProviderLabel,
  stage,
  history,
  repoSummary,
  isDark,
  onToggleTheme,
  onGoHome,
  onLocalFolderSelected,
  onLoadSample,
  onQuickSelectRepo,
  onGenerate,
  onOpenSettings,
  onSelectHistory,
  onDeleteHistory,
  onExportPng,
  onExportSvg,
  onCopyMermaid,
  onDownloadMermaid,
  onCopyShareLink,
  onCopyReadmeBadge,
}: CommandBarProps) {
  const folderInputRef = useRef<HTMLInputElement>(null);
  const filesInputRef = useRef<HTMLInputElement>(null);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const isBusy = stage !== null;

  return (
    <header className="sticky top-0 z-30 border-b border-border/80 bg-[var(--gg-slab)] px-2.5 py-1.5 sm:px-4 sm:py-2">
      <div className="mx-auto flex max-w-[1920px] flex-wrap items-center justify-between gap-1.5 sm:gap-2">
        {/* Left: Custom Brand Mark + Raycast-style Unified Omnibox & Source Controls */}
        <div className="flex w-full min-w-0 flex-wrap items-center gap-2 2xl:w-auto 2xl:flex-1">
          <button
            type="button"
            onClick={onGoHome}
            title="Back to GitGraph Home"
            className="flex shrink-0 items-center gap-2 rounded-lg pr-1 text-left transition hover:opacity-85"
          >
            <div className="gg-key-primary flex h-7 w-7 items-center justify-center rounded-lg">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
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
            <span className="text-[15px] font-[650] tracking-tight text-foreground">
              GitGraph
            </span>
          </button>

          <div className="flex min-w-[240px] flex-1 items-center gap-1 rounded-lg border border-border bg-background/90 p-0.5 pl-2.5 shadow-2xs transition focus-within:border-primary/60 focus-within:ring-2 focus-within:ring-primary/20 sm:max-w-md">
            <GitBranch className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            <input
              value={repoUrl}
              onChange={(e) => onRepoUrlChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !isBusy) onGenerate();
              }}
              placeholder="owner/repo or https://github.com/owner/repo"
              aria-label="GitHub repository URL"
              className="h-7 min-w-0 flex-1 bg-transparent font-mono text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
            <button
              type="button"
              disabled={isBusy}
              onClick={onGenerate}
              className="inline-flex h-7 shrink-0 items-center rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground shadow-xs transition hover:opacity-90 disabled:opacity-50"
            >
              {isBusy ? (
                <>
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  {stage}
                </>
              ) : (
                'Generate'
              )}
            </button>
          </div>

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
          <div className="inline-flex h-8 items-center overflow-hidden rounded-md border border-border bg-background">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => folderInputRef.current?.click()}
              className="inline-flex h-full items-center px-2.5 text-xs font-medium text-foreground transition hover:bg-secondary disabled:opacity-50"
            >
              <FolderOpen className="mr-1.5 h-3.5 w-3.5 text-muted-foreground" />
              Load Local Folder
            </button>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <button
                    type="button"
                    disabled={isBusy}
                    aria-label="Local upload options"
                    className="inline-flex h-full items-center border-l border-border px-1.5 text-muted-foreground transition hover:bg-secondary hover:text-foreground disabled:opacity-50"
                  />
                }
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="start"
                className="w-48 border-border bg-popover text-popover-foreground"
              >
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

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  disabled={isBusy}
                  aria-label="Open sample repositories"
                  className="inline-flex h-8 items-center rounded-md border border-border bg-background px-2.5 text-xs font-medium text-foreground transition hover:bg-secondary disabled:opacity-50"
                />
              }
            >
              <Sparkles className="mr-1.5 h-3.5 w-3.5 text-muted-foreground" />
              Examples
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="start"
              className="w-64 border-border bg-popover text-popover-foreground"
            >
              <DropdownMenuGroup>
                <DropdownMenuLabel className="text-xs text-muted-foreground">
                  Sample & Live Repositories
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={onLoadSample}
                  className="flex flex-col items-start gap-0.5 text-xs"
                >
                  <span className="font-mono font-semibold text-primary">
                    gitgraph/workspace
                  </span>
                  <span className="text-[10px] text-muted-foreground">
                    Instant pre-mapped demo · 0ms
                  </span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                {['facebook/react', 'vercel/ai', 'fastapi/fastapi', 'shadcn-ui/ui'].map(
                  (sampleRepo) => (
                    <DropdownMenuItem
                      key={sampleRepo}
                      onClick={() => onQuickSelectRepo(sampleRepo)}
                      className="flex items-center justify-between font-mono text-xs"
                    >
                      <span>{sampleRepo}</span>
                      <span className="text-[10px] text-muted-foreground">Live</span>
                    </DropdownMenuItem>
                  )
                )}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Right: Clean Segmented View Switcher & Studio Utilities */}
        <div className="flex w-full min-w-0 items-center gap-1.5 overflow-x-auto pb-0.5 sm:w-auto sm:flex-wrap sm:overflow-visible sm:pb-0">
          <div
            role="tablist"
            aria-label="Diagram view"
            className="inline-flex shrink-0 rounded-lg border border-border bg-secondary/80 p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'canvas'}
              onClick={() => onTabChange('canvas')}
              className={[
                'rounded-md px-2.5 py-1 text-xs font-medium transition',
                activeTab === 'canvas'
                  ? 'bg-background text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground',
              ].join(' ')}
            >
              Interactive Canvas
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'mermaid'}
              onClick={() => onTabChange('mermaid')}
              className={[
                'rounded-md px-2.5 py-1 text-xs font-medium transition',
                activeTab === 'mermaid'
                  ? 'bg-background text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground',
              ].join(' ')}
            >
              Mermaid SVG
            </button>
          </div>

          <div className="hidden h-4 w-px bg-border sm:block" />

          <button
            type="button"
            onClick={() => onModeChange(mode === 'diff' ? 'repo' : 'diff')}
            aria-pressed={mode === 'diff'}
            className={[
              'inline-flex h-8 shrink-0 items-center rounded-md border px-2.5 text-xs font-medium transition',
              mode === 'diff'
                ? 'border-primary/50 bg-primary/10 text-primary'
                : 'border-border bg-background text-muted-foreground hover:bg-secondary hover:text-foreground',
            ].join(' ')}
          >
            <GitCompare className="mr-1.5 h-3.5 w-3.5" />
            Branch Diff
          </button>

          <button
            type="button"
            onClick={() => setOptionsOpen((v) => !v)}
            aria-pressed={optionsOpen}
            className={[
              'inline-flex h-8 shrink-0 items-center rounded-md border px-2.5 text-xs font-medium transition',
              optionsOpen
                ? 'border-primary/50 bg-primary/10 text-primary'
                : 'border-border bg-background text-muted-foreground hover:bg-secondary hover:text-foreground',
            ].join(' ')}
          >
            <SlidersHorizontal className="mr-1.5 h-3.5 w-3.5" />
            Focus
          </button>

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  className="inline-flex h-8 shrink-0 items-center rounded-md border border-border bg-background px-2.5 text-xs font-medium text-muted-foreground transition hover:bg-secondary hover:text-foreground"
                />
              }
            >
              <History className="mr-1.5 h-3.5 w-3.5" />
              History ({history.length})
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="w-72 border-border bg-popover text-popover-foreground"
            >
              <DropdownMenuGroup>
                <DropdownMenuLabel className="text-xs text-muted-foreground">
                  Cached Repositories (IndexedDB)
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {history.length === 0 ? (
                  <div className="px-2 py-3 text-center text-xs text-muted-foreground">
                    No cached diagrams yet.
                  </div>
                ) : (
                  history.map((item) => (
                    <DropdownMenuItem
                      key={item.id}
                      onClick={() => onSelectHistory(item)}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-mono font-medium">
                          {item.repoName}
                        </div>
                        <div className="text-[10px] text-muted-foreground">
                          {item.mode.toUpperCase()} · {item.preset}
                        </div>
                      </div>
                      <button
                        type="button"
                        aria-label={`Delete cached ${item.repoName}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteHistory(item.id);
                        }}
                        className="rounded p-1 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </DropdownMenuItem>
                  ))
                )}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  className="inline-flex h-8 shrink-0 items-center rounded-md border border-border bg-background px-2.5 text-xs font-medium text-muted-foreground transition hover:bg-secondary hover:text-foreground"
                />
              }
            >
              <Download className="mr-1.5 h-3.5 w-3.5" />
              Download
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="border-border bg-popover text-popover-foreground"
            >
              <DropdownMenuItem onClick={onExportPng} className="text-xs">
                Download PNG
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onExportSvg} className="text-xs">
                Download SVG
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onCopyMermaid} className="text-xs">
                Copy .mmd Code
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onDownloadMermaid} className="text-xs">
                Download .mmd
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={onCopyShareLink} className="text-xs">
                Copy Share Link
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onCopyReadmeBadge} className="text-xs">
                Copy README Badge
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <button
            type="button"
            onClick={() => setSummaryOpen((v) => !v)}
            aria-label="Toggle architecture summary"
            aria-pressed={summaryOpen}
            title="Architecture Summary"
            className={[
              'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border transition',
              summaryOpen
                ? 'border-primary/50 bg-primary/10 text-primary'
                : 'border-border bg-background text-muted-foreground hover:bg-secondary hover:text-foreground',
            ].join(' ')}
          >
            <Info className="h-3.5 w-3.5" />
          </button>

          <a
            href="https://github.com/shauryamj07/gitgraph"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Star GitGraph on GitHub"
            title="Star on GitHub"
            className="inline-flex h-8 shrink-0 items-center rounded-md border border-border bg-background px-2.5 text-xs font-medium text-muted-foreground transition hover:bg-secondary hover:text-foreground"
          >
            <Star className="h-3.5 w-3.5 text-amber-500 sm:mr-1.5" />
            <span className="hidden sm:inline">Star</span>
          </a>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open API Settings"
            className="inline-flex h-8 shrink-0 items-center rounded-md border border-border bg-background px-2.5 text-xs font-medium text-muted-foreground transition hover:bg-secondary hover:text-foreground"
          >
            <Settings className="mr-1.5 h-3.5 w-3.5" />
            API Settings
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={isDark}
            onClick={(e) => onToggleTheme(e)}
            aria-label={isDark ? 'Switch to light slab theme' : 'Switch to dark studio theme'}
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="gg-well relative inline-flex h-[30px] w-[58px] shrink-0 items-center rounded-full p-1 transition"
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
      </div>

      {/* Expandable Diff, Focus & Summary Bar */}
      {mode === 'diff' || optionsOpen || (summaryOpen && repoSummary) ? (
        <div className="mx-auto mt-2 flex max-w-[1920px] flex-wrap items-center gap-2 border-t border-border pt-2">
          {summaryOpen && repoSummary ? (
            <div className="flex w-full items-center justify-between gap-3 rounded-md border border-border bg-secondary/50 px-3 py-1.5 text-xs text-foreground">
              <div className="flex items-center gap-2">
                <span className="rounded bg-primary/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary">
                  OVERVIEW
                </span>
                <span className="text-muted-foreground">{repoSummary}</span>
              </div>
              <span className="hidden shrink-0 font-mono text-[10px] text-muted-foreground sm:inline">
                {activeProviderLabel}
              </span>
            </div>
          ) : null}
          {mode === 'diff' ? (
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-[11px] font-semibold text-primary">
                Diff:
              </span>
              <Input
                value={baseBranch}
                onChange={(e) => onBaseBranchChange(e.target.value)}
                placeholder="base (main)"
                aria-label="Base branch or commit"
                className="h-7 w-28 border-border bg-background font-mono text-xs"
              />
              <span className="text-xs text-muted-foreground">...</span>
              <Input
                value={headBranch}
                onChange={(e) => onHeadBranchChange(e.target.value)}
                placeholder="head (dev)"
                aria-label="Head branch or commit"
                className="h-7 w-28 border-border bg-background font-mono text-xs"
              />
            </div>
          ) : null}

          {optionsOpen ? (
            <>
              <Select
                value={mode === 'diff' ? 'branch-diff' : preset}
                disabled={mode === 'diff'}
                onValueChange={(v) => onPresetChange(v as ArchitecturePreset)}
              >
                <SelectTrigger
                  aria-label="Architecture preset"
                  className="h-7 w-48 border-border bg-background text-xs"
                >
                  <SelectValue>
                    {PRESET_LABELS[mode === 'diff' ? 'branch-diff' : preset]}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="system">System Architecture</SelectItem>
                  <SelectItem value="data-flow">Data & API Flow</SelectItem>
                  <SelectItem value="dependencies">
                    File & Module Dependencies
                  </SelectItem>
                  <SelectItem value="branch-diff">
                    Branch Diff Architecture
                  </SelectItem>
                </SelectContent>
              </Select>

              <Input
                value={customFocus}
                onChange={(e) => onCustomFocusChange(e.target.value)}
                placeholder="Custom focus (e.g. Map only auth and storage)"
                aria-label="Custom architecture focus prompt"
                className="h-7 min-w-[200px] max-w-md flex-1 border-border bg-background text-xs"
              />
            </>
          ) : null}
        </div>
      ) : null}
    </header>
  );
}
