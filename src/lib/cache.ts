import { del, get, set } from 'idb-keyval';
import type { CachedDiagramRecord, ProviderConfig } from './types.ts';

const HISTORY_INDEX_KEY = 'gitdiagram-pro:history-ids';
const RECORD_PREFIX = 'gitdiagram-pro:record:';
const SETTINGS_KEY = 'gitdiagram-pro:provider-settings:v1';
const SESSION_SECRETS_KEY = 'gitdiagram-pro:session-secrets:v1';
const PERSIST_SECRETS_KEY = 'gitdiagram-pro:persist-secrets:v1';
const MAX_HISTORY_ITEMS = 25;

export const DEFAULT_PROVIDER_SETTINGS: ProviderConfig = {
  provider: 'omniroute',
  omnirouteBaseUrl: 'http://127.0.0.1:20128/v1',
  omnirouteApiKey: 'omniroute-local',
  omnirouteModel: 'auto',
  geminiApiKey: '',
  geminiModel: 'gemini-2.5-flash',
  groqApiKey: '',
  groqModel: 'llama-3.3-70b-versatile',
  ollamaBaseUrl: 'http://localhost:11434/v1',
  ollamaModel: 'qwen2.5-coder:7b',
  githubToken: '',
};

interface SecretFields {
  geminiApiKey: string;
  groqApiKey: string;
  githubToken: string;
  omnirouteApiKey: string;
}

function splitConfigSecrets(config: ProviderConfig): {
  nonSecrets: Omit<ProviderConfig, keyof SecretFields>;
  secrets: SecretFields;
} {
  const {
    geminiApiKey = '',
    groqApiKey = '',
    githubToken = '',
    omnirouteApiKey = 'omniroute-local',
    ...nonSecrets
  } = config;
  return {
    nonSecrets,
    secrets: { geminiApiKey, groqApiKey, githubToken, omnirouteApiKey },
  };
}

export function shouldPersistKeysAcrossSessions(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(PERSIST_SECRETS_KEY) === 'true';
  } catch {
    return false;
  }
}

export function loadProviderSettings(): ProviderConfig {
  if (typeof window === 'undefined') return DEFAULT_PROVIDER_SETTINGS;
  try {
    const rawMain = window.localStorage.getItem(SETTINGS_KEY);
    const parsedMain = rawMain ? (JSON.parse(rawMain) as Partial<ProviderConfig>) : {};
    const rawSession = window.sessionStorage.getItem(SESSION_SECRETS_KEY);
    const parsedSession = rawSession
      ? (JSON.parse(rawSession) as Partial<SecretFields>)
      : {};
    return {
      ...DEFAULT_PROVIDER_SETTINGS,
      ...parsedMain,
      ...parsedSession,
    };
  } catch {
    return DEFAULT_PROVIDER_SETTINGS;
  }
}

export function saveProviderSettings(
  config: ProviderConfig,
  persistKeysAcrossSessions = false
): void {
  if (typeof window === 'undefined') return;
  try {
    const { nonSecrets, secrets } = splitConfigSecrets(config);
    window.localStorage.setItem(
      PERSIST_SECRETS_KEY,
      persistKeysAcrossSessions ? 'true' : 'false'
    );
    // Store API keys in sessionStorage (cleared on tab close) unless user explicitly opts in to remember
    window.sessionStorage.setItem(SESSION_SECRETS_KEY, JSON.stringify(secrets));
    window.localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify(
        persistKeysAcrossSessions
          ? { ...nonSecrets, ...secrets }
          : {
              ...nonSecrets,
              omnirouteApiKey:
                secrets.omnirouteApiKey === 'omniroute-local'
                  ? 'omniroute-local'
                  : '',
              geminiApiKey: '',
              groqApiKey: '',
              githubToken: '',
            }
      )
    );
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearSavedSecrets(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(SESSION_SECRETS_KEY);
    window.localStorage.setItem(PERSIST_SECRETS_KEY, 'false');
    const current = loadProviderSettings();
    window.localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({
        ...current,
        omnirouteApiKey: 'omniroute-local',
        geminiApiKey: '',
        groqApiKey: '',
        githubToken: '',
      })
    );
  } catch {
    // Ignore storage errors
  }
}

export function sanitizeProviderOverrideForAi(
  config: ProviderConfig
): Omit<ProviderConfig, 'githubToken'> {
  const { githubToken: _unused, ...aiConfig } = config;
  void _unused;
  return aiConfig;
}

export async function saveCachedDiagram(
  record: CachedDiagramRecord
): Promise<void> {
  if (typeof window === 'undefined') return;
  await set(`${RECORD_PREFIX}${record.id}`, record);
  const existingIds = ((await get<string[]>(HISTORY_INDEX_KEY)) ?? []).filter(
    (id) => id !== record.id
  );
  const nextIds = [record.id, ...existingIds];
  if (nextIds.length > MAX_HISTORY_ITEMS) {
    const removed = nextIds.splice(MAX_HISTORY_ITEMS);
    await Promise.all(removed.map((id) => del(`${RECORD_PREFIX}${id}`)));
  }
  await set(HISTORY_INDEX_KEY, nextIds);
}

export async function listCachedDiagrams(): Promise<CachedDiagramRecord[]> {
  if (typeof window === 'undefined') return [];
  try {
    const ids = (await get<string[]>(HISTORY_INDEX_KEY)) ?? [];
    const records = await Promise.all(
      ids.map((id) => get<CachedDiagramRecord>(`${RECORD_PREFIX}${id}`))
    );
    return records.filter(
      (r): r is CachedDiagramRecord =>
        Boolean(r && !r.repoName.toLowerCase().includes('khaleel'))
    );
  } catch {
    return [];
  }
}

export async function deleteCachedDiagram(id: string): Promise<void> {
  if (typeof window === 'undefined') return;
  await del(`${RECORD_PREFIX}${id}`);
  const ids = ((await get<string[]>(HISTORY_INDEX_KEY)) ?? []).filter(
    (existing) => existing !== id
  );
  await set(HISTORY_INDEX_KEY, ids);
}
