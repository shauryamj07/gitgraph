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
import type { IngestedRepo } from '@/lib/types';

interface GitHubTreeItem {
  path?: string;
  type?: string;
  size?: number;
}

const REPO_CACHE_TTL_MS = 5 * 60_000;
const MAX_REPO_CACHE_ENTRIES = 20;
const repoCache = new Map<string, { expiresAt: number; data: IngestedRepo }>();

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit({ key: `github:${ip}`, limit: 45, windowMs: 60_000 });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Too many repository requests. Please wait a moment and try again.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      );
    }

    const body = (await request.json()) as {
      url?: string;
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

    const token = resolveGitHubToken(body.githubToken);
    const headers = buildGitHubHeaders(token);
    const { owner, repo } = parsed;
    const cacheKey = `${owner.toLowerCase()}/${repo.toLowerCase()}@${parsed.branch ?? 'default'}`;
    if (!token) {
      const cached = repoCache.get(cacheKey);
      if (cached && cached.expiresAt > Date.now()) {
        return NextResponse.json(cached.data);
      }
    }

    let branch = parsed.branch;
    if (!branch) {
      const repoRes = await fetch(
        `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
        { headers, signal: AbortSignal.timeout(10_000) }
      );
      if (!repoRes.ok) {
        return NextResponse.json(
          { error: formatGitHubError(repoRes.status, `${owner}/${repo}`) },
          { status: repoRes.status }
        );
      }
      const repoMeta = (await repoRes.json()) as { default_branch?: string };
      branch = repoMeta.default_branch || 'main';
    }

    const encodedBranch = branch
      .split('/')
      .map((s) => encodeURIComponent(s))
      .join('/');
    const treeRes = await fetch(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/trees/${encodedBranch}?recursive=1`,
      { headers, signal: AbortSignal.timeout(12_000) }
    );
    if (!treeRes.ok) {
      return NextResponse.json(
        {
          error: formatGitHubError(
            treeRes.status,
            `${owner}/${repo}@${branch}`
          ),
        },
        { status: treeRes.status }
      );
    }

    const treeData = (await treeRes.json()) as { tree?: GitHubTreeItem[] };
    const blobPaths = (treeData.tree ?? [])
      .filter(
        (item) =>
          item.type === 'blob' &&
          typeof item.path === 'string' &&
          !shouldIgnorePath(item.path) &&
          (item.size ?? 0) <= 1_000_000
      )
      .map((item) => item.path as string);

    if (blobPaths.length === 0) {
      return NextResponse.json(
        { error: 'No readable source files found in this repository.' },
        { status: 400 }
      );
    }

    const rankedPaths = [...blobPaths]
      .sort((a, b) => rankFilePath(b) - rankFilePath(a))
      .slice(0, 26);

    const rawContents = await fetchRawFilesConcurrently({
      owner,
      repo,
      ref: branch,
      paths: rankedPaths,
      token,
    });

    const packable: PackableFile[] = rankedPaths
      .filter((p) => rawContents[p] !== undefined)
      .map((p) => ({ path: p, content: rawContents[p] }));

    const packed = packRepositoryContext({
      repoName: `${owner}/${repo}`,
      mode: 'repo',
      files: packable,
      allPaths: blobPaths,
    });

    const result: IngestedRepo = {
      repoName: `${owner}/${repo}`,
      branch,
      mode: 'repo',
      packedContext: packed.packedContext,
      fileMap: packed.fileMap,
      stats: packed.stats,
    };

    if (!token) {
      if (repoCache.size >= MAX_REPO_CACHE_ENTRIES) {
        const oldestKey = repoCache.keys().next().value;
        if (oldestKey) repoCache.delete(oldestKey);
      }
      repoCache.set(cacheKey, {
        expiresAt: Date.now() + REPO_CACHE_TTL_MS,
        data: result,
      });
    }

    return NextResponse.json(result);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to fetch GitHub repository.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
