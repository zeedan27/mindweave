# MindWeave — Architecture Decision Records (ADR Log)

## ADR-001: Clean-Room Rebuild under S.C.O.P.E. Framework
- **Date:** 2026-11-20
- **Status:** Accepted
- **Context:** The prior MindWeave implementation (scaffolded from a Z.ai boilerplate) suffered from broken radial edge routing (`Position.Top`/`Position.Bottom` only handles), heavy unused template bloat (40+ unused UI components, dead Prisma `User`/`Post` schema, dead `Header.tsx`), and non-functional placeholder actions (fake PNG export toast, empty Share handler, hardcoded YouTube loading copy).
- **Decision:** Delete all prior project files completely and re-initialize `d:\Projects\MindWeave` cleanly under the S.C.O.P.E. framework (`Phase 0 → 5`) with data-first schemas (`architecture/schemas.md`), skill-driven UI tokens (`DESIGN.md`), and deterministic vertical slices (`<= 5` code files per slice).
- **Consequences:** All legacy technical debt is eliminated. No code in `src/` or `tools/` will be written until Gate 1 passes.

## ADR-002: Vetted S.C.O.P.E. Core & UI Skills Installation
- **Date:** 2026-11-20
- **Status:** Accepted
- **Context:** Phase 0 tooling verification identified 5 missing S.C.O.P.E.-recommended skills required across Phases 1, 3, 4, and 5 (`impeccable`, `verification-before-completion`, `systematic-debugging`, `web-design-guidelines`, `vercel-react-best-practices`). User explicitly approved installing the required skills.
- **Decision:** Installed all 5 skills globally via `npx -y skills add ... -g -y` into `C:\Users\Zeedan\.gemini\config\skills\` and `C:\Users\Zeedan\.agents\skills\`:
  - `pbakaus/impeccable` (`impeccable` v4.10.0) — Note: Snyk scanner flagged `Critical Risk` due to its optional self-contained launcher binary mechanism; `SKILL.md` provides a fallback direct-read mode if the launcher is unavailable, and all prompt/reference files are from the official `pbakaus/impeccable` repository listed in `scope/references/skills-and-safety.md`.
  - `obra/superpowers` (`verification-before-completion`, `systematic-debugging`)
  - `vercel-labs/agent-skills` (`web-design-guidelines`, `vercel-react-best-practices`)
- **Consequences:** Total active S.C.O.P.E. core/UI skills stand at 7 (within the `<= 8` core, `~12` total cap). Phase 1 Specification (`PRODUCT.md` and `DESIGN.md`) can now proceed cleanly using both `design-taste-frontend` and `impeccable` once Discovery answers are collected.

## ADR-003: Upgrade Project Configuration to Updated S.C.O.P.E. Protocol
- **Date:** 2026-12-26
- **Status:** Accepted
- **Context:** The global `scope` skill was updated with stronger governance, Post-Launch Continuation (`Cycle N+1`) tracks, `config-protection` + `typecheck-at-stop` hooks, canonical `check`/`check:fast` scripts, SHA-pinned CI with `gitleaks`, and a `## Backlog (Future Cycles)` section in `findings.md`.
- **Decision:** Align MindWeave's project configuration and law docs with the updated `scope` skill while preserving all existing Cycle 1 product facts, locked `DESIGN.md` tokens, `.agents/mcp_config.json`, `.agents/rules/ui-components.md`, `.gitignore`, and the `<!-- BEGIN:nextjs-agent-rules -->` block in `AGENTS.md`:
  - Upgraded `AGENTS.md` to the new `templates/AGENTS.template.md` kernel (under 200 lines / 16 KB, no YAML frontmatter).
  - Added canonical `check:fast` (`npm run lint && npm run typecheck`) and `check` (`npm run check:fast && npm test && npm run build`) scripts in `package.json` (omitting `prettier`, which is not installed).
  - Upgraded `.agents/hooks.json` with `PreToolUse` `config-protection` and flat-array `Stop` `typecheck-at-stop` calling `npm run -s check:fast`.
  - Hardened `.github/workflows/ci.yml` with `permissions: contents: read`, `concurrency`, SHA-pinned `actions/checkout` and `gitleaks/gitleaks-action`, and a dedicated `gitleaks` job.
  - Updated `findings.md` (skill inventory + `## Backlog (Future Cycles)`) and `task_plan.md` (Cycle 1 completion + Cycle 2 continuation note).
- **Consequences:** MindWeave is fully aligned with the updated S.C.O.P.E. protocol and ready for Cycle 2 Continuation (`Track A`, `Track B`, or `Track C`).

## ADR-004: Cycle 2 (v1.1) Additive Schema, Local-Pin Layout & Skipped Phase 2
- **Date:** 2026-12-26
- **Status:** Accepted
- **Context:** Cycle 2 implements `v1.1` (*Foundation + Branch by Question + Trail/Focus + Easy Setup*) under Track A (Delta S.C.O.P.E.), keeping Tier T0 Local-First sovereignty and existing IndexedDB workspaces intact.
- **Decision:**
  - **Additive `schemaVersion: 1`:** Add only optional fields (`branchQuestion`, `exploreLater`, `nodePositions`, `trail`) so all existing IndexedDB maps and `.mindweave.json` exports hydrate without breaking migration. Reserve `schemaVersion: 2` migration for `v1.3` Shareable Recipes.
  - **Markdown ID Comments:** Append trailing `<!-- id:<nodeId> -->` comments during Markdown export so outlines remain human-readable in Obsidian/GitHub while guaranteeing lossless node renames.
  - **Per-Layout Pinned Positions:** Store user-dragged and generated coordinates in `nodePositions[layoutMode][nodeId]`, placing newly expanded children locally with AABB collision nudging (`>= 24px` gap). Full `ELK.js` reflow runs only on unpositioned load/layout-switch or explicit **Tidy Layout**.
  - **Skip Phase 2 in Cycle 2:** `v1.1` introduces zero new npm dependencies, external services, MCP servers, or secrets; Phase 2 connectivity handshakes are unnecessary.
