import { sanitizeMermaidCode } from './parser.ts';
import type {
  AIProviderId,
  DiagramEdgeData,
  DiagramNodeData,
  DiffStatus,
  GeneratedDiagram,
  NodeCategory,
  ProviderConfig,
  TourStep,
} from './types.ts';

export interface ProviderEndpoint {
  id: AIProviderId;
  label: string;
  baseUrl: string;
  apiKey: string;
  model: string;
  isLocal: boolean;
}

const VALID_CATEGORIES = new Set<NodeCategory>([
  'frontend',
  'backend',
  'database',
  'ai',
  'config',
  'external',
]);

const VALID_DIFF_STATUSES = new Set<DiffStatus>([
  'added',
  'modified',
  'removed',
  'unchanged',
]);

export function redactSecrets(
  text: string,
  extraSecrets: Array<string | undefined> = []
): string {
  let clean = text;
  for (const raw of extraSecrets) {
    const val = raw?.trim();
    if (val && val.length >= 6 && val !== 'omniroute-local') {
      clean = clean.split(val).join('[REDACTED]');
    }
  }
  return clean
    .replace(/Bearer\s+[A-Za-z0-9._\-+/=]{6,}/gi, 'Bearer [REDACTED]')
    .replace(/\bAIza[0-9A-Za-z_-]{16,}\b/g, '[REDACTED_KEY]')
    .replace(/\bgsk_[0-9A-Za-z_-]{16,}\b/g, '[REDACTED_KEY]')
    .replace(/\bgh[pousr]_[0-9A-Za-z_]{16,}\b/g, '[REDACTED_TOKEN]')
    .replace(/\bgithub_pat_[0-9A-Za-z_]{16,}\b/g, '[REDACTED_TOKEN]');
}

export function sanitizeSafeRecord<T>(
  input: unknown,
  maxEntries = 40
): Record<string, T> | undefined {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return undefined;
  }
  const safe = Object.create(null) as Record<string, T>;
  let count = 0;
  for (const [key, val] of Object.entries(input as Record<string, unknown>)) {
    if (
      key === '__proto__' ||
      key === 'constructor' ||
      key === 'prototype'
    ) {
      continue;
    }
    safe[key] = val as T;
    count += 1;
    if (count >= maxEntries) break;
  }
  return safe;
}

export function isLoopbackUrl(urlString: string): boolean {
  try {
    const parsed = new URL(urlString);
    const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    return (
      host === '127.0.0.1' ||
      host === 'localhost' ||
      host === '::1'
    );
  } catch {
    return false;
  }
}

function isDisallowedPrivateOrMetadataHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    host === '0.0.0.0' ||
    host === 'metadata.google.internal' ||
    host.endsWith('.internal') ||
    host.endsWith('.local') ||
    host.includes('::ffff:') ||
    host.startsWith('fe80:') ||
    host.startsWith('fc') ||
    host.startsWith('fd')
  ) {
    return true;
  }

  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!ipv4Match) return false;

  const [a, b] = [Number(ipv4Match[1]), Number(ipv4Match[2])];
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true; // Cloud IMDS link-local
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  return false;
}

export function sanitizeProviderBaseUrl(
  rawUrl: string | undefined,
  fallbackUrl: string,
  allowLocalLoopback: boolean
): string {
  const candidate = rawUrl?.trim();
  const target = candidate || fallbackUrl;

  try {
    const parsed = new URL(target);
    if (parsed.username || parsed.password) return '';
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';

    const loopback = isLoopbackUrl(parsed.toString());
    if (loopback) {
      return allowLocalLoopback ? stripTrailingSlash(parsed.toString()) : '';
    }

    if (isDisallowedPrivateOrMetadataHost(parsed.hostname)) {
      return '';
    }

    // Remote non-loopback provider endpoints must use HTTPS
    if (parsed.protocol !== 'https:') {
      return '';
    }

    return stripTrailingSlash(parsed.toString());
  } catch {
    return '';
  }
}

function stripTrailingSlash(url: string): string {
  return url.replace(/\/+$/, '');
}

