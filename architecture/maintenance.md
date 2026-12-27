# MindWeave — Maintenance & Operations Runbook

> **Status:** Production-Ready Runbook (Cycle 2 / `v1.1` Phase 5 Gate 2 Finalized — Tier T0 Local-First Workspace)

---

## 1. Environment Variables & AI Gateway Defaults

All configuration keys are enumerated with blank values in [`.env.example`](../.env.example). Local secrets live strictly in `.env` (gitignored) and are never committed or shipped in client bundles.

| Variable | Required | Description |
|---|---|---|
| `AI_PROVIDER` | No | Default server provider (`openai`, `groq`, `google`, `anthropic`, `tokens_bd`, or `ollama`). Falls back to built-in offline demo/deterministic extraction if unset. |
| `AI_API_KEY` | No | Server-side provider API credential (not needed for local `ollama` or client BYOK usage). |
| `AI_BASE_URL` | No | Optional custom base URL (must pass canonical `isPrivateOrMetadataHost()` / `isAllowedAiBaseUrl()`: public `https://` remote or `http://localhost:11434` / `http://127.0.0.1:11434` / `http://[::1]:11434` for Ollama). Invalid `AI_BASE_URL` fails closed (`apiKey` cleared, `ai.env.invalid_base_url` logged) so server keys are never sent to default public endpoints. |
| `AI_MODEL` | No | Model override (e.g. `gpt-4o-mini`, `llama-3.3-70b-versatile`, `gemini-2.0-flash`, `claude-3-5-haiku-20241022`, `deepseek-ai/deepseek-v4.1-flash-1017`). |
| `DATABASE_URL` | No | Reserved for T1+ Postgres/Supabase cloud sync migration; unused in T0 (`IndexedDB` + `localStorage`). |

### Client-Side BYOK & Runtime AI Guardrails
- Users configure per-browser provider credentials via **BYOK Settings** (`src/components/ByokSettingsModal.tsx`), persisted solely in browser `localStorage` (`mindweave_byok_config`).
- When invoking AI Route Handlers, the browser attaches `x-mindweave-ai-config` (base64 JSON) in-memory per request.
- Server routes never persist client keys to disk/database and redact `apiKey`, `authorization`, `x-mindweave-ai-config`, `x-api-key`, `x-goog-api-key`, and `?key=` via `redactSecrets()` (`src/lib/logger.ts`) and `scrubSecretFromMessage()` (`src/lib/ai/gateway.ts`).
- `POST /api/ai/test`, `POST /api/expand`, and `POST /api/chat` use `resolveRuntimeAIConfigWithSource()` and fail closed with HTTP `400 VALIDATION_ERROR` on malformed, credential-bearing, or SSRF-violating BYOK headers.
- All outbound gateway calls run DNS preflight (`assertResolvedHostIsSafe()`), enforce `redirect: 'manual'` rejecting `3xx` redirects, and apply a default `45_000` ms total wall-clock timeout (`AbortController` signal across retries). Note: full connection-time DNS-rebinding IP pinning is a T1 egress-proxy control.
- `POST /api/ai/test` enforces a streaming UTF-8 `<= 1024`-byte body cap, `15 req/min` rate limit, `10_000` ms timeout, `maxTokens: 16`, and `maxRetries: 0`. See `ADR-007` for T0 Accepted Risks (`script-src 'unsafe-inline'` and unauthenticated `/api/ai/test`) and T1 revisit triggers.

---

## 2. Health, Readiness Probes, HTTP Security Headers & Caching Policy

