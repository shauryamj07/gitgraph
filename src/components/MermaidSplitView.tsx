'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  RotateCcw,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { sanitizeProviderOverrideForAi } from '@/lib/cache';
import { sanitizeMermaidCode } from '@/lib/parser';
import type { ProviderConfig } from '@/lib/types';

interface MermaidSplitViewProps {
  initialCode: string;
  code: string;
  onChangeCode: (next: string) => void;
  providerSettings: ProviderConfig;
  isDark: boolean;
  svgRef: React.RefObject<HTMLDivElement | null>;
}

export function MermaidSplitView({
  initialCode,
  code,
  onChangeCode,
  providerSettings,
  isDark,
  svgRef,
}: MermaidSplitViewProps) {
  const uniqueId = useId().replace(/:/g, '');
  const [svgMarkup, setSvgMarkup] = useState<string>('');
  const [svgNaturalSize, setSvgNaturalSize] = useState<{ w: number; h: number }>({
    w: 760,
    h: 420,
  });
  const [parseError, setParseError] = useState<string | null>(null);
  const [isRepairing, setIsRepairing] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [copied, setCopied] = useState(false);
  const autoRepairedCodeRef = useRef<string | null>(null);

  useEffect(() => {
    autoRepairedCodeRef.current = null;
  }, [initialCode]);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    scrollLeft: number;
    scrollTop: number;
  }>({ active: false, startX: 0, startY: 0, scrollLeft: 0, scrollTop: 0 });

  useEffect(() => {
    let cancelled = false;

    async function renderMermaid() {
      const cleaned = sanitizeMermaidCode(code);
      if (!cleaned) return;

      try {
        const mermaid = (await import('mermaid')).default;
        mermaid.initialize({
          startOnLoad: false,
          theme: isDark ? 'dark' : 'neutral',
          securityLevel: 'strict',
          flowchart: {
            curve: 'basis',
            nodeSpacing: 46,
            rankSpacing: 64,
          },
          themeVariables: isDark
            ? {
                darkMode: true,
                fontFamily: 'Archivo, ui-sans-serif, system-ui, sans-serif',
                background: '#111620',
                primaryColor: '#192338',
                primaryTextColor: '#f1f5f9',
                primaryBorderColor: '#3b82f6',
                lineColor: '#64748b',
                secondaryColor: '#0e131e',
                tertiaryColor: '#080b10',
              }
            : {
                darkMode: false,
                fontFamily: 'Archivo, ui-sans-serif, system-ui, sans-serif',
                background: '#f5f8fc',
                primaryColor: '#ffffff',
                primaryTextColor: '#0f172a',
                primaryBorderColor: '#2563eb',
                lineColor: '#52627a',
              },
        });

        await mermaid.parse(cleaned);
        const { svg } = await mermaid.render(
          `gitgraph-mermaid-${uniqueId}`,
          cleaned
        );
        if (!cancelled) {
          // Extract Mermaid's intrinsic viewBox/width/height while keeping <style> intact
          // (avoid XMLSerializer which breaks Mermaid v13's CSS variable <style> rules)
          const svgOpenMatch = svg.match(/<svg\b([^>]*)>/i);
          let natW = 760;
          let natH = 420;
          let normalizedSvg = svg;
          if (svgOpenMatch) {
            const attrs = svgOpenMatch[1];
            const vbMatch = attrs.match(/\bviewBox=["']([^"']+)["']/i);
            if (vbMatch) {
              const parts = vbMatch[1].trim().split(/[\s,]+/).map(Number);
              if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
                natW = parts[2];
                natH = parts[3];
              }
            } else {
              const wMatch = attrs.match(/\bwidth=["']([0-9.]+)/i);
              const hMatch = attrs.match(/\bheight=["']([0-9.]+)/i);
              if (wMatch && hMatch) {
                const wAttr = parseFloat(wMatch[1]);
                const hAttr = parseFloat(hMatch[1]);
                if (wAttr > 0 && hAttr > 0) {
                  natW = wAttr;
                  natH = hAttr;
                }
              }
            }
            const cleanedAttrs = attrs
              .replace(/\s*\bwidth=["'][^"']*["']/gi, '')
              .replace(/\s*\bheight=["'][^"']*["']/gi, '');
            normalizedSvg = svg.replace(
              /<svg\b[^>]*>/i,
              `<svg${cleanedAttrs} width="100%" height="100%">`
            );
          }
          const nextNatural = {
            w: Math.max(240, Math.round(natW)),
            h: Math.max(160, Math.round(natH)),
          };
          setSvgNaturalSize(nextNatural);
          setSvgMarkup(normalizedSvg);
          setParseError(null);

          const vp = viewportRef.current;
          if (vp && vp.clientWidth > 0) {
            const availW = Math.max(160, vp.clientWidth - 64);
            if (nextNatural.w > availW) {
              const fitZoom = Math.min(availW / nextNatural.w, 1);
              setZoom(Math.max(0.15, +fitZoom.toFixed(2)));
            } else {
              setZoom(1);
            }
          }
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Invalid Mermaid syntax';
        if (cancelled) return;
        setParseError(message);

        if (
          code === initialCode &&
          autoRepairedCodeRef.current !== initialCode
        ) {
          autoRepairedCodeRef.current = initialCode;
          void handleAutoRepair(cleaned, message);
        }
      }
    }

    async function handleAutoRepair(broken: string, errMsg: string) {
      setIsRepairing(true);
      try {
        const res = await fetch('/api/repair', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mermaidCode: broken,
            errorMessage: errMsg,
            providerOverride: sanitizeProviderOverrideForAi(providerSettings),
          }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as { mermaidCode?: string };
        if (data.mermaidCode && !cancelled) {
          onChangeCode(data.mermaidCode);
        }
      } catch {
        // Keep manual error banner if repair fails
      } finally {
        if (!cancelled) setIsRepairing(false);
      }
    }

    void renderMermaid();
    return () => {
      cancelled = true;
    };
  }, [code, initialCode, isDark, onChangeCode, providerSettings, uniqueId]);

  const svgInnerHtml = useMemo(
    () => ({ __html: svgMarkup }),
    [svgMarkup]
  );

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadSvg = () => {
    const svgEl = svgRef.current?.querySelector('svg');
    if (!svgEl) return;
    const serialized = new XMLSerializer().serializeToString(svgEl);
    const blob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'gitgraph-architecture.svg';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid min-h-0 w-full flex-1 grid-cols-1 divide-y divide-border bg-card lg:grid-cols-12 lg:divide-x lg:divide-y-0">
      {/* Live Mermaid Editor */}
      <div className="flex min-h-[240px] flex-col bg-background/60 lg:col-span-4">
        <div className="flex items-center justify-between border-b border-border bg-card px-3 py-2">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-semibold text-foreground">
              architecture.mmd
            </span>
            {isRepairing ? (
              <span className="inline-flex items-center gap-1 rounded bg-primary/15 px-2 py-0.5 text-[11px] text-primary">
                <Sparkles className="h-3 w-3 animate-pulse" />
                Auto-healing...
              </span>
            ) : null}
          </div>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onChangeCode(initialCode)}
              className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="mr-1 h-3 w-3" />
              Reset
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleCopy()}
              className="h-7 border-border bg-background px-2 text-xs hover:bg-secondary"
            >
              {copied ? (
                <Check className="mr-1 h-3 w-3 text-emerald-400" />
              ) : (
                <Copy className="mr-1 h-3 w-3" />
              )}
              {copied ? 'Copied' : 'Copy'}
            </Button>
          </div>
        </div>

        {parseError ? (
          <div className="flex items-start gap-2 border-b border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-400">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span className="line-clamp-2 font-mono">{parseError}</span>
          </div>
        ) : null}

        <textarea
          value={code}
          onChange={(e) => onChangeCode(e.target.value)}
          spellCheck={false}
          aria-label="Mermaid diagram source editor"
          className="flex-1 resize-none bg-background p-4 font-mono text-xs leading-relaxed text-foreground focus:outline-none"
        />
      </div>

      {/* Live Mermaid SVG Preview */}
      <div className="relative flex min-h-[340px] flex-col overflow-hidden bg-background lg:col-span-8">
        <div className="flex items-center justify-between border-b border-border bg-card px-3 py-2">
          <span className="text-xs font-medium text-muted-foreground">
            Mermaid v13 SVG Preview
          </span>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label="Zoom out Mermaid SVG"
              onClick={() =>
                setZoom((z) => Math.max(0.15, +(z - 0.15).toFixed(2)))
              }
              className="h-7 w-7 border-border bg-background p-0 hover:bg-secondary"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </Button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              title="Reset zoom to 100%"
              className="h-7 min-w-[46px] rounded border border-border bg-background px-2 font-mono text-[11px] font-medium text-foreground hover:bg-secondary"
            >
              {Math.round(zoom * 100)}%
            </button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label="Zoom in Mermaid SVG"
              onClick={() =>
                setZoom((z) => Math.min(2.5, +(z + 0.15).toFixed(2)))
              }
              className="h-7 w-7 border-border bg-background p-0 hover:bg-secondary"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                const vp = viewportRef.current;
                if (!vp) return;
                const availW = Math.max(160, vp.clientWidth - 64);
                const availH = Math.max(140, vp.clientHeight - 64);
                const fitZoom = Math.min(
                  availW / svgNaturalSize.w,
                  availH / svgNaturalSize.h,
                  1.25
                );
                setZoom(Math.max(0.15, +fitZoom.toFixed(2)));
              }}
              className="h-7 border-border bg-background px-2 text-[11px] hover:bg-secondary"
            >
              Fit
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleDownloadSvg}
              disabled={!svgMarkup}
              className="ml-1 h-7 border-border bg-background px-2.5 text-xs hover:bg-secondary"
            >
              <Download className="mr-1 h-3 w-3" />
              SVG
            </Button>
          </div>
        </div>

        <div
          ref={viewportRef}
          onWheel={(e) => {
            if (!e.ctrlKey && !e.metaKey) return;
            e.preventDefault();
            const delta = e.deltaY > 0 ? -0.1 : 0.1;
            setZoom((z) =>
              Math.min(2.5, Math.max(0.15, +(z + delta).toFixed(2)))
            );
          }}
          onPointerDown={(e) => {
            const vp = viewportRef.current;
            if (!vp) return;
            dragStateRef.current = {
              active: true,
              startX: e.clientX,
              startY: e.clientY,
              scrollLeft: vp.scrollLeft,
              scrollTop: vp.scrollTop,
            };
          }}
          onPointerMove={(e) => {
            const vp = viewportRef.current;
            if (!vp || !dragStateRef.current.active) return;
            vp.scrollLeft =
              dragStateRef.current.scrollLeft -
              (e.clientX - dragStateRef.current.startX);
            vp.scrollTop =
              dragStateRef.current.scrollTop -
              (e.clientY - dragStateRef.current.startY);
          }}
          onPointerUp={() => {
            dragStateRef.current.active = false;
          }}
          onPointerLeave={() => {
            dragStateRef.current.active = false;
          }}
          className="flex-1 cursor-grab overflow-auto bg-background p-3 active:cursor-grabbing sm:p-6"
        >
          <div className="mx-auto w-fit rounded-xl border border-border bg-card p-3 shadow-sm sm:p-6">
            {!svgMarkup && !parseError ? (
              <div className="flex h-[240px] w-[320px] items-center justify-center font-mono text-xs text-muted-foreground sm:w-[480px]">
                Rendering Mermaid diagram…
              </div>
            ) : (
              <div
                ref={svgRef}
                style={{
                  width: Math.round(svgNaturalSize.w * zoom),
                  height: Math.round(svgNaturalSize.h * zoom),
                }}
                className="transition-[width,height] duration-150 ease-out [&_svg]:block [&_svg]:h-full [&_svg]:w-full [&_svg]:!max-w-none"
                dangerouslySetInnerHTML={svgInnerHtml}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
