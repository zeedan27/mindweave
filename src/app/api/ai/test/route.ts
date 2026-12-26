import { NextRequest } from 'next/server';
import {
  PROVIDER_DEFAULTS,
  classifyAiProviderError,
  isLiveAIConfigured,
  isSafeGatewayBaseUrl,
  resolveRuntimeAIConfigWithSource,
  runAICompletion,
  scrubSecretFromMessage,
} from '@/lib/ai/gateway';
import { apiError, apiSuccess, createRequestId, logger } from '@/lib/logger';
import { checkRateLimit, getClientRateLimitKey } from '@/lib/rate-limit';
import { AITestRequestSchema, AITestResponseDataSchema } from '@/lib/schemas';

export async function POST(request: NextRequest) {
  const requestId = createRequestId();
  const rl = checkRateLimit(getClientRateLimitKey(request.headers, 'ai-test'), 15, 60_000);
  if (!rl.allowed) {
    return apiError(
      'RATE_LIMITED',
      'Too many connection tests. Wait a moment and try again.',
      requestId,
      429,
      { retryAfterSec: rl.retryAfterSec }
    );
  }

  const contentLength = Number(request.headers.get('content-length') || '0');
  if (Number.isFinite(contentLength) && contentLength > 1024) {
    return apiError('VALIDATION_ERROR', 'Connection test request body is too large.', requestId, 400);
  }

  let rawText = '';
  try {
    rawText = await request.text();
  } catch {
    return apiError('VALIDATION_ERROR', 'Could not read connection test request body.', requestId, 400);
  }

  if (rawText.length > 1024) {
    return apiError('VALIDATION_ERROR', 'Connection test request body is too large.', requestId, 400);
  }

  if (rawText.trim().length > 0) {
    let body: unknown;
    try {
      body = JSON.parse(rawText);
    } catch {
      return apiError('VALIDATION_ERROR', 'Invalid JSON body for connection test.', requestId, 400);
    }
    const parsed = AITestRequestSchema.safeParse(body);
    if (!parsed.success) {
      return apiError('VALIDATION_ERROR', 'Invalid connection test payload.', requestId, 400);
    }
  }

  const { config, source, invalidByokHeader, invalidByokReason } =
    resolveRuntimeAIConfigWithSource(request.headers);

  if (invalidByokHeader) {
    logger.warn('ai.test.invalid_byok', { requestId, reason: invalidByokReason });
    return apiError(
      'VALIDATION_ERROR',
      invalidByokReason || 'Invalid AI configuration header.',
      requestId,
      400
    );
  }

  if (config.baseUrl && !isSafeGatewayBaseUrl(config.baseUrl, config.provider)) {
    return apiError(
      'VALIDATION_ERROR',
      'Custom AI baseUrl must use a public https:// endpoint (or http://localhost for Ollama).',
      requestId,
      400
    );
  }

  if (!isLiveAIConfigured(config) || source === 'none') {
    return apiError(
      'AI_KEY_MISSING',
      'No API key is configured. Add a provider key in Settings or open the Demo Workspace.',
      requestId,
      401
    );
  }

  const model = config.model || PROVIDER_DEFAULTS[config.provider].defaultModel;
  const startedAt = Date.now();

  try {
    await runAICompletion({
      config,
      systemPrompt: 'Reply with OK.',
      userPrompt: 'Ping',
      temperature: 0,
      maxTokens: 16,
      timeoutMs: 10_000,
      maxRetries: 0,
    });

    const latencyMs = Math.max(0, Date.now() - startedAt);
    const data = AITestResponseDataSchema.parse({
      provider: config.provider,
      model,
      latencyMs,
      source,
    });

    logger.info('ai.test.succeeded', {
      requestId,
      provider: config.provider,
      model,
      source,
      latencyMs,
    });
    return apiSuccess(data, requestId, 200);
  } catch (err) {
    const classified = classifyAiProviderError(err, config);
    const safeErr = scrubSecretFromMessage(
      err instanceof Error ? err.message : 'Connection probe failed',
      config.apiKey
    );
    logger.warn('ai.test.failed', {
      requestId,
      provider: config.provider,
      code: classified.code,
      status: classified.status,
      errorMessage: safeErr,
    });
    return apiError(
      classified.code,
      classified.message,
      requestId,
      classified.status,
      classified.retryAfterSec ? { retryAfterSec: classified.retryAfterSec } : undefined
    );
  }
}