| Endpoint | Purpose | Response & Headers |
|---|---|---|
| `GET /api/healthz/live` | Process liveness probe (zero external dependencies) | HTTP `200`, `Cache-Control: private, no-store`, JSON `{ "ok": true, "status": "live", "uptimeSec": <number> }` |
| `GET /api/healthz/ready` | Readiness & AI availability probe | HTTP `200`, `Cache-Control: private, no-store`, JSON `{ "ok": true, "status": "ready", "aiServerConfigured": <boolean>, "provider": <string \| null>, "demoAvailable": true }` |
| `POST /api/ai/test` | BYOK/server AI connectivity probe | `15 req/min`, `10_000` ms, `maxTokens: 16`, `<= 1024` UTF-8 bytes, `Cache-Control: private, no-store`, plain-English error codes (`AI_KEY_MISSING`, `AI_AUTH_FAILED`, `AI_MODEL_NOT_FOUND`, `RATE_LIMITED`, `AI_LOCAL_UNREACHABLE`, `AI_UPSTREAM_ERROR`) |

### HTTP Security Headers & Perimeter (`next.config.ts`)
- All routes (`/(.*)`):
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()`
  - `Strict-Transport-Security: max-age=2592000` (conservative 30-day starter without `includeSubDomains`/`preload`)
  - `Content-Security-Policy: default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-src 'self' https://www.youtube-nocookie.com; img-src 'self' data: blob:; font-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self' data: blob:` (**zero `'unsafe-eval'`**; `script-src 'unsafe-inline'` logged as T0 Accepted Risk in `ADR-007`)
- API routes (`/api/:path*`): `Cache-Control: private, no-store`.

### Caching & Rate-Limiting Posture
- **Hashed Next.js static assets (`/_next/static/*`)**: Immutable long-lived cache managed by Next.js build pipeline (zero `.js.map` source maps published).
- **Health probes & AI API routes (`/api/*`)**: `Cache-Control: private, no-store` to prevent credential/workspace leakage across edge caches.
- **Abuse & Credit Protection**: `checkRateLimit()` (`src/lib/rate-limit.ts`) applies an in-memory sliding window (`30 req/min` default; `15 req/min` on `POST /api/ai/test`) per client IP/scope, returning HTTP `429` (`RATE_LIMITED`) with `Retry-After`.
- **Graceful Shutdown & Proxy Alignment**: Stateless App Router route handlers complete in-flight requests cleanly on `SIGTERM`. When placed behind an Nginx/Cloudflare/Vercel reverse proxy, align upstream idle timeout (`<= 60s`) with server keep-alive (`65s`).

---

## 3. Deployment & Rollback Procedure (S.C.O.P.E. Deploy Rule)

1. **Pre-Deploy Verification Gate**:
   - Confirm clean working tree (`git status`) and run canonical CI / Gate 2 verification:
     ```bash
     npm run verify:connections && npm run check && npm run verify:gate2
     ```
2. **Approved Deployment Path**:
   - Push only committed code to the Git repository connected to CI (`.github/workflows/ci.yml`, which also runs `npm audit --omit=dev` and `gitleaks`) or deploy via a vetted host CLI after preview/staging smoke testing (`vercel` preview first → smoke test → `vercel promote` / `vercel --prod`).
   - Never deploy using folder-upload tools or unignored local directories.
3. **Numeric vs-Baseline Rollback Criteria**:
   Trigger immediate rollback if **any** of the following occur post-deploy:
   - `GET /api/healthz/ready` or `GET /api/healthz/live` returns HTTP `!= 200` for 2 consecutive checks.
   - Server `5xx` error rate exceeds `1%` over a 5-minute window (excluding intentional offline BYOK probes).
   - Any Content Security Policy (`CSP`) violation or uncaught JS/hydration crash occurs on `/` or Demo Workspace launch.
   - `npm run check` or `npm run verify:gate2` fails on the release commit.
4. **Rollback Procedure & Post-Deploy Data Compatibility**:
   1. Inspect recent releases: `git log --oneline -5`.
   2. Revert the regression cleanly (`git revert <bad-commit-sha>`) or roll back to the prior passing deployment (`vercel rollback <deployment-id>`).
   3. **Additive `schemaVersion: 1` compatibility:** All Cycle 2 (`v1.1`) IndexedDB workspace fields (`nodePositions`, `trail`, `groundingMode`, `branchQuestion`, `exploreLater`, `proposalStatus`, `proposalBatchId`) are optional additive extensions under `schemaVersion: 1` — rolling back to `v1.0` keeps local user workspaces safely readable without data migration loss.
   4. Re-run `npm run verify:connections && npm run check && npm run verify:gate2`.
   5. Verify `GET /api/healthz/live` and `GET /api/healthz/ready` return HTTP `200` with `Cache-Control: private, no-store` on the restored deployment.
