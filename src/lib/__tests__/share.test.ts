import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildReadmeBadgeMarkdown,
  buildShareUrl,
  parseShareParams,
} from '../share.ts';

describe('share URL and README badge helpers', () => {
  it('builds and parses repo share links cleanly', () => {
    const url = buildShareUrl('https://gitgraph.vercel.app/', {
      repo: 'vercel/ai',
      mode: 'repo',
      preset: 'data-flow',
    });
    assert.equal(url, 'https://gitgraph.vercel.app/?repo=vercel%2Fai&preset=data-flow');

    const parsed = parseShareParams('?repo=vercel%2Fai&preset=data-flow');
    assert.deepEqual(parsed, {
      repo: 'vercel/ai',
      mode: 'repo',
      base: undefined,
      head: undefined,
      preset: 'data-flow',
    });
  });

  it('builds diff links and README badge markdown cleanly', () => {
    const badge = buildReadmeBadgeMarkdown('https://gitgraph.vercel.app', {
      repo: 'vercel/ms',
      mode: 'diff',
      base: '2.1.2',
      head: '2.1.3',
    });

    assert.equal(
      badge,
      '[![Architecture by GitGraph](https://img.shields.io/badge/GitGraph-Architecture-2563eb)](https://gitgraph.vercel.app/?repo=vercel%2Fms&mode=diff&base=2.1.2&head=2.1.3)'
    );
  });

  it('returns null when repo query param is missing', () => {
    assert.equal(parseShareParams('?mode=diff'), null);
  });
});
