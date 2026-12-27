![MindWeave Hero Banner](docs/assets/hero-banner.jpg)

# MindWeave

**AI-Powered Visual Knowledge Mapping & Spatial Learning Workspace (`v1.1`)**

MindWeave transforms research PDFs, YouTube lectures, Markdown notes, and topics into interactive, source-grounded spatial knowledge maps. Built with Next.js 16 (App Router, React 19, TypeScript), `@xyflow/react`, `elkjs`, and a multi-provider AI gateway, it combines the **Civic Transit Wayfinding** design system (**Light Mode default** + toggleable **Night Transit** dark mode) with curved cubic Bezier inquiry routes, staged AI proposals, and active recall directly on the canvas.

![MindWeave Spatial Knowledge Studio](docs/assets/studio-showcase-tilt.png)

---

## Visual Tour

### Branch by Question & Staged AI Proposals
Ask targeted questions (*"Why did this happen?"*, *"What came next?"*, *"Who disagrees?"*, *"What should I know first?"*, or a custom prompt) to spawn dashed-amber **Staged AI Proposals** anchored to curved `?` inquiry edges—review and **Accept Branch** or **Discard** with full Undo/Redo safety.

![Branch by Question and Staged AI Proposals](docs/assets/proposals-showcase-tilt.png)

### Studio Launchpad & Night Transit Dark Mode
Start from the warm matte-stone **Launchpad** (Light default) to weave up to 5 heterogeneous sources or open the zero-key Flagship Demo, and switch into **Night Transit** dark mode anytime from the enamel header.

![Studio Launchpad and Night Transit Dark Mode](docs/assets/launchpad-and-dark.png)

---

## Key Features (`v1.1`)

1. **Civic Transit Wayfinding & Curved Bezier Routes**
   - Light Mode default with toggleable Night Transit dark mode, `Archivo` + `JetBrains Mono` typography, crisp `2px` structural borders, and smooth cubic Bezier connectors routed across 4-side directional handles.
2. **Branch by Question & Staged AI Proposals**
   - Probe any node with 4 quick presets or a custom question (`<= 240` chars). AI-generated branches arrive as dashed-amber **Staged AI Proposals** you can **Accept** or **Discard** by batch or node without overwriting accepted work.
3. **Strict Source-Only Grounding Toggle**
   - Toggle **Source-Only ON** to refuse unsupported questions (*"Not answered in your sources"*) instead of filling gaps with LLM prior knowledge.
4. **Source-Grounded Citations & Timestamps**
   - PDF/text excerpts anchored to exact page numbers and headings in the Sources drawer, plus YouTube nodes with clickable `▶ MM:SS` timestamp pills synced to an embedded `youtube-nocookie.com` player.
5. **Multi-Source Knowledge Synthesis**
   - Combine 1–5 heterogeneous sources (topics, `.pdf` / `.txt` / `.md` uploads up to 20 MB, and YouTube URLs) into one unified map with `consensus`, `unique`, and `contradiction` indicators.
6. **4-Mode Spatial Engine (`ELK.js`), Pinned Stability & 3-Tier Zoom LOD**
   - Switch between **Balanced**, **Logic Tree**, **Radial**, and **Flowchart** layouts. Dragged nodes stay pinned with local AABB collision nudging (`>= 24px` gap), **Tidy Layout** re-runs full ELK, and cards adapt across **Macro**, **Standard**, and **Detail** zoom tiers.
7. **Canvas Spotlight (`Ctrl+K` / `/`), Exploration Trail & Focus Path**
   - Filter and dim nodes by query or 1-click facets (`Proposed`, `Explore Later`, `Contradictions`, `Untested`, or per-source). Track your clickable breadcrumb **Trail**, bookmark nodes for **Explore Later**, fold off-path branches with **Focus Path**, and replay your path in Tour mode.
8. **50-Step Undo/Redo & Panel-Safe Background Jobs**
   - Revert edits safely (`Ctrl/Cmd+Z`, `Ctrl/Cmd+Shift+Z` / `Ctrl+Y`) without cloning large source arrays; active AI jobs keep running safely when switching drawers or tabs.
9. **Semantic Cross-Links, Blind-Spot Detector & 1-Click Node Lenses**
   - Visualize cross-branch links (`causes`, `contradicts`, `depends_on`, `supports`, `bridges`), weave missing perspectives as staged proposals, and generate **ELI5 Analogy**, **Critic**, **First-Principles**, and **Code / KaTeX Math / Flow** cards.