5. **Client Workspace Recovery**:
   - Users can restore local workspaces from `.mindweave.json` exports via **Import Map**, or extract raw browser workspace JSON from the Fatal Error boundary (`src/app/error.tsx`).

---

## 4. Secret Rotation Guide

1. **Server `.env` Key Compromise or Routine Rotation**:
   - Revoke/regenerate the compromised token in the upstream provider dashboard (OpenAI, Groq, Google AI Studio, Anthropic Console, or Tokens.bd).
   - Update `AI_API_KEY` in `.env` (local) or host secret manager (staging/production).
   - Restart the Next.js server process (`npm run start`) and confirm `GET /api/healthz/ready` reports `"aiServerConfigured": true`.
2. **Client BYOK Key Rotation**:
   - Open MindWeave **BYOK Settings** (key icon in header) → click **Reset to Default / Offline** (clears `mindweave_byok_config` from `localStorage`) → enter the new key → click **Test Connection**.

---

## 5. 12-Layer Status & Revisit Triggers

Mirrored from `findings.md` (Tier T0 Local-First Flagship Workspace):

| Layer | Current Status | Revisit Trigger |
|---|---|---|
| 1. Frontend (`Next.js 16`, `React 19`, `@xyflow/react`, `elkjs`, `KaTeX`, `Archivo` + `JetBrains Mono`) | Required | Revisit if WebGL rendering for >10,000 nodes is required |
| 2. APIs & Backend (`Route Handlers`, `Zod`, `pdf-parse`, Multi-Provider Gateway, `/api/ai/test`) | Required | Revisit if async batch jobs exceed 60s request timeout |
| 3. Database & Storage (`IndexedDB` + `localStorage` fallback) | Required (Local-First) | Revisit for T1 Postgres/Supabase cloud sync or shared team workspaces |
| 4. Auth & Permissions (Local ownership + client BYOK) | Lite | Revisit when T1 cloud database persistence requires user login / sessions (`ADR-007`) |
| 5. Hosting & Deployment (Local Node.js / Git-connected Vercel & Docker) | Lite | Revisit upon public multi-tenant SaaS launch |
| 6. Cloud & Compute (Stateless Node.js runtime) | Deferred | Revisit when scanned PDF OCR or >100 concurrent heavy PDF jobs require dedicated worker queues |
| 7. CI/CD & VCS (Git Conventional Commits + `.github/workflows/ci.yml` + `gitleaks`) | Required | Revisit for multi-developer T2 staging/canary release gates |
| 8. Security & RLS (Zod bounds, YouTube ID regex, 20 MB limit, unified SSRF/DNS/redirect guards, CSP/security headers) | Required | Revisit to add Postgres Row-Level Security (RLS) & nonce CSP via `proxy.ts` upon T1 launch (`ADR-007`) |
| 9. Rate Limiting (`src/lib/rate-limit.ts` in-memory bucket) | Lite | Revisit to move to distributed Upstash Redis / Arcjet when scaling horizontally (>1 instance) |
| 10. Caching & CDN (`IndexedDB` SHA-256 chunks + Next static assets + `/api/*` `no-store`) | Lite | Revisit for distributed Redis & edge CDN tag purging at T1/T2 |
| 11. Load Balancing & Scaling (`healthz/live` & `healthz/ready`) | Deferred | Revisit when sustained traffic >50 req/sec requires connection pooling & autoscaling |
| 12. Error Tracking & Logs (`src/lib/logger.ts` redacted JSON logs) | Lite | Revisit to integrate Sentry/Datadog SDK & read-only MCP at T1 public launch |
