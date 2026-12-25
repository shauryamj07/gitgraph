import { NextResponse } from 'next/server';
import { sanitizeMermaidCode } from '@/lib/parser';
import { buildRepairPrompt } from '@/lib/prompts';
import { extractJsonObject, invokeWithAutoFallback } from '@/lib/providers';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import type { ProviderConfig } from '@/lib/types';

export const maxDuration = 30;

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit({ key: `repair:${ip}`, limit: 20, windowMs: 60_000 });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Rate limit exceeded for Mermaid repair.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      );
    }

    const body = (await request.json()) as {
      mermaidCode?: string;
      errorMessage?: string;
      providerOverride?: Partial<ProviderConfig>;
    };

    const mermaidCode = (body.mermaidCode ?? '').trim().slice(0, 16_000);
    const errorMessage = (body.errorMessage ?? 'Syntax error').trim().slice(0, 500);
    if (!mermaidCode) {
      return NextResponse.json(
        { error: 'Mermaid code is required for repair.' },
        { status: 400 }
      );
    }

    const { rawText, endpoint } = await invokeWithAutoFallback({
      messages: [
        { role: 'system', content: 'You repair Mermaid v13 syntax and return strict JSON.' },
        { role: 'user', content: buildRepairPrompt(mermaidCode, errorMessage) },
      ],
      providerOverride: body.providerOverride,
      maxTokens: 1500,
    });

    const parsed = extractJsonObject(rawText) as { mermaidCode?: string };
    const repaired = sanitizeMermaidCode(parsed.mermaidCode || mermaidCode);

    return NextResponse.json({
      mermaidCode: repaired,
      providerUsed: endpoint.id,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to repair Mermaid diagram.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
