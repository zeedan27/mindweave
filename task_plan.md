# MindWeave — S.C.O.P.E. Task Plan (Cycle 2 — v1.1 Macro Blueprint)

> **Prior Cycle Archive:** Cycle 1 (Phases 0–5, complete) is archived in [`architecture/archive/cycle-01.md`](architecture/archive/cycle-01.md).
> **Active Track:** **Track A — Delta S.C.O.P.E.** (`v1.1`: Foundation + Branch by Question + Trail/Focus + Easy Setup + `last30days` Differentiators + **Full Visual Redesign**).
> **Locked Tier & Stack:** T0 Local-First (`IndexedDB` + `localStorage` fallback), Next.js 16, React 19, TypeScript, Tailwind CSS v4, `@xyflow/react`, `elkjs`, Zustand, Zod v4. Zero new npm dependencies, external services, MCPs, or secrets.

---

## Delta Subphase 1A: Functional, Stack & Schema Specification — COMPLETE
- [x] Archive Cycle 1 into `architecture/archive/cycle-01.md` and compact `progress.md`
- [x] Lock Cycle 2 (`v1.1`) 5-pillar functional spec, measurable criteria, security threat delta, and structured Backlog (`BL-01`–`BL-13`) in `findings.md`
- [x] Define additive `schemaVersion: 1` contracts in `architecture/schemas.md`
- [x] Run `last30days` market-signal research (`7c60905d8852439ca3dfce7ce027ca40`) + Step 2.5 WebSearch supplements
- [x] Log `ADR-004` & `ADR-005` in `architecture/decisions.md`
- [x] **Phase 1A Checkpoint:** Advanced by user to Subphase 1B

---

## Delta Subphase 1B: Full Visual Redesign Specification (`impeccable`) — COMPLETE
Primary Visual-World Owner: **`impeccable`** (sole owner; `seed:0538bc1fb7b6aeff`, `buildPath: code-led`)

- [x] Read `impeccable` `SKILL.md`, `new-work.md`, `new-work-world.md`, `operate.md`, `mode-operate.md`, `mode-persuade.md`, and `visualize.md`
- [x] Execute `concept-seed --scope direction --mode operate` (`seed:0538bc1fb7b6aeff`)
- [x] Serve live 5-card visual picker (`serve-question`) with self-contained first-viewport HTML sketches
- [x] User selected **Civic Transit Wayfinding** (`kind: "assigned"`) with explicit curved-Bezier connector override; telemetry recorded (`choice recorded`)
- [x] Update `.impeccable/mocks/decision/assigned.html` with smooth cubic Bezier curves
- [x] Persist 6-block `## Direction contract` in `impeccable` surface brief (`src/app/page.tsx`)
- [x] Replace `DESIGN.md` with Cycle 2 **Civic Transit Wayfinding** seed tokens (`Archivo` + `JetBrains Mono`, curved Bezier route rule, Light + Night Transit dark palettes)
- [x] Update `PRODUCT.md`, `.agents/rules/ui-components.md`, `AGENTS.md`, and log `ADR-006`

### Screen-by-Screen UI Redesign Blueprint (`Civic Transit Wayfinding`)
- **Studio Launchpad (`src/components/StudioLaunchpad.tsx`):** Jet-black enamel top bar, warm matte-stone hero framing the Multi-Source Synthesis Tray, bold `Archivo` display title, one-click Demo Workspace launcher, and crisp 2px-bordered Local Workspaces list.
- **Top Studio Header (`src/components/studio/StudioHeader.tsx`):** 52px jet-black enamel bar with editable title, 4-mode Layout segmented picker, **Strict Source-Only ON/OFF** emerald pill, `Ctrl+K` Spotlight trigger, Undo/Redo buttons, **Tidy Layout**, Export/Share menu, BYOK status dot, and Light/Night Transit theme toggle.
- **Left Drawer (`src/components/studio/LeftSourceAndSyncDrawer.tsx`):** Warm `#ECEAE3` pane with blue-underlined tabs (`Sources`, `Outline`, `Sync`), crisp 2px-bordered PDF/YouTube citation cards, and permanent-ID Markdown/Mermaid sync editor.
- **Center Spatial Canvas (`src/components/canvas/SpatialCanvas.tsx`, `MindMapNodeCard.tsx`, `SemanticCrossEdge.tsx`):** Full-bleed stone grid, **curved cubic Bezier route connectors** (`getBezierPath`), 3-tier Zoom LOD cards (`Macro` / `Standard` / `Detail`), dashed-amber **Staged AI Proposal** cards (`Accept Branch` / `Discard`), Branch-by-Question popover (`?` pill on curved dashed edge), `Ctrl+K` Spotlight strip dimming non-matching nodes, and floating jet-black bottom **Exploration Trail** bar (`Focus Path`, `Explore Later (N)`, `Replay Trail`).
- **Right Cognitive Dock (`src/components/studio/RightCognitiveDock.tsx`):** `#F9F8F4` pane with `Inspector`, `Ask / Feynman`, and `Blind Spots` tabs, 2×2 cognitive lens grid, evidence/mastery/pin-mode readout, and panel-safe in-flight job status.
- **BYOK Settings Modal (`src/components/ByokSettingsModal.tsx`):** Provider selector with official API-key links, **Test Connection** button returning plain-English diagnostics, explicit browser-local privacy note, and Ollama-localhost-only note.

---

