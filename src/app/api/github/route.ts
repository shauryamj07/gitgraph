import { NextResponse } from 'next/server';
import { resolveGitHubToken } from '@/lib/github';
import { parseGitHubUrl } from '@/lib/parser';
import { redactSecrets } from '@/lib/providers';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { fetchGitHubRepository } from '@/lib/repo-service';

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
    const fetched = await fetchGitHubRepository({
      owner: parsed.owner,
      repo: parsed.repo,
      branch: parsed.branch,
      token,
    });

    if (!fetched.ok) {
      return NextResponse.json(
        { error: fetched.error },
        { status: fetched.status }
      );
    }

    return NextResponse.json(fetched.data);
  } catch (err) {
    const message = redactSecrets(
      err instanceof Error ? err.message : 'Failed to fetch GitHub repository.'
    );
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
