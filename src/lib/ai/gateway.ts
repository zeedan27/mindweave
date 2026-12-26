import OpenAI from 'openai';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { isReferenceSegment } from '@/lib/ingestion/segment-ranker';
import { logger } from '@/lib/logger';
import {
  AIProviderId,
  AIProviderIdSchema,
  ApiErrorCode,
  RuntimeAIConfig,
  RuntimeAIConfigSchema,
  SourceSegment,
  isAllowedAiBaseUrl,
} from '@/lib/schemas';

export interface ProviderMeta {
  id: AIProviderId;
  label: string;
  defaultBaseUrl: string;
  defaultModel: string;
  requiresKey: boolean;
}

export const PROVIDER_DEFAULTS: Record<AIProviderId, ProviderMeta> = {
  openai: {
    id: 'openai',
    label: 'OpenAI',
    defaultBaseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    requiresKey: true,
  },
  groq: {
    id: 'groq',
    label: 'Groq',
    defaultBaseUrl: 'https://api.groq.com/openai/v1',
    defaultModel: 'llama-3.3-70b-versatile',
    requiresKey: true,
  },
  google: {
    id: 'google',
    label: 'Google Gemini',
    defaultBaseUrl: '',
    defaultModel: 'gemini-2.0-flash',
    requiresKey: true,
  },
  anthropic: {
    id: 'anthropic',
    label: 'Anthropic Claude',
    defaultBaseUrl: 'https://api.anthropic.com/v1',
    defaultModel: 'claude-3-5-haiku-20241022',
    requiresKey: true,
  },
  tokens_bd: {
    id: 'tokens_bd',
    label: 'Tokens.bd Gateway',
    defaultBaseUrl: 'https://tokens.bd/v1',
    defaultModel: 'deepseek-ai/deepseek-v4.1-flash-1017',
    requiresKey: true,
  },
  ollama: {
    id: 'ollama',
    label: 'Ollama (Local)',
    defaultBaseUrl: 'http://localhost:11434/v1',
    defaultModel: 'llama3.2',
    requiresKey: false,
  },
};

export type AIConfigSource = 'byok' | 'server_env' | 'none';

export interface ResolvedAIConfigResult {
  config: RuntimeAIConfig;
  source: AIConfigSource;
  invalidByokHeader: boolean;
  invalidByokReason?: string;
}

function hasEmbeddedUrlCredentials(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return Boolean(parsed.username || parsed.password);
  } catch {
    return false;
  }
}

function isPrivateOrMetadataHost(host: string): boolean {
  const lower = host.toLowerCase();
  if (
    lower === 'localhost' ||
    lower === '0.0.0.0' ||
    lower === 'metadata.google.internal' ||
    lower.endsWith('.internal') ||
    lower === '::1' ||
    lower === '[::1]' ||
    lower === '::' ||
    lower === '[::]'
  ) {
    return true;
  }
  const bare = lower.startsWith('[') && lower.endsWith(']') ? lower.slice(1, -1) : lower;
  if (
    bare.startsWith('fc') ||
    bare.startsWith('fd') ||
    bare.startsWith('fe80:') ||
    bare.startsWith('::ffff:')
  ) {
    return true;
  }
  if (
    bare.startsWith('127.') ||
    bare.startsWith('169.254.') ||
    bare.startsWith('10.') ||
    bare.startsWith('192.168.') ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(bare) ||
    /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(bare)
  ) {
    return true;
  }
  return false;
}

export function isSafeGatewayBaseUrl(rawUrl: string, provider: AIProviderId): boolean {
  if (!isAllowedAiBaseUrl(rawUrl) || hasEmbeddedUrlCredentials(rawUrl)) {
    return false;
  }
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'https:') {
      return !isPrivateOrMetadataHost(parsed.hostname);
    }
    if (parsed.protocol === 'http:') {
      return (
        provider === 'ollama' &&
        (parsed.hostname === 'localhost' ||
          parsed.hostname === '127.0.0.1' ||
          parsed.hostname === '[::1]')
      );
    }
    return false;
  } catch {
    return false;
  }
}