## Gate 1 Approval (Macro Blueprint) — APPROVED
- [x] **Subphase 1A locked:** 5-pillar `v1.1` scope, measurable criteria, zero open clarifications, threat delta, Backlog `BL-01`–`BL-13`, additive `schemaVersion: 1` contracts, skipped Phase 2.
- [x] **Subphase 1B locked:** Single Primary Visual-World Owner (`impeccable`), **Civic Transit Wayfinding** selected from live visual picker with curved Bezier connector override, `## Direction contract` saved, replacement seed `DESIGN.md` & `PRODUCT.md` updated.
- [x] **User Gate 1 Approval:** Approved by user via Cycle 2 Phase 3 Plan Expansion & Consistency Audit.

---

## Phase 2: Connections — SKIPPED
*Zero new external services, webhooks, MCP servers, or secrets introduced in Cycle 2 (`v1.1`).*

---

## Phase 3: Organization (3-Layer Vertical Slices) — PLAN EXPANDED (READY FOR SLICE C2-1)

### Cross-Slice Seam Contracts & Dependency Order
- **Single Canonical Schema Source:** `src/lib/schemas.ts` (Zod v4 — use `z.partialRecord(LayoutModeSchema, z.record(z.string(), NodePositionSchema))` for `LayoutNodePositionsSchema`, NOT `z.record(enumSchema, ...)` which requires all enum keys in Zod v4).
- **Dependency DAG:** `C2-1 (Schemas + Sync)` → `{ C2-2 (Layout Stability), C2-3 (API Routes) }` → `C2-4 (Store State Machine)`; `C2-5 (Civic Transit Tokens/Fonts)` + `C2-4` → `{ C2-6 (Canvas), C2-7 (Header/Trail/Spotlight), C2-8 (Drawers), C2-9 (Launchpad/BYOK) }`.
- **Merge vs. Deploy Posture:** Every Cycle 2 schema extension is strictly additive under `schemaVersion: 1`. Every slice keeps `npm run check` (`lint && typecheck && test && build`) green independently with zero feature flags or breaking IndexedDB migrations.
- **Batch Cadence (`1–2` slices per batch):** Batch 1 (`C2-1`, `C2-2`), Batch 2 (`C2-3`), Batch 3 (`C2-4` — heavy/stateful), Batch 4 (`C2-5`), Batch 5 (`C2-6` — heavy/UI), Batch 6 (`C2-7`), Batch 7 (`C2-8`), Batch 8 (`C2-9`), then append-only **Convergence Audit** before Phase 3 Checkpoint.
- **Per-Slice Workflow Mandate (applies to every slice):** Update SOP before code → TDD (`write failing test → verify fail → implement minimal code → verify pass`) → `npm run check` → Guard the Bar + fresh read-only adversarial review (`references/review-and-quality.md`) → check off `[x]` in `task_plan.md` + append concise proof in `progress.md` + stage named slice files only + Conventional Commit before starting the next slice. For UI slices (`C2-5`–`C2-9`), read `C:\Users\Zeedan\.gemini\config\skills\impeccable\reference\craft-floor.md` immediately before editing UI files.

### Vertical Feature Slices (`C2-1`–`C2-9`, each `<= 5` code files)

- [x] **Slice C2-1 — Additive `schemaVersion: 1` Contracts & Permanent-ID Sync** (`3` code files)
  - *SOPs first:* `architecture/schemas.md` (Locked), `architecture/spatial-and-storage.md` (§3).
  - *Code files:* `src/lib/schemas.ts`, `src/lib/sync/markdown-mermaid.ts`, `src/store/workspace-store.ts` (`syncFromMermaid` caller destructuring `{ rootNode, crossLinks }`).
  - *Consumes:* v1.0 `MindMapWorkspace` contract.
  - *Produces:* `ProposalStatusSchema`, `GroundingModeSchema`, `NodePositionSchema`, `LayoutNodePositionsSchema` (`z.partialRecord`), `WorkspaceHistoryEntry`, additive optional fields on `MindMapNode`/`CrossLink`/`MindMapWorkspace`, `ApiErrorCodeSchema` (`AI_AUTH_FAILED`, `AI_MODEL_NOT_FOUND`, `AI_LOCAL_UNREACHABLE`), `ExpandNodeRequestSchema` (`question`, `strictSourceOnly`), `ChatRequestSchema` (`strictSourceOnly`), `AITestRequestSchema`/`AITestResponseData`; Markdown `<!-- id:<nodeId> -->` export + ID-first parser; Mermaid ID-first parser returning `{ rootNode, crossLinks }` preserving dashed cross-links & metadata.
  - *Tests:* `tests/c2-slice1-schemas-sync.test.ts` (v1.0 backward compat, Cycle 2 bounds rejections, Markdown rename-with-ID preservation, Mermaid rename-with-ID + dashed cross-link preservation) + update `mermaidToRootNode` assertion in `tests/slice4-spatial-sync-export.test.ts`.
  - *Done check:* `npm run check` green + adversarial read-only review clean.

- [x] **Slice C2-2 — Layout Stability (Pinned Positions & Local AABB Placement)** (`2` code files)
  - *SOPs first:* `architecture/spatial-and-storage.md` (§2).
  - *Code files:* `src/lib/layout/local-placement.ts` (new), `src/lib/layout/spatial-engine.ts`.
  - *Consumes:* `NodePosition`, `LayoutNodePositions`, `MindMapNode.{branchQuestion, proposalStatus, proposalBatchId}`, `CrossLink.{proposalStatus, proposalBatchId}` (C2-1).
  - *Produces:* Deterministic direction-aware local placement with AABB collision nudging (`>= 24px` gap) preserving existing pinned coordinates; `computeSpatialLayout(..., { forceFullLayout })` returning `{ nodes, edges, resolvedPositions }` with `SpatialEdgeData` carrying `branchQuestion`, `proposalStatus`, `proposalBatchId`.
  - *Tests:* `tests/c2-slice2-layout-stability.test.ts` (pinned coords unchanged on branch add; zero AABB overlap & `>= 24px` gap in all 4 modes; `forceFullLayout: true` runs full ELK; edge data carries `branchQuestion` & `proposalStatus`).
  - *Done check:* `npm run check` green + adversarial review clean.

