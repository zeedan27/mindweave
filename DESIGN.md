---
name: MindWeave
description: Civic Transit Wayfinding visual system for source-grounded spatial knowledge mapping with curved Bezier inquiry routes, enamel chrome, and zero-violet semantic discipline.
seed: seed:0538bc1fb7b6aeff
colors:
  ground: "#F4F3EE"
  panel: "#ECEAE3"
  panel-right: "#F9F8F4"
  putty: "#E3E0D6"
  card: "#FFFFFF"
  header-enamel: "#141517"
  hub-bg: "#141517"
  header-ink: "#F4F3EE"
  header-muted: "#B8BCC6"
  header-border: "#2E3138"
  ink: "#141517"
  ink-secondary: "#4B4F57"
  border-strong: "#141517"
  border-subtle: "#CFCBC0"
  signal-blue: "#0057B8"
  signal-blue-hover: "#004494"
  signal-blue-soft: "#E6F0FB"
  cite-border: "#7CB0EB"
  transit-emerald: "#007A4D"
  emerald-bg: "#E4F5ED"
  signal-amber: "#C87A00"
  amber-ink: "#8A5300"
  proposal-tint: "#FFFBF0"
  ochre-bg: "#FFF4DB"
  signal-crimson: "#C81E1E"
  crimson-bg: "#FDECEC"
  dark-ground: "#111317"
  dark-panel: "#191C22"
  dark-panel-right: "#16191F"
  dark-putty: "#15181E"
  dark-card: "#1E222A"
  dark-header: "#0B0D10"
  dark-hub-bg: "#252A34"
  dark-ink: "#F4F3EE"
  dark-ink-secondary: "#A8ADB8"
  dark-border: "#343944"
  dark-border-strong: "#646D80"
  dark-signal-blue: "#4D9BFF"
  dark-signal-blue-soft: "#142640"
  dark-cite-ink: "#7CB6FF"
  dark-cite-border: "#2A4C7D"
  dark-transit-emerald: "#22B573"
  dark-emerald-bg: "#0F2B1F"
  dark-signal-amber: "#F5A524"
  dark-proposal-tint: "#262014"
  dark-ochre-bg: "#2A2210"
  dark-signal-crimson: "#F05252"
  dark-crimson-bg: "#291214"
typography:
  display:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "3rem"
    fontWeight: 800
    lineHeight: 1.04
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.015em"
  body:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.5
  label:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 700
    lineHeight: 1.35
  caption:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "0.6875rem"
    fontWeight: 600
    lineHeight: 1.35
  micro:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
    fontSize: "0.625rem"
    fontWeight: 700
    lineHeight: 1.3
  mono:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.35
rounded:
  none: "0px"
  sm: "4px"
  md: "6px"
  pill: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  header: "52px"
components:
  button-primary:
    backgroundColor: "{colors.signal-blue}"
    textColor: "#FFFFFF"
    rounded: "{rounded.md}"
    padding: "0 20px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.signal-blue-hover}"
  pill-source-only:
    backgroundColor: "{colors.transit-emerald}"
    textColor: "#FFFFFF"
    rounded: "{rounded.pill}"
    padding: "0 10px"
    height: "32px"
  card-node:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "11px 13px"
  card-proposal:
    backgroundColor: "{colors.proposal-tint}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "11px 13px"
  bar-enamel-header:
    backgroundColor: "{colors.header-enamel}"
    textColor: "{colors.header-ink}"
    rounded: "{rounded.none}"
    height: "52px"
  bar-exploration-trail:
    backgroundColor: "{colors.header-enamel}"
    textColor: "{colors.header-ink}"
    rounded: "{rounded.md}"
    padding: "8px 10px"
---

# Design System: MindWeave — Civic Transit Wayfinding

## Overview

**Creative North Star: "Civic Transit Wayfinding"**

Inspired by 1970s Unimark and Vignelli civic transit diagrams and high-contrast enamel signage, **Civic Transit Wayfinding** turns tangled multi-source research into unmistakable color-coded inquiry routes on a full-bleed warm matte-stone grid canvas. Every node, evidence anchor, AI proposal, and exploration breadcrumb is signposted with crisp structural borders and saturated signal pigments—refusing pale generic SaaS whiteboards, violet gradients, and tangled orthogonal spaghetti graphs.

