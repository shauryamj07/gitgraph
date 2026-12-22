import type { ArchitecturePreset } from '@/lib/types';

export interface ShareQueryParams {
  repo: string;
  mode: 'repo' | 'diff';
  base?: string;
  head?: string;
  preset?: ArchitecturePreset;
}

const VALID_PRESETS = new Set<ArchitecturePreset>([
  'system',
  'data-flow',
  'dependencies',
  'branch-diff',
]);

export function parseShareParams(search: string): ShareQueryParams | null {
  const params = new URLSearchParams(search);
  const rawRepo = (params.get('repo') ?? '').trim();
  if (!rawRepo) return null;

  const rawMode = params.get('mode');
  const mode: 'repo' | 'diff' = rawMode === 'diff' ? 'diff' : 'repo';
  const base = (params.get('base') ?? '').trim() || undefined;
  const head = (params.get('head') ?? '').trim() || undefined;
  const rawPreset = params.get('preset') as ArchitecturePreset | null;
  const preset =
    rawPreset && VALID_PRESETS.has(rawPreset) ? rawPreset : undefined;

  return {
    repo: rawRepo,
    mode,
    base,
    head,
    preset,
  };
}

export function buildShareUrl(
  origin: string,
  { repo, mode, base, head, preset }: ShareQueryParams
): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const cleanRepo = repo.trim();
  if (!cleanRepo) return `${cleanOrigin}/`;

  const params = new URLSearchParams();
  params.set('repo', cleanRepo);
  if (mode === 'diff') {
    params.set('mode', 'diff');
    if (base?.trim()) params.set('base', base.trim());
    if (head?.trim()) params.set('head', head.trim());
  }
  if (preset && preset !== 'system' && preset !== 'branch-diff') {
    params.set('preset', preset);
  }

  return `${cleanOrigin}/?${params.toString()}`;
}

export function buildReadmeBadgeMarkdown(
  origin: string,
  params: ShareQueryParams
): string {
  const shareUrl = buildShareUrl(origin, params);
  return `[![Architecture by GitGraph](https://img.shields.io/badge/GitGraph-Architecture-2563eb)](${shareUrl})`;
}