- [x] **Slice C2-3 — Backend AI Probe (`POST /api/ai/test`), Branch-by-Question & Strict Source-Only Guardrails** (`4` code files)
  - *SOPs first:* `architecture/security-and-ai.md`, `architecture/cognitive-apis.md` (explicitly documenting intentional `strictSourceOnly` refusal as non-bug policy context per `references/ai-and-agents.md`).
  - *Code files:* `src/lib/ai/gateway.ts`, `src/app/api/ai/test/route.ts` (new), `src/app/api/expand/route.ts`, `src/app/api/chat/route.ts`.
  - *Consumes:* Updated Zod request/error contracts (C2-1), `rankRelevantSegments`, `isAllowedAiBaseUrl`, `checkRateLimit`, `logger`.
  - *Produces:* `timeoutMs` support + `classifyAiProviderError` + `resolveConfigSource` in `gateway.ts`; `POST /api/ai/test` (`15 req/min`, `10s` timeout, `maxTokens: 16`, `[REDACTED]` logs, zero key echo, plain-English error codes); `POST /api/expand` with `question` (`<= 240`, untrusted-data prompt framing, `branchQuestion <= 160` on children) and `strictSourceOnly` refusal (`insufficientSource: true`); `POST /api/chat` with `strictSourceOnly` refusal (`insufficientSource: true`, *"Not answered in your sources"*).
  - *Tests:* `tests/c2-slice3-ai-test-and-guardrails.test.ts` (rate limit 16th call -> 429, SSRF block, error-code classification, no key echo, Branch-by-Question `branchQuestion` propagation & `> 240` rejection, `strictSourceOnly` refusal vs grounded answer on both `/api/expand` and `/api/chat`).
  - *Done check:* `npm run check` green + adversarial review (+ blind pass on `/api/ai/test` security boundary).

- [x] **Slice C2-4 — Store State Machine (Undo/Redo, Staged Proposals, Trail/Focus, Pins, Spotlight & Panel-Safe Jobs)** (`2` code files)
  - *SOPs first:* `architecture/spatial-and-storage.md`.
  - *Code files:* `src/store/workspace-helpers.ts` (new), `src/store/workspace-store.ts`.
  - *Consumes:* Schemas (C2-1), Layout (C2-2), APIs (C2-3).
  - *Produces:* 50-step Undo/Redo ring buffer (excluding immutable `sources[]`), `commitNodeDrag`/`cacheLayoutPositions`/`tidyLayout`/`layoutNonce`, Staged Proposal tagging + undoable `acceptProposalBatch`/`acceptProposalNode`/`discardProposalBatch`/`discardProposalNode`, `groundingMode` default & toggle, `trail` (`<= 40` deduped) + `toggleExploreLater` + `toggleFocusPath` (with `preFocusCollapsedIds` snapshot restore preventing Sequential Undo) + `replayTrail`, Spotlight filter state + `computeSpotlightMatches`, `addManualChildNode`/`addManualSiblingNode`, and `pendingJobs` panel-safe async tracker.
  - *Tests:* `tests/c2-slice4-store-and-helpers.test.ts` (50-step cap & zero `sources` cloning, Focus Path Sequential-Undo snapshot restore, Trail dedup & cap & walkthrough synthesis, Proposal batch accept/discard + undo, Spotlight facet/query matching, manual child/sibling authoring).
  - *Done check:* `npm run check` green + adversarial review (+ Sequential-Undo click-path trace).

- [x] **Slice C2-5 — Civic Transit Wayfinding Design System Foundation** (`4` code files)
  - *SOPs first:* `architecture/ui-architecture.md` (update to Cycle 2 Civic Transit Wayfinding + `seed:0538bc1fb7b6aeff`). Read `impeccable/reference/craft-floor.md` first.
  - *Code files:* `src/app/layout.tsx` (`Archivo` 500/600/700/800 + `JetBrains_Mono`), `src/app/globals.css` (Light + Night Transit `.dark` tokens, 2px borders, stone grid, Zero-Violet, `:focus-visible`, `prefers-reduced-motion`), `src/app/error.tsx`, `src/lib/demo-workspace.ts` (`groundingMode: 'strict_source'`, `trail: ['root', 'n_qkv']`, keeping all 8 demo nodes intact).
  - *Consumes:* `DESIGN.md`, `GroundingMode` (C2-1).
  - *Produces:* Authoritative `--mw-*` Civic Transit CSS tokens and fonts for all UI slices.
  - *Tests:* `tests/c2-slice5-tokens-demo.test.ts` (demo & deterministic workspace defaults pass `MindMapWorkspaceSchema`).
  - *Done check:* `npm run check` green + adversarial review clean.

- [x] **Slice C2-6 — Spatial Canvas (Curved Bezier Routes, 3-Tier Zoom LOD, Staged Proposal Cards, Branch-by-Question Popover & Keyboard Flow)** (`4` code files)
  - *Code files:* `src/components/canvas/BranchQuestionPopover.tsx` (new), `src/components/canvas/SemanticCrossEdge.tsx`, `src/components/canvas/MindMapNodeCard.tsx`, `src/components/canvas/SpatialCanvas.tsx`.
  - *Consumes:* Layout stability (C2-2), Store actions & Spotlight matcher (C2-4), Civic Transit tokens (C2-5).
  - *Produces:* Exclusive cubic Bezier (`getBezierPath`) routes (solid accepted, dashed amber proposed, `?` question pill), derived-state `useStore` Zoom LOD (`<0.55` Macro / `0.55..1.05` Standard / `>=1.05` Detail), `#FFFBF0` + `2px dashed #C87A00` Staged Proposal cards with inline Accept/Discard, 4-preset + custom (`<= 240`) Branch-by-Question popover, drag-to-pin (`onNodeDragStop`), Spotlight dimming, and editable-guarded keyboard flow (`Tab`, `Enter`, arrows, `Escape`).
  - *Tests:* `tests/c2-slice6-canvas-shortcuts.test.ts` (LOD tier boundaries, `isEditableTarget` guard, edge styling helpers).
  - *Done check:* `npm run check` green + `/browser` desktop/mobile check + adversarial review clean.

