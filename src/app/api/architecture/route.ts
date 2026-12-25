import { NextResponse } from 'next/server';
import { resolveGitHubToken } from '@/lib/github';
import { formatDiagramAsMarkdown } from '@/lib/markdown';
import { parseGitHubUrl } from '@/lib/parser';
import { redactSecrets } from '@/lib/providers';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { fetchGitHubRepository } from '@/lib/repo-service';
import { buildStaticDiagramFromContext } from '@/lib/static-analyzer';

export async function GET(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit({
      key: `architecture:${ip}`,
      limit: 30,
      windowMs: 60_000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please wait before retrying.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      );
    }

    const { searchParams } = new URL(request.url);
    const rawRepo = (searchParams.get('repo') ?? '').trim();
    const format = (searchParams.get('format') ?? 'md').toLowerCase();

    const parsed = parseGitHubUrl(rawRepo);
    if (!parsed) {
      return NextResponse.json(
        {
          error:
            'Provide a valid public GitHub repo via ?repo=owner/repo (optional &format=md|json).',
        },
        { status: 400 }
      );
    }

    const fetched = await fetchGitHubRepository({
      owner: parsed.owner,
      repo: parsed.repo,
      branch: parsed.branch,
      token: resolveGitHubToken(),
    });
    if (!fetched.ok) {
      return NextResponse.json(
        { error: fetched.error },
        { status: fetched.status }
      );
    }

    const diagram = buildStaticDiagramFromContext({
      repoName: fetched.data.repoName,
      mode: 'repo',
      packedContext: fetched.data.packedContext,
      fileMap: fetched.data.fileMap,
    });

    if (format === 'json') {
      return NextResponse.json(
        {
          repoName: fetched.data.repoName,
          branch: fetched.data.branch,
          stats: fetched.data.stats,
          ...diagram,
        },
        {
          headers: {
            'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=3600',
          },
        }
      );
    }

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
      err instanceof Error ? err.message : 'Failed to generate architecture summary.'
    );
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