export function buildProviderCandidates(
  override?: Partial<ProviderConfig>,
  env: Record<string, string | undefined> = process.env
): ProviderEndpoint[] {
  const isVercelCloud = env.VERCEL === '1';

  const allowLocal = !isVercelCloud;
  const defaultOmniroute = env.OMNIROUTE_BASE_URL || 'http://127.0.0.1:20128/v1';
  const omnirouteUrl = sanitizeProviderBaseUrl(
    override?.omnirouteBaseUrl,
    defaultOmniroute,
    allowLocal
  );
  const omnirouteKey =
    override?.omnirouteApiKey?.trim() ||
    env.OMNIROUTE_API_KEY ||
    'omniroute-local';
  const omnirouteModel =
    override?.omnirouteModel?.trim() || env.OMNIROUTE_MODEL || 'auto';

  const geminiKey =
    override?.geminiApiKey?.trim() || env.GEMINI_API_KEY || '';
  const geminiModel =
    override?.geminiModel?.trim() || 'gemini-2.5-flash';

  const groqKey = override?.groqApiKey?.trim() || env.GROQ_API_KEY || '';
  const groqModel =
    override?.groqModel?.trim() || 'llama-3.3-70b-versatile';

  const defaultOllama = env.OLLAMA_BASE_URL || 'http://localhost:11434/v1';
  const ollamaUrl = sanitizeProviderBaseUrl(
    override?.ollamaBaseUrl,
    defaultOllama,
    allowLocal
  );
  const ollamaModel =
    override?.ollamaModel?.trim() || env.OLLAMA_MODEL || 'qwen2.5-coder:7b';

  const registry: Record<AIProviderId, ProviderEndpoint | null> = {
    omniroute: omnirouteUrl
      ? {
          id: 'omniroute',
          label: 'OmniRoute',
          baseUrl: omnirouteUrl,
          apiKey: omnirouteKey,
          model: omnirouteModel,
          isLocal: isLoopbackUrl(omnirouteUrl),
        }
      : null,
    gemini: geminiKey
      ? {
          id: 'gemini',
          label: 'Gemini',
          baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
          apiKey: geminiKey,
          model: geminiModel,
          isLocal: false,
        }
      : null,
    groq: groqKey
      ? {
          id: 'groq',
          label: 'Groq',
          baseUrl: 'https://api.groq.com/openai/v1',
          apiKey: groqKey,
          model: groqModel,
          isLocal: false,
        }
      : null,
    ollama: ollamaUrl
      ? {
          id: 'ollama',
          label: 'Ollama',
          baseUrl: ollamaUrl,
          apiKey: 'ollama',
          model: ollamaModel,
          isLocal: isLoopbackUrl(ollamaUrl),
        }
      : null,
  };

  const primary = (override?.provider ||
    env.AI_PROVIDER ||
    'omniroute') as AIProviderId;

  const orderedIds: AIProviderId[] = [
    primary,
    'gemini',
    'groq',
    'omniroute',
    'ollama',
  ];

  const seen = new Set<AIProviderId>();
  const result: ProviderEndpoint[] = [];

  for (const id of orderedIds) {
    if (seen.has(id)) continue;
    seen.add(id);
    const endpoint = registry[id];
    if (!endpoint) continue;
    if (isVercelCloud && endpoint.isLocal) continue;
    result.push(endpoint);
  }

  return result;
}

