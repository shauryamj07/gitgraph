import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { shouldIgnorePath, parseGitHubUrl } from '../parser.ts';
import { redactSecrets, sanitizeProviderBaseUrl, sanitizeSafeRecord } from '../providers.ts';
import { checkRateLimit } from '../rate-limit.ts';

describe('security hardening checks', () => {
  it('blocks SSRF targets including cloud IMDS, RFC1918 private IPs, credentials, and insecure HTTP remotes', () => {
    assert.equal(
      sanitizeProviderBaseUrl('http://169.254.169.254/latest/meta-data', 'http://127.0.0.1:20128/v1', true),
      ''
    );
    assert.equal(
      sanitizeProviderBaseUrl('http://10.0.0.1/v1', 'http://127.0.0.1:20128/v1', true),
      ''
    );
    assert.equal(
      sanitizeProviderBaseUrl('http://192.168.1.50:8080/v1', 'http://127.0.0.1:20128/v1', true),
      ''
    );
    assert.equal(
      sanitizeProviderBaseUrl('http://metadata.google.internal/computeMetadata/v1/', 'http://127.0.0.1:20128/v1', true),
      ''
    );
    assert.equal(
      sanitizeProviderBaseUrl('http://user:pass@example.com/v1', 'http://127.0.0.1:20128/v1', true),
      ''
    );
    assert.equal(
      sanitizeProviderBaseUrl('http://remote-server.example.com/v1', 'http://127.0.0.1:20128/v1', true),
      ''
    );
    assert.equal(
      sanitizeProviderBaseUrl('file:///etc/passwd', 'http://127.0.0.1:20128/v1', true),
      ''
    );
    assert.equal(
      sanitizeProviderBaseUrl('http://127.0.0.1:20128/v1', 'http://127.0.0.1:20128/v1', false),
      ''
    );
    assert.equal(
      sanitizeProviderBaseUrl('http://127.0.0.1:20128/v1/', 'http://127.0.0.1:20128/v1', true),
      'http://127.0.0.1:20128/v1'
    );
    assert.equal(
      sanitizeProviderBaseUrl('https://api.example.com/v1/', 'http://127.0.0.1:20128/v1', false),
      'https://api.example.com/v1'
    );
  });

  it('strips sensitive credential files and key directories from local uploads', () => {
    assert.equal(shouldIgnorePath('.env.local'), true);
    assert.equal(shouldIgnorePath('.env.production'), true);
    assert.equal(shouldIgnorePath('.env.example'), false);
    assert.equal(shouldIgnorePath('.aws/credentials'), true);
    assert.equal(shouldIgnorePath('.ssh/id_rsa'), true);
    assert.equal(shouldIgnorePath('certs/server.p12'), true);
    assert.equal(shouldIgnorePath('.npmrc'), true);
    assert.equal(shouldIgnorePath('credentials.json'), true);
    assert.equal(shouldIgnorePath('__proto__/payload.js'), true);
    assert.equal(shouldIgnorePath('constructor/evil.ts'), true);
  });

  it('rejects path-traversal or invalid GitHub owner/repo names', () => {
    assert.equal(parseGitHubUrl('../evil'), null);
    assert.equal(parseGitHubUrl('https://github.com/../repo'), null);
    assert.equal(parseGitHubUrl('https://evil.com/owner/repo'), null);
  });

  it('enforces sliding-window rate limits per key', () => {
    const key = `test-limit-${Date.now()}`;
    const base = 1_000_000;
    assert.equal(checkRateLimit({ key, limit: 2, windowMs: 10_000, now: base }).allowed, true);
    assert.equal(checkRateLimit({ key, limit: 2, windowMs: 10_000, now: base + 100 }).allowed, true);
    const blocked = checkRateLimit({ key, limit: 2, windowMs: 10_000, now: base + 200 });
    assert.equal(blocked.allowed, false);
    assert.ok(blocked.retryAfterSeconds >= 1);
    assert.equal(checkRateLimit({ key, limit: 2, windowMs: 10_000, now: base + 11_000 }).allowed, true);
  });

  it('redacts leaked API keys and strips prototype pollution keys', () => {
    const cleaned = redactSecrets(
      'Upstream failed with Bearer secret-token-999 and AIzaSyTestKey1234567890abcd and gsk_AbCdEfGhIjKlMnOpQrStUv',
      ['my-custom-secret-key']
    );
    assert.doesNotMatch(cleaned, /secret-token-999/);
    assert.doesNotMatch(cleaned, /AIzaSyTestKey/);
    assert.doesNotMatch(cleaned, /gsk_AbCdEf/);

    const safe = sanitizeSafeRecord<string>(
      JSON.parse('{"__proto__":"evil","constructor":"evil","src/a.ts":"ok"}')
    );
    assert.ok(safe);
    assert.equal(safe['src/a.ts'], 'ok');
    assert.equal(Object.prototype.hasOwnProperty.call(safe, '__proto__'), false);
    assert.equal(Object.prototype.hasOwnProperty.call(safe, 'constructor'), false);
  });
});
