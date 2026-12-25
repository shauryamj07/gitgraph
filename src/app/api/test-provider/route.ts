import { NextResponse } from 'next/server';
import { buildProviderCandidates, redactSecrets } from '@/lib/providers';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import type { AIProviderId, ProviderConfig } from '@/lib/types';

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit({
      key: `test-provider:${ip}`,
      limit: 25,
      windowMs: 60_000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { ok: false, error: 'Too many connection checks. Please wait a moment.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      );
    }

    const body = (await request.json()) as Partial<ProviderConfig> & {
      provider?: AIProviderId;
    };

    const candidates = buildProviderCandidates(body);
    const requestedId = body.provider;
    const target = requestedId
      ? candidates.find((c) => c.id === requestedId)
      : candidates[0];

    if (!target) {
      const missingMsg =
        requestedId === 'gemini' || requestedId === 'groq'
          ? `${requestedId === 'gemini' ? 'Gemini' : 'Groq'} API key is required before testing connection.`
          : 'Provider is missing credentials or cannot be reached from this cloud environment.';
      return NextResponse.json(
        {
          ok: false,
          error: missingMsg,
        },
        { status: 400 }
      );
    }

    const res = await fetch(`${target.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${target.apiKey}`,
      },
      body: JSON.stringify({
        model: target.model,
        messages: [{ role: 'user', content: 'Reply with OK' }],
        max_tokens: 8,
        temperature: 0,
      }),
      redirect: 'error',
      signal: AbortSignal.timeout(8_000),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      const safeErr = redactSecrets(text.slice(0, 140), [
        target.apiKey,
        body.geminiApiKey,
        body.groqApiKey,
        body.omnirouteApiKey,
      ]);
      return NextResponse.json(
        {
          ok: false,
          error: `${target.label} returned HTTP ${res.status}: ${safeErr}`,
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      provider: target.id,
      model: target.model,
      message: `Connected to ${target.label} (${target.model})`,
    });
  } catch (err) {
    const rawMsg = redactSecrets(
      err instanceof Error ? err.message : 'Connection test failed.'
    );
    const friendly =
      rawMsg.toLowerCase().includes('fetch failed') ||
      rawMsg.toLowerCase().includes('econnrefused') ||
      rawMsg.toLowerCase().includes('timed out')
        ? `Local provider unreachable (${rawMsg}). Start OmniRoute/Ollama locally or pick Gemini/Groq.`
        : rawMsg;
    return NextResponse.json({ ok: false, error: friendly }, { status: 502 });
  }
}