function isLocalhostUrl(rawUrl?: string): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl);
    return (
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1' ||
      parsed.hostname === '[::1]'
    );
  } catch {
    return false;
  }
}

function parseByokHeaderDetailed(headerValue: string | null): {
  config: RuntimeAIConfig | null;
  invalidReason?: string;
} {
  if (!headerValue || headerValue.trim().length === 0) {
    return { config: null };
  }
  const trimmedHeader = headerValue.trim();
  if (trimmedHeader.length > 4096) {
    return { config: null, invalidReason: 'BYOK configuration header is too large.' };
  }
  try {
    const jsonStr = Buffer.from(trimmedHeader, 'base64').toString('utf8');
    const raw = JSON.parse(jsonStr) as unknown;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return { config: null, invalidReason: 'BYOK configuration header must be a JSON object.' };
    }
    const rawObj = raw as Record<string, unknown>;
    const rawBaseUrl =
      typeof rawObj.baseUrl === 'string' && rawObj.baseUrl.trim().length > 0
        ? rawObj.baseUrl.trim()
        : undefined;

    if (rawBaseUrl && hasEmbeddedUrlCredentials(rawBaseUrl)) {
      return {
        config: null,
        invalidReason: 'Custom AI baseUrl must not include embedded username or password credentials.',
      };
    }

    const normalized = {
      ...rawObj,
      apiKey:
        typeof rawObj.apiKey === 'string' && rawObj.apiKey.trim().length > 0
          ? rawObj.apiKey.trim()
          : undefined,
      baseUrl: rawBaseUrl,
      model:
        typeof rawObj.model === 'string' && rawObj.model.trim().length > 0
          ? rawObj.model.trim()
          : undefined,
      explicitlyConfigured: true,
    };
    const parsed = RuntimeAIConfigSchema.safeParse(normalized);
    if (!parsed.success) {
      const baseUrlIssue = parsed.error.issues.find((i) => i.path.includes('baseUrl'));
      if (baseUrlIssue) {
        return {
          config: null,
          invalidReason:
            'Custom AI baseUrl must use https:// or http://localhost / http://127.0.0.1 (private/metadata IPs are blocked).',
        };
      }
      return {
        config: null,
        invalidReason: 'Invalid BYOK configuration header. Verify provider, model, and Base URL fields.',
      };
    }
    if (parsed.data.baseUrl && !isSafeGatewayBaseUrl(parsed.data.baseUrl, parsed.data.provider)) {
      return {
        config: null,
        invalidReason:
          parsed.data.provider === 'ollama'
            ? 'Custom Ollama baseUrl must use https:// (public) or http://localhost / http://127.0.0.1.'
            : 'Custom AI baseUrl must use a public https:// endpoint (localhost, private, and metadata IPs are blocked).',
      };
    }
    if (parsed.data.provider !== 'ollama' && !parsed.data.apiKey) {
      return {
        config: null,
        invalidReason: 'API key is required for the selected BYOK provider.',
      };
    }
    return { config: parsed.data };
  } catch {
    return { config: null, invalidReason: 'Malformed BYOK configuration header.' };
  }
}

export function parseByokHeader(headerValue: string | null): RuntimeAIConfig | null {
  return parseByokHeaderDetailed(headerValue).config;
}

function resolveEnvAIConfig(): RuntimeAIConfig {
  const rawProvider = process.env.AI_PROVIDER?.trim() || 'openai';
  const providerParsed = AIProviderIdSchema.safeParse(rawProvider);
  const provider: AIProviderId = providerParsed.success ? providerParsed.data : 'openai';
  const apiKey = process.env.AI_API_KEY?.trim() || undefined;
  const rawBaseUrl = process.env.AI_BASE_URL?.trim() || undefined;
  const baseUrl = rawBaseUrl && isSafeGatewayBaseUrl(rawBaseUrl, provider) ? rawBaseUrl : undefined;
  const model = process.env.AI_MODEL?.trim() || undefined;

  return {
    provider,
    apiKey,
    baseUrl,
    model,
    explicitlyConfigured: Boolean(apiKey || process.env.AI_PROVIDER?.trim() === 'ollama'),
  };
}

