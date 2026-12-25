import { notFound, redirect } from 'next/navigation';
import { parseGitHubUrl } from '@/lib/parser';

const RESERVED_OWNERS = new Set([
  'api',
  '_next',
  'privacy',
  'terms',
  'robots.txt',
  'sitemap.xml',
  'ads.txt',
  'icon.svg',
  'favicon.ico',
  'opengraph-image',
  'twitter-image',
  '.well-known',
]);

export default async function RepoShortcutPage({
  params,
}: {
  params: Promise<{ owner: string; repo: string }>;
}) {
  const { owner, repo } = await params;
  if (!owner || !repo || RESERVED_OWNERS.has(owner.toLowerCase())) {
    notFound();
  }

  const parsed = parseGitHubUrl(`${owner}/${repo}`);
  if (!parsed) {
    notFound();
  }

  redirect(`/?repo=${encodeURIComponent(`${parsed.owner}/${parsed.repo}`)}`);
}