Both the **Studio Launchpad** (`Entry`) and the **Spatial Canvas Studio** (`Operate`) share one durable visual vocabulary across Light mode (warm matte stone) and **Night Transit** dark mode (deep graphite with elevated `#252A34` hub separation). Native browser surfaces—selection, caret, scrollbars, `color-scheme`, focus rings, underline offsets, and `tabular-nums` numerals—are themed directly from the system palette.

**Key Characteristics:**
- High-contrast jet-black enamel chrome framing a full-bleed warm matte-stone drafting grid (`32px × 32px`).
- Crisp 4-side `2px` structural borders (`solid` for committed knowledge, `dashed` amber for Staged AI Proposals).
- Smooth curved cubic Bezier route connectors (`getBezierPath`) with bold `3px` Signal Blue accepted hierarchy lines, hollow station-circle target terminals, and outer-margin bypass arcs for same-column cross-links.
- Zero-Violet semantic color discipline pairing `Archivo` display/UI typography with `JetBrains Mono` strictly for citations, timestamps, Zoom LOD scale readouts, code/math blocks, sync source, and shortcut chips.

## Colors

High-saturation signal pigments are reserved strictly for interactive actions, route lines, and semantic state; structural grounds and drawers remain calm matte stone (Light) or matte graphite (Night Transit).

### Primary
- **Signal Blue** (`#0057B8` light / `#4D9BFF` dark): Primary actions (`Weave Knowledge Map`, `Export`, `Update Node`), accepted hierarchy Bezier route strokes (`3px`), active tab underlines, clickable PDF/text page citation pills, active node selection rings, and active Trail stop chips.
- **Signal Blue Hover** (`#004494` light / `#6BADFF` dark): Hover emphasis for primary actions.
- **Signal Blue Soft / Citation Tint** (`#E6F0FB` light / `#142640` dark): Background surface for verified document citation pills and applied lens tags.

### Secondary
- **Transit Emerald** (`#007A4D` light / `#22B573` dark): **Source-Only ON** guardrail pill, **Accept Branch** CTA, mastered status badges, consensus tags, and `supports` cross-links.
- **Transit Emerald Soft** (`#E4F5ED` light / `#0F2B1F` dark): Soft surface backing mastered/consensus badges and connection-test success banners.

### Tertiary
- **Signal Amber** (`#C87A00` light / `#F5A524` dark): **Staged AI Proposals** (`2px dashed` border), **Explore Later** bookmarks, `depends_on` cross-links, and partial mastery dots.
- **Amber Ink** (`#8A5300` light / `#F5A524` dark): High-contrast accessible foreground text paired with light amber badges and proposal banners.
- **Proposal Warm Tint** (`#FFFBF0` light / `#262014` dark): Distinct paper tint separating unaccepted AI proposals from committed user cards.
- **Signal Crimson** (`#C81E1E` light / `#F05252` dark): Contradiction cross-links, YouTube timestamp pills (`04:12`), needs-review mastery badges, and actionable error/diagnostic banners.

### Neutral
- **Warm Matte Stone Ground** (`#F4F3EE` light / `#111317` dark): Full-bleed spatial canvas field overlaid with subtle `32px` grid lines (`rgba(20, 21, 23, 0.065)` light / `rgba(244, 243, 238, 0.055)` dark).
- **Left Drawer Panel** (`#ECEAE3` light / `#191C22` dark): Warm matte backing for Sources, Outline, and Sync.
- **Right Dock Panel** (`#F9F8F4` light / `#16191F` dark): Lighter calm reading backing for Inspector, Ask / Feynman, and Blind Spots.
- **Card Surface** (`#FFFFFF` light / `#1E222A` dark): Node cards, citation cards, modals, and popover panels.
- **Jet-Black Enamel Chrome** (`#141517` light / `#0B0D10` dark): Top `52px` header bars, floating bottom Exploration Trail bar, and question-branch pills.
- **Root Hub Fill** (`#141517` light / `#252A34` dark): Elevated dark-mode surface keeping the L0 root hub crisply separated from the `#111317` canvas when unselected.
- **Ink & Muted Copy** (`#141517` / `#4B4F57` light; `#F4F3EE` / `#A8ADB8` dark): Primary and secondary text calibrated for WCAG 2.1 AA contrast across both themes.
- **Structural Borders** (`#141517` strong / `#CFCBC0` subtle light; `#646D80` strong / `#343944` subtle dark): Full 4-side framing borders.