- [x] **Slice C2-7 — Jet-Black Studio Header, Floating Exploration Trail Bar, `Ctrl+K` Spotlight Bar & Studio Shell** (`5` code files)
  - *Code files:* `src/components/studio/CanvasSpotlightBar.tsx` (new), `src/components/studio/StudioHeader.tsx`, `src/components/studio/WalkthroughAndStudyBar.tsx`, `src/app/page.tsx`.
  - *Consumes:* Store history, trail, focus, groundingMode, spotlight, tidyLayout, pendingJobs (C2-4); Civic Transit tokens (C2-5); SpatialCanvas (C2-6).
  - *Produces:* 52px jet-black enamel `StudioHeader` (Source-Only emerald pill, `Ctrl+K` trigger, Undo/Redo, Tidy Layout, BYOK dot, theme toggle), `CanvasSpotlightBar` (query + 1-click facets), floating jet-black bottom Exploration Trail bar (`Focus Path`, `Explore Later (N)` jump list, `Replay Trail` disabled with tooltip when `trail.length < 2`), and global guarded keyboard shortcuts (`Ctrl/Cmd+K`, `/`, `Ctrl/Cmd+Z`, `Ctrl/Cmd+Shift+Z` / `Ctrl+Y`).
  - *Tests:* `tests/c2-slice7-trail-spotlight-ui.test.ts` (Replay Trail boundary `< 2` vs `>= 2`, Spotlight facet builder).
  - *Done check:* `npm run check` green + `/browser` check + adversarial review clean.

- [x] **Slice C2-8 — Left Sources/Outline/Sync Drawer & Right Cognitive Dock Redesign + Panel-Safe Job Status** (`3` code files)
  - *Code files:* `src/components/studio/LeftSourceAndSyncDrawer.tsx`, `src/components/studio/RightCognitiveDock.tsx`, `src/components/canvas/RichBlockRenderer.tsx`.
  - *Consumes:* Store actions (`toggleExploreLater`, `acceptProposal*`, `discardProposal*`, `pendingJobs`, `groundingMode`, `nodePositions`) from C2-4; Civic Transit tokens (C2-5).
  - *Produces:* Warm `#ECEAE3` Left Drawer with Signal Blue tab underlines, 2px citation cards, Outline proposed/Explore-Later badges, Permanent-ID Sync editor; `#F9F8F4` Right Dock with 2×2 lens grid, pin/mastery/proposal inspector controls, Strict Source-Only refusal callout in Chat, Blind Spots staged-proposal weaving, panel-safe `pendingJobs` status readout, and Civic Transit `RichBlockRenderer`.
  - *Done check:* `npm run check` green + `/browser` check + adversarial review clean.

- [x] **Slice C2-9 — Studio Launchpad Redesign & BYOK Settings Modal (`Test Connection` + Diagnostics)** (`3` code files)
  - *Code files:* `src/components/ByokSettingsModal.tsx`, `src/components/MultiSourceTray.tsx`, `src/components/StudioLaunchpad.tsx`.
  - *Consumes:* `POST /api/ai/test` (C2-3), store `loadDemoWorkspace` / `updateByokConfig` / `encodeByokHeader` (C2-4), Civic Transit tokens (C2-5).
  - *Produces:* Civic Transit Launchpad (jet-black enamel bar, warm matte-stone hero, `Archivo` 800 display heading, curved-Bezier mini-map preview, 2px-bordered Local Workspaces); BYOK modal with official provider API-key links (`rel="noopener noreferrer"`), inline **Test Connection** button + plain-English diagnostics for all error codes, explicit browser-local privacy note, explicit Ollama localhost-only note, and 1-click Demo Workspace button.
  - *Tests:* `tests/c2-slice9-e2e-lifecycle.test.ts` (end-to-end Cycle 2 seam integration: v1.0/v1.1 schema → Branch-by-Question → Strict Source-Only refusal → `/api/ai/test` matrix → pinned AABB layout → Permanent-ID Markdown/Mermaid round-trip → Focus Path restore → Undo/Redo).
  - *Done check:* `npm run check` green + `npm run verify:gate2` + `/browser` full Launchpad + Studio smoke check + adversarial review clean.

