import {
  buildGitHubHeaders,
  fetchRawFilesConcurrently,
  formatGitHubError,
} from './github';
import {
  packRepositoryContext,
  rankFilePath,
  shouldIgnorePath,
  type PackableFile,
} from './parser';
import type { IngestedRepo } from './types';

interface GitHubTreeItem {
  path?: string;
  type?: string;
  size?: number;
}

const REPO_CACHE_TTL_MS = 10 * 60_000;
const MAX_REPO_CACHE_ENTRIES = 25;
const publicRepoCache = new Map<
  string,
  { expiresAt: number; data: IngestedRepo }
>();

export type FetchRepoResult =
  | { ok: true; data: IngestedRepo }
  | { ok: false; status: number; error: string };

export async function fetchGitHubRepository(params: {
  owner: string;
  repo: string;
  branch?: string;
  token?: string;
}): Promise<FetchRepoResult> {
  const { owner, repo, token } = params;
  const headers = buildGitHubHeaders(token);
  const cacheKey = `${owner.toLowerCase()}/${repo.toLowerCase()}@${params.branch ?? 'default'}`;

  if (!token) {
    const cached = publicRepoCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return { ok: true, data: cached.data };
    }
  }

  let branch = params.branch;
  if (!branch) {
    const repoRes = await fetch(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
      { headers, signal: AbortSignal.timeout(10_000) }
    );
    if (!repoRes.ok) {
      return {
        ok: false,
        status: repoRes.status,
        error: formatGitHubError(repoRes.status, `${owner}/${repo}`),
      };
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
    return {
      ok: false,
      status: treeRes.status,
      error: formatGitHubError(treeRes.status, `${owner}/${repo}@${branch}`),
    };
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
    return {
      ok: false,
      status: 400,
      error: 'No readable source files found in this repository.',
    };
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
    if (publicRepoCache.size >= MAX_REPO_CACHE_ENTRIES) {
      const oldestKey = publicRepoCache.keys().next().value;
      if (oldestKey) publicRepoCache.delete(oldestKey);
    }
    publicRepoCache.set(cacheKey, {
      expiresAt: Date.now() + REPO_CACHE_TTL_MS,
      data: result,
    });
  }

  return { ok: true, data: result };
}
