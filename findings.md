# MindWeave — Research, Constraints & Layer Decisions

## 1. Legacy Codebase Audit Summary (Pre-Wipe Findings)
The previous AI-generated MindWeave implementation (scaffolded from a Z.ai boilerplate) was audited and wiped because of structural and UX defects:
- **Broken Radial Edge Routing**: Nodes placed in a 360° circle around the root hardcoded only `Position.Top` (target) and `Position.Bottom` (source) handles, causing edges to loop through cards and collide on branch expansion.
- **Template Bloat & Dead Code**: Included 40+ unused UI components, an unused Prisma/SQLite `User`/`Post` schema, an unrendered `Header.tsx`, and `.z-ai-config` / `.zscripts` scaffold artifacts.
- **Incomplete / Placeholder Features**:
  - Export button showed a toast instructing the user to take a browser screenshot (`Ctrl+Shift+S`).
  - Share button had a no-op `onClick={() => {}}`.
  - Loading overlay hardcoded YouTube-specific messages (*"Extracting video information"*) even for topic or PDF generation.
  - Root node could not be selected or queried in chat, and descriptions beyond Level 1 were hidden.

---

## 2. Confirmed Discovery Decisions (Phase 1)
1. **Feature Scope (v1.0 Flagship Suite — Phased in Vertical Slices):**
   - **Source-Grounded Citations & Timestamps:** PDF/text segment drawer highlighting exact page/paragraph excerpts; YouTube nodes carrying clickable `▶ MM:SS` timestamp pills jumping an embedded player to transcript segments.
   - **Multi-Source Knowledge Synthesis:** Drop 2+ heterogeneous sources (PDF + YouTube + topic/notes) to weave one unified map color-coded by `consensus`, `unique`, and `contradiction`.
   - **Multi-Layout Spatial Engine (`ELK.js` / D3):** Collision-free switching between Balanced Mind Map, Horizontal Logic Tree, Radial Constellation, and Academic Flowchart with directional quadrant handles (`Top`, `Right`, `Bottom`, `Left`).
   - **Semantic Cross-Links & Blind-Spot Detector:** Dashed cross-branch links (`causes`, `contradicts`, `depends_on`, `supports`, `bridges`) plus an AI graph-topology lens that detects unstated assumptions and missing perspectives.
   - **Contextual Node Lenses (1-Click):** ELI5/Analogy, Counter-Argument/Critic, First-Principles Breakdown, and Code/KaTeX Math/Mermaid Diagram node cards.
   - **Active Recall / Cloze Study Mode:** Mask child branches into `[ ? ]` recall cards, grade semantic answers, and track mastery (`mastered`, `partial`, `needs_review`).
   - **Feynman "Explain It Back" Node Challenge:** Explain any node in plain words inside the study chat; AI evaluates accuracy against grounded source segments and updates a mastery heat-map.
   - **Guided Story / Presentation Walkthrough Mode:** Step-by-step animated viewport pan/zoom tour across branches (`Prev` / `Next`) with concise narrative cues.
   - **Bi-Directional Markdown / Mermaid Live Sync:** Live outline/Mermaid drawer synchronized two-way with the spatial graph.
   - **Real High-Res Exports & Snapshots:** Client-side SVG & 4x PNG export, Markdown & Obsidian Canvas (`.canvas`) export, Anki Flashcard Deck (`.csv`) export, `.mindweave.json` workspace export/import, and compressed URL-hash snapshots.
2. **Project Tier & Persistence:** **T0 Prototype (Local-First Workspace)** — zero-login, browser `IndexedDB` (`mindweave_db`) with `localStorage` fallback plus portable file import/export.
3. **AI Provider & Key Management:** **Hybrid** — server `.env` default plus an in-app **BYOK (Bring Your Own Key) Settings Modal** supporting OpenAI, Groq, Google Gemini, Anthropic, Tokens.bd (`https://tokens.bd/v1` and `https://tokens.bd`), and Ollama / custom OpenAI-compatible endpoints, plus a built-in Interactive Demo mode when no API key is configured.

---

## 2B. Cycle 2 (v1.1) — Delta Functional Specification & Measurable Criteria

> **Cycle 2 Bet:** Follow a question wherever it leads, without leaving the map. Cycle 2 targets **v1.1** (*Foundation + Branch by Question + Trail/Focus + Easy Setup*), keeping Tier **T0 Local-First** with **zero new npm dependencies**, **zero new external services/MCPs/secrets**, and a Full Visual Redesign via `impeccable` (**Civic Transit Wayfinding**, `seed:0538bc1fb7b6aeff`, `ADR-006`).