### Phase 3 Convergence Slices *(Appended by Pre-Checkpoint Convergence Audit — 2026-12-26)*
- [x] **Slice C2-CONV-1 — Fix Canvas Self-Skip Guard (Focus Path / Collapse / Live Node Mutations) & Proposal Card Height Headroom** (`3` code files)
  - *Gap Citation:* `HIGH` (`partial` / `contradicts`) against `findings.md` §2B Pillars 1, 3, 5 & `architecture/spatial-and-storage.md` §2, §5.
  - *Code files:* `src/components/canvas/SpatialCanvas.tsx` (track `{ wsId, mode, rootNode, crossLinks, collapsedIds, positions }` in `lastEmittedPositionsRef` — extract pure helper `shouldSkipRedundantLayout` in `src/components/canvas/canvas-utils.ts` if helpful, keeping slice `<= 3` code files — so `Focus Path`, branch collapse/expand, `Accept Branch`, Inspector edits, lenses, sync edits, and Undo/Redo always refresh rendered nodes/edges while still skipping pure self-emitted `cacheLayoutPositions` echoes), `src/lib/layout/spatial-engine.ts` (add `+68px` height headroom in `estimateNodeDimensions` for `proposalStatus === 'proposed'` action footers so staged proposal batches maintain `>= 24px` visual AABB separation).
  - *Tests:* Add regression tests in `tests/c2-slice2-layout-stability.test.ts` (proposed-node height headroom + zero AABB overlap) and `tests/c2-slice6-canvas-shortcuts.test.ts` (`shouldSkipRedundantLayout` returns `false` whenever `collapsedIds`, `rootNode`, or `crossLinks` change, and `true` only on exact self-emitted position echo).
  - *Done check:* `npm run check` green + live `/browser` verification confirming `Focus Path` hides off-path nodes and restores them on toggle OFF, manual `Hide`/`Show` collapses branches, and `Accept Branch` immediately flips proposal cards solid + adversarial review clean.

- [x] **Slice C2-CONV-2 — Align SVG/PNG Exporters to Civic Transit Wayfinding, Harden Shared `isAllowedAiBaseUrl` / `AITestRequestSchema`, & Fix Header Typo** (`3` code files)
  - *Gap Citation:* `HIGH` (`contradicts`) against `DESIGN.md` & `ADR-006` (`src/lib/export/exporters.ts` still emits Cycle 1 `#0f5257`/`#edf3f7` + `Schibsted Grotesk`), `MEDIUM` (`partial`) against `findings.md` §5 & `architecture/schemas.md` §3.8 (`isAllowedAiBaseUrl` missing loopback/IPv6/CGNAT/embedded-creds guards and `AITestRequestSchema` missing `.strict()`), and `LOW` (`StudioHeader.tsx:325` invalid `py-0.2` class).
  - *Code files:* `src/lib/export/exporters.ts` (update SVG & 4x PNG export to Civic Transit palette `#F4F3EE`, `#141517`, `2px` borders, `Archivo`, `#0057B8`, `#C87A00`/`#FFFBF0` dashed Staged AI Proposals, `#C81E1E` contradictions, `rx="6"`, and `branchQuestion` pill labels), `src/lib/schemas.ts` (harden `isAllowedAiBaseUrl` to match `isSafeGatewayBaseUrl` private/loopback/IPv6/CGNAT/embedded-cred protections and add `.strict()` to `AITestRequestSchema`), `src/components/studio/StudioHeader.tsx` (`py-0.2` → `py-0.5`).
  - *Tests:* Add assertions in `tests/slice4-spatial-sync-export.test.ts` (Civic Transit SVG tokens/font + zero Cycle 1 `#0f5257`/`Schibsted Grotesk`) and `tests/c2-slice1-schemas-sync.test.ts` (`isAllowedAiBaseUrl` blocks `127.0.0.1` over https, `0.0.0.0`, `::1`, `100.64.0.1`, embedded creds; `AITestRequestSchema` rejects extra keys).
  - *Done check:* `npm run check` green + `npm run verify:gate2` + adversarial review clean.

### Phase 3 Exit Gates
- [x] **Pre-Checkpoint Convergence Audit (Append-Only):** Initial audit completed (2026-12-26) and Targeted Convergence Re-Check passed (2026-12-27) — **Converged** (`0 CRITICAL`, `0 HIGH`, `0 MEDIUM`, `0 LOW` actionable gaps remaining; `5/5` gaps resolved in `c632bfa` & `7d8807c`).
- [x] **Phase 3 Checkpoint — User Sign-Off:** Approved by user (`next` — 2026-12-27); advanced to Phase 4 Plan Expansion.

---

## Phase 4: Polish (Touched Views & Real Visual Finish Gate) — COMPLETE (SIGNED OFF)

> **Loaded Skills Driving This Plan:** `impeccable` v4.10.0 (`SKILL.md`, `polish.md`, `audit.md`, `critique.md`, `document.md`, `new-work.md`, surface brief `.impeccable/surfaces/src-app-page-tsx.md`), `web-design-guidelines` (`SKILL.md` + live rules fetch during execution), `vercel-react-best-practices` (`SKILL.md`, 70 rules across 8 categories).
> **Mode & Build Path:** `Operate` (Spatial Canvas Studio) + paired `Entry` (Studio Launchpad), `buildPath: code-led`, `seed:0538bc1fb7b6aeff` (**Civic Transit Wayfinding**, curved cubic Bezier route override).
> **Edit Guardrail:** Read `C:\Users\Zeedan\.gemini\config\skills\impeccable\reference\craft-floor.md` immediately before the first UI edit (not loaded during planning-only turn). Keep each remediation commit `<= 5` code files and preserve `npm run check` green.

### Phase 4 Audit & Remediation Checklist

- [x] **4.1 Baseline Context, Live Captures & Mechanical Scan (`impeccable`)**
  - Run `impeccable.cmd context --target src/app/page.tsx` once.
  - Boot local server on an isolated localhost port (record PID/stop method; stop before final report).
  - Capture valid, settled screenshots into `.impeccable/review/` across viewports (`1280×800` desktop + `390×844` mobile) and states: Launchpad (Light + Night Transit `.dark`), Studio Flagship Demo (Light + Night Transit `.dark`, Standard LOD, Staged AI Proposal batch, Spotlight active, Exploration Trail bar), and BYOK Settings Modal (`Test Connection` diagnostic).
  - Run `impeccable.cmd detect --json src/app src/components` once as deterministic input (never treating `[]` as visual pass).
  - Audit queued Phase 3 polish items:
    1. `390px` mobile `MultiSourceTray` tab truncation (`YouTube`, `PDF / Doc`).
    2. `1280×800` Studio Fit-View `MiniMap` slight overlap with bottom-right node (`Autoregressive Causal Masking`).
    3. `ByokSettingsModal` minor `Local Ollama Unreachable` recovery-copy repetition.