### Named Rules
**The Zero-Violet Rule.** Purple, violet, lavender, and indigo hues are banned across all surfaces, tokens, icons, and exports.

**The Signal-Means-State Rule.** Saturated blue, emerald, amber, and crimson are reserved exclusively for semantic routes, citations, mastery states, proposals, errors, and primary actions—never decorative background washes.

## Typography

**Display & UI Font:** `Archivo` (`500, 600, 700, 800`, loaded via `next/font/google`, fallback `system-ui, -apple-system, sans-serif`)
**Label / Data / Mono Font:** `JetBrains Mono` (`400, 500, 600`, loaded via `next/font/google`, fallback `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`)

**Character:** Grotesk civic authority paired with crisp tabular monospace strictly for measurement, evidence pointers, and machine-readable artifacts.

### Hierarchy
- **Display** (`800`, `3rem` / `48px` desktop, `1.04` line-height, `-0.03em` tracking): Hero thesis headline on Studio Launchpad (`text-balance`).
- **Headline** (`700`, `1.25rem` / `20px`, `1.2` line-height, `-0.02em` tracking): Local Workspaces section heading and major modal headers.
- **Title** (`700`, `0.9375rem` / `15px`, `1.25` line-height, `-0.015em` tracking): Macro node titles and drawer section headings.
- **Body** (`500`, `0.875rem` / `14px`, `1.5` line-height): Launchpad supporting copy and primary node descriptions (`65–75ch` max measure).
- **Label** (`700`, `0.75rem` / `12px`, `1.35` line-height): Tab triggers, header controls, buttons, and Inspector field labels.
- **Caption** (`600`, `0.6875rem` / `11px`, `1.35` line-height): Secondary action strips, dense studio toolbar buttons, and helper text.
- **Micro / Mono** (`700`, `0.625rem` / `10px`, `1.3` line-height, `tabular-nums`): Level pills (`ROOT`, `L1`), Zoom LOD readout (`67% · STANDARD`), citations, timestamps, badge tags, and keyboard hints (`Ctrl+K`).

### Named Rules
**The Monospace-For-Evidence Rule.** `JetBrains Mono` with `tabular-nums` is restricted strictly to page/timestamp citations, Zoom LOD readouts, node level/count chips, code/math blocks, Markdown/Mermaid sync source, and shortcut keys—never prose headlines.

## Layout

MindWeave ships a responsive **two-surface architecture** with full-bleed spatial canvas priority:
- **Studio Launchpad (`Entry`):** Centered `max-w-[1380px]` container with a `52px` sticky jet-black enamel top bar, 12-column hero (`lg:col-span-6` thesis + `MultiSourceTray`, `lg:col-span-6` flat bordered live curved-Bezier preview card), and a `Local Workspaces` card grid (`1 / 2 / 3` columns across mobile / tablet / desktop).
- **3-Zone Spatial Canvas Studio (`Operate`, `100dvh` locked):**
  - Top `52px` jet-black enamel `StudioHeader` (workspace title, 4-mode Layout segmented picker, `Source-Only ON` emerald pill, `Recall`/`Tour`/`Gaps` labels visible at `xl+`, `Ctrl+K`, Undo/Redo, Tidy Layout, Export menu, BYOK dot, Theme toggle, Right Dock toggle).
  - Left `340px` collapsible `Sources / Outline / Sync` drawer (`#ECEAE3`) — starts collapsed on laptop viewports `<= 1360px` so the canvas opens readable at `67% · STANDARD` zoom instead of a compressed macro sliver.
  - Center full-bleed stone-grid `SpatialCanvas` with compact `148×96` `MiniMap`, `fitView` padding `0.24`, top-docked `CanvasSpotlightBar`, and floating bottom jet-black Exploration Trail bar (`sm:w-[min(calc(100%-192px),960px)]`).
  - Right `380px` collapsible `Inspector / Ask & Feynman / Blind Spots` dock (`#F9F8F4`).
