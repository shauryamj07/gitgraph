'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, PlugZap, ShieldCheck, Trash2, XCircle } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import {
  clearSavedSecrets,
  DEFAULT_PROVIDER_SETTINGS,
  shouldPersistKeysAcrossSessions,
} from '@/lib/cache';
import type { AIProviderId, ProviderConfig } from '@/lib/types';

const PROVIDER_LABELS: Record<AIProviderId, string> = {
  omniroute: 'OmniRoute (Local macOS Router · $0)',
  gemini: 'Google AI Studio (gemini-2.5-flash · Free Tier)',
  groq: 'Groq (llama-3.3-70b-versatile · Free Tier)',
  ollama: 'Ollama (Local Offline · $0)',
};

interface SettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  settings: ProviderConfig;
  onSave: (next: ProviderConfig, persistKeysAcrossSessions: boolean) => void;
}

export function SettingsDialog({
  open,
  onOpenChange,
  settings,
  onSave,
}: SettingsDialogProps) {
  const [draft, setDraft] = useState<ProviderConfig>(settings);
  const [persistKeys, setPersistKeys] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  useEffect(() => {
    if (open) {
      setDraft(settings);
      setPersistKeys(shouldPersistKeysAcrossSessions());
      setTestResult(null);
    }
  }, [open, settings]);

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      // Only send the fields belonging to the provider actively being tested
      const scopedPayload: Partial<ProviderConfig> = {
        provider: draft.provider,
        ...(draft.provider === 'omniroute'
          ? {
              omnirouteBaseUrl: draft.omnirouteBaseUrl,
              omnirouteApiKey: draft.omnirouteApiKey,
              omnirouteModel: draft.omnirouteModel,
            }
          : {}),
        ...(draft.provider === 'gemini'
          ? { geminiApiKey: draft.geminiApiKey, geminiModel: draft.geminiModel }
          : {}),
        ...(draft.provider === 'groq'
          ? { groqApiKey: draft.groqApiKey, groqModel: draft.groqModel }
          : {}),
        ...(draft.provider === 'ollama'
          ? { ollamaBaseUrl: draft.ollamaBaseUrl, ollamaModel: draft.ollamaModel }
          : {}),
      };
      const res = await fetch('/api/test-provider', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(scopedPayload),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (res.ok && data.ok) {
        setTestResult({
          ok: true,
          message: data.message || 'Provider connected!',
        });
      } else {
        setTestResult({
          ok: false,
          message: data.error || 'Unable to connect to provider.',
        });
      }
    } catch (err) {
      setTestResult({
        ok: false,
        message: err instanceof Error ? err.message : 'Network error.',
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-border bg-card text-card-foreground sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold">
            Free AI Provider & GitHub Settings
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            API keys default to session-only storage (<code>sessionStorage</code>,
            cleared on tab close) and never touch a database. If OmniRoute is offline
            locally, GitGraph automatically falls back to Gemini or Groq.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2 text-xs">
          <div className="space-y-1.5">
            <label htmlFor="active-provider" className="font-semibold text-foreground">
              Primary Active Provider ($0)
            </label>
            <Select
              value={draft.provider}
              onValueChange={(v) =>
                setDraft((d) => ({ ...d, provider: v as AIProviderId }))
              }
            >
              <SelectTrigger
                id="active-provider"
                aria-label="Primary Active Provider ($0)"
                className="h-9 border-border bg-background text-xs text-foreground"
              >
                <SelectValue>{PROVIDER_LABELS[draft.provider]}</SelectValue>
              </SelectTrigger>
              <SelectContent className="border-border bg-card text-foreground">
                <SelectItem value="omniroute">
                  OmniRoute (Local macOS Router · $0)
                </SelectItem>
                <SelectItem value="gemini">
                  Google AI Studio (gemini-2.5-flash · Free Tier)
                </SelectItem>
                <SelectItem value="groq">
                  Groq (llama-3.3-70b-versatile · Free Tier)
                </SelectItem>
                <SelectItem value="ollama">
                  Ollama (Local Offline · $0)
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Separator className="bg-border" />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="omniroute-url" className="font-semibold text-foreground">
                OmniRoute Base URL
              </label>
              <Input
                id="omniroute-url"
                value={draft.omnirouteBaseUrl ?? ''}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, omnirouteBaseUrl: e.target.value }))
                }
                placeholder="http://127.0.0.1:20128/v1"
                className="h-8 border-border bg-background font-mono text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="omniroute-model" className="font-semibold text-foreground">
                OmniRoute Model
              </label>
              <Input
                id="omniroute-model"
                value={draft.omnirouteModel ?? ''}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, omnirouteModel: e.target.value }))
                }
                placeholder="auto"
                className="h-8 border-border bg-background font-mono text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="gemini-key" className="font-semibold text-foreground">
                Gemini API Key (Free Fallback)
              </label>
              <Input
                id="gemini-key"
                type="password"
                autoComplete="off"
                spellCheck={false}
                value={draft.geminiApiKey ?? ''}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, geminiApiKey: e.target.value }))
                }
                placeholder="AIza..."
                className="h-8 border-border bg-background font-mono text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="groq-key" className="font-semibold text-foreground">
                Groq API Key (Free Fallback)
              </label>
              <Input
                id="groq-key"
                type="password"
                autoComplete="off"
                spellCheck={false}
                value={draft.groqApiKey ?? ''}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, groqApiKey: e.target.value }))
                }
                placeholder="gsk_..."
                className="h-8 border-border bg-background font-mono text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="ollama-url" className="font-semibold text-foreground">
                Ollama Base URL
              </label>
              <Input
                id="ollama-url"
                value={draft.ollamaBaseUrl ?? ''}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, ollamaBaseUrl: e.target.value }))
                }
                placeholder="http://localhost:11434/v1"
                className="h-8 border-border bg-background font-mono text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="ollama-model" className="font-semibold text-foreground">
                Ollama Model
              </label>
              <Input
                id="ollama-model"
                value={draft.ollamaModel ?? ''}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, ollamaModel: e.target.value }))
                }
                placeholder="qwen2.5-coder:7b"
                className="h-8 border-border bg-background font-mono text-xs"
              />
            </div>
          </div>

          <Separator className="bg-border" />

          <div className="space-y-1.5">
            <label htmlFor="github-token" className="font-semibold text-foreground">
              Optional Free GitHub Personal Access Token (5,000 req/hr)
            </label>
            <Input
              id="github-token"
              type="password"
              autoComplete="off"
              spellCheck={false}
              value={draft.githubToken ?? ''}
              onChange={(e) =>
                setDraft((d) => ({ ...d, githubToken: e.target.value }))
              }
              placeholder="ghp_... (optional)"
              className="gg-well h-8 border-transparent font-mono text-xs"
            />
          </div>

          <label className="flex cursor-pointer items-start gap-2 rounded-md border border-border/70 bg-background/60 p-2.5 text-[11px] text-muted-foreground">
            <input
              type="checkbox"
              checked={persistKeys}
              onChange={(e) => setPersistKeys(e.target.checked)}
              className="mt-0.5 rounded border-border accent-primary"
            />
            <span>
              <strong className="inline-flex items-center gap-1 font-medium text-foreground">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                Remember API keys across browser restarts
              </strong>{' '}
              (leave unchecked on shared devices so keys clear when you close this tab)
            </span>
          </label>

          {testResult ? (
            <div
              className={`flex items-start gap-2 rounded-md border p-2.5 text-xs ${
                testResult.ok
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
              }`}
            >
              {testResult.ok ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>{testResult.message}</span>
            </div>
          ) : null}
        </div>

        <DialogFooter className="flex flex-wrap items-center justify-between gap-2 pt-2">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={testing}
              onClick={() => void handleTestConnection()}
              className="border-border bg-background text-xs text-foreground hover:bg-secondary"
            >
              {testing ? (
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
              ) : (
                <PlugZap className="mr-1.5 h-3.5 w-3.5 text-primary" />
              )}
              Test Connection
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                clearSavedSecrets();
                const cleared = {
                  ...DEFAULT_PROVIDER_SETTINGS,
                  provider: draft.provider,
                };
                setDraft(cleared);
                setPersistKeys(false);
                onSave(cleared, false);
              }}
              className="text-xs text-rose-500 hover:bg-rose-500/10 hover:text-rose-400"
            >
              <Trash2 className="mr-1 h-3.5 w-3.5" />
              Clear Keys
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setDraft(DEFAULT_PROVIDER_SETTINGS)}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Reset Defaults
            </Button>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              onSave(draft, persistKeys);
              onOpenChange(false);
            }}
            className="bg-primary text-xs font-semibold text-primary-foreground hover:opacity-90"
          >
            Save Settings
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