- [x] **4.2 Payload, UX Copy & Brand Voice Check (`PRODUCT.md` & S.C.O.P.E. Phase 4 §2)**
  - Audit Launchpad (`StudioLaunchpad.tsx`, `MultiSourceTray.tsx`), Studio chrome (`StudioHeader.tsx`, `CanvasSpotlightBar.tsx`, `WalkthroughAndStudyBar.tsx`), Drawers (`LeftSourceAndSyncDrawer.tsx`, `RightCognitiveDock.tsx`), and `ByokSettingsModal.tsx`.
  - Confirm zero leaked internal routes (`/api/...`), policy predicates, schema jargon, or hype buzzwords in public headlines/primary CTAs; confirm explicit synthetic sample labeling on the zero-key Demo Workspace; confirm plain, actionable error & empty-state copy.

- [x] **4.3 Accessibility & Web Interface Guidelines Audit (`web-design-guidelines` + `impeccable` Audit)**
  - Fetch fresh rules from `https://raw.githubusercontent.com/vercel-labs/web-interface-guidelines/main/command.md` and audit all 16 UI files (`src/app/{page,layout,error}.tsx` + `src/components/**/*.tsx`).
  - Verify WCAG 2.1 AA contrast (`>= 4.5:1` body/labels, `>= 3:1` large text & interactive borders) across Light and Night Transit `.dark` modes, visible `:focus-visible` rings, Skip-to-Workspace landmark navigation, semantic headings/ARIA roles, explicit form labels, touch targets (`>= 24×24px` WCAG 2.5.8; `>= 44×44px` mobile primary controls), and `prefers-reduced-motion` preserving clear state feedback.

- [x] **4.4 Five-State Completeness & Discoverability Check**
  - Verify all 5 states across Launchpad & Studio: **Loading** (skeleton & panel-safe `pendingJobs`), **Empty** (workspace library, chat, blind spots, Explore Later), **Success** (curved Bezier canvas, 3-tier Zoom LOD, citations, Staged Proposals, Spotlight, Trail), **Partial Error** (dismissible error banner, Strict Source-Only refusal callout, BYOK connection diagnostics), and **Fatal Error** (`src/app/error.tsx` backup + retry).
  - Verify public discoverability metadata in `src/app/layout.tsx` / `src/app/` (`<title>`, meta description, Open Graph metadata, favicon/icon, `robots.ts` / `sitemap.ts` if appropriate for static/T0 deployment).

- [x] **4.5 React / Next.js Performance & Bundle Hygiene (`vercel-react-best-practices`)**
  - Audit `bundle-*` (check heavy client imports such as `katex`, `react-markdown`, `elkjs`, `lucide-react`; verify zero server secrets/env vars leak into client bundle).
  - Audit `rerender-*` (replace broad `useWorkspaceStore()` destructuring in `StudioHeader`, `WalkthroughAndStudyBar`, `LeftSourceAndSyncDrawer`, `RightCognitiveDock`, `StudioLaunchpad` with granular selectors where re-render churn affects canvas/input smoothness; confirm derived state during render and ref usage for transient values).
  - Audit `rendering-*` & `client-*` (safe ternary conditional rendering preventing stray `0`, hydration safety, clean global listener teardown).

- [x] **4.6 Batched Polish Remediation (`<= 5` Code Files per Slice)**
  - Read `C:\Users\Zeedan\.gemini\config\skills\impeccable\reference\craft-floor.md` immediately before first UI edit.
  - Fix all triaged `P0`/`P1`/`P2` findings from Steps `4.1`–`4.5` in clean slices (updating `architecture/ui-architecture.md` first if any UI behavior/contract rule changes), verifying `npm run check` (`eslint`, `tsc --noEmit`, `vitest run`, `next build`) and `npm run verify:gate2` after each slice.
  - Recapture updated `.impeccable/review/*.png` screenshots and confirm every capture is valid.

- [x] **4.7 Real Visual Finish Gate (`impeccable-finish-reviewer` + `impeccable-documenter`)**
  - Dispatch a **fresh-context, strictly read-only** finish reviewer subagent (`impeccable-finish-reviewer` via `reference/degraded/finish-reviewer.md`) with: Cycle 2 redesign request, `.impeccable/surfaces/src-app-page-tsx.md` 6-block `## Direction contract`, `.impeccable/mocks/decision/assigned.html` (code-led sketch reference), `.impeccable/review/*.png` captures, `craft-floor.md` path, and `impeccable detect --json` output.
  - Act on exact reviewer disposition (`recapture` | `rebuild` | `fix` | `ship`; apply `bolder`/`delight` if timid; run verdict pass after any `fix` batch + recapture).
  - Run `impeccable-documenter` (`reference/document.md` + `reference/degraded/documenter.md`, `refresh` mode for Cycle 2 seeded world `seed:0538bc1fb7b6aeff`) to regenerate the final resolved token-bearing **`DESIGN.md`** (Stitch-schema YAML frontmatter + 8 canonical sections) AND **`.impeccable/design.json`** (`schemaVersion: 2` sidecar with tonal ramps, shadows, motion, breakpoints, 5–10 self-contained Shadow-DOM component snippets, and narrative).

- [x] **4.8 Phase 4 Verification & Checkpoint — Hard Stop**
  - Re-run `npm run check` (`lint`, `typecheck`, `test`, `build`) and `npm run verify:gate2`; verify working flows & zero console errors in `/browser`; stop temporary local server; flush `task_plan.md`, `progress.md`, and Conventional Commits; stop for explicit user sign-off before reading Phase 5 skills and planning Phase 5.