export function resolveRuntimeAIConfigWithSource(headers?: Headers): ResolvedAIConfigResult {
  const rawHeader = headers ? headers.get('x-mindweave-ai-config') : null;
  if (rawHeader && rawHeader.trim().length > 0) {
    const detailed = parseByokHeaderDetailed(rawHeader);
    if (detailed.invalidReason) {
      return {
        config: { provider: 'openai', explicitlyConfigured: false },
        source: 'none',
        invalidByokHeader: true,
        invalidByokReason: detailed.invalidReason,
      };
    }
    if (detailed.config && (detailed.config.apiKey || detailed.config.provider === 'ollama')) {
      return {
        config: detailed.config,
        source: 'byok',
        invalidByokHeader: false,
      };
    }
  }

  const envConfig = resolveEnvAIConfig();
  return {
    config: envConfig,
    source: isLiveAIConfigured(envConfig) ? 'server_env' : 'none',
    invalidByokHeader: false,
  };
}

export function resolveRuntimeAIConfig(headers?: Headers): RuntimeAIConfig {
  return resolveRuntimeAIConfigWithSource(headers).config;
}

export function isLiveAIConfigured(config: RuntimeAIConfig): boolean {
  if (config.provider === 'ollama') {
    return Boolean(config.explicitlyConfigured);
  }
  return Boolean(config.apiKey && config.apiKey.trim().length > 0);
}

export interface AICompletionRequest {
  config: RuntimeAIConfig;
  systemPrompt: string;
  userPrompt: string;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
  timeoutMs?: number;
  maxRetries?: number;
}

