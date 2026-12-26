# MindWeave — Progress & Verification Log

> **Archived History:** Detailed Cycle 1 execution logs (Phases 0–5, PDF ingestion hardening, coordinate-aware multi-column extraction, and 2026-12-26 S.C.O.P.E. config upgrade) live in [`architecture/archive/cycle-01.md`](architecture/archive/cycle-01.md).

## Cycle 1 Milestone Summary (v1.0 — Complete)
- **Phases 0–5 Complete:** Clean-room S.C.O.P.E. rebuild delivering the 10-feature T0 local-first MindWeave studio (Multi-Source Weaving, Source-Grounded Citations & YouTube Timestamps, 4-Mode `ELK.js` Spatial Engine, AI Node Expansion, 4 Node Lenses, Semantic Cross-Links & Blind Spots, Active Recall Cloze & Feynman Grader, Guided Walkthrough, Bi-Directional Markdown/Mermaid Sync, Multi-Format Exports, Offline Demo & Hybrid BYOK Gateway).
- **Post-Launch Upgrades (Cycle 1):** Hardened live-AI JSON repair/truncation handling and coordinate-aware multi-column PDF extraction (`pdfjs-dist` + whole-document relevance ranking).
- **S.C.O.P.E. Alignment (2026-12-26):** Upgraded `AGENTS.md`, `.agents/hooks.json` (`config-protection` + `typecheck-at-stop`), `package.json` (`check` / `check:fast`), `.github/workflows/ci.yml` (SHA-pinned + `gitleaks`), and logged `ADR-003`. Last green baseline: `npm run check` (`5/5` test files, `27/27` tests, `next build` green), `verify:connections`, `verify:gate2`.

---

## Cycle 2 (v1.1) — Track A: Delta S.C.O.P.E.