---

## Phase 5: Execution (Gate 2 Verification & Release) — GATE 2 VERIFIED (AWAITING RELEASE APPROVAL)

> **Loaded Skills & References Driving This Plan:** `scope` (`SKILL.md`, `references/caching-and-scaling.md`, `references/skills-and-safety.md` Deploy Rule, `references/review-and-quality.md`, `references/ai-and-agents.md`), `requesting-code-review` (`SKILL.md`), `verification-before-completion` (`SKILL.md`), and `deployments-cicd` (`SKILL.md` — Layer 5 Vercel / Git CI Platform Pack).
> **Tier & Runtime Scope:** T0 Local-First (`IndexedDB` + `localStorage` fallback), `web` runtime (zero sandbox-unreachable OS/hardware boundaries), Hybrid BYOK + Server AI Gateway.
> **Deploy Rule Guardrail:** Deploy **only** committed code with a clean `git status` and verified `.gitignore`, via Git push / GitHub Actions CI or approved platform CLI (`vercel` preview first → promote). Never use folder-upload or inline MCP file deploy tools. Always pause for explicit user approval before running `git push` or any platform CLI deploy.

### Phase 5 Gate 2 & Release Checklist

- [x] **5.1 Working-Tree Reconciliation, HTTP Security Headers & Gate 2 Alignment (`<= 5` Code/Config Files)**
  - Inspect and commit the 8 existing uncommitted Cycle 2 governance/spec files (`.agents/hooks.json`, `.agents/rules/ui-components.md`, `.github/workflows/ci.yml`, `PRODUCT.md`, `architecture/decisions.md`, `architecture/schemas.md`, `findings.md`, `package.json`) plus `architecture/archive/cycle-01.md` and `.impeccable/surfaces/src-app-page-tsx.md` as a clean named-file commit (`chore(scope): commit Cycle 2 governance, CI, and archived Cycle 1 docs`).
  - Confirm `.gitignore` excludes `.env*` (except `.env.example`), `.next/`, `.tmp/`, and local review scratch captures (`.impeccable/review/`, `.impeccable/mocks/`, `.impeccable/questions/`) while keeping `.impeccable/design.json` and `.impeccable/surfaces/` tracked.
  - Update `architecture/security-and-ai.md` SOP *before* editing config, then add deterministic HTTP security & perimeter headers in `next.config.ts` (`references/caching-and-scaling.md` §5):
    - `X-Content-Type-Options: nosniff`
    - `X-Frame-Options: DENY`
    - `Referrer-Policy: strict-origin-when-cross-origin`
    - `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()`
    - `Content-Security-Policy`: `default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-src 'self' https://www.youtube-nocookie.com; img-src 'self' data: blob:; font-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self'` (**zero `'unsafe-eval'`**, preserves YouTube nocookie embed, FOUC theme script, KaTeX/Tailwind styles, and SVG/PNG `blob:`/`data:` exports).
    - `Strict-Transport-Security: max-age=2592000` (conservative 30-day starter HSTS without `includeSubDomains`/`preload` per migration safety rule).
    - `Cache-Control: private, no-store` on `/api/:path*` so AI & probe responses never enter shared/edge caches.
  - Extend `tools/verify-gate2.mjs` to assert `next.config.ts` security headers (zero `'unsafe-eval'`, `frame-ancestors 'none'`, `nosniff`, `Permissions-Policy`) and `POST /api/ai/test` rate-limit/SSRF boundary checks.
  - Commit named files only and verify `npm run check` passes.

- [x] **5.2 Canonical `check`, Handshakes, Secret Scan, Dependency Audit & Guard the Bar (`Local Checks`)**
  - Run fresh terminal verification commands and record exact counts/exit codes:
    - `npm run verify:connections` (`5/5` handshakes)
    - `npm run check` (`eslint .`, `tsc --noEmit`, `vitest run`, `next build` — matches `.github/workflows/ci.yml`)
    - `npm run verify:gate2` (tracked files, git history, `.next/static` bundle secret scan, env/gitignore, docs/CI, security boundaries, health/rate-limit contracts)
    - Local `gitleaks` check (if installed) or full-history git secret scan across all commits + `.env.example` completeness check
    - `npm audit --omit=dev` (production dependency security audit; remediate or log explicit Accepted Risk ADR if any advisory appears)
  - Run static **Guard the Bar** audit across the full Cycle 2 delta (`07146bc..HEAD`): confirm zero weakened thresholds/configs, zero `.skip`/weakened assertions, zero unowned `@ts-ignore`/`eslint-disable`, and zero `TODO`/`FIXME` or empty-catch stubs.

- [x] **5.3 Pre-Gate 2 Adversarial Code Review (Fresh Read-Only Subagent + Blind Security Pass)**
  - Dispatch a **fresh-context, strictly read-only** adversarial reviewer (`requesting-code-review` + `references/review-and-quality.md`) on the Cycle 2 delta (`07146bc..HEAD`), grading Spec vs. Standards, Guard the Bar, AI guardrails (`references/ai-and-agents.md`), and cross-slice seams.
  - Dispatch an additional **blind pass** (patch-only, zero plan framing) focused on one-way-door security boundaries: `next.config.ts` headers/CSP, `src/app/api/ai/test/route.ts`, `src/lib/schemas.ts` `isAllowedAiBaseUrl`, `src/lib/ai/gateway.ts`, and `strictSourceOnly` refusal logic in `/api/expand` & `/api/chat`.
  - Remediate any valid `Critical`/`High`/`Important` findings (capped at 3 interdiff rounds) and re-run `npm run check` + `npm run verify:gate2`.

