---
trigger: glob
globs: "src/components/**/*.tsx, src/app/**/*.tsx"
description: Visual standards, accessibility, and Civic Transit Wayfinding token adherence for UI components.
---

# UI Component Standards (Cycle 2 — Civic Transit Wayfinding)
- Follow **Civic Transit Wayfinding** (`DESIGN.md`, `seed:0538bc1fb7b6aeff`): warm matte-stone canvas (`#F4F3EE`, dark `#111317`), jet-black enamel header/hub/trail (`#141517`), crisp `2px solid` structural borders, `Archivo` UI/display type, and `JetBrains Mono` (`tabular-nums`) strictly for citations, timestamps, metrics, code/math, and shortcuts.
- Reserve semantic route signals strictly for meaning: Signal Blue (`#0057B8`) citations/selection, Transit Emerald (`#007A4D`) accepted/mastered/Source-Only ON, Signal Amber (`#C87A00`) Staged AI Proposals (dashed `2px` border on `#FFFBF0`) & Explore Later, Signal Crimson (`#C81E1E`) contradictions/YouTube timestamps/errors.
- **User-Pinned Connector Rule:** Always render node connectors as smooth cubic Bezier curves (`getBezierPath`), never rigid straight/orthogonal right-angle lines.
- Prevent generic styling patterns (no violet/purple gradients, no decorative frosted glass, no one-sided vertical accent bars on rounded cards, no uppercase eyebrow kickers above headings).
- Ensure every interactive element exposes a `:focus-visible` ring, handles keyboard events, respects `prefers-reduced-motion`, and provides ARIA labels.