export async function runAICompletion(req: AICompletionRequest): Promise<string> {
  const {
    config,
    systemPrompt,
    userPrompt,
    history = [],
    temperature = 0.4,
    maxTokens = 4096,
    jsonMode = false,
    timeoutMs,
    maxRetries,
  } = req;
  const defaults = PROVIDER_DEFAULTS[config.provider];
  const model = config.model || defaults.defaultModel;

  if (!isLiveAIConfigured(config)) {
    throw new Error('AI_KEY_MISSING');
  }

  if (config.provider === 'google') {
    const genAI = new GoogleGenerativeAI(config.apiKey || '');
    const genModel = genAI.getGenerativeModel({ model });
    const geminiHistory = history.map((msg) => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }],
    }));

    const chat = genModel.startChat({
      history: geminiHistory,
      generationConfig: {
        temperature,
        maxOutputTokens: maxTokens,
        ...(jsonMode ? { responseMimeType: 'application/json' } : {}),
      },
    });

    const promptText = `${systemPrompt}\n\n${userPrompt}`;
    const result = await chat.sendMessage(
      promptText,
      timeoutMs !== undefined && timeoutMs > 0 ? { timeout: timeoutMs } : undefined
    );
    const finishReason = result.response.candidates?.[0]?.finishReason;
    if (finishReason === 'MAX_TOKENS') {
      logger.warn('ai.completion.truncated', {
        provider: 'google',
        model,
        finishReason: 'MAX_TOKENS',
      });
    }
    return result.response.text();
  }

  if (config.provider === 'anthropic') {
    const parsedAnthropicUrl = new URL(config.baseUrl || defaults.defaultBaseUrl);
    const cleanPath = parsedAnthropicUrl.pathname.replace(/\/+$/, '');
    parsedAnthropicUrl.pathname = cleanPath.endsWith('/v1')
      ? `${cleanPath}/messages`
      : `${cleanPath}/v1/messages`;
    const messagesUrl = parsedAnthropicUrl.toString();
    const useTimeout = timeoutMs !== undefined && timeoutMs > 0;
    const controller = useTimeout ? new AbortController() : null;
    const timer = controller && useTimeout ? setTimeout(() => controller.abort(), timeoutMs) : null;

    try {
      const response = await fetch(messagesUrl, {
        method: 'POST',
        redirect: 'manual',
        headers: {
          'content-type': 'application/json',
          'x-api-key': config.apiKey || '',
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model,
          max_tokens: maxTokens,
          temperature,
          system: systemPrompt,
          messages: [
            ...history.map((m) => ({ role: m.role, content: m.content })),
            { role: 'user', content: userPrompt },
          ],
        }),
        ...(controller ? { signal: controller.signal } : {}),
      });

      if (!response.ok) {
        void response.body?.cancel().catch(() => undefined);
        const err = new Error(`Anthropic API error (${response.status})`) as Error & {
          status?: number;
          headers?: Headers;
        };
        err.status = response.status;
        err.headers = response.headers;
        throw err;
      }

      const payload = (await response.json()) as {
        content?: Array<{ type: string; text?: string }>;
        stop_reason?: string;
      };
      if (payload.stop_reason === 'max_tokens') {
        logger.warn('ai.completion.truncated', {
          provider: 'anthropic',
          model,
          finishReason: 'max_tokens',
        });
      }
      return payload.content?.find((b) => b.type === 'text')?.text ?? '';
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  // OpenAI, Groq, Tokens.bd, Ollama via OpenAI-compatible SDK
  const baseURL = config.baseUrl || defaults.defaultBaseUrl;
  const client = new OpenAI({
    apiKey: config.apiKey || 'ollama',
    baseURL,
    maxRetries: maxRetries ?? 2,
    ...(timeoutMs !== undefined && timeoutMs > 0 ? { timeout: timeoutMs } : {}),
  });

  const basePayload = {
    model,
    temperature,
    max_tokens: maxTokens,
    messages: [
      { role: 'system' as const, content: systemPrompt },
      ...history.map((m) => ({ role: m.role, content: m.content })),
      { role: 'user' as const, content: userPrompt },
    ],
  };

  let completion;
  if (jsonMode) {
    try {
      completion = await client.chat.completions.create({
        ...basePayload,
        response_format: { type: 'json_object' },
      });
    } catch (err) {
      const isBadRequest =
        err !== null &&
        typeof err === 'object' &&
        'status' in err &&
        (err as { status?: unknown }).status === 400;
      if (!isBadRequest) throw err;
      logger.warn('ai.json_mode.fallback', { provider: config.provider, model });
      completion = await client.chat.completions.create(basePayload);
    }
  } else {
    completion = await client.chat.completions.create(basePayload);
  }

  if (completion.choices[0]?.finish_reason === 'length') {
    logger.warn('ai.completion.truncated', {
      provider: config.provider,
      model,
      finishReason: 'length',
    });
  }

  return completion.choices[0]?.message?.content ?? '';
}

