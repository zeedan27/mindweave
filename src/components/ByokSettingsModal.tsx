'use client';

import { useEffect, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Play,
  PlugZap,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { AIProviderId, ApiErrorCode, RuntimeAIConfig } from '@/lib/schemas';
import { encodeByokHeader } from '@/lib/storage/workspace-db';
import { useWorkspaceStore } from '@/store/workspace-store';

export interface ConnectionTestResult {
  status: 'success' | 'error';
  title: string;
  detail: string;
  code?: ApiErrorCode;
}

const PROVIDER_LABELS: Record<AIProviderId, string> = {
  openai: 'OpenAI',
  groq: 'Groq',
  google: 'Google Gemini',
  anthropic: 'Anthropic Claude',
  tokens_bd: 'Tokens.bd Gateway',
  ollama: 'Ollama (Local)',
};

const ERROR_CODE_TITLES: Partial<Record<ApiErrorCode, string>> = {
  AI_KEY_MISSING: 'No API Key Configured',
  AI_AUTH_FAILED: 'API Key Rejected',
  AI_MODEL_NOT_FOUND: 'Model Not Found',
  AI_LOCAL_UNREACHABLE: 'Local Ollama Unreachable',
  RATE_LIMITED: 'Rate Limit Reached',
  VALIDATION_ERROR: 'Invalid Configuration',
  AI_UPSTREAM_ERROR: 'Provider Request Failed',
};

const ERROR_CODE_GUIDANCE: Partial<Record<ApiErrorCode, string>> = {
  AI_KEY_MISSING: 'Paste a provider API key above, or open the Demo Workspace to explore offline.',
  AI_AUTH_FAILED: 'Check that your key was copied completely and has not been revoked.',
  AI_MODEL_NOT_FOUND: 'Leave Model Override blank to use the default model, or verify the exact model ID.',
  AI_LOCAL_UNREACHABLE:
    'Start Ollama locally (ollama serve) or switch to a cloud provider or the Demo Workspace.',
  RATE_LIMITED: 'Wait a few seconds before testing the connection again.',
  VALIDATION_ERROR: 'Use a public https:// base URL (or http://localhost:11434/v1 for local Ollama).',
  AI_UPSTREAM_ERROR: 'Confirm the provider status and your network connection, then retry.',
};

export function formatConnectionTestResult(
  httpStatus: number,
  payload: unknown
): ConnectionTestResult {
  const obj = payload && typeof payload === 'object' ? (payload as Record<string, unknown>) : null;

  if (httpStatus >= 200 && httpStatus < 300 && obj?.ok === true && obj.data && typeof obj.data === 'object') {
    const data = obj.data as Record<string, unknown>;
    const providerId = typeof data.provider === 'string' ? data.provider : 'openai';
    const providerLabel =
      providerId in PROVIDER_LABELS ? PROVIDER_LABELS[providerId as AIProviderId] : providerId;
    const model = typeof data.model === 'string' ? data.model : 'default';
    const latencyMs = typeof data.latencyMs === 'number' && Number.isFinite(data.latencyMs) ? Math.round(data.latencyMs) : 0;
    const sourceLabel = data.source === 'byok' ? 'your browser key' : 'server .env';

    return {
      status: 'success',
      title: `Connected to ${providerLabel}`,
      detail: `Verified model ${model} in ${latencyMs} ms using ${sourceLabel}.`,
    };
  }

  const errObj =
    obj?.error && typeof obj.error === 'object' ? (obj.error as Record<string, unknown>) : null;
  const rawCode = typeof errObj?.code === 'string' ? (errObj.code as ApiErrorCode) : 'AI_UPSTREAM_ERROR';
  const serverMessage =
    typeof errObj?.message === 'string' && errObj.message.trim().length > 0
      ? errObj.message.trim()
      : '';
  const fallbackGuidance =
    ERROR_CODE_GUIDANCE[rawCode] || 'Verify your provider settings and try again.';

  return {
    status: 'error',
    code: rawCode,
    title: ERROR_CODE_TITLES[rawCode] || 'Connection Test Failed',
    detail: serverMessage ? `${serverMessage} ${fallbackGuidance}` : fallbackGuidance,
  };
}

const PROVIDER_OPTIONS: Array<{
  id: AIProviderId;
  label: string;
  defaultBaseUrl: string;
  defaultModel: string;
  needsKey: boolean;
  hint: string;
  docsUrl: string;
  docsLabel: string;
}> = [
  {
    id: 'openai',
    label: 'OpenAI',
    defaultBaseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    needsKey: true,
    hint: 'Standard OpenAI Chat Completions key (sk-...).',
    docsUrl: 'https://platform.openai.com/api-keys',
    docsLabel: 'Get OpenAI key',
  },
  {
    id: 'groq',
    label: 'Groq',
    defaultBaseUrl: 'https://api.groq.com/openai/v1',
    defaultModel: 'llama-3.3-70b-versatile',
    needsKey: true,
    hint: 'Fast Llama 3.3 inference via GroqCloud.',
    docsUrl: 'https://console.groq.com/keys',
    docsLabel: 'Get Groq key',
  },
  {
    id: 'google',
    label: 'Google Gemini',
    defaultBaseUrl: '',
    defaultModel: 'gemini-2.0-flash',
    needsKey: true,
    hint: 'Google AI Studio Gemini key (AIza...).',
    docsUrl: 'https://aistudio.google.com/apikey',
    docsLabel: 'Get Gemini key',
  },
  {
    id: 'anthropic',
    label: 'Anthropic Claude',
    defaultBaseUrl: 'https://api.anthropic.com/v1',
    defaultModel: 'claude-3-5-haiku-20241022',
    needsKey: true,
    hint: 'Anthropic Messages API key (sk-ant-...).',
    docsUrl: 'https://console.anthropic.com/settings/keys',
    docsLabel: 'Get Anthropic key',
  },
  {
    id: 'tokens_bd',
    label: 'Tokens.bd Gateway',
    defaultBaseUrl: 'https://tokens.bd/v1',
    defaultModel: 'deepseek-ai/deepseek-v4.1-flash-1017',
    needsKey: true,
    hint: '45+ frontier models with one tok_live_... key via https://tokens.bd/v1.',
    docsUrl: 'https://tokens.bd',
    docsLabel: 'Get Tokens.bd key',
  },
  {
    id: 'ollama',
    label: 'Ollama (Local)',
    defaultBaseUrl: 'http://localhost:11434/v1',
    defaultModel: 'llama3.2',
    needsKey: false,
    hint: 'Local OpenAI-compatible runtime on localhost:11434 (no API key needed).',
    docsUrl: 'https://ollama.com/download',
    docsLabel: 'Install Ollama',
  },
];

export default function ByokSettingsModal() {
  const {
    byokModalOpen,
    setByokModalOpen,
    byokConfig,
    updateByokConfig,
    loadDemoWorkspace,
  } = useWorkspaceStore(
    useShallow((s) => ({
      byokModalOpen: s.byokModalOpen,
      setByokModalOpen: s.setByokModalOpen,
      byokConfig: s.byokConfig,
      updateByokConfig: s.updateByokConfig,
      loadDemoWorkspace: s.loadDemoWorkspace,
    }))
  );

  useEffect(() => {
    if (!byokModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setByokModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [byokModalOpen, setByokModalOpen]);

  if (!byokModalOpen) return null;

  const formKey = `${byokConfig.provider}:${byokConfig.model || ''}:${byokConfig.baseUrl || ''}:${byokConfig.apiKey ? '1' : '0'}`;

  return (
    <ByokSettingsForm
      key={formKey}
      initialConfig={byokConfig}
      onClose={() => setByokModalOpen(false)}
      onSave={(next) => {
        updateByokConfig(next);
        setByokModalOpen(false);
      }}
      onClear={() => {
        updateByokConfig({ provider: 'openai', explicitlyConfigured: false });
        setByokModalOpen(false);
      }}
      onOpenDemo={() => {
        setByokModalOpen(false);
        void loadDemoWorkspace();
      }}
    />
  );
}

function ByokSettingsForm({
  initialConfig,
  onClose,
  onSave,
  onClear,
  onOpenDemo,
}: {
  initialConfig: RuntimeAIConfig;
  onClose: () => void;
  onSave: (config: RuntimeAIConfig) => void;
  onClear: () => void;
  onOpenDemo: () => void;
}) {
  const [provider, setProvider] = useState<AIProviderId>(initialConfig.provider);
  const [apiKey, setApiKey] = useState(initialConfig.apiKey || '');
  const [baseUrl, setBaseUrl] = useState(initialConfig.baseUrl || '');
  const [model, setModel] = useState(initialConfig.model || '');
  const [showKey, setShowKey] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<ConnectionTestResult | null>(null);
  const testAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      testAbortRef.current?.abort();
    };
  }, []);

  const activeMeta = PROVIDER_OPTIONS.find((p) => p.id === provider) || PROVIDER_OPTIONS[0];

  const clearStaleResult = () => {
    if (testAbortRef.current) {
      testAbortRef.current.abort();
      testAbortRef.current = null;
      setIsTesting(false);
    }
    if (testResult) setTestResult(null);
  };

  const handleTestConnection = async () => {
    testAbortRef.current?.abort();
    const controller = new AbortController();
    testAbortRef.current = controller;

    setIsTesting(true);
    setTestResult(null);

    const draftConfig: RuntimeAIConfig = {
      provider,
      apiKey: apiKey.trim() || undefined,
      baseUrl: baseUrl.trim() || undefined,
      model: model.trim() || undefined,
      explicitlyConfigured: Boolean(apiKey.trim() || provider === 'ollama'),
    };

    const headers: Record<string, string> = {
      'content-type': 'application/json',
    };
    const encoded = encodeByokHeader(draftConfig);
    if (encoded) {
      headers['x-mindweave-ai-config'] = encoded;
    }

    try {
      const response = await fetch('/api/ai/test', {
        method: 'POST',
        headers,
        body: '{}',
        signal: controller.signal,
      });
      const payload = await response.json().catch(() => null);
      if (controller.signal.aborted) return;
      setTestResult(formatConnectionTestResult(response.status, payload));
    } catch (err) {
      if (controller.signal.aborted) return;
      setTestResult({
        status: 'error',
        code: 'AI_UPSTREAM_ERROR',
        title: 'Network Error',
        detail:
          err instanceof Error && err.message
            ? `Could not reach MindWeave test endpoint (${err.message}). Check your connection and retry.`
            : 'Could not reach MindWeave test endpoint. Check your connection and retry.',
      });
    } finally {
      if (testAbortRef.current === controller) {
        testAbortRef.current = null;
        setIsTesting(false);
      }
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const nextConfig: RuntimeAIConfig = {
      provider,
      apiKey: apiKey.trim() || undefined,
      baseUrl: baseUrl.trim() || undefined,
      model: model.trim() || undefined,
      explicitlyConfigured: Boolean(apiKey.trim() || provider === 'ollama'),
    };
    onSave(nextConfig);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55"
      role="dialog"
      aria-modal="true"
      aria-labelledby="byok-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-md border-2 overflow-hidden max-h-[92vh] flex flex-col"
        style={{
          backgroundColor: 'var(--mw-card)',
          borderColor: 'var(--mw-border-strong)',
          boxShadow: 'var(--mw-shadow-lift)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Jet-Black Enamel Header */}
        <div
          className="px-5 py-3.5 border-b-2 flex items-center justify-between gap-4"
          style={{
            backgroundColor: 'var(--mw-header)',
            borderColor: 'var(--mw-header-border)',
            color: 'var(--mw-header-ink)',
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-9 h-9 rounded-md border flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--mw-signal-blue)',
                borderColor: 'var(--mw-header-ink)',
                color: 'var(--mw-primary-ink)',
              }}
            >
              <KeyRound className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 id="byok-modal-title" className="text-base font-bold leading-tight truncate">
                AI Provider & Key Settings
              </h2>
              <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--mw-header-muted)' }}>
                Use your own API key, server .env defaults, or explore offline.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-md border flex items-center justify-center hover:opacity-80 shrink-0"
            style={{
              borderColor: 'var(--mw-header-border)',
              color: 'var(--mw-header-ink)',
            }}
            aria-label="Close AI settings"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-4 overflow-y-auto overscroll-contain mw-scroll">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <label htmlFor="ai-provider-select" className="text-xs font-bold">
                Provider
              </label>
              <a
                href={activeMeta.docsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold underline"
                style={{ color: 'var(--mw-signal-blue)' }}
              >
                {activeMeta.docsLabel}
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            </div>
            <select
              id="ai-provider-select"
              value={provider}
              onChange={(e) => {
                setProvider(e.target.value as AIProviderId);
                clearStaleResult();
              }}
              className="w-full h-10 px-3 rounded-md border-2 text-sm font-medium"
              style={{
                backgroundColor: 'var(--mw-card)',
                borderColor: 'var(--mw-border-strong)',
                color: 'var(--mw-ink)',
              }}
            >
              {PROVIDER_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
            <p className="text-xs mt-1.5" style={{ color: 'var(--mw-muted)' }}>
              {activeMeta.hint}
            </p>
          </div>

          {provider === 'ollama' && (
            <div
              className="p-3 rounded-md border-2 border-dashed text-xs leading-relaxed"
              style={{
                backgroundColor: 'var(--mw-proposal-bg)',
                borderColor: 'var(--mw-proposal-border)',
                color: 'var(--mw-amber-ink)',
              }}
            >
              <strong className="font-bold">Localhost only:</strong>{' '}
              <code className="font-mono">http://localhost:11434/v1</code> works when MindWeave runs
              on your own machine. Hosted web deployments cannot reach a local Ollama server.
            </div>
          )}

          {activeMeta.needsKey && (
            <div>
              <label htmlFor="ai-api-key-input" className="block text-xs font-bold mb-1.5">
                API Key
              </label>
              <div className="relative flex items-center">
                <input
                  id="ai-api-key-input"
                  name="aiApiKey"
                  type={showKey ? 'text' : 'password'}
                  autoComplete="off"
                  spellCheck={false}
                  value={apiKey}
                  onChange={(e) => {
                    setApiKey(e.target.value);
                    clearStaleResult();
                  }}
                  placeholder="Paste API key (stored locally in your browser)…"
                  className="w-full h-10 pl-3 pr-10 rounded-md border-2 text-sm font-mono"
                  style={{
                    backgroundColor: 'var(--mw-card)',
                    borderColor: 'var(--mw-border-strong)',
                    color: 'var(--mw-ink)',
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowKey((s) => !s)}
                  className="absolute right-2 p-1.5 rounded-sm"
                  style={{ color: 'var(--mw-muted)' }}
                  aria-label={showKey ? 'Hide API key' : 'Show API key'}
                >
                  {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="ai-model-input" className="block text-xs font-bold mb-1.5">
                Model Override (optional)
              </label>
              <input
                id="ai-model-input"
                name="aiModel"
                type="text"
                autoComplete="off"
                spellCheck={false}
                value={model}
                onChange={(e) => {
                  setModel(e.target.value);
                  clearStaleResult();
                }}
                placeholder={activeMeta.defaultModel}
                className="w-full h-10 px-3 rounded-md border-2 text-xs font-mono"
                style={{
                  backgroundColor: 'var(--mw-card)',
                  borderColor: 'var(--mw-border)',
                  color: 'var(--mw-ink)',
                }}
              />
            </div>

            <div>
              <label htmlFor="ai-baseurl-input" className="block text-xs font-bold mb-1.5">
                Base URL (optional)
              </label>
              <input
                id="ai-baseurl-input"
                name="aiBaseUrl"
                type="url"
                autoComplete="off"
                spellCheck={false}
                value={baseUrl}
                onChange={(e) => {
                  setBaseUrl(e.target.value);
                  clearStaleResult();
                }}
                placeholder={activeMeta.defaultBaseUrl || 'Default SDK endpoint'}
                className="w-full h-10 px-3 rounded-md border-2 text-xs font-mono"
                style={{
                  backgroundColor: 'var(--mw-card)',
                  borderColor: 'var(--mw-border)',
                  color: 'var(--mw-ink)',
                }}
              />
            </div>
          </div>

          {/* Inline Test Connection Action */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => void handleTestConnection()}
              disabled={isTesting}
              className="h-9 px-3.5 rounded-md border-2 text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-60"
              style={{
                backgroundColor: 'var(--mw-panel)',
                borderColor: 'var(--mw-border-strong)',
                color: 'var(--mw-ink)',
              }}
            >
              {isTesting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  Testing Connection…
                </>
              ) : (
                <>
                  <PlugZap className="w-3.5 h-3.5" style={{ color: 'var(--mw-signal-blue)' }} aria-hidden="true" />
                  Test Connection
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenDemo}
              className="h-9 px-3 rounded-md border-2 text-xs font-semibold inline-flex items-center gap-1.5"
              style={{
                backgroundColor: 'var(--mw-card)',
                borderColor: 'var(--mw-border)',
                color: 'var(--mw-ink)',
              }}
            >
              <Play className="w-3 h-3" style={{ color: 'var(--mw-emerald)' }} aria-hidden="true" />
              Open Demo Workspace
            </button>
          </div>

          {testResult && (
            <div
              role={testResult.status === 'success' ? 'status' : 'alert'}
              className="flex items-start gap-2.5 p-3 rounded-md border-2 text-xs leading-relaxed"
              style={
                testResult.status === 'success'
                  ? {
                      backgroundColor: 'var(--mw-emerald-bg)',
                      borderColor: 'var(--mw-emerald)',
                      color: 'var(--mw-emerald)',
                    }
                  : {
                      backgroundColor: 'var(--mw-crimson-bg)',
                      borderColor: 'var(--mw-crimson)',
                      color: 'var(--mw-crimson)',
                    }
              }
            >
              {testResult.status === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <div className="min-w-0">
                <div className="font-bold">{testResult.title}</div>
                <div className="mt-0.5" style={{ color: 'var(--mw-ink)' }}>
                  {testResult.detail}
                </div>
              </div>
            </div>
          )}

          {/* Browser-local Privacy Statement */}
          <div
            className="flex items-start gap-2.5 p-3 rounded-md border text-xs leading-relaxed"
            style={{
              backgroundColor: 'var(--mw-bg)',
              borderColor: 'var(--mw-border)',
              color: 'var(--mw-muted)',
            }}
          >
            <ShieldCheck
              className="w-4 h-4 shrink-0 mt-0.5"
              style={{ color: 'var(--mw-emerald)' }}
              aria-hidden="true"
            />
            <span>
              Your key stays in browser <code className="font-mono">localStorage</code>, passes
              through server memory only during active requests, is never saved on disk server-side,
              and is scrubbed from all logs.
            </span>
          </div>

          <div
            className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t"
            style={{ borderColor: 'var(--mw-border)' }}
          >
            <button
              type="button"
              onClick={onClear}
              className="px-3 h-10 rounded-md border-2 text-xs font-semibold hover:opacity-80"
              style={{ borderColor: 'var(--mw-border)', color: 'var(--mw-muted)' }}
            >
              Reset to Default / Offline
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 h-10 rounded-md border-2 text-sm font-semibold"
                style={{ borderColor: 'var(--mw-border-strong)', color: 'var(--mw-ink)' }}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 h-10 rounded-md border-2 text-sm font-bold transition-colors"
                style={{
                  backgroundColor: 'var(--mw-primary)',
                  borderColor: 'var(--mw-border-strong)',
                  color: 'var(--mw-primary-ink)',
                }}
              >
                Save Provider
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