- [x] **5.4 Compiled Production Runtime Smoke Test, Perimeter Probes & Live Negative-Path Observability Proof**
  - Boot the compiled production build (`npm run start -- -p 3120`, isolated port, teeing structured JSON logs to `.tmp/phase5-prod-server.log`, with guaranteed process teardown on exit).
  - **Health & Readiness Probes:** Confirm `GET /api/healthz/live` and `GET /api/healthz/ready` return HTTP `200`, `Cache-Control: private, no-store`, and valid JSON (`/healthz/startup` N/A — fast stateless Next.js boot).
  - **HTTP Security & Web Perimeter Probes (Live HTTP Responses):**
    - Inspect headers on `/` and `/api/healthz/live` confirming `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Content-Security-Policy` (with `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`, and **no `'unsafe-eval'`**), `Permissions-Policy`, `Referrer-Policy`, `Strict-Transport-Security`, and `Cache-Control: private, no-store` on `/api/*`.
    - Confirm edge artifact paths return `404`/`403`: `/.git/HEAD`, `/.git/config`, `/.env`, `/.npmrc`, `/package-lock.json`, and production `.js.map` source maps.
    - Confirm fail-closed 404/error surface (`/api/__probe_404` returns minimal structured error, zero stack traces), no arbitrary `Origin` + `Access-Control-Allow-Credentials: true` reflection, and no unkeyed `X-Forwarded-Host` reflection on `/?__cb=phase5`.
  - **Live End-to-End Negative-Path Failure & Log Proof (`references/review-and-quality.md` §8):**
    - Through `/browser` against `:3120`, trigger a real user-facing negative path: (a) open **BYOK Settings** → enter dummy invalid key / unreachable local Ollama → click **Test Connection**; and (b) ask an off-topic question in **Strict Source-Only** mode (`Ask / Feynman`).
    - Confirm **(1)** the UI renders an explicit, actionable diagnostic card / *"Not answered in your sources"* refusal state (zero silent no-ops) AND **(2)** inspect `.tmp/phase5-prod-server.log` to confirm a correlated structured JSON error entry with `x-request-id`, `code`, and `[REDACTED]` secret scrubbing (zero raw dummy key or `x-mindweave-ai-config` leakage).
  - **Runtime-Matched Release Smoke Test (`/browser`, `Steps → Explicit Success Criteria → Cleanup`):**
    - *Steps:* (1) Load `/` (`1280×800` & `390×844`, Light + Night Transit `.dark`); (2) Launch Interactive Flagship Demo Workspace; (3) Verify curved cubic Bezier routes (`M... C...`), 3-tier Zoom LOD, and YouTube `youtube-nocookie.com` iframe embed working cleanly under the live CSP; (4) Run Branch-by-Question → dashed-amber Staged AI Proposals → `Accept Branch` + Undo/Redo; (5) Toggle `Focus Path` ON → verify off-path hide → OFF → verify exact restore; (6) Test `Ctrl+K` Spotlight filter + `Replay Trail`; (7) Verify Permanent-ID `<!-- id:... -->` Markdown/Mermaid sync; (8) Verify SVG export; (9) Inspect browser console & network panel.
    - *Success Criteria:* All 9 flows pass visibly, `0` CSP violations, `0` uncaught JS/hydration errors, `0` horizontal overflow.
    - *Cleanup:* Stop the `:3120` server cleanly and delete `.tmp/phase5-prod-server.log` after recording redacted evidence in `progress.md`.

- [x] **5.5 Gate 2 Evidence Matrix, Runbook Finalization & Rollback Verification**
  - Update `architecture/maintenance.md` for Cycle 2 (`v1.1`): add `POST /api/ai/test` (`15 req/min`), canonical `npm run check`, HTTP security headers/CSP (`next.config.ts`), `strictSourceOnly` & additive `schemaVersion: 1` post-deploy rollback safety (v1.1 local IndexedDB workspaces remain safely readable on v1.0 rollback), and **numeric vs-baseline rollback criteria** (`/api/healthz/ready != 200`, `5xx > 1%`, any CSP violation/crash on `/` or Demo load, or `npm run check` / `verify:gate2` failure).
  - Record the complete **Gate 2 Checklist** in `progress.md` with explicit T0 `Deferred`/`N/A` entries (Auth/RLS/Payments/DB Migrations/Paid Billing/Co-Pilot OS Hardware — all justified against `findings.md` Layer Decision Table) and separate **`Local Checks` (`PASS | FAIL`)** from **`Target Acceptance` (`VERIFIED | FAILED | NOT PERFORMED | N/A`)**.
  - Update `AGENTS.md` (`Current Cycle & Phase`) and commit all Phase 5 doc/runbook updates with clean `git status`.

- [ ] **5.6 Release & Handoff Gate (Deploy Rule — User Approval Required Before Remote Push / CLI Deploy)**
  - Present the full Gate 2 report with clean `git status` and ask explicit user approval for release target:
    - **Option A (Git Push + CI):** `git push origin master` to trigger `.github/workflows/ci.yml` (`verify:connections`, `check`, `verify:gate2`, `npm audit --omit=dev`, `gitleaks`) and any connected Vercel Git integration.
    - **Option B (Vercel CLI Staged Release):** Preview deploy (`vercel`) → live `/browser` smoke test on preview URL → explicit promote/production deploy (`vercel --prod` or staged `vercel deploy --prod --skip-domain` → `vercel promote`), strictly following `deployments-cicd` & Deploy Rule (zero inline folder uploads).
    - **Option C (Local T0 Delivery):** Close Cycle 2 cleanly locally (`Target Acceptance: VERIFIED (Local Production Runtime)` / `Remote Deploy: NOT PERFORMED (Not Requested)`).
  - Recommend `/learn` at handoff to persist Cycle 2 lessons.
