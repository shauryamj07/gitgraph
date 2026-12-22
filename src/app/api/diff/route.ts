import { NextResponse } from 'next/server';
import {
  packRepositoryContext,
  parseGitHubUrl,
  rankFilePath,
  shouldIgnorePath,
  type PackableFile,
} from '@/lib/parser';
import {
  buildGitHubHeaders,
  fetchRawFilesConcurrently,
  formatGitHubError,
  resolveGitHubToken,
} from '@/lib/github';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import type { DiffStatus, IngestedRepo } from '@/lib/types';

function isValidGitRef(ref: string): boolean {
  return (
    /^[A-Za-z0-9._\-\/^~@]{1,120}$/.test(ref) &&
    !ref.includes('..') &&
    !ref.startsWith('/') &&
    !ref.endsWith('/')
  );
}

interface CompareFileItem {
  filename: string;
  status: string;
  patch?: string;
}

function mapCompareStatus(status: string): DiffStatus {
  if (status === 'added') return 'added';
  if (status === 'removed') return 'removed';
  if (status === 'modified' || status === 'renamed' || status === 'changed') {
    return 'modified';
  }
  return 'unchanged';
}

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit({ key: `diff:${ip}`, limit: 45, windowMs: 60_000 });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Too many diff requests. Please wait a moment and try again.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      );
    }

    const body = (await request.json()) as {
      url?: string;
      base?: string;
      head?: string;
      githubToken?: string;
    };

    const parsed = parseGitHubUrl(body.url ?? '');
    if (!parsed) {
      return NextResponse.json(
        {
          error:
            'Invalid GitHub repository URL. Use owner/repo or https://github.com/owner/repo.',
        },
        { status: 400 }
      );
    }

    const base = (body.base ?? '').trim();
    const head = (body.head ?? '').trim();
    if (!base || !head) {
      return NextResponse.json(
        { error: 'Both Base and Head branches/tags/SHAs are required.' },
        { status: 400 }
      );
    }
    if (!isValidGitRef(base) || !isValidGitRef(head)) {
      return NextResponse.json(
        { error: 'Invalid Git branch, tag, or commit reference format.' },
        { status: 400 }
      );
    }

    const token = resolveGitHubToken(body.githubToken);
    const headers = buildGitHubHeaders(token);
    const { owner, repo } = parsed;

    const encodeRef = (ref: string) =>
      ref
        .split('/')
        .map((s) => encodeURIComponent(s))
        .join('/');
    const compareUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/compare/${encodeRef(base)}...${encodeRef(head)}`;
    const compareRes = await fetch(compareUrl, {
      headers,
      signal: AbortSignal.timeout(12_000),
    });

    if (!compareRes.ok) {
      return NextResponse.json(
        {
          error: formatGitHubError(
            compareRes.status,
            `${owner}/${repo} compare ${base}...${head}`
          ),
        },
        { status: compareRes.status }
      );
    }

    const compareData = (await compareRes.json()) as {
      files?: CompareFileItem[];
    };

    const changedFiles = (compareData.files ?? []).filter(
      (f) => f.filename && !shouldIgnorePath(f.filename)
    );

    if (changedFiles.length === 0) {
      return NextResponse.json(
        { error: `No non-ignored file changes found between ${base} and ${head}.` },
        { status: 400 }
      );
    }

    const sortedChanged = [...changedFiles]
      .sort((a, b) => rankFilePath(b.filename) - rankFilePath(a.filename))
      .slice(0, 30);

    const headFetchPaths = sortedChanged
      .filter((f) => f.status !== 'removed')
      .map((f) => f.filename);

    const rawContents = await fetchRawFilesConcurrently({
      owner,
      repo,
      ref: head,
      paths: headFetchPaths,
      token,
    });

    const packable: PackableFile[] = sortedChanged.map((f) => {
      const diffStatus = mapCompareStatus(f.status);
      const source =
        diffStatus === 'removed'
          ? f.patch || `// File removed in ${head}`
          : rawContents[f.filename] || f.patch || '';
      return {
        path: f.filename,
        content: source,
        patch: f.patch,
        diffStatus,
      };
    });

    const packed = packRepositoryContext({
      repoName: `${owner}/${repo}`,
      mode: 'diff',
      files: packable,
      allPaths: changedFiles.map((f) => f.filename),
    });

    const result: IngestedRepo = {
      repoName: `${owner}/${repo}`,
      branch: head,
      mode: 'diff',
      baseRef: base,
      headRef: head,
      packedContext: packed.packedContext,
      fileMap: packed.fileMap,
      patchMap: packed.patchMap,
      diffStatuses: packed.diffStatuses,
      stats: packed.stats,
    };

    return NextResponse.json(result);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to compare repository branches.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