### 2026-12-26 — Delta Subphase 1A: Cycle Rollover, Functional & Schema Specification
- **Cycle Rollover:** Archived full Cycle 1 `task_plan.md` and `progress.md` (`38,900` bytes) to `architecture/archive/cycle-01.md`.
- **Law & Spec Updates:**
  - `AGENTS.md`: Updated `Current Cycle & Phase` to `Cycle 2 — Subphase 1A (Delta Specification — v1.1)`.
  - `findings.md`: Added Section `2B` locking `v1.1` scope (*Foundation*, *Branch by Question*, *Don't Get Lost / Trail*, *Easy Setup with BYOK*), measurable criteria, `web` runtime & skipped Phase 2 determination, 2 new security threat rows (`POST /api/ai/test` and *Branch by Question* prompt injection), and structured `## 6. Backlog (Future Cycles)` covering `v1.2`, `v1.3`, `v2.0`, *Wow Features*, debt, and explicit non-goals.
  - `architecture/schemas.md`: Added `schemaVersion: 1`-compatible optional fields (`branchQuestion`, `exploreLater`, `nodePositions`, `trail`), ephemeral `WorkspaceHistoryEntry`, `POST /api/expand` optional `question`, `POST /api/ai/test` probe contract, additive `ApiErrorCode` values, and Markdown/Mermaid sync ID-preservation contract.
  - `architecture/decisions.md`: Logged `ADR-004` (additive `schemaVersion: 1`, Markdown `<!-- id:... -->` comments, per-layout pinned coordinates + local AABB placement, skipped Phase 2).
  - `task_plan.md`: Reset to Cycle 2 (`v1.1`) Macro Blueprint with Delta 1A ready for Phase 1A Checkpoint and Phases 1B–5 kept as high-level placeholders.
- **Verification:**
  - `git status -s` -> zero files modified in `src/`, `tools/`, `tests/`, `DESIGN.md`, or `PRODUCT.md`.
  - Literal clarification-tag check across `findings.md`, `architecture/schemas.md`, `task_plan.md` -> `ZERO_OPEN_CLARIFICATIONS_OK` (exit `0`).
  - `npm run verify:gate2` -> `ALL_GATE_2_CHECKS_PASSED` (exit `0`).
  - `AGENTS.md` budget check -> `{ agentsLines: 97, agentsBytes: 12093 }` (exit `0`).

### 2026-12-26 — Delta Subphase 1A (Finalized): `last30days` Signal + Full Visual Redesign Routing
- **`last30days` Research Run (`7c60905d8852439ca3dfce7ce027ca40`):** Live evidence from Hacker News (14 stories), Bluesky (12 posts), GitHub (14 items), and WebSearch supplements appended to `~/Documents/Last30Days/ai-mind-map-spatial-note-taking-paper-reading-tools-raw-v3.md`. Partial coverage noted honestly: Reddit blocked (HTTP 403/500), YouTube `yt-dlp` format error, TikTok/Instagram empty, X unconfigured.
- **Scope Additions (`ADR-005`):**
  - `findings.md`: Added **Pillar 5** (*Staged AI Proposals*, *Strict Source-Only Toggle*, *Canvas Spotlight & Keyboard Flow*, *Panel-Safe In-Flight Jobs*), Market Signal Summary, Backlog `BL-11`–`BL-13`, and switched Delta 1B to a **Full Visual Redesign** owned solely by **`impeccable`**.
  - `architecture/schemas.md`: Added `ProposalStatus`, `GroundingMode`, optional `proposalStatus`/`proposalBatchId` on `MindMapNode` and `CrossLink`, `groundingMode` on `MindMapWorkspace`, and `strictSourceOnly`/`insufficientSource` on `/api/expand` and `/api/chat`.
  - `task_plan.md`: Updated Delta 1A checklist and Subphase 1B Full Visual Redesign placeholder.
- **Verification:**
  - `git status -s` -> zero files modified in `src/`, `tools/`, `tests/`, `DESIGN.md`, or `PRODUCT.md`.
  - Literal clarification-tag check (`findings.md`, `architecture/schemas.md`, `task_plan.md`) -> `ZERO_OPEN_CLARIFICATIONS_OK` (exit `0`).
  - `npm run verify:gate2` -> `ALL_GATE_2_CHECKS_PASSED` (exit `0`).
  - `AGENTS.md` budget check -> `{ agentsLines: 97, agentsBytes: 12093 }` (exit `0`).

### 2026-12-26 — Delta Subphase 1B: Full Visual Redesign (`Civic Transit Wayfinding`) & Gate 1 Prep
- **Decision Logged:** `ADR-006` in `architecture/decisions.md`.
- **Visual-World Roll:** `impeccable concept-seed --scope direction --mode operate` (`seed:0538bc1fb7b6aeff`); live 5-card visual picker served via `serve-question`; user selected **Civic Transit Wayfinding** (`kind: "assigned"`) with explicit override (*"Make the lines connecting the nodes curve rather than straight"*); telemetry recorded (`choice recorded`).
- **Artifacts Updated:** `.impeccable/mocks/decision/assigned.html` (curved cubic Bezier SVG routes), `impeccable` surface brief (`src/app/page.tsx` with 6-block `## Direction contract`), `DESIGN.md` (Cycle 2 replacement seed), `PRODUCT.md`, `.agents/rules/ui-components.md`, `AGENTS.md`, and `task_plan.md` (Gate 1 Hard Stop).
- **Verification:**
  - `impeccable.cmd surface-brief write/read src/app/page.tsx` -> persisted `.impeccable\surfaces\src-app-page-tsx.md` with all 6 Direction Contract blocks and `seed:0538bc1fb7b6aeff` (exit `0`).
  - `git status -s` -> zero files modified in `src/`, `tools/`, or `tests/`.
  - `npm run verify:gate2` -> `ALL_GATE_2_CHECKS_PASSED` (exit `0`).
  - Clarification-tag scan & `AGENTS.md` budget -> `{ clarificationsOk: true, agentsLines: 97, agentsBytes: 12107 }` (exit `0`).

### 2026-12-26 — Cycle 2 Phase 3 Plan Expansion & Pre-Build Consistency Audit
- **Gate 1 & Phase 2 Status:** Gate 1 approved by user; Phase 2 skipped (zero new npm dependencies, external services, MCP servers, or secrets).
- **Loaded References & Skills:** Read `stack-matrix.md`, `spec-and-convergence.md`, `review-and-quality.md`, `caching-and-scaling.md`, `ai-and-agents.md`, `test-driven-development`, `requesting-code-review`, `verification-before-completion`, `systematic-debugging`, `vercel-react-best-practices`, and `impeccable`.
- **Installed Types Verified:** `zod@4.6.7` (`z.partialRecord` confirmed), `@xyflow/react@12.10.2` (`useStore`, `getBezierPath`, `useViewport` confirmed), `next@16.1.1` (`Archivo` font options confirmed).
- **Plan Expansion (`task_plan.md`):** Expanded Phase 3 into 9 vertical feature slices (`C2-1`–`C2-9`, every slice `<= 5` code files) with cross-slice `Consumes / Produces` contracts, TDD test plans, `1–2`-slice batch cadence, and append-only Convergence Audit exit gate.
- **Pre-Build Consistency Audit Summary:**
  - Constitution & Gate Conflicts: `0 CRITICAL`
  - Requirement, Schema, Threat & Screen Coverage: `0 HIGH` (all 5 pillars, all Cycle 2 schemas, both Cycle 2 threats, and all 6 redesigned screens mapped)
  - Cross-Artifact Drift: `2 MEDIUM` reconciled (`findings.md` stale Cycle 1 font/token/route mentions; `architecture/schemas.md` Gate 1 status banner; `architecture/ui-architecture.md` scheduled for SOP-before-code update in `C2-5`), `1 LOW` (`mermaidToRootNode` return-shape seam mapped cleanly in `C2-1` alongside its single store caller & test)
  - Unmapped Slices: `0`
  - Cross-Slice Seams & Merge/Deploy Edges: `0 HIGH` (additive `schemaVersion: 1`, every slice merge-safe)

### 2026-12-26 — Phase 3 Batch 1: Slice C2-1 (Additive `schemaVersion: 1` Contracts & Permanent-ID Sync)
- **SOP Updated First:** `architecture/spatial-and-storage.md` (§3 Markdown `<!-- id:<nodeId> -->` comments, ID-first resolution, Mermaid `{ rootNode, crossLinks }` contract).
- **Files Changed (`3` code files):** `src/lib/schemas.ts`, `src/lib/sync/markdown-mermaid.ts`, `src/store/workspace-store.ts` (`syncFromMermaid` caller); tests: `tests/c2-slice1-schemas-sync.test.ts`, `tests/slice4-spatial-sync-export.test.ts`.
- **TDD & Verification:** Confirmed RED on `c2-slice1-schemas-sync.test.ts` (`3 failed | 1 passed`), implemented minimal code, passed `npm run check` (`6/6` test files, `31/31` tests, `eslint`, `tsc --noEmit`, `next build` exit `0`).
- **Adversarial Review (`Adversarial Reviewer C2-1`):** Caught 3 Spec findings (quoted Mermaid cross-link labels containing `.`, pre-reserving explicit IDs before topic fallback in Markdown/Mermaid, `sanitizeCommentId` character class matching `extractTrailingId`). Fixed all 3 with regression assertions and re-ran `npm run check` (`6/6` files, `31/31` tests, exit `0`). Pre-existing Cycle 1 drift (`RuntimeAIConfigSchema.model` `max(128)` vs `max(160)`) left untouched.
- **Commit:** `6b9dde2` (`feat(schemas): add Cycle 2 additive contracts and permanent-ID Markdown/Mermaid sync`).

### 2026-12-26 — Phase 3 Batch 1: Slice C2-2 (Layout Stability — Pinned Positions & Local AABB Placement)
- **SOP Updated First:** `architecture/spatial-and-storage.md` (§2 pinned per-layout coordinates, deterministic direction-aware AABB nudging with `>= 24px` gap, `forceFullLayout` Tidy mode, and `SpatialEdgeData` metadata propagation).
- **Files Changed (`2` code files):** `src/lib/layout/local-placement.ts` (new), `src/lib/layout/spatial-engine.ts`; tests: `tests/c2-slice2-layout-stability.test.ts`.
- **TDD & Verification:** Confirmed RED on `c2-slice2-layout-stability.test.ts` (missing module), implemented minimal code, passed `npm run check` (`7/7` test files, `37/37` tests, `eslint`, `tsc --noEmit`, `next build` exit `0`).
- **Adversarial Review (`Adversarial Reviewer C2-2`):** Caught 1 Spec finding (hidden/collapsed pins dropped on fallback ELK run when `visiblePinnedCount === 0` and `!forceFullLayout`) plus 3 Standards notes (directionality assertions, fallback-pin test, filtering non-finite hidden pins). Fixed all 3 code/test items and re-ran `npm run check` (`7/7` files, `37/37` tests, exit `0`). `SpatialCanvas.tsx` `resolvedPositions` persistence wiring stays deferred to Slice C2-6 as planned.
- **Commit:** `c102658` (`feat(layout): add pinned position stability and deterministic AABB local placement`).

### 2026-12-26 — Phase 3 Batch 2: Slice C2-3 (Backend AI Probe `POST /api/ai/test`, Branch-by-Question & Strict Source-Only Guardrails)
- **SOPs Updated First:** `architecture/security-and-ai.md` (`POST /api/ai/test` validation, SSRF/credential checks, `15 req/min` scope, `timeoutMs`/`maxRetries`, error-code classification, secret scrubbing), `architecture/cognitive-apis.md` (untrusted `<user_question>` framing, `branchQuestion` clamp, §3 intentional non-bug `strictSourceOnly` policy refusals).
- **Files Changed (`4` code files):** `src/lib/ai/gateway.ts`, `src/app/api/ai/test/route.ts` (new), `src/app/api/expand/route.ts`, `src/app/api/chat/route.ts`; tests: `tests/c2-slice3-ai-test-and-guardrails.test.ts`.
- **TDD & Verification:** Confirmed RED on `c2-slice3-ai-test-and-guardrails.test.ts` (`Cannot find module '@/app/api/ai/test/route'`), implemented minimal code, passed `npm run check` (`8/8` test files, `44/44` tests, `eslint`, `tsc --noEmit`, `next build` exit `0`) and `npm run verify:gate2` (`ALL_GATE_2_CHECKS_PASSED`).
- **Adversarial & Blind Security Reviews:** Dispatched `Adversarial Reviewer C2-3` (contract + standards) and `Blind Security Reviewer C2-3` (`/api/ai/test` + `gateway.ts`, patch-only). Fixed all valid in-scope findings: defense-in-depth `isSafeGatewayBaseUrl` (blocking `169.254.*`, `127.*`, `0.0.0.0`, IPv6 loopback/ULA/link-local/mapped, `100.64/10`, `.internal`, embedded creds, non-Ollama `localhost`), Anthropic `redirect: 'manual'` + body cancellation + URL path safety, rejecting missing BYOK keys & failing closed (no silent `server_env` fallback), bounded BYOK header (`4096`) and probe body (`1024`) with non-swallowed read errors, removing numeric regex status extraction, dynamic local-host unreachable message, stronger `scrubSecretFromMessage` & `frameUntrustedUserText`, short-acronym `assessSourceCoverage` handling, propagating `502 AI_SCHEMA_INVALID` on unexpected empty non-strict expand, and adding regression tests. Re-ran `npm run check` (`8/8` files, `44/44` tests, exit `0`) and `npm run verify:gate2` (`ALL_GATE_2_CHECKS_PASSED`).
- **Out-of-Scope Note:** Hardening shared `isAllowedAiBaseUrl()` and `AITestRequestSchema.strict()` in `src/lib/schemas.ts` left outside C2-3's 4 code files (covered defense-in-depth in `gateway.ts`).
- **Guard the Bar:** Clean — zero lowered thresholds, zero `.skip`/weakened assertions, zero `@ts-ignore`/`eslint-disable`, zero `TODO` stubs.
- **Commit:** `9f918a8` (`feat(api): add /api/ai/test probe, branch-by-question framing, and strict source-only guardrails`).

### 2026-12-26 — Phase 3 Batch 3: Slice C2-4 (Store State Machine — Undo/Redo, Staged Proposals, Trail/Focus, Pins, Spotlight & Panel-Safe Jobs)
- **SOP Updated First:** `architecture/spatial-and-storage.md` (§5 client store state machine contracts).
- **Files Changed (`2` code files):** `src/store/workspace-helpers.ts` (new), `src/store/workspace-store.ts`; tests: `tests/c2-slice4-store-and-helpers.test.ts`.
- **TDD & Verification:** Confirmed RED on `tests/c2-slice4-store-and-helpers.test.ts` (`Cannot find module '@/store/workspace-helpers'`), implemented minimal code (`14/14` green), fixed all in-scope adversarial review findings with regression tests (`20/20` green), and passed `npm run check` (`9/9` test files, `64/64` tests, `eslint`, `tsc --noEmit`, `next build` exit `0`) and `npm run verify:gate2` (`ALL_GATE_2_CHECKS_PASSED`).
- **Adversarial Review (`Adversarial Reviewer C2-4`):**
  - *Spec & Standards fixed:* (1) Hoisted accepted/non-matching descendants intact when discarding a proposed ancestor node or batch (`discardProposalNodeInGraph`, `discardProposalBatchInGraph`) so accepted nodes are never deleted; (2) Added post-`await` deleted-node guard in `evaluateStudyAttempt`; (3) Scoped `PendingJob.workspaceId`, cleared in-flight flags on workspace switch (`RESET_EPHEMERAL_STATE`), guarded `finally` cleanup by `originWorkspaceId`, added `navigationToken` guard to `weaveNewWorkspace`, and aligned `importWorkspaceJson` state resets; (4) Kept `workspace.title` synchronized on `undo`/`redo` when matching `rootNode.topic`; (5) Preserved `workspace.updatedAt` in `selectNode` so `LeftSourceAndSyncDrawer` never wipes unsaved Sync drafts; (6) Guarded duplicate concurrent calls in `applyNodeLens`, `detectBlindSpots`, `evaluateStudyAttempt`, `sendChatMessage`; (7) Pruned deleted node IDs from `activeWalkthroughSteps`; (8) Added `MAX_NODE_LEVEL` guards on `expandNodeById`/`weaveBlindSpot` and missing-ID guards on `commitNodeDrag`/`updateNodeDetails`/`deleteNodeById`/`removeCrossLink`.
  - *Sequential-Undo & Claim Checks:* Focus Path `preFocusCollapsedIds` snapshot restore **held**; 50-step Undo/Redo excluding `sources[]` **held**; Spotlight inactive `null` **held**; `cacheLayoutPositions` jitter/non-finite guard **held**.
  - *Parked / Cross-Slice Notes:* `architecture/schemas.md:154` phrasing (*"when `sources.length > 0`"*) vs. `findings.md:107` / `spatial-and-storage.md:31` (*non-topic sources default to `'strict_source'`, topic-only maps default to `'open_explore'`*) left untouched for Convergence Audit doc sync; `WalkthroughAndStudyBar.tsx` reading `activeWalkthroughSteps` stays scheduled for Slice C2-7.
- **Ruling:** Kept `PendingJob` scoped with optional `workspaceId` while leaving `pendingJobs` intact when drawers close so background jobs remain panel-safe; `selectNode` skips bumping in-memory `updatedAt` to avoid resetting unsaved Live Sync drafts — cost if wrong: `LeftSourceAndSyncDrawer` only updates on explicit edits, which is desired.
- **Guard the Bar:** Clean — zero lowered thresholds, zero `.skip`/weakened assertions, zero `@ts-ignore`/`eslint-disable`, zero `TODO` stubs.

### 2026-12-26 — Phase 3 Batch 4: Slice C2-5 (Civic Transit Wayfinding Design System Foundation)
- **SOP Updated First:** `architecture/ui-architecture.md` (replaced Cycle 1 Architectural Drafting Studio with Cycle 2 Civic Transit Wayfinding, `seed:0538bc1fb7b6aeff`, `ADR-006`, Light + Night Transit `.dark` palettes, `Archivo` + `JetBrains Mono`, curved Bezier connector rule, and strict visual bans).
- **Files Changed (`4` code files):** `src/app/layout.tsx` (`Archivo` 500/600/700/800 + `JetBrains_Mono`), `src/app/globals.css` (Light + Night Transit `.dark` tokens, 2px borders, `.mw-stone-grid`, `.mw-card-proposal`, Zero-Violet, `:focus-visible`, `prefers-reduced-motion`), `src/app/error.tsx` (Civic Transit fatal boundary), `src/lib/demo-workspace.ts` (`groundingMode: 'strict_source'`, `trail: ['root', 'n_qkv']` on flagship demo; topic-only `'open_explore'` / non-topic `'strict_source'` + `trail: ['root']` on deterministic fallback); tests: `tests/c2-slice5-tokens-demo.test.ts`.
- **TDD & Verification:** Confirmed RED on `tests/c2-slice5-tokens-demo.test.ts` (`4 failed`: `groundingMode` and `trail` were `undefined`), implemented minimal changes, passed `npm run check` (`10/10` test files, `68/68` tests, `eslint`, `tsc --noEmit`, `next build` exit `0`) and `npm run verify:gate2` (`ALL_GATE_2_CHECKS_PASSED`).
- **Adversarial Review (`Adversarial Reviewer C2-5`):**
  - *Standards fixed:* Added `animation-iteration-count: 1 !important;` under `@media (prefers-reduced-motion: reduce)` in `src/app/globals.css:235` so infinite `animate-spin`/`animate-pulse` indicators stop instead of strobing at `0.01ms`. Re-ran `npm run check` (`10/10` files, `68/68` tests, exit `0`) and `npm run verify:gate2` (`ALL_GATE_2_CHECKS_PASSED`).
  - *Verified clean:* Zero-Violet across all 44 hex tokens; WCAG 2.1 AA contrast across active body/semantic pairs and `--mw-border-strong` (`>= 3:1`); all 22 legacy `--mw-*` tokens retained and all 30 `var(--mw-*)` references resolve; `Archivo` + `JetBrains_Mono` font variable wiring.
  - *Parked / Cross-Slice Notes:* `architecture/schemas.md:161` wording (`sources.length > 0`) vs. `findings.md:107` / `spatial-and-storage.md:31` (`sources.some((s) => s.type !== 'topic')`) stays queued for Convergence Audit doc sync; dark filled `--mw-emerald` CTAs in C2-6..C2-9 should pair `--mw-primary-ink` (`7.34:1`) instead of `#ffffff` (`2.65:1`); light `--mw-amber` small text should use `--mw-amber-ink` (`6.12:1`); `src/lib/export/exporters.ts` hardcoded `Schibsted Grotesk` SVG font parked for later slice.
- **Guard the Bar:** Clean — zero lowered thresholds, zero `.skip`/weakened assertions, zero `@ts-ignore`/`eslint-disable`, zero `TODO` stubs.
- **Commit:** `54e027c` (`feat(ui): establish Civic Transit Wayfinding design tokens, Archivo typography, and demo defaults`).

### 2026-12-26 — Phase 3 Batch 5: Slice C2-6 (Spatial Canvas — Curved Bezier Routes, 3-Tier Zoom LOD, Staged Proposals, Branch-by-Question Popover & Keyboard Flow)
- **Files Changed (`5` code files):** `src/components/canvas/canvas-utils.ts` (new), `src/components/canvas/BranchQuestionPopover.tsx` (new), `src/components/canvas/SemanticCrossEdge.tsx`, `src/components/canvas/MindMapNodeCard.tsx`, `src/components/canvas/SpatialCanvas.tsx`; tests: `tests/c2-slice6-canvas-shortcuts.test.ts`.
- **TDD & Verification:** Confirmed RED on `tests/c2-slice6-canvas-shortcuts.test.ts` (missing `@/components/canvas/canvas-utils`), implemented all 5 canvas files (`5/5` green), ran `npm run check` (`11/11` test files, `73/73` tests, `eslint`, `tsc --noEmit`, `next build` exit `0`) and `npm run verify:gate2` (`ALL_GATE_2_CHECKS_PASSED`).
- **Live `/browser` Verification (`http://localhost:3000`, `1280×800` & `390×844`):**
  - *Verified:* Demo launched cleanly with matte-stone grid, jet-black root hub (`Transformer Architecture & Attention`), 2px borders, 18–24 cubic Bezier SVG paths (`M... C...`), Zoom LOD transitions (`50% · MACRO` → `60% · STANDARD` → `124% · DETAIL`), `Ask ?` opening `Branch by Question` with all 4 presets + custom input, offline deterministic fallback spawning 3 dashed-amber Staged AI Proposal cards with `? · Why did this happen?` edge pills, `Accept Branch` converting all 3 to solid accepted cards, and mobile `390×844` rendering without crashes.
  - *Note:* Initial live `POST /api/expand` returned 404 due to a pre-saved Tokens.bd model in browser `localStorage`; resetting to Default/Offline in Settings confirmed offline fallback cleanly. Benign Chromium `ResizeObserver loop completed with undelivered notifications.` warning logged after branch acceptance/resize.
- **Adversarial Review (`Adversarial Reviewer C2-6`):**
  - *Fixed (`Blocking → Simple → Structural`):* (1) Restricted `Tab` / `Enter` shortcuts to `isNodeCardTarget(e.target) && !isInteractiveControlTarget(e.target)` so keyboard focus traversal is never trapped; (2) Added `disableKeyboardA11y` + `deleteKeyCode={null}` + synced `selected`/`zIndex` on `displayNodes` to stop ReactFlow's internal `Backspace`/`Arrow*`/`Enter`/`Space` from fighting Zustand; (3) Derived `ZoomLodReadout` tier from raw `s.transform[2]` (matching `MindMapNodeCard`), moved readout to `left-14 top-3` (clear of `WalkthroughAndStudyBar`), and dropped continuous `aria-live`; (4) Updated `lastLayoutNonceRef` inside `.then(...)`, cleared `fitView` timeout on cleanup, and added `lastEmittedPositionsRef` to skip redundant self-triggered ELK passes; (5) Removed fixed `.mw-stone-grid` double-grid overlay behind `<Background variant={Lines} />`; (6) Rebuilt L2+ `234px` Staged AI Proposal footer into non-wrapping `Accept Branch`/`Discard` + `This node only:` sub-row, updated badge to `STAGED AI PROPOSAL`, rendered secondary lenses `lenses[1..n]` in Detail LOD, auto-closed `BranchQuestionPopover` on deselect/macro zoom with viewport-aware flip and focus restore, fixed inline `borderColor` defeating hover styles, and made `isEditableTarget` case-insensitive. Re-ran `npm run check` (`11/11` files, `73/73` tests, exit `0`) and `npm run verify:gate2` (`ALL_GATE_2_CHECKS_PASSED`).
  - *Parked / Cross-Slice Notes:* `estimateNodeDimensions` in `src/lib/layout/spatial-engine.ts` can underestimate tall Detail-LOD / Staged Proposal cards (queue for Convergence Audit to include `STAGED AI PROPOSAL` / Detail-LOD height headroom); mobile `390px` overlapping left/right drawers belong to C2-7/C2-8 drawer responsiveness; `tests/c2-slice6-canvas-shortcuts.test.ts` remains pure-helper scope in Node Vitest.
- **Guard the Bar:** Clean — zero lowered thresholds, zero `.skip`/weakened assertions, zero `@ts-ignore`/`eslint-disable`, zero `TODO` stubs.
