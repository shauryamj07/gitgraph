import { NextResponse } from 'next/server';
import { buildArchitectureSystemPrompt } from '@/lib/prompts';
import {
  extractJsonObject,
  invokeWithAutoFallback,
  normalizeGeneratedDiagram,
  redactSecrets,
  sanitizeSafeRecord,
} from '@/lib/providers';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { buildStaticDiagramFromContext } from '@/lib/static-analyzer';
import type { ArchitecturePreset, DiffStatus, ProviderConfig } from '@/lib/types';

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit({ key: `generate:${ip}`, limit: 30, windowMs: 60_000 });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please wait before generating another diagram.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      );
    }

    const body = (await request.json()) as {
      repoName?: string;
      mode?: 'repo' | 'local' | 'diff';
      packedContext?: string;
      fileMap?: Record<string, string>;
      diffStatuses?: Record<string, DiffStatus>;
      preset?: ArchitecturePreset;
      customFocus?: string;
      providerOverride?: Partial<ProviderConfig>;
    };

    const packedContext = (body.packedContext ?? '').trim();
    if (!packedContext) {
      return NextResponse.json(
        { error: 'Repository context is required.' },
        { status: 400 }
      );
    }

    const mode = body.mode ?? 'repo';
    const preset: ArchitecturePreset = body.preset ?? 'system';
    const customFocus = (body.customFocus ?? '').slice(0, 400);
    const systemPrompt = buildArchitectureSystemPrompt(
      preset,
      mode,
      customFocus
    );

    try {
      const { rawText, endpoint } = await invokeWithAutoFallback({
        messages: [
          { role: 'system', content: systemPrompt },
          {
            role: 'user',
            content: `Generate the architecture JSON for ${body.repoName ?? 'repository'}:\n\n${packedContext.slice(0, 29_500)}`,
          },
        ],
        providerOverride: body.providerOverride,
      });

      const parsedJson = extractJsonObject(rawText);
      const diagram = normalizeGeneratedDiagram(
        parsedJson,
        endpoint.id,
        endpoint.model
      );

      return NextResponse.json(diagram);
    } catch {
      // Zero-cost fallback: if local OmniRoute/Ollama and cloud keys are all unavailable,
      // synthesize an accurate architecture map directly from the real fetched repository files.
      const fallbackDiagram = buildStaticDiagramFromContext({
        repoName: body.repoName ?? 'repository',
        mode,
        packedContext,
        fileMap: sanitizeSafeRecord<string>(body.fileMap, 40),
        diffStatuses: sanitizeSafeRecord<DiffStatus>(body.diffStatuses, 40),
      });
      return NextResponse.json(fallbackDiagram);
    }
  } catch (err) {
    const message = redactSecrets(
      err instanceof Error ? err.message : 'Failed to generate diagram.'
    );
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
