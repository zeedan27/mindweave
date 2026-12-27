# SOP: Security, Boundary Validation & Multi-Provider AI Gateway

## 1. Boundary Validation & Contracts
- All API route inputs (`POST /api/weave`, `/api/expand`, `/api/lens`, `/api/blindspots`, `/api/study/evaluate`, `/api/chat`, `/api/ai/test`) must validate payloads via Zod schemas in `src/lib/schemas.ts`.
- `POST /api/ai/test` validates against `AITestRequestSchema` (`.strict()`, rejecting unknown keys) and accepts either an empty request body or `{}`.
- Invalid requests fail fast with HTTP `400`, `VALIDATION_ERROR`, machine-readable `details`, and `x-request-id`.

## 2. Secret Hygiene & SSRF Prevention
- Client BYOK configuration is supplied via `x-mindweave-ai-config` (Base64-encoded UTF-8 JSON) and validated strictly against `RuntimeAIConfigSchema`.
- `resolveRuntimeAIConfigWithSource()` rejects malformed, credential-bearing (`username`/`password`), or SSRF-violating `x-mindweave-ai-config` headers with `invalidByokHeader: true` so `POST /api/ai/test`, `POST /api/expand`, and `POST /api/chat` return HTTP `400 VALIDATION_ERROR` instead of silently falling back to `server_env` or offline output.
- `isPrivateOrMetadataHost()` (single canonical helper in `src/lib/schemas.ts`) and `isAllowedAiBaseUrl()` reject embedded credentials, block private/loopback/link-local/RFC1918/CGNAT/`198.18.0.0/15`/multicast/reserved/IPv6-ULA/IPv6-link-local/IPv6-site-local/IPv6-mapped/IPv4-compatible/NAT64/6to4/IPv6-multicast/`*.internal` hosts on `https://`, and permit `http://` only on explicit loopback (`localhost`, `127.0.0.1`, `[::1]`) strictly on Ollama port `11434`.
- `resolveEnvAIConfig()` fails closed when `AI_BASE_URL` is invalid or unsafe (logging `ai.env.invalid_base_url` and clearing `apiKey` + `explicitlyConfigured`) so server keys are never silently sent to default public provider endpoints.
- Before outbound provider requests, `gateway.ts` runs `assertResolvedHostIsSafe()` DNS preflight (blocking domains resolving to private/metadata IPs; note: Node global `fetch` performs its own lookup at connect time, so strict egress-level DNS-rebinding pinning is a T1 infrastructure control), enforces `redirect: 'manual'` and explicitly rejects `3xx` responses across both Anthropic and OpenAI-compatible SDK calls, and applies a default `45_000` ms total wall-clock timeout (`AbortController` signal across retries) across Google Gemini, Anthropic, and OpenAI-compatible completions.
- `RuntimeAIConfigSchema` rejects CR/LF/control characters in `apiKey`, `baseUrl`, and `model`.
- `src/lib/logger.ts` recursively scrubs `apiKey`, `api_key`, `authorization`, `token`, and `x-mindweave-ai-config` to `[REDACTED]` before printing structured JSON logs.
- `scrubSecretFromMessage()` strips any configured `apiKey` value (raw & URI-encoded), `Bearer ...`, `x-api-key` (including single/double-quoted JSON), `x-goog-api-key`, `api_key=`, and `?key=`/`&key=` query tokens from error text before structured logging, and `classifyAiProviderError()` never echoes raw upstream error bodies or API keys back to clients.
- `frameUntrustedUserText()` escapes regex metacharacters, neutralizes opening/closing/truncated forms (including HTML5 slash-separated attributes) of all prompt delimiter tags (`user_question`, `workspace_context`, `source_segments`, `conversation_history`) to prevent cross-tag spoofing; `assessSourceCoverage()` excludes high-frequency non-domain stopwords, never falls back to bibliography-only segments, and requires `>= 2` matched tokens when a query has `>= 3` content tokens.
- All API JSON responses emit `Cache-Control: private, no-store`.

## 3. Rate Limiting
- `src/lib/rate-limit.ts` enforces a sliding-window token limit (default `30` requests per `60_000` ms per client IP/key) on AI inference routes.
- `POST /api/ai/test` enforces a stricter `15` requests per `60_000` ms sliding window (`ai-test` scope).
- Over-limit callers receive HTTP `429` with `RATE_LIMITED` and a `Retry-After` header.

## 4. Multi-Provider Gateway & JSON Self-Healing
- `src/lib/ai/gateway.ts` resolves config in priority order: (1) valid request BYOK header (`x-mindweave-ai-config`), (2) server `.env` (`AI_PROVIDER`, `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL`). `AICompletionRequest` accepts `timeoutMs?: number`, `maxRetries?: number` (`10_000` ms, `maxRetries: 0`, `maxTokens: 16` for `POST /api/ai/test`), and `jsonMode?: boolean`, enabling native JSON mode (`response_format: { type: 'json_object' }` with automatic HTTP `400` fallback `ai.json_mode.fallback` for OpenAI-compatible endpoints, and `responseMimeType: 'application/json'` for Google Gemini) and emitting structured truncation warnings (`ai.completion.truncated`) when `finish_reason === 'length'`, `stop_reason === 'max_tokens'`, or `finishReason === 'MAX_TOKENS'`.
- `classifyAiProviderError()` maps upstream failures to deterministic plain-English diagnostics and codes: `AI_KEY_MISSING` (`401`), `AI_AUTH_FAILED` (`401`), `AI_MODEL_NOT_FOUND` (`404`), `RATE_LIMITED` (`429`), `AI_LOCAL_UNREACHABLE` (`502`), and `AI_UPSTREAM_ERROR` (`502`).
- Supported providers:
  - `openai` (`https://api.openai.com/v1`, default `gpt-4o-mini`)
  - `groq` (`https://api.groq.com/openai/v1`, default `llama-3.3-70b-versatile`)
  - `google` (native `@google/generative-ai`, default `gemini-2.0-flash`)
  - `anthropic` (`https://api.anthropic.com/v1` with `anthropic-version: 2023-06-01`, default `claude-3-5-haiku-20241022`)
  - `tokens_bd` (`https://tokens.bd/v1`, default `deepseek-ai/deepseek-v4.1-flash-1017`, per `tokens-bd-api` skill)
  - `ollama` (`http://localhost:11434/v1`, default `llama3.2`, optional empty key treated as `'ollama'`)
- `src/lib/ai/json-guard.ts` performs fence-safe balanced `{...}`/`[...]` extraction (preserving triple backticks inside JSON strings), single-pass string control-char & invalid backslash escaping (e.g., LaTeX `\sqrt`, `\frac`), string-aware trailing-comma stripping, and schema-verified truncated-JSON repair fallback before Zod validation.

## 5. HTTP Security Headers & Web Perimeter
- `next.config.ts` defines deterministic response headers for all routes (`/(.*)`):
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()`
  - `Strict-Transport-Security: max-age=2592000` (conservative 30-day starter HSTS without `includeSubDomains`/`preload`)
  - `Content-Security-Policy: default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-src 'self' https://www.youtube-nocookie.com; img-src 'self' data: blob:; font-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self' data: blob:` (**zero `'unsafe-eval'`**; allows YouTube nocookie embed, FOUC theme init script, KaTeX/Tailwind inline styles, and SVG/PNG `blob:`/`data:` exports)
- All API routes (`/api/:path*`) emit `Cache-Control: private, no-store` so AI and health-probe responses never enter shared/edge caches.