export function extractJsonObject(rawText: string): unknown {
  const trimmed = rawText.trim();
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*\n?/i, '')
    .replace(/\n?```\s*$/i, '')
    .trim();

  try {
    return JSON.parse(unfenced);
  } catch {
    const start = unfenced.indexOf('{');
    const end = unfenced.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(unfenced.slice(start, end + 1));
    }
    throw new Error('Model response did not contain valid JSON.');
  }
}

export function normalizeGeneratedDiagram(
  rawJson: unknown,
  providerUsed: AIProviderId,
  modelUsed: string
): GeneratedDiagram {
  const obj = (rawJson ?? {}) as Record<string, unknown>;
  const rawNodes = Array.isArray(obj.nodes) ? obj.nodes : [];

  if (rawNodes.length === 0) {
    throw new Error('AI returned zero architecture nodes.');
  }

  const nodes: DiagramNodeData[] = rawNodes.map((item, idx) => {
    const n = (item ?? {}) as Record<string, unknown>;
    const rawId = String(n.id ?? `N${idx + 1}`).replace(/[^A-Za-z0-9_]/g, '');
    const id = rawId || `N${idx + 1}`;
    const rawCat = String(n.category ?? 'config').toLowerCase() as NodeCategory;
    const category = VALID_CATEGORIES.has(rawCat) ? rawCat : 'config';
    const rawDiff = n.diffStatus
      ? (String(n.diffStatus).toLowerCase() as DiffStatus)
      : undefined;
    const diffStatus =
      rawDiff && VALID_DIFF_STATUSES.has(rawDiff) ? rawDiff : undefined;

    return {
      id,
      label: String(n.label ?? id).slice(0, 60),
      category,
      ...(diffStatus ? { diffStatus } : {}),
      filePath: String(n.filePath ?? 'README.md'),
      summary: String(n.summary ?? 'Repository component.'),
      keyFunctions: Array.isArray(n.keyFunctions)
        ? n.keyFunctions.map((fn) => String(fn)).slice(0, 8)
        : [],
    };
  });

  const nodeIds = new Set(nodes.map((n) => n.id));

  const rawEdges = Array.isArray(obj.edges) ? obj.edges : [];
  const edges: DiagramEdgeData[] = rawEdges
    .map((item) => {
      const e = (item ?? {}) as Record<string, unknown>;
      return {
        source: String(e.source ?? '').replace(/[^A-Za-z0-9_]/g, ''),
        target: String(e.target ?? '').replace(/[^A-Za-z0-9_]/g, ''),
        label: String(e.label ?? 'calls').slice(0, 50),
        dataType: String(e.dataType ?? 'HTTP').slice(0, 20),
      };
    })
    .filter((e) => nodeIds.has(e.source) && nodeIds.has(e.target) && e.source !== e.target);

  const rawSteps = Array.isArray(obj.tourSteps) ? obj.tourSteps : [];
  const tourSteps: TourStep[] = rawSteps
    .map((item) => {
      const s = (item ?? {}) as Record<string, unknown>;
      return {
        nodeId: String(s.nodeId ?? '').replace(/[^A-Za-z0-9_]/g, ''),
        title: String(s.title ?? 'Architecture Step'),
        narration: String(s.narration ?? ''),
      };
    })
    .filter((s) => nodeIds.has(s.nodeId) && s.narration.length > 0);

  if (tourSteps.length === 0) {
    nodes.slice(0, 6).forEach((node) => {
      tourSteps.push({
        nodeId: node.id,
        title: node.label,
        narration: node.summary,
      });
    });
  }

  let mermaidCode = typeof obj.mermaidCode === 'string' ? obj.mermaidCode : '';
  if (!mermaidCode.trim()) {
    const nodeLines = nodes.map((n) => `  ${n.id}["${n.label.replace(/"/g, "'")}"]`);
    const edgeLines = edges.map(
      (e) => `  ${e.source} -->|${e.label.replace(/\|/g, '/')}| ${e.target}`
    );
    mermaidCode = ['flowchart TD', ...nodeLines, ...edgeLines].join('\n');
  }

  return {
    repoSummary:
      typeof obj.repoSummary === 'string' && obj.repoSummary.trim()
        ? obj.repoSummary.trim()
        : 'Architecture diagram generated from repository context.',
    mermaidCode: sanitizeMermaidCode(mermaidCode),
    nodes,
    edges,
    tourSteps,
    providerUsed,
    modelUsed,
  };
}

async function postChatCompletion(
  endpoint: ProviderEndpoint,
  messages: Array<{ role: 'system' | 'user'; content: string }>,
  options?: { temperature?: number; maxTokens?: number; useJsonFormat?: boolean }
): Promise<string> {
  const timeoutMs = endpoint.isLocal ? 25_000 : 45_000;
  const body: Record<string, unknown> = {
    model: endpoint.model,
    messages,
    temperature: options?.temperature ?? 0.2,
    ...(options?.maxTokens ? { max_tokens: options.maxTokens } : {}),
    ...(options?.useJsonFormat !== false
      ? { response_format: { type: 'json_object' } }
      : {}),
  };

  const res = await fetch(`${endpoint.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${endpoint.apiKey}`,
    },
    body: JSON.stringify(body),
    redirect: 'error',
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (res.status === 400 && options?.useJsonFormat !== false) {
    // Some local models/routers reject response_format: json_object
    return postChatCompletion(endpoint, messages, {
      ...options,
      useJsonFormat: false,
    });
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    const safeErr = redactSecrets(errText.slice(0, 200), [endpoint.apiKey]);
    throw new Error(`${endpoint.label} returned ${res.status}: ${safeErr}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
    model?: string;
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error(`${endpoint.label} returned an empty completion.`);
  }
  return content;
}

export async function invokeWithAutoFallback(params: {
  messages: Array<{ role: 'system' | 'user'; content: string }>;
  providerOverride?: Partial<ProviderConfig>;
  maxTokens?: number;
}): Promise<{ rawText: string; endpoint: ProviderEndpoint }> {
  const candidates = buildProviderCandidates(params.providerOverride);
  if (candidates.length === 0) {
    throw new Error(
      'No AI provider is configured for this environment. Add a free Gemini or Groq key in API Settings (or run OmniRoute/Ollama locally).'
    );
  }

  const errors: string[] = [];
  for (const endpoint of candidates) {
    try {
      const rawText = await postChatCompletion(endpoint, params.messages, {
        maxTokens: params.maxTokens,
      });
      return { rawText, endpoint };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`${endpoint.label}: ${msg}`);
    }
  }

  throw new Error(`All configured AI providers failed. ${errors.join(' | ')}`);
}