export function scrubSecretFromMessage(message: string, apiKey?: string): string {
  let scrubbed = message;
  if (apiKey && apiKey.length >= 4) {
    scrubbed = scrubbed.split(apiKey).join('[REDACTED]');
    const encoded = encodeURIComponent(apiKey);
    if (encoded !== apiKey) {
      scrubbed = scrubbed.split(encoded).join('[REDACTED]');
    }
  }
  return scrubbed
    .replace(/Bearer\s+[^\s"']+/gi, 'Bearer [REDACTED]')
    .replace(/(x-api-key\s*[:=]\s*)[^\s"',;]+/gi, '$1[REDACTED]')
    .replace(/(api_key\s*=\s*)[^\s&"',;]+/gi, '$1[REDACTED]');
}

export interface ClassifiedAiError {
  code: ApiErrorCode;
  status: number;
  message: string;
  retryAfterSec?: number;
}

function readNumericHeader(headers: unknown, name: string): number | undefined {
  if (!headers || typeof headers !== 'object') return undefined;
  const h = headers as { get?: (key: string) => string | null } & Record<string, unknown>;
  const raw = typeof h.get === 'function' ? h.get(name) : h[name];
  if (raw === null || raw === undefined) return undefined;
  const parsed = Number(raw);
  if (Number.isFinite(parsed) && parsed > 0) {
    return Math.min(300, Math.ceil(parsed));
  }
  if (typeof raw === 'string') {
    const dateMs = Date.parse(raw);
    if (Number.isFinite(dateMs)) {
      const deltaSec = Math.ceil((dateMs - Date.now()) / 1000);
      if (deltaSec > 0) return Math.min(300, deltaSec);
    }
  }
  return undefined;
}

export function classifyAiProviderError(err: unknown, config: RuntimeAIConfig): ClassifiedAiError {
  const providerLabel = PROVIDER_DEFAULTS[config.provider].label;
  const model = config.model || PROVIDER_DEFAULTS[config.provider].defaultModel;
  const errObj = err && typeof err === 'object' ? (err as Record<string, unknown>) : null;
  const rawMsg = err instanceof Error ? err.message : String(err ?? '');
  const errName = err instanceof Error ? err.name : '';
  const causeObj =
    errObj?.cause && typeof errObj.cause === 'object'
      ? (errObj.cause as Record<string, unknown>)
      : null;
  const networkCode =
    (typeof errObj?.code === 'string' && errObj.code) ||
    (typeof causeObj?.code === 'string' && causeObj.code) ||
    '';

  const status =
    (typeof errObj?.status === 'number' && errObj.status) ||
    (typeof errObj?.statusCode === 'number' && errObj.statusCode) ||
    undefined;

  if (rawMsg === 'AI_KEY_MISSING' || !isLiveAIConfigured(config)) {
    return {
      code: 'AI_KEY_MISSING',
      status: 401,
      message: 'No API key is configured. Add a provider key in Settings or open the Demo Workspace.',
    };
  }

  if (
    status === 401 ||
    status === 403 ||
    /incorrect api key|invalid api key|unauthorized|authentication failed/i.test(rawMsg)
  ) {
    return {
      code: 'AI_AUTH_FAILED',
      status: 401,
      message: `Authentication failed for ${providerLabel}. Double-check that your API key is valid and has not expired.`,
    };
  }

  if (status === 404 || /model.*(?:not found|does not exist)/i.test(rawMsg)) {
    return {
      code: 'AI_MODEL_NOT_FOUND',
      status: 404,
      message: `Model "${model}" was not found for ${providerLabel}. Verify the model name in Settings${
        config.provider === 'ollama' ? ' or pull it locally with ollama pull' : ''
      }.`,
    };
  }

  if (status === 429 || /rate limit|quota exceeded|too many requests/i.test(rawMsg)) {
    return {
      code: 'RATE_LIMITED',
      status: 429,
      message: `${providerLabel} rate limit or quota was exceeded. Wait a moment or check your provider usage limits.`,
      retryAfterSec: readNumericHeader(errObj?.headers, 'retry-after'),
    };
  }

  const isLocalTarget = config.provider === 'ollama' || isLocalhostUrl(config.baseUrl);
  const isConnectionOrTimeout =
    networkCode === 'ECONNREFUSED' ||
    networkCode === 'ECONNRESET' ||
    networkCode === 'ENOTFOUND' ||
    networkCode === 'ETIMEDOUT' ||
    errName === 'AbortError' ||
    errName === 'APIConnectionError' ||
    errName === 'APIConnectionTimeoutError' ||
    /fetch failed|connection error|econnrefused|timed?\s*out|aborted/i.test(rawMsg);

  if (!status && isLocalTarget && isConnectionOrTimeout) {
    const localHost = (() => {
      if (!config.baseUrl) return 'localhost:11434';
      try {
        return new URL(config.baseUrl).host || 'localhost';
      } catch {
        return 'localhost';
      }
    })();
    return {
      code: 'AI_LOCAL_UNREACHABLE',
      status: 502,
      message:
        config.provider === 'ollama'
          ? `Could not reach local Ollama on ${localHost}. Ensure Ollama is running locally (hosted deployments cannot reach your computer’s localhost).`
          : `Could not reach local endpoint ${localHost} for ${providerLabel}. Ensure the service is running locally.`,
    };
  }

  if (
    errName === 'AbortError' ||
    errName === 'APIConnectionTimeoutError' ||
    /timed?\s*out/i.test(rawMsg)
  ) {
    return {
      code: 'AI_UPSTREAM_ERROR',
      status: 502,
      message: `Connection to ${providerLabel} timed out. Check your network or custom Base URL.`,
    };
  }

  return {
    code: 'AI_UPSTREAM_ERROR',
    status: 502,
    message: `Could not complete request with ${providerLabel}${
      status ? ` (HTTP ${status})` : ''
    }. Check your Base URL, provider status, and network connection.`,
  };
}

const COVERAGE_STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'are', 'was', 'were', 'been',
  'have', 'has', 'had', 'not', 'but', 'can', 'will', 'how', 'what', 'when', 'where',
  'which', 'who', 'why', 'into', 'about', 'than', 'then', 'them', 'they', 'their',
  'there', 'these', 'those', 'does', 'did', 'its', 'our', 'your', 'you', 'also',
  'is', 'am', 'be', 'do', 'to', 'of', 'in', 'on', 'at', 'by', 'as', 'or', 'an', 'it',
  // Branch-by-Question preset cue words
  'happen', 'happened', 'came', 'next', 'disagree', 'disagrees', 'should', 'know',
  'first', 'explain', 'tell', 'summarize',
  // Source meta-words
  'paper', 'source', 'sources', 'document', 'text', 'video', 'section', 'chapter',
  'page', 'author', 'authors', 'say', 'says', 'mention', 'mentions',
]);

function stemCoverageToken(token: string): string {
  if (token.length >= 5) {
    return token.replace(/(?:ing|ed|es|s|e)$/, '');
  }
  return token;
}

function extractCoverageTokens(text: string): string[] {
  const tokens = text
    .toLowerCase()
    .split(/[^a-z0-9_]+/)
    .filter((t) => t.length >= 2 && !COVERAGE_STOPWORDS.has(t))
    .map(stemCoverageToken)
    .filter((t) => t.length >= 2);
  return Array.from(new Set(tokens));
}

export function assessSourceCoverage(
  primaryQuery: string,
  fallbackContext: string,
  segments?: SourceSegment[]
): { hasCoverage: boolean; matchedSegments: SourceSegment[] } {
  if (!segments || segments.length === 0) {
    return { hasCoverage: false, matchedSegments: [] };
  }

  const bodySegments = segments.filter((s) => !isReferenceSegment(s));
  const pool = bodySegments.length > 0 ? bodySegments : segments;

  const primaryTokens = extractCoverageTokens(primaryQuery);
  const queryTokens =
    primaryTokens.length > 0 ? primaryTokens : extractCoverageTokens(fallbackContext);
  if (queryTokens.length === 0) {
    return { hasCoverage: false, matchedSegments: [] };
  }

  const scored = pool
    .map((seg, index) => {
      const words = new Set(extractCoverageTokens(`${seg.heading || ''} ${seg.text}`));
      let score = 0;
      for (const token of queryTokens) {
        if (words.has(token)) score += 1;
      }
      return { seg, score, index };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index);

  return {
    hasCoverage: scored.length > 0,
    matchedSegments: scored.map((entry) => entry.seg),
  };
}

export function frameUntrustedUserText(tagName: string, text: string): string {
  const closePattern = new RegExp(`</\\s*${tagName}(?:\\s+[^>]*)?\\s*>`, 'gi');
  const safe = text.replace(closePattern, '[escaped]');
  return `<${tagName}>\n${safe}\n</${tagName}>`;
}