### Runtime, Stack & Phase 2 Determination
- **Target Runtime:** `web` (desktop, tablet, mobile browser). Zero sandbox-unreachable OS/hardware boundaries; standard `/browser` verification applies.
- **Dependencies & External Services:** `0` new npm packages, `0` new external services, `0` new MCP servers, `0` new secrets. All 12 infrastructure layers remain unchanged at T0 Local-First.
- **Phase 2 Determination:** **Skipped** in Cycle 2 per Track A Continuation rules (no new external service, webhook, MCP, or secret).
- **Visual Redesign & Primary Owner Determination (Delta 1B):** User explicitly requested a **Full Visual Redesign** (*"the design is too generic"*). Cycle 2 Subphase 1B switches from a look-preserving delta to a **Full Visual Redesign** owned solely by **`impeccable`** (Table 2c default Primary Owner for expressive/distinctive product UI and redesigns, replacing Cycle 1's blended `design-taste-frontend` + `impeccable` split). After Phase 1A Checkpoint locks, Subphase 1B will execute `impeccable`'s full `new-work-world.md` workshop (`7` cultural worlds → `concept-seed` → `serve-question` visual picker + user-approved visual preview) before Gate 1.

### Pillar 1 — Foundation
1. **Permanent IDs in Markdown & Mermaid Sync**
   - Markdown export appends trailing HTML comment IDs (`<!-- id:<nodeId> -->`) on headings and bullets so outlines stay readable in Obsidian/GitHub.
   - `markdownToRootNode` resolves existing nodes by ID first, falling back to normalized topic matching only for hand-written lines lacking an ID.
   - `mermaidToRootNode` resolves existing nodes by Mermaid node ID first (normalized topic fallback), parses dashed cross-links (`-. "label" .->`), and returns `{ rootNode, crossLinks }`.
   - Round-trip edits preserve existing `anchors`, `lenses`, `mastery`, `masteryScore`, `masteryFeedback`, `branchQuestion`, `exploreLater`, and cross-link `relation`/`rationale`/`isAiSuggested`.
2. **Reversible Undo / Redo History**
   - Client-side bounded **50-step ring buffer** in Zustand storing `{ label, timestamp, rootNode, crossLinks, blindSpots, nodePositions }` (explicitly excluding immutable `sources[]` so large PDF segment arrays are never cloned on edit).
   - Keyboard shortcuts `Ctrl/Cmd+Z` (undo) and `Ctrl/Cmd+Shift+Z` / `Ctrl+Y` (redo) are ignored when focus is inside `<input>`, `<textarea>`, `<select>`, or `contenteditable` elements.
3. **Layout Stability ("Keep Old Nodes in Place")**
   - Optional per-layout pinned coordinates stored in `workspace.nodePositions[layoutMode][nodeId]`.
   - Dragging a node or adding/expanding branches preserves all existing pinned coordinates. New nodes without coordinates are placed locally near their parent (direction-aware per layout mode) using deterministic AABB collision nudging (`>= 24px` minimum gap).
   - Full `ELK.js` layout runs only on: (a) initial unpositioned load, (b) switching to an unpositioned layout mode, or (c) explicit **Tidy Layout** action (recorded as an undoable history step).
4. **Zoom by Level (Semantic LOD)**
   - Client-only rendering tiers driven by React Flow viewport zoom `z` (zero schema changes):
     - **Macro (`z < 0.55`):** title, level badge, child count, mastery status dot.
     - **Standard (`0.55 <= z < 1.05`):** + 2-line summary, `branchQuestion` badge, compact citation pills, hover quick-actions.
     - **Detail (`z >= 1.05`):** full evidence card with citations, inline KaTeX/code/flow lens preview, `exploreLater` indicator, full mastery badge.

### Pillar 2 — Explore: Branch by Question
- 4 quick question presets (*"Why did this happen?"*, *"What came next?"*, *"Who disagrees?"*, *"What should I know first?"*) plus custom question input (`1–240` chars).
- `POST /api/expand` accepts optional `question?: string` (`<= 240` chars), frames the question as untrusted user data, and returns 3–4 non-duplicate child nodes anchored to ranked source segments—or honest insufficient-source phrasing when supplied sources do not cover the question.
- Returned children carry `branchQuestion` (`<= 160` chars) and concise edge labels. Offline deterministic fallback works with zero API key.

### Pillar 3 — Don't Get Lost (Trail, Explore Later & Focus Mode)
- Ordered exploration `trail: string[]` (`<= 40` node IDs, consecutively deduplicated) persisted on the workspace with a clickable path-back breadcrumb strip.
- Per-node `exploreLater?: boolean` bookmark toggle with a quick jump list and unread count.
- **Focus Current Path** toggle folds off-path sibling branches via `collapsedIds`, snapshotting pre-focus `collapsedIds` so toggling Focus off restores exact prior collapse state (preventing Sequential Undo resets).
- **Replay Trail** synthesizes `WalkthroughStep[]` from `trail` when `trail.length >= 2` (disabled with explanatory tooltip when `< 2`) and launches Walkthrough mode.

### Pillar 4 — Easy Setup With Your Own Key
- New `POST /api/ai/test` endpoint (`15 req/min` rate limit, `10s` timeout, `maxTokens: 16`) pings the configured provider via the existing BYOK/server gateway and returns `{ provider, model, latencyMs, source }` or plain-English actionable error codes (`AI_KEY_MISSING`, `AI_AUTH_FAILED`, `AI_MODEL_NOT_FOUND`, `RATE_LIMITED`, `AI_LOCAL_UNREACHABLE`, `AI_UPSTREAM_ERROR`).
- `ByokSettingsModal` provides official provider API-key links (`rel="noopener noreferrer"`), inline **Test Connection** button + diagnostic readout, explicit browser-local privacy note (*stays in browser, passes through server memory without being saved*), explicit Ollama localhost-only note (*hosted deployments cannot reach local `localhost:11434`*), and keeps the zero-key Demo Workspace one click away.

### Pillar 5 — Community-Validated Differentiators (`last30days` Signal, Nov 26 – Dec 26, 2026)
1. **Staged AI Proposals ("Propose, Don't Overwrite")**
   - Nodes and cross-links generated by *Branch by Question*, *Expand*, or *Blind Spot Weave* arrive with `proposalStatus: 'proposed'` and a shared `proposalBatchId` (`<= 64` chars), keeping user-authored and accepted nodes visually distinct and untouched.
   - Users can **Accept Batch**, **Accept Node**, or **Discard Batch/Node** in 1 click. Every accept/discard action is recorded as an undoable history step.
2. **Strict "Source-Only" Guardrail Toggle**
   - Workspace `groundingMode: 'strict_source' | 'open_explore'` (defaults to `'strict_source'` when `sources.length > 0`, `'open_explore'` on topic-only maps).
   - Passed as `strictSourceOnly: boolean` to `POST /api/expand` and `POST /api/chat`. When active and source segments do not cover the user's question, MindWeave enforces an intentional policy refusal: emits `insufficientSource: true` and *"Not answered in your sources"* instead of filling gaps with LLM prior knowledge.
3. **Canvas Spotlight (`Ctrl+K` / `/`) & Keyboard Mind-Map Flow**
   - Instant client-side spotlight bar filtering nodes by substring query + 1-click facets (`All`, `Proposed`, `Explore Later`, `Contradictions`, `Untested`, or specific `Source`). Matching nodes highlight while non-matching branches dim (zero schema cost).
   - Keyboard authoring shortcuts (`Tab` add manual child, `Enter` add manual sibling, arrow-key focus traversal, `Escape` clear spotlight), ignored when focus is inside `<input>`, `<textarea>`, `<select>`, or `contenteditable`.
4. **Panel-Safe In-Flight Jobs**
   - Client store tracks active AI requests (`pendingJobs`) independent of drawer/popover mount state so switching tabs, collapsing drawers, or dismissing the question popover never cancels an active weave/branch request. Results land safely with a non-blocking status indicator.

### Market Signal Summary (`last30days`, Nov 26 – Dec 26, 2026)
- **Live sources retrieved:** Hacker News (`A79-ai/ampup-memory-obsidian`, `researchbook-team/ResearchBook`), Bluesky (`appsbymo.app` Synapse 1.0/1.1), GitHub (`sh4869221b/fablespindle#45`, `jacquat-jonathan/mosaic#214`, `kevcltsai/visual-agent-map#758`, `AppFlowy-IO/AppFlowy-Web#922`), plus WebSearch supplements on NotebookLM, Heptabase, Obsidian Canvas, Scrintal, Ponder, and Zotero.
- **Partial coverage note:** Reddit returned HTTP 403/500 on this network, YouTube hit a `yt-dlp` format error, TikTok/Instagram had no shortform discovery URLs, and X/Twitter was unconfigured; absence there does not imply lack of discussion.
- **Core user signals:** staged AI proposals over blind overwrites, strict verifiability over superficial auto-links, keyboard-fast spatial filtering, resilient background AI jobs, map-to-prose convergence, and local-first/MCP ownership.

### Spec-Quality Check ("Unit Tests for English")
- All qualitative goals (*stable*, *easy*, *fast*, *safe*, *clear*, *strict*) map to explicit thresholds above (`<= 240` char question, `50`-step history excluding `sources[]`, `>= 24px` AABB gap, `z < 0.55` / `0.55..1.05` / `z >= 1.05` LOD thresholds, `<= 40` trail entries, `15 req/min` / `10s` / `maxTokens: 16` test probe, `proposalStatus`/`proposalBatchId` batch acceptance, `strictSourceOnly` refusal flag).
- Ambiguity scan across Scope, Data Lifecycle, UX Flows, Quotas, Integrations/Failures, and Edge Cases: **0 open clarification blockers**.

---

## 3. Phase 0/1 Tooling & Skill Verification Inventory

### Installed & Available Locally
- `scope` (`C:\Users\Zeedan\.gemini\config\skills\scope\SKILL.md`)
- `design-taste-frontend` / `taste-skill` (`C:\Users\Zeedan\.gemini\config\skills\design-taste-frontend\SKILL.md`) — locked Cycle 1 visual tokens (`DESIGN.md`)
- `impeccable` (`C:\Users\Zeedan\.gemini\config\skills\impeccable\SKILL.md`, also copied to `C:\Users\Zeedan\.agents\skills\impeccable`) — Phase 1, 4, Track C (locked Cycle 1 visual tokens in `DESIGN.md`)
- `verification-before-completion` (`C:\Users\Zeedan\.gemini\config\skills\verification-before-completion\SKILL.md`, also copied to `C:\Users\Zeedan\.agents\skills\verification-before-completion`) — Phase 3 (all slices)
- `systematic-debugging` (`C:\Users\Zeedan\.gemini\config\skills\systematic-debugging\SKILL.md`, also copied to `C:\Users\Zeedan\.agents\skills\systematic-debugging`) — Phase 3, 5, Track B (on errors)
- `test-driven-development` (`C:\Users\Zeedan\.gemini\config\skills\test-driven-development\SKILL.md`) — Phase 3, Track B (all slices)
- `requesting-code-review` (`C:\Users\Zeedan\.gemini\config\skills\requesting-code-review\SKILL.md`) — Phase 3, 5 (pre-merge / Gate 2 adversarial review)
- `web-design-guidelines` (`C:\Users\Zeedan\.gemini\config\skills\web-design-guidelines\SKILL.md`, also copied to `C:\Users\Zeedan\.agents\skills\web-design-guidelines`) — Phase 4
- `vercel-react-best-practices` (`C:\Users\Zeedan\.gemini\config\skills\vercel-react-best-practices\SKILL.md`, also copied to `C:\Users\Zeedan\.agents\skills\vercel-react-best-practices`) — Phase 3, 4
- `tokens-bd-api` (`C:\Users\Zeedan\.gemini\config\skills\tokens-bd-api\SKILL.md`)
- `firecrawl` (`C:\Users\Zeedan\.gemini\config\skills\firecrawl\SKILL.md`)
- `baton-pass` (`C:\Users\Zeedan\.gemini\config\skills\baton-pass\SKILL.md`)

*Skill Count Check:* 9 core/UI S.C.O.P.E. skills + 3 domain/utility skills = 12 skills total, within the updated S.C.O.P.E. cap (`<= 10` core skills, `~14` total).

---

## 4. Finalized 12-Layer Decision Table (Tier: T0 Local-First Workspace)

| Layer | Status | Selected Tech | Rationale | Revisit Trigger |
|---|---|---|---|---|
| 1 Frontend | Required | Next.js 16 (App Router, React 19, TypeScript), Tailwind CSS v4, `@xyflow/react` v12, `elkjs`, `katex`, `react-markdown`, `lucide-react`, `Archivo` + `JetBrains Mono` | Interactive spatial knowledge studio with 4 layout algorithms, inline math/code/diagrams, and bi-directional Markdown/Mermaid sync | Revisit if WebGL >10,000-node rendering is needed |
| 2 APIs & Backend | Required | Next.js Route Handlers (`/api/weave`, `/api/expand`, `/api/lens`, `/api/blindspots`, `/api/study/evaluate`, `/api/chat`, `/api/ai/test`, `/api/healthz/live`, `/api/healthz/ready`), Zod validation, `pdf-parse`, YouTube transcript/metadata extractor, unified multi-provider LLM router | Deterministic JSON schema enforcement with self-healing JSON extraction | Revisit if long-running async batch jobs exceed 60s request timeout |
| 3 Database & Storage | Required (Local-First) | Browser `IndexedDB` (`mindweave_db`) with `localStorage` fallback + `.mindweave.json`, `.md`, `.canvas`, `.csv` file import/export | Zero-friction local privacy and instant responsiveness for T0 | Revisit when multi-device cloud sync or shared team workspaces (T1 Supabase/Postgres) are requested |
| 4 Auth & Permissions | Lite | Local browser workspace ownership + client-side BYOK storage (`localStorage` key `mindweave_byok_config`, never persisted server-side) | Matches T0 zero-login local-first posture while enabling user-controlled API keys | Revisit when T1 cloud database persistence requires user authentication (NextAuth/Supabase Auth) |
| 5 Hosting & Deployment | Lite | Local Node.js dev/prod server & Vercel / standalone Docker preview compatibility | Clean Git-based deployment compatibility following the S.C.O.P.E. Deploy Rule | Revisit upon public multi-tenant SaaS launch |
| 6 Cloud & Compute | Deferred | Standard stateless Node.js runtime | No dedicated GPU or background cluster needed for API-routed LLM inference and `pdf-parse` | Revisit when local OCR of scanned image PDFs or >100 concurrent heavy PDF jobs require dedicated worker queues |
| 7 CI/CD & Version Control | Required (Git + CI Lite) | Git (Conventional Commits), Vitest unit/contract tests, `tsc --noEmit`, `next build`, GitHub Actions CI workflow (`.github/workflows/ci.yml`) | Enforces deterministic verification before every slice commit | Revisit for multi-developer staging/canary pipelines at T2 |
| 8 Security & RLS | Required (Boundary & Secret Hygiene) | Zod request validation, 20 MB file upload limit (`.pdf`, `.txt`, `.md`), YouTube video ID regex allowlist (SSRF prevention), zero server logging of BYOK keys, `.gitignore` secret protection | Prevents XSS, SSRF, secret leakage, and malformed file attacks | Revisit to add Postgres Row-Level Security (RLS) policies immediately upon introducing a T1 multi-user database |
| 9 Rate Limiting | Lite | In-memory IP/session token-bucket rate limiter on `/api/*` AI routes (30 req/min default, HTTP 429 with `Retry-After` header, dry-run configurable) | Guards against accidental client loops draining AI credits | Revisit to switch to distributed Upstash Redis / Arcjet rate limiting when scaling past 1 server instance |
| 10 Caching & CDN | Lite | Client-side SHA-256 content-hash caching of extracted PDF/YouTube source chunks in IndexedDB + deterministic layout memoization | Avoids re-uploading/re-parsing sources during multi-source weaving or layout switches | Revisit to add Redis/CDN edge caching at T1/T2 |
| 11 Load Balancing & Scaling | Deferred | Health & readiness probes (`/api/healthz/live`, `/api/healthz/ready`) | Stateless route handlers scale horizontally when hosted | Revisit when sustained traffic > 50 req/sec requires connection pooling & autoscaling rules |
| 12 Error Tracking & Logs | Lite | Structured JSON logger (`src/lib/logger.ts`) with `x-request-id` correlation and automatic secret/header redaction + `progress.md` test logs | Actionable diagnostics without external telemetry vendor lock-in for T0 | Revisit to connect Sentry/Datadog read-only MCP & SDK upon T1 public launch |

---

## 5. Security & Threat Sketch
Even as a T0 local-first application, MindWeave handles untrusted files, external URLs, LLM-generated content, and user API keys:

| Critical Asset | Threat Vector | Deterministic Mitigation |
|---|---|---|
| **BYOK & Server AI API Keys** | Accidental leakage in browser bundles, error responses, structured logs, or git commits | Server keys live solely in `.env` (gitignored). Client BYOK configs travel over `x-mindweave-ai-config` only to the user's own Next.js server route in memory, are scrubbed by the logger (`[REDACTED]`), and are never echoed back in responses or stored server-side. |
| **YouTube Ingestion Route** | SSRF or arbitrary external URL probing via `/api/weave` | Strict 11-character YouTube video ID allowlist regex (`^[a-zA-Z0-9_-]{11}$`); server only queries official YouTube video/transcript endpoints by validated `videoId`, never fetching arbitrary user-supplied URLs. |
| **PDF & Text Uploads** | Memory exhaustion, zip/object bombs, or unsupported executable uploads | Enforce extension + MIME validation (`.pdf`, `.txt`, `.md`), strict 20 MB per-file and 45,000-char prompt-slice ceiling, and safe server-side `pdf-parse` parsing in `try/catch` returning typed `400`/`422` errors. |
| **LLM-Generated Markdown / Code / Mermaid** | Stored/reflected XSS via `<script>` or malicious `javascript:` links in AI responses or imported `.mindweave.json` | Render Markdown strictly through `react-markdown` without raw HTML (`skipHtml` / no `rehype-raw`), validate Mermaid syntax safely inside sandboxed SVG (`securityLevel: 'strict'`), and validate all imported workspace JSON files via Zod before hydration. |
| **Malformed LLM JSON Outputs** | Runtime crashes when an upstream model wraps JSON in prose or drops required fields | Use a deterministic JSON extractor + Zod repair/validation layer (`src/lib/ai/json-guard.ts`) that strips markdown fences, enforces schema defaults, and returns structured `AI_SCHEMA_INVALID` errors on failure. |
| **Public `/api/*` Credit Drain** | Accidental client retry storms exhausting Groq/OpenAI/Tokens.bd wallet | Sliding-window in-memory token bucket rate limiter (`30 req/min` per IP) returning HTTP `429` with `Retry-After` header, plus `AbortController` cancellation on client requests. |
| **`POST /api/ai/test` Abuse / SSRF / Key Leak** *(Cycle 2)* | Arbitrary internal-host probing, brute-force key testing, or secret echo in diagnostics | Enforce `isAllowedAiBaseUrl`, `15 req/min` rate limit, `10s` timeout, `maxTokens: 16`, `[REDACTED]` structured logging, and zero raw API key echo in responses or errors. |
| **Branch-by-Question Injection & Hallucinated Evidence** *(Cycle 2)* | Malicious custom question steering prompts or fabricating unsupported claims | Enforce `<= 240` char Zod bound, untrusted-data prompt framing, Zod output validation, and intentional `strictSourceOnly` policy refusal (`insufficientSource: true`, *"Not answered in your sources"*) when source segments lack coverage. |

---

## 6. Backlog (Future Cycles)

Items parked beyond Cycle 2 (`v1.1`). Promote into `task_plan.md` at the start of future Continuation cycles:

| ID | Release / Track | Type | Item | Priority / Revisit Trigger | Notes / Guardrails |
|---|---|---|---|---|---|
| `BL-01` | `v1.2` (Cycle 3, Track A) | Feature | **Beyond the Source** (arXiv, Semantic Scholar, Wikipedia lookup + confirm-to-branch) | Next cycle after v1.1 ships | Requires explicit host allowlist in SSRF guard, per-service rate caps, untrusted-text framing, and provenance badges (*your source* / *outside source* / *AI knowledge*). |
| `BL-02` | `v1.2` (Cycle 3, Track A) | Feature | **Peek, then Branch** (hover/tap term explanation before adding node) | Cycle 3 | Reuse existing node/lens UI patterns; low cost. |
| `BL-03` | `v1.2` (Cycle 3, Track A) | Feature | **Proof Layer** (deterministic quote verifier + optional AI support pass + PDF page highlight) | Cycle 3 | Deterministic hyphen/whitespace-tolerant matcher costs zero AI calls; page highlighting requires storing original PDF `Blob` in IndexedDB (watch 5×20 MB quota). Label *Supported* ≠ factually true. |
| `BL-04` | `v1.2` (Cycle 3, Track A) | Feature | **Ask the Map** (connect two ideas with evidence-backed path + dashed missing links) | Cycle 3 | Highlight shortest/supported path; render gaps dashed. |
| `BL-05` | `v1.3` (Cycle 4, Track A) | Feature | **Shareable Recipes** (Research Paper & History recipes + Timeline view) | Cycle 4 | Bumps `schemaVersion: 1 → 2` (auto-upgrade v1→v2 on load). Configurable Zod link/lens types; zero code execution; show prompts before import/use. |
| `BL-06` | `v2.0` (Cycle 5+, Track A) | Feature | **Custom & AI-Drafted Recipes** (export/import recipe files, Codebase & Exam Prep recipes) | After v1.3 validates format | Test rule: if History needs special code, recipe format isn't flexible enough yet. |
| `BL-07` | `v2.0` (Cycle 5+, Track A) | Feature | **Study Layer** (Rebuild From Memory, Living Memory SM-2/FSRS queue, Exam Mode mark counts, Lecture Braid) | Cycle 5+ | Optional module enabled by Exam Prep recipe; Exam Mode shows counts, never predictions; test caption quality for Lecture Braid. |
| `BL-08` | `v2.0` (Cycle 5+, Track A) | Feature | **Further Out** (Scan Anything OCR, Evidence Matrix table, Personal Atlas, Sandboxed Playable Nodes, Study Circle file exchange) | Cycle 5+ | Playable Nodes must run sandboxed with no API key/network access; Study Circle omits source files by default. |
| `BL-09` | Backlog (Unscheduled) | Feature | **Wow Features** (*Discover It Yourself*, *Break It*, *Edge of Knowledge*, *Infinite Dive*, *Collide*, *Debate Room*, *Living Map*, *Time Machine*, *Scout*) | First trial: hand-write 5 *Discover It Yourself* points | Label reconstructed steps & reasoning; *Scout* requires a hard spend limit on the user's key. |
| `BL-10` | Backlog (Debt) | Debt | **Export & URL Sharing Fidelity** (full Mermaid SVG rendering in `RichBlockRenderer`, richer SVG/PNG exports with KaTeX/badges, compressed view-only URL hashes) | Revisit during v1.2/v1.3 | Currently regex flow-step parser (`<= 6` edges) and raw Base64 hash. |
| `BL-11` | `v1.2` (Cycle 3, Track A) | Feature | **Converge: Trail/Branch to Cited Brief** | Cycle 3 (pairs with `BL-03` Proof Layer) | Compile selected branch or Exploration Trail into a structured Markdown brief where every claim links to exact node ID + verified source quote. |
| `BL-12` | `v1.2`/`v1.3` (Cycle 3–4, Track A) | Feature | **Zotero / BibTeX `.bib` Import & Local Audio Walkthrough** | Cycle 3–4 | Parse `.bib` metadata/citation keys + browser Web Speech / optional local TTS narration of Exploration Trail. |
| `BL-13` | `v2.0` (Cycle 5+, Track A) | Feature | **Local MCP Bridge** | Cycle 5+ | Expose local MindWeave maps over MCP so external coding/research agents (Claude, Cursor, Obsidian) can query or propose nodes using permanent IDs. |
| `BL-14` | `v1.1` (Cycle 2, Phase 5) | Debt | **Deduplicate Gateway SSRF Host Check** (`src/lib/ai/gateway.ts`) | **Resolved (`4bf300c`)** | Consolidated `isPrivateOrMetadataHost()` into `src/lib/schemas.ts`, fixing `fc`/`fd` public HTTPS domain false positives. |
| `BL-15` | `v1.2` (Cycle 3, Track B/A) | Debt | **Preserve Non-`'root'` Imported Root IDs in Sync** (`src/lib/sync/markdown-mermaid.ts`) | Next cleanup / Track B | `markdownToRootNode` / `mermaidToRootNode` currently normalize root node ID to `'root'`; preserve `existingRoot.id` so imported workspaces keep root `crossLinks` and `nodePositions`. |
| `BL-16` | `v1.2` (Cycle 3, Track B/A) | Debt | **Fail-Closed `invalidByokHeader` on Remaining Legacy AI Routes** (`/api/blindspots`, `/api/lens`, `/api/study/evaluate`, `/api/weave`) | Next cleanup / Track B | `/api/ai/test`, `/api/expand`, and `/api/chat` return `400 VALIDATION_ERROR` on invalid BYOK headers; align the 4 Cycle 1 routes to `resolveRuntimeAIConfigWithSource()`. |

### Explicit Non-Goals ("Not now")
- Hosted multi-tenant SaaS service
- User accounts / authentication / cloud database
- Live multiplayer collaboration
- Gamified streaks or badges