- **Spacing Rhythm:** Tight internal card groups (`4px–8px`), `12px–16px` container padding, generous `ELK.js` graph clearance (`56px–72px` sibling gaps, `116px–120px` layer gaps) reserving clean space for curved route pills and bypass arcs.

## Elevation & Depth

MindWeave is **flat-by-default**: crisp `2px` borders establish card structure and hierarchy without stacking drop shadows underneath solid boxes. Ambient lift shadows (`--mw-shadow-lift`) appear exclusively on **genuinely floating overlays** (the bottom Exploration Trail bar, `BYOK` modal, `Branch-by-Question` popover, `Explore Later` list, `Export` menu, React Flow `Controls`/`MiniMap`, and toast notifications) or hover lift on interactive library cards.

### Shadow Vocabulary
- **Overlay Lift** (`0 8px 20px -6px rgba(20, 21, 23, 0.16)` light / `0 10px 26px -6px rgba(0, 0, 0, 0.55)` dark): Floating studio bars, modals, popovers, and toast feedback only.
- **Focus Ring** (`0 0 0 2px var(--mw-bg), 0 0 0 4px var(--mw-signal-blue)`): Universal `:focus-visible` indicator across keyboard-navigable controls.

### Named Rules
**The Declare-Elevation-Once Rule.** Non-floating panels and the Launchpad preview card declare elevation via crisp `2px solid` borders alone—never a `2px` border plus a wide soft shadow.

## Shapes

- **Structural Cards & Modals:** Tight architectural corners (`6px` radius) framed with crisp 4-side `2px` borders (`solid` for committed content, `dashed` amber for Staged AI Proposals).
- **Inner Controls, Inputs & Citation Badges:** Slightly sharper `4px` radius keeping nested geometry proportional.
- **Status & Route Pills:** Full pill (`9999px`) reserved strictly for small semantic pills (`Source-Only ON`, `?` question-branch edge pills, and status dots).
- **Route Connector Geometry:** Exclusive smooth cubic Bezier curves (`getBezierPath`) routed cleanly via 4-side directional handles (`Top`, `Right`, `Bottom`, `Left`) with round line caps and `4.2px`-radius hollow station-circle target terminals. Same-column vertical cross-links bow gracefully around the outer right margin so neither curves nor pills slice across intermediate cards.

## Components

### Enamel Studio Header
Tactile `52px` jet-black bar (`#141517` / `#0B0D10`) anchoring studio navigation, layout modes, `Source-Only ON` emerald guardrail pill, `Recall`/`Tour`/`Gaps` labels (`xl+`), `Ctrl+K` Spotlight trigger, Undo/Redo, Tidy Layout, `Export` dropdown (with semantic `role="separator"` above the shareable URL item), BYOK indicator dot, theme toggle, and drawer toggles.

### Primary & Secondary Buttons
- **Shape:** `6px` radius for major CTAs (`44px` tall on Launchpad); `4px` radius inside compact Studio chrome.
- **Primary:** Solid Signal Blue (`#0057B8` / `#4D9BFF`) with high-contrast foreground ink (`#FFFFFF` light / `#0B0D10` dark) and `2px` structural border on Launchpad.
- **Focus / Hover:** Slight opacity/darken shift on hover; universal 2-ring Signal Blue `:focus-visible` outline.

### Knowledge Node Cards (3-Tier Zoom LOD)
- **Macro (`z < 0.55`):** Level pill, child count, mastery/proposal dot, and 2-line title for effortless territory framing.
- **Standard (`0.55 <= z < 1.05`):** + 2-line summary, `branchQuestion` pill, citation/timestamp pills, Explore Later bookmark, and hover/selected quick actions (`Ask ?`, `Expand`, `Lenses`).
- **Detail (`z >= 1.05`):** Full evidence card with quote excerpt, inline KaTeX/code/flow lens preview, saved-for-later indicator, and mastery feedback.
- **Dark-Mode Root Hub:** Elevated `#252A34` fill keeping L0 visibly distinct from the `#111317` drafting canvas.

