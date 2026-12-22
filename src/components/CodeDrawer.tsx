'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpLeft,
  Check,
  Copy,
  FileCode2,
  GitCompare,
} from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { CATEGORY_META, DIFF_META } from '@/lib/styles';
import type { DiagramEdgeData, DiagramNodeData } from '@/lib/types';

function inferShikiLang(filePath: string, isDiffView: boolean): string {
  if (isDiffView) return 'diff';
  const ext = filePath.split('.').pop()?.toLowerCase() ?? '';
  const map: Record<string, string> = {
    ts: 'typescript',
    tsx: 'tsx',
    js: 'javascript',
    jsx: 'jsx',
    py: 'python',
    json: 'json',
    md: 'markdown',
    css: 'css',
    html: 'html',
    yml: 'yaml',
    yaml: 'yaml',
    sql: 'sql',
    go: 'go',
    rs: 'rust',
    sh: 'bash',
  };
  return map[ext] || 'typescript';
}

interface CodeDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  node: DiagramNodeData | null;
  allNodes: DiagramNodeData[];
  edges: DiagramEdgeData[];
  fileMap: Record<string, string>;
  patchMap?: Record<string, string>;
  isDark?: boolean;
  onSelectNeighbor: (node: DiagramNodeData) => void;
}

const MAX_HIGHLIGHT_CHARS = 18_000;

