# SOP: UI Architecture & Design System Enforcement (Cycle 2 — v1.1)

## 1. Authoritative Design Contract (`DESIGN.md`, `seed:0538bc1fb7b6aeff`, `ADR-006`)
- **Primary Visual-World Owner:** `impeccable` (sole owner; replaces Cycle 1's discarded *Architectural Drafting Studio*).
- **North Star:** *"Civic Transit Wayfinding"* — high-contrast enamel chrome, warm matte-stone canvas, crisp `2px` structural borders, unmistakable color-coded inquiry routes.
- **Light Surface Palette (`:root` — Default Theme on Initial Load):**
  - **Default Theme Policy:** Light Mode is the default theme on initial load; Night Transit (`.dark`) activates only when the user explicitly toggles it (`localStorage` key `mindweave_theme_v1 === 'dark'`). OS `prefers-color-scheme: dark` does not auto-switch into dark mode.
  - Ground `#F4F3EE`, Left Panel `#ECEAE3`, Right Dock `#F9F8F4`, Putty `#E3E0D6`, Card `#FFFFFF`, Header Enamel `#141517`, Ink `#141517`, Ink Secondary `#4B4F57`, Border Strong `#141517`, Border Subtle `#CFCBC0`, Grid Line `rgba(20, 21, 23, 0.065)`.
  - Semantic Route Signals: Signal Blue `#0057B8` (citations, active tab underline, primary selection), Transit Emerald `#007A4D` (accepted/mastered nodes, consensus, **Source-Only ON**, **Accept Branch**), Signal Amber `#C87A00` (Staged AI Proposals on `#FFFBF0` tint with `2px dashed` border, Explore Later, partial mastery; AA small-text ink `#8A5300`), Signal Crimson `#C81E1E` (contradiction edges, YouTube timestamps, needs-review, errors).
- **Night Transit Dark Palette (`.dark`):**
  - Ground `#111317`, Left Panel `#191C22`, Right Dock `#16191F`, Putty `#15181E`, Card `#1E222A`, Header `#0B0D10`, Ink `#F4F3EE`, Ink Secondary `#A8ADB8`, Border `#343944`, Border Strong `#646D80`, Grid Line `rgba(244, 243, 238, 0.055)`.
  - Semantic Route Signals: Signal Blue `#4D9BFF`, Transit Emerald `#22B573`, Signal Amber `#F5A524` (proposal tint `#262014`), Signal Crimson `#F05252`.
- **Typography:**
  - `Archivo` (`500, 600, 700, 800`, `--font-archivo` via `next/font/google`) for display headings, UI labels, node titles, and body prose.
  - `JetBrains Mono` (`400, 500, 600`, `--font-jetbrains`, `tabular-nums`) strictly for citations, timestamps, Zoom LOD scale readouts, code/math blocks, Markdown/Mermaid sync source, and shortcut chips (`Ctrl+K`).
- **User-Pinned Connector Rule (Mandatory):**
  - All node connectors (hierarchy edges, semantic cross-links, and Staged AI Proposal branches) MUST render as smooth cubic Bezier curves (`getBezierPath`) routed cleanly via 4-side directional handles (`Top`, `Right`, `Bottom`, `Left`). Never use rigid straight or orthogonal right-angle elbows.
- **Strict Visual Bans (`craft-floor.md` & `DESIGN.md`):**
  - Zero violet/purple/lavender hues anywhere.
  - Zero uppercase eyebrow kickers above headings.
  - Zero one-sided accent bars on rounded boxes (full 4-side `2px solid` / `2px dashed` borders only).
  - Zero decorative frosted glass or soft pastel SaaS washes.
  - Zero hard offset neobrutalist block shadows (`box-shadow: 4px 4px 0`).

## 2. Two-Surface Architecture & Cycle 2 Controls
1. **Studio Launchpad (`StudioLaunchpad.tsx`):**
   - Jet-black enamel top bar, warm matte-stone hero framing the Multi-Source Synthesis Tray, bold `Archivo` display title, one-click Demo Workspace launcher, and crisp 2px-bordered Local Workspaces list with `.mindweave.json` import.
2. **3-Zone Spatial Canvas Studio (`page.tsx`):**
   - `StudioHeader` (`52px` jet-black enamel bar): editable title, 4-mode Layout segmented picker, **Strict Source-Only ON/OFF** emerald pill, compact Study Mode toggles (`Active Recall`, `Tour`), `Ctrl+K` Spotlight trigger, Undo/Redo buttons, **Tidy Layout**, Blind Spots scan, Export/Share menu, BYOK status dot, Light/Night Transit theme toggle, and Right Dock toggle.
   - Global guarded Studio keyboard shortcuts (`page.tsx`): `Ctrl/Cmd+K` toggles Spotlight even from editable inputs, `/` opens Spotlight outside editable inputs, `Ctrl/Cmd+Z` / `Ctrl/Cmd+Shift+Z` / `Ctrl+Y` run Undo/Redo outside editable inputs, and `Escape` closes Spotlight cleanly without deselecting the active node or colliding with `ByokSettingsModal`.
   - Collapsible `LeftSourceAndSyncDrawer` (`#ECEAE3` pane with Signal Blue tab underlines): `Sources` (2px PDF/YouTube citation cards), `Outline` (accessible tree with proposed/Explore-Later badges), and permanent-ID `Sync` (Markdown/Mermaid editor).
   - Center `SpatialCanvas` column (full-bleed `.mw-stone-grid` canvas): top-docked `CanvasSpotlightBar` (query + match counter + 1-click facets + per-source pills dimming non-matching nodes), non-blocking `pendingJobs` status pill filtered to the active workspace, smooth curved cubic Bezier routes, 3-tier Zoom LOD cards (`Macro < 0.55` / `Standard 0.55..1.05` / `Detail >= 1.05`), dashed-amber Staged AI Proposal cards (`Accept Branch` / `Discard`), Branch-by-Question popover (`?` pill on curved dashed edge), and floating jet-black bottom Exploration Trail bar (`Focus Path`, `Explore Later (N)` popover, `Replay Trail` consuming `activeWalkthroughSteps ?? workspace.walkthrough` in `WalkthroughAndStudyBar`, plus compact `< lg` responsive controls).
   - Collapsible `RightCognitiveDock` (`#F9F8F4` pane): `Inspector` (2×2 cognitive lens grid, evidence/mastery/pin-mode readout), `Ask / Feynman` (with Strict Source-Only refusal callout), `Blind Spots` (staged-proposal weaving), and panel-safe in-flight job status.
3. **BYOK Settings Modal (`ByokSettingsModal.tsx`):**
   - Provider selector with official API-key links (`rel="noopener noreferrer"`), inline **Test Connection** button returning plain-English diagnostics, explicit browser-local privacy note, and Ollama localhost-only note.

## 3. Five Essential States & Accessibility
- **Loading:** Skeleton studio placeholder / panel-safe in-flight job status showing active source/job count (never hardcoded to YouTube).
- **Empty:** Instructional onboarding cards in Launchpad library, empty chat, and empty blind-spot panels.
- **Success:** Interactive spatial canvas with grounded citations, curved routes, and smooth controls.
- **Partial Error:** Inline dismissible alert banner with recovery actions (e.g., `"Open AI Settings"` or `"Continue Offline"`).
- **Fatal Error:** `src/app/error.tsx` boundary offering emergency `.json` local backup and workspace retry.
- **Accessibility & Browser Surfaces:**
  - Skip link (`Skip to workspace`) reaching `#main-workspace` immediately on Tab.
  - WCAG 2.1 AA contrast (`>= 4.5:1` body/placeholder text, `>= 3:1` large text and UI boundaries) in both Light and Night Transit `.dark` modes.
  - Visible `:focus-visible` ring (`--mw-focus-ring`) on all interactive controls.
  - Browser surfaces themed from palette: `::selection`, `caret-color`, custom scrollbars (`.mw-scroll`), `text-underline-offset`, and `tabular-nums`.
  - Accessible Outline Tree mirroring every spatial node for full keyboard & screen-reader parity.
  - `prefers-reduced-motion: reduce` disables smooth scrolling, transitions, animations, and hover lifts.