### Staged AI Proposal Card
Warm `#FFFBF0` (dark `#262014`) surface framed by `2px dashed #C87A00` (dark `#F5A524`), carrying an amber `STAGED AI PROPOSAL` badge and always-visible inline `Accept Branch` (Transit Emerald) / `Discard` actions plus per-node `This node only` accept/reject buttons.

### Curved Bezier Route & Bypass Connectors
- **Accepted Hierarchy:** Solid `3px` Signal Blue cubic Bezier curve with round cap and hollow station-circle anchor dot (`fill: var(--mw-card)`).
- **Proposed / Question Branches:** `2.6px` dashed (`6 4`) Signal Amber curve carrying a dark or proposal-tinted `?` pill (`zIndex: 45`).
- **Cross-Links:** `2.6px` dashed color-coded by relation (`contradicts` Crimson, `supports` Emerald, `depends_on` Amber, `causes`/`bridges` Signal Blue); vertical same-column cross-links bow into the outer right margin so labels stay 100% unobstructed.

### Floating Exploration Trail Bar
Jet-black enamel bar (`6px` radius, overlay lift shadow) docked bottom-left inside the Studio canvas with scrollbar-free clickable breadcrumb stops (`.mw-scroll-hidden`), `Focus Path` toggle, `Later (N)` bookmark popover, `Replay` button, and `< lg` responsive controls drawer.

### Inputs, Tabs & Diagnostics
- **Inputs / Textareas:** `2px` crisp borders, `4px–6px` radius, `autoComplete="off"`, `spellCheck={false}` on technical/key/sync fields, typographic ellipsis (`…`), `resize-none` on fixed-height Inspector summary textareas, and `overscroll-behavior: contain` on scrollable panes.
- **Tabs:** Stacked `44px` icon+label tabs on `< sm` mobile `MultiSourceTray` (preventing truncation) transitioning to inline horizontal rows with Signal Blue bottom underlines on desktop.
- **BYOK Test Connection Diagnostics:** Enamel modal header, official provider docs link, dashed-amber localhost-only Ollama notice, inline `Test Connection` button with plain-English actionable error titles/recovery, and browser-local privacy note.

## Do's and Don'ts

### Do:
- **Do** route every node connector—hierarchy, cross-link, staged proposal, and mobile Launchpad preview—as a smooth cubic Bezier curve with round caps and hollow station dots on accepted targets.
- **Do** use full 4-side `2px` borders (`solid` for committed cards, `dashed` amber for Staged AI Proposals) and keep elevation shadows exclusively on floating overlays and interactive card hovers.
- **Do** label every synthetic demonstration view explicitly (`Interactive Sample`, `Open Interactive Flagship Demo`) and keep zero-key offline mode one click away.
- **Do** maintain WCAG 2.1 AA contrast (`--mw-amber-ink: #8A5300` for small amber text in Light mode; `--mw-primary-ink: #0B0D10` on filled dark signals), `color-scheme` parity, `:focus-visible` rings, `touch-action: manipulation`, and `prefers-reduced-motion` support across Light and Night Transit modes.
- **Do** keep Lucide stroke icons consistent across all controls and preview pills, using `tabular-nums` monospace strictly for evidence, numbers, and code.

### Don't:
- **Don't** use straight lines or rigid orthogonal right-angle elbows for node connectors.
- **Don't** use violet, purple, lavender, or indigo hues, gradient text, decorative frosted glass, or pastel SaaS washes anywhere.
- **Don't** place uppercase eyebrow kickers above headings, one-sided vertical accent bars on rounded boxes, or hard offset neobrutalist shadows (`box-shadow: 4px 4px 0`).
- **Don't** substitute Unicode glyphs or emoji for UI icons when Lucide icons belong there.
- **Don't** collapse the Studio canvas below readable `STANDARD` zoom on laptop viewports (`<= 1360px`) by forcing both side drawers open on initial load.