export function CodeDrawer({
  open,
  onOpenChange,
  node,
  allNodes,
  edges,
  fileMap,
  patchMap,
  isDark = true,
  onSelectNeighbor,
}: CodeDrawerProps) {
  const [highlightedHtml, setHighlightedHtml] = useState<string>('');
  const [viewMode, setViewMode] = useState<'source' | 'patch'>('source');
  const [showFullHighlight, setShowFullHighlight] = useState(false);
  const [copied, setCopied] = useState(false);

  const nodeById = useMemo(
    () => new Map(allNodes.map((n) => [n.id, n])),
    [allNodes]
  );

  const upstream = useMemo(() => {
    if (!node) return [];
    return edges
      .filter((e) => e.target === node.id)
      .map((e) => ({ edge: e, neighbor: nodeById.get(e.source) }))
      .filter(
        (item): item is { edge: DiagramEdgeData; neighbor: DiagramNodeData } =>
          Boolean(item.neighbor)
      );
  }, [edges, node, nodeById]);

  const downstream = useMemo(() => {
    if (!node) return [];
    return edges
      .filter((e) => e.source === node.id)
      .map((e) => ({ edge: e, neighbor: nodeById.get(e.target) }))
      .filter(
        (item): item is { edge: DiagramEdgeData; neighbor: DiagramNodeData } =>
          Boolean(item.neighbor)
      );
  }, [edges, node, nodeById]);

  const sourceText = node ? fileMap[node.filePath] ?? '' : '';
  const patchText = node && patchMap ? patchMap[node.filePath] ?? '' : '';
  const hasPatch = patchText.length > 0;

  useEffect(() => {
    setShowFullHighlight(false);
    if (node?.diffStatus === 'removed' && hasPatch) {
      setViewMode('patch');
    } else {
      setViewMode('source');
    }
  }, [node, hasPatch]);

  const activeCode =
    viewMode === 'patch' && hasPatch
      ? patchText
      : sourceText ||
        patchText ||
        `// Source snippet for ${node?.filePath ?? 'file'} was outside the 28k-char context budget.`;

  const isPreviewTruncated =
    !showFullHighlight && activeCode.length > MAX_HIGHLIGHT_CHARS;
  const codeToHighlight = isPreviewTruncated
    ? activeCode.slice(0, MAX_HIGHLIGHT_CHARS)
    : activeCode;

  useEffect(() => {
    let cancelled = false;
    async function highlight() {
      if (!node || !open) return;
      try {
        const { codeToHtml } = await import('shiki/bundle/web');
        const lang = inferShikiLang(
          node.filePath,
          viewMode === 'patch' && hasPatch
        );
        const html = await codeToHtml(codeToHighlight, {
          lang: lang as Parameters<typeof codeToHtml>[1]['lang'],
          theme: isDark ? 'github-dark' : 'github-light',
        });
        if (!cancelled) setHighlightedHtml(html);
      } catch {
        if (!cancelled) setHighlightedHtml('');
      }
    }
    void highlight();
    return () => {
      cancelled = true;
    };
  }, [codeToHighlight, hasPatch, isDark, node, open, viewMode]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(activeCode);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  if (!node) return null;

  const catMeta = CATEGORY_META[node.category] ?? CATEGORY_META.config;
  const diffMeta =
    node.diffStatus && node.diffStatus !== 'unchanged'
      ? DIFF_META[node.diffStatus]
      : null;
  const activeLang = inferShikiLang(
    node.filePath,
    viewMode === 'patch' && hasPatch
  );
  const lineCount = activeCode.split('\n').length;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full flex-col border-l border-border bg-card p-0 text-card-foreground sm:max-w-2xl"
      >
        <SheetHeader className="border-b border-border px-5 py-4 text-left">
          <div className="flex flex-wrap items-center gap-2 pr-8">
            <Badge
              variant="outline"
              className={`border text-[11px] ${catMeta.badgeClass}`}
            >
              {catMeta.label}
            </Badge>
            {diffMeta ? (
              <Badge
                variant="outline"
                className={`border text-[11px] ${diffMeta.badgeClass}`}
              >
                {diffMeta.label}
              </Badge>
            ) : null}
          </div>
          <SheetTitle className="mt-1 text-base font-semibold text-foreground">
            {node.label}
          </SheetTitle>
          <SheetDescription className="font-mono text-xs text-muted-foreground">
            {node.filePath}
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="flex-1">
          <div className="space-y-4 p-5">
            <section>
              <h4 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Architectural Summary
              </h4>
              <p className="mt-1.5 text-sm leading-relaxed text-foreground/90">
                {node.summary}
              </p>
              {node.keyFunctions.length > 0 ? (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {node.keyFunctions.map((fn) => (
                    <span
                      key={fn}
                      className="rounded border border-border bg-secondary px-2 py-0.5 font-mono text-[11px] text-foreground"
                    >
                      {fn}
                    </span>
                  ))}
                </div>
              ) : null}
            </section>

            <Separator />

            <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <h4 className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <ArrowUpLeft className="h-3.5 w-3.5" />
                  Called By ({upstream.length})
                </h4>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {upstream.length === 0 ? (
                    <span className="text-xs text-muted-foreground">Entry node</span>
                  ) : (
                    upstream.map(({ edge, neighbor }) => (
                      <button
                        key={`${edge.source}-${edge.label}`}
                        type="button"
                        onClick={() => onSelectNeighbor(neighbor)}
                        className="rounded-md border border-border bg-secondary/60 px-2.5 py-1 text-left text-xs text-foreground transition hover:border-primary/60 hover:bg-secondary"
                      >
                        <span className="font-medium">{neighbor.label}</span>
                        <span className="ml-1.5 text-[10px] text-muted-foreground">
                          {edge.label}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </div>

              <div>
                <h4 className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <ArrowDownRight className="h-3.5 w-3.5" />
                  Calls ({downstream.length})
                </h4>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {downstream.length === 0 ? (
                    <span className="text-xs text-muted-foreground">Leaf node</span>
                  ) : (
                    downstream.map(({ edge, neighbor }) => (
                      <button
                        key={`${edge.target}-${edge.label}`}
                        type="button"
                        onClick={() => onSelectNeighbor(neighbor)}
                        className="rounded-md border border-border bg-secondary/60 px-2.5 py-1 text-left text-xs text-foreground transition hover:border-primary/60 hover:bg-secondary"
                      >
                        <span className="font-medium">{neighbor.label}</span>
                        <span className="ml-1.5 text-[10px] text-muted-foreground">
                          {edge.label}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            </section>

            <Separator />

            <section>
              <div className="flex items-center justify-between gap-2 pb-2">
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant={viewMode === 'source' ? 'secondary' : 'ghost'}
                    onClick={() => setViewMode('source')}
                    className="h-7 px-2.5 text-xs"
                  >
                    <FileCode2 className="mr-1 h-3.5 w-3.5" />
                    Source
                  </Button>
                  {hasPatch ? (
                    <Button
                      type="button"
                      size="sm"
                      variant={viewMode === 'patch' ? 'secondary' : 'ghost'}
                      onClick={() => setViewMode('patch')}
                      className="h-7 px-2.5 text-xs"
                    >
                      <GitCompare className="mr-1 h-3.5 w-3.5" />
                      Patch Diff
                    </Button>
                  ) : null}
                </div>
                <div className="flex items-center gap-2">
                  <span className="hidden rounded border border-border bg-secondary/70 px-2 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline">
                    {activeLang} · {lineCount} lines
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void handleCopy()}
                    className="h-7 border-border bg-background px-2.5 text-xs hover:bg-secondary"
                  >
                    {copied ? (
                      <Check className="mr-1 h-3.5 w-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="mr-1 h-3.5 w-3.5" />
                    )}
                    {copied ? 'Copied' : 'Copy Code'}
                  </Button>
                </div>
              </div>

              {isPreviewTruncated ? (
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-secondary/60 px-2.5 py-1.5 text-[11px] text-muted-foreground">
                  <span>
                    Instant preview (first 18k of {Math.round(activeCode.length / 1000)}k chars · Copy Code copies all {lineCount} lines)
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowFullHighlight(true)}
                    className="font-medium text-primary hover:underline"
                  >
                    Highlight full file
                  </button>
                </div>
              ) : null}

              <div
                className={[
                  'overflow-x-auto rounded-lg border p-3.5 text-xs',
                  isDark
                    ? 'border-border bg-[#09090b]'
                    : 'border-border bg-[#ffffff]',
                ].join(' ')}
              >
                {highlightedHtml ? (
                  <div
                    className="font-mono leading-relaxed [&>pre]:!bg-transparent [&>pre]:!p-0"
                    dangerouslySetInnerHTML={{ __html: highlightedHtml }}
                  />
                ) : (
                  <pre className="font-mono leading-relaxed text-foreground/85">
                    <code>{codeToHighlight}</code>
                  </pre>
                )}
              </div>
            </section>
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
