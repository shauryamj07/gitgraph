import { NextResponse } from 'next/server';
import { resolveGitHubToken } from '@/lib/github';
import { formatDiagramAsMarkdown } from '@/lib/markdown';
import { parseGitHubUrl } from '@/lib/parser';
import { redactSecrets } from '@/lib/providers';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { fetchGitHubRepository } from '@/lib/repo-service';
import { buildStaticDiagramFromContext } from '@/lib/static-analyzer';

export async function GET(
  request: Request,
  context: { params: Promise<{ owner: string; repo: string }> }
) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit({
      key: `md:${ip}`,
      limit: 30,
      windowMs: 60_000,
    });
    if (!rate.allowed) {
      return new NextResponse('Rate limit exceeded. Please wait before retrying.\n', {
        status: 429,
        headers: { 'Retry-After': String(rate.retryAfterSeconds) },
      });
    }

    const { owner, repo } = await context.params;
    const cleanRepo = repo.replace(/\.md$/i, '');
    const parsed = parseGitHubUrl(`${owner}/${cleanRepo}`);
    if (!parsed) {
      return new NextResponse('Invalid GitHub repository path.\n', { status: 400 });
    }

    const fetched = await fetchGitHubRepository({
      owner: parsed.owner,
      repo: parsed.repo,
      token: resolveGitHubToken(),
    });
    if (!fetched.ok) {
      return new NextResponse(`${fetched.error}\n`, { status: fetched.status });
    }

    const diagram = buildStaticDiagramFromContext({
      repoName: fetched.data.repoName,
      mode: 'repo',
      packedContext: fetched.data.packedContext,
      fileMap: fetched.data.fileMap,
    });

    const siteUrl =
      (process.env.NEXT_PUBLIC_SITE_URL ?? '').trim() ||
      'https://gitgraph-studio.vercel.app';
    const markdown = formatDiagramAsMarkdown(fetched.data, diagram, siteUrl);

    return new NextResponse(markdown, {
      status: 200,
      headers: {
        'Content-Type': 'text/markdown; charset=utf-8',
        'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=3600',
      },
    });
  } catch (err) {
    const message = redactSecrets(
      err instanceof Error ? err.message : 'Failed to build markdown blueprint.'
    );
    return new NextResponse(`${message}\n`, { status: 500 });
  }
}