10. **Active Recall Cloze Mode & Feynman Grader**
    - Mask child branches into `[ ? ]` recall cards, grade explanations against grounded source segments, and track per-node mastery (`mastered`, `partial`, `needs_review`).
11. **Permanent-ID Bi-Directional Markdown & Mermaid Sync**
    - Outline headings keep readable `<!-- id:<nodeId> -->` comments so renames and round-trips preserve node anchors, lenses, mastery, and cross-links.
12. **Local-First Persistence, Multi-Format Export & BYOK Diagnostics**
    - Zero-login `IndexedDB` (`mindweave_db`) persistence with `localStorage` fallback; export to **SVG**, **4x PNG**, **Markdown (`.md`)**, **Obsidian Canvas (`.canvas`)**, **Anki Deck (`.csv`)**, **Workspace JSON (`.mindweave.json`)**, and URL-hash sharing.
    - Explore the built-in **Interactive Flagship Demo Workspace** offline without an API key, or verify your own key in **BYOK Settings** with live **Test Connection** (`POST /api/ai/test`) diagnostics.

---

## Tech Stack

- **Frontend:** Next.js 16 (`16.1.1+`), React 19, TypeScript, Tailwind CSS v4, `@xyflow/react`, `elkjs`, `zustand`, `katex`, `react-markdown`, `lucide-react`
- **Backend & Parsing:** Next.js Route Handlers, `zod`, `pdf-parse`, YouTube transcript/metadata extractor, `openai` SDK, `@google/generative-ai`, Anthropic Messages API
- **Testing & Quality:** Vitest, ESLint v9 (`eslint-config-next`), TypeScript (`tsc --noEmit`), GitHub Actions CI ([`.github/workflows/ci.yml`](.github/workflows/ci.yml))

---

## Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure AI Provider (Optional)
MindWeave works offline with the built-in Interactive Flagship Demo Workspace or deterministic fallback extraction. To enable live AI synthesis:

- **Option A — In-App BYOK Modal:** Open **BYOK Settings** (key icon in the header) and enter credentials for **OpenAI**, **Groq**, **Google Gemini**, **Anthropic Claude**, **Tokens.bd Gateway** (`https://tokens.bd/v1`), or **Ollama** (`http://localhost:11434/v1`). Keys are stored locally in browser `localStorage` (`mindweave_byok_config`) and never persisted server-side.
- **Option B — Server `.env`:** Copy [`.env.example`](.env.example) to `.env` and fill in your defaults:
  ```env
  AI_PROVIDER=tokens_bd
  AI_API_KEY=tok_live_your_key_here
  AI_BASE_URL=https://tokens.bd/v1
  AI_MODEL=deepseek-ai/deepseek-v4.1-flash-1017
  ```

### 3. Run Locally
```bash
# Development server (http://localhost:3000)
npm run dev

# Production build & server
npm run build
npm run start
```

---

## Verification & Health Endpoints

```bash
npm run check                # Canonical check: lint + typecheck + test + build
npm run check:fast           # Fast check: lint + typecheck
npm run verify:connections   # Verify layout, PDF/KaTeX, schema & AI gateway handshakes
npm run typecheck            # TypeScript check (tsc --noEmit)
npm run lint                 # ESLint check
npm test                     # Vitest unit & API integration suite
npm run build                # Next.js production build
npm run verify:gate2         # Secret scan, HTTP headers, runbook, SSRF & health/rate-limit checks
```

- **Liveness Probe:** `GET /api/healthz/live`
- **Readiness Probe:** `GET /api/healthz/ready`

---

## Architecture & Operations Documentation

- [`PRODUCT.md`](PRODUCT.md) — Product brief, positioning, and accessibility commitments
- [`DESIGN.md`](DESIGN.md) — Visual tokens and Civic Transit Wayfinding design system (Light default + Night Transit dark mode)
- [`architecture/schemas.md`](architecture/schemas.md) — Domain schemas and API contracts
- [`architecture/decisions.md`](architecture/decisions.md) — Architecture Decision Records (ADRs)
- [`architecture/maintenance.md`](architecture/maintenance.md) — Operations runbook, caching, rollback, secret rotation, and revisit triggers
