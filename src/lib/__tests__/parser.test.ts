import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseGitHubUrl,
  shouldIgnorePath,
  rankFilePath,
  packRepositoryContext,
  sanitizeMermaidCode,
} from '../parser.ts';

describe('parseGitHubUrl', () => {
  it('parses owner/repo shorthand', () => {
    assert.deepEqual(parseGitHubUrl('octocat/hello-world'), {
      owner: 'octocat',
      repo: 'hello-world',
      branch: undefined,
    });
  });

  it('parses full GitHub URL and strips .git suffix', () => {
    assert.deepEqual(parseGitHubUrl('https://github.com/vercel/next.js.git/'), {
      owner: 'vercel',
      repo: 'next.js',
      branch: undefined,
    });
  });

  it('preserves branch names containing slashes', () => {
    assert.deepEqual(
      parseGitHubUrl('https://github.com/acme/web-app/tree/feature/auth-v2'),
      {
        owner: 'acme',
        repo: 'web-app',
        branch: 'feature/auth-v2',
      }
    );
  });

  it('returns null for invalid inputs', () => {
    assert.equal(parseGitHubUrl('https://gitlab.com/a/b'), null);
    assert.equal(parseGitHubUrl('not-a-repo'), null);
  });
});

describe('shouldIgnorePath', () => {
  it('filters build artifacts, lockfiles, and binary assets', () => {
    assert.equal(shouldIgnorePath('node_modules/react/index.js'), true);
    assert.equal(shouldIgnorePath('.git/HEAD'), true);
    assert.equal(shouldIgnorePath('.next/server/app.js'), true);
    assert.equal(shouldIgnorePath('package-lock.json'), true);
    assert.equal(shouldIgnorePath('pnpm-lock.yaml'), true);
    assert.equal(shouldIgnorePath('public/hero.png'), true);
    assert.equal(shouldIgnorePath('fonts/mono.woff2'), true);
    assert.equal(shouldIgnorePath('.venv/lib/site.py'), true);
    assert.equal(shouldIgnorePath('.env'), true);
    assert.equal(shouldIgnorePath('.env.local'), true);
    assert.equal(shouldIgnorePath('certs/server.pem'), true);
  });

  it('keeps high-signal source and config files', () => {
    assert.equal(shouldIgnorePath('src/app/page.tsx'), false);
    assert.equal(shouldIgnorePath('package.json'), false);
    assert.equal(shouldIgnorePath('README.md'), false);
    assert.equal(shouldIgnorePath('.env.example'), false);
  });
});

describe('rankFilePath & packRepositoryContext', () => {
  it('ranks README and manifests above deep test fixtures and respects 28000 char budget', () => {
    assert.ok(rankFilePath('README.md') > rankFilePath('src/app/page.tsx'));
    assert.ok(rankFilePath('package.json') > rankFilePath('tests/fixtures/huge.ts'));
    assert.ok(rankFilePath('src/app/api/generate/route.ts') > rankFilePath('src/utils/helper.ts'));

    const files = [
      { path: 'tests/fixtures/huge.ts', content: 'x'.repeat(25000) },
      { path: 'README.md', content: '# GitDiagram Pro\nArchitecture overview.' },
      { path: 'package.json', content: '{"name":"gitdiagram-pro"}' },
      { path: 'src/app/api/generate/route.ts', content: 'export async function POST() {}' },
    ];

    const packed = packRepositoryContext({
      repoName: 'acme/app',
      mode: 'repo',
      files,
      maxChars: 28000,
    });

    assert.ok(packed.packedContext.length <= 28000);
    assert.ok(packed.packedContext.includes('README.md'));
    assert.ok(packed.packedContext.includes('package.json'));
    assert.ok(packed.packedContext.includes('src/app/api/generate/route.ts'));
    assert.equal(packed.fileMap['package.json'], '{"name":"gitdiagram-pro"}');
  });
});

describe('sanitizeMermaidCode', () => {
  it('strips markdown fences and escapes nested quotes/parens in node labels', () => {
    const raw = [
      '```mermaid',
      'flowchart TD',
      '  N1["Auth ("OAuth v2")"] -->|POST /login| N2["Database (Postgres)"]',
      '```',
    ].join('\n');

    const cleaned = sanitizeMermaidCode(raw);
    assert.ok(!cleaned.includes('```'));
    assert.ok(cleaned.startsWith('flowchart TD'));
    assert.ok(!cleaned.includes('"OAuth'));
    assert.ok(cleaned.includes(`N1["Auth 'OAuth v2'"]`));
    assert.ok(cleaned.includes(`N2["Database Postgres"]`));
  });
});
