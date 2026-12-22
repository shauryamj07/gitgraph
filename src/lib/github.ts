export function resolveGitHubToken(requestToken?: string): string | undefined {
  const candidate = (requestToken ?? process.env.GITHUB_TOKEN ?? '').trim();
  return candidate.length > 0 ? candidate : undefined;
}

export function buildGitHubHeaders(token?: string): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'GitGraph',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

function encodePathSegments(value: string): string {
  return value
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

export async function fetchRawFilesConcurrently(params: {
  owner: string;
  repo: string;
  ref: string;
  paths: string[];
  token?: string;
  concurrency?: number;
}): Promise<Record<string, string>> {
  const { owner, repo, ref, paths, token, concurrency = 8 } = params;
  const results: Record<string, string> = {};
  const encodedRef = encodePathSegments(ref);

  for (let i = 0; i < paths.length; i += concurrency) {
    const batch = paths.slice(i, i + concurrency);
    await Promise.all(
      batch.map(async (filePath) => {
        const url = `https://raw.githubusercontent.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${encodedRef}/${encodePathSegments(filePath)}`;
        try {
          const res = await fetch(url, {
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
            signal: AbortSignal.timeout(10_000),
          });
          if (!res.ok) return;
          const text = await res.text();
          if (text.length <= 1_000_000 && !text.includes('\u0000')) {
            results[filePath] =
              text.length > 120_000 ? `${text.slice(0, 120_000)}\n// ... [truncated at 120k chars]` : text;
          }
        } catch {
          // Skip individual file fetch timeouts cleanly
        }
      })
    );
  }

  return results;
}

export function formatGitHubError(status: number, subject: string): string {
  if (status === 404) {
    return `${subject} was not found. Make sure the repository/branch is public (or add a GitHub Token in API Settings).`;
  }
  if (status === 409) {
    return `${subject} appears to be empty (no commits or files yet).`;
  }
  if (status === 403 || status === 429) {
    return 'GitHub API rate limit reached (60 req/hr unauthenticated). Add a free GitHub Personal Access Token in API Settings to raise it to 5,000 req/hr.';
  }
  if (status === 401) {
    return 'GitHub authentication failed. Check your GitHub Token in API Settings.';
  }
  return `GitHub API returned status ${status} while fetching ${subject}.`;
}