- **Consequences:** Existing v1.0 maps load cleanly, undo/history stays memory-light by excluding immutable `sources[]`, and Cycle 2 moves directly from Gate 1 into Phase 3.

## ADR-005: Cycle 2 Full Visual Redesign via `impeccable` & `last30days` v1.1 Scope Additions
- **Date:** 2026-12-26
- **Status:** Accepted
- **Context:** During Cycle 2 Subphase 1A, the user requested (1) `last30days` market-signal research to add impactful, unique features and (2) a full visual redesign because Cycle 1's `swap-pastels` aesthetic felt too generic.
- **Decision:**
  - **Single Primary Visual-World Owner (`impeccable`):** Assign `impeccable` as the sole Primary Visual-World Owner for both Launchpad and Studio surfaces in Subphase 1B (`new-work-world.md` 7-world derivation + `concept-seed` + `serve-question` visual picker + user-approved preview; zero blending with `design-taste-frontend`).
  - **Four Zero-Dependency `last30days` Additions in `v1.1` (Pillar 5):** *Staged AI Proposals* (`proposalStatus` / `proposalBatchId`), *Strict "Source-Only" Guardrail Toggle* (`groundingMode` / `strictSourceOnly` / `insufficientSource`), *Canvas Spotlight (`Ctrl+K` / `/`) & Keyboard Mind-Map Flow*, and *Panel-Safe In-Flight Jobs*.
  - **Parked in Backlog (`BL-11`–`BL-13`):** *Converge: Trail/Branch to Cited Brief* (`v1.2`), *Zotero / BibTeX `.bib` Import & Local Audio Walkthrough* (`v1.2`/`v1.3`), and *Local MCP Bridge* (`v2.0`).
- **Consequences:** Cycle 2 stays T0 Local-First with zero new npm dependencies or Phase 2 work, directly differentiates MindWeave from NotebookLM/Obsidian Canvas/Heptabase pain points, and enters Subphase 1B ready for a bold visual-world redesign.

## ADR-006: Cycle 2 Replacement Visual World — Civic Transit Wayfinding (`seed:0538bc1fb7b6aeff`)
- **Date:** 2026-12-26
- **Status:** Accepted
- **Context:** Following the user's explicit request to replace Cycle 1's generic `Architectural Drafting Studio` look, Subphase 1B executed `impeccable`'s `concept-seed` (`mode: operate`, `seed:0538bc1fb7b6aeff`) and served the live 5-card visual picker (`serve-question`). The user selected **Civic Transit Wayfinding** (`kind: "assigned"`) with one explicit override: *"Make the lines connecting the nodes curve rather than straight"*.
- **Decision:**
  - Replace `DESIGN.md` with the **Civic Transit Wayfinding** replacement seed (`#F4F3EE` stone canvas, `#141517` jet-black enamel shell, `#0057B8` / `#007A4D` / `#C87A00` / `#C81E1E` semantic route signals, `Archivo` + `JetBrains Mono`).
  - Pin **smooth cubic Bezier route connectors** (`getBezierPath`) across all hierarchy, cross-link, and Staged AI Proposal edges.
  - Record the 6-block `## Direction contract` in the `impeccable` surface brief for `src/app/page.tsx` and defer final token-bearing `DESIGN.md` + `.impeccable/design.json` regeneration to Phase 4 (`impeccable-documenter`).
- **Consequences:** Launchpad and Studio share one distinctive, high-contrast civic-signage identity while preserving full WCAG 2.1 AA contrast, Zero-Violet discipline, and `Night Transit` dark mode.

## ADR-007: Phase 5 T0 Accepted Risks (CSP `script-src 'unsafe-inline'` & Unauthenticated `/api/ai/test`)
- **Date:** 2026-12-27
- **Status:** Accepted Risk (T0 Local-First Only)
- **Context:** Pre-Gate 2 adversarial and blind security reviews flagged two items that reflect deliberate T0 architectural constraints rather than unintentional defects:
  1. `Content-Security-Policy` in `next.config.ts` includes `script-src 'self' 'unsafe-inline'` (with **zero `'unsafe-eval'`**, `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, and strict `frame-src 'self' https://www.youtube-nocookie.com`). Static prerendering of `/` plus the synchronous `themeInitScript` FOUC guard in `src/app/layout.tsx` require inline scripts without dynamic per-request middleware nonces.
  2. `POST /api/ai/test` operates without user authentication because MindWeave T0 is a zero-login local-first workspace (rate-limited to `15 req/min`, `maxTokens: 16`, `10_000` ms timeout, strict UTF-8 `<= 1024` byte body cap, fail-closed BYOK/SSRF/redirect validation, zero secret echo).
- **Decision:** Accept both risks strictly for the **T0 Local-First** deployment tier.
- **Revisit Trigger:** Before promoting MindWeave to **T1** (public multi-tenant hosting, user accounts, or shared server `AI_API_KEY` budgets): (1) replace `script-src 'unsafe-inline'` with per-request cryptographic nonces via Next.js `proxy.ts` (and move static pages requiring nonces to dynamic rendering where required), and (2) require authenticated session identity + per-user rate/spend caps on `POST /api/ai/test` and all `/api/*` AI routes (or disable `server_env` fallback on `/api/ai/test`).
