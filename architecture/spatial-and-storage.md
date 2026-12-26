# SOP: Spatial Layout, Local Persistence, Live Sync & Exports

## 1. Local-First Persistence (`src/lib/storage/workspace-db.ts`)
- Primary store: Browser `IndexedDB` (`mindweave_db`, object store `workspaces`, keyed by `id`).
- Transparent fallback: `localStorage` (`mindweave_workspaces_v1`) when `indexedDB` is unavailable or denied.
- BYOK credentials live strictly client-side under `localStorage` key `mindweave_byok_config_v1` and serialize to `x-mindweave-ai-config` (Base64-UTF8 JSON).
- URL-hash snapshots use `#mw=<base64url>` validated through `MindMapWorkspaceSchema.safeParse()` before hydration.

## 2. 4-Mode ELK.js Spatial Layout & Directional Handles (`src/lib/layout/spatial-engine.ts`, `src/lib/layout/local-placement.ts`)
- Supports `balanced` (alternating left/right layered halves around root), `logic_tree` (left-to-right `elk.layered`), `radial` (`elk.radial` with guaranteed collision padding), and `flowchart` (top-to-bottom `elk.layered`).
- **Pinned Positions & Local AABB Placement:** Persists per-layout coordinates in `workspace.nodePositions?.[layoutMode]`. When pinned coordinates exist for visible nodes and `forceFullLayout` is not requested, existing pinned coordinates are preserved unchanged (`0px` drift) and only newly added unpinned nodes are placed direction-aware near their parent via deterministic AABB collision nudging (`src/lib/layout/local-placement.ts`, minimum `24px` gap). Full `ELK.js` layout runs only on initial unpositioned load, switching to an unpositioned layout mode, or explicit **Tidy Layout** (`forceFullLayout: true`). Collapsed hidden pins remain preserved in `resolvedPositions`.
- **Directional Quadrant Handle Selection:** Computes center-to-center `(dx, dy)` between every edge's source and target nodes to select `sourceHandle` (`source-top | source-right | source-bottom | source-left`) and `targetHandle` (`target-top | target-right | target-bottom | target-left`) so edges never intersect node cards.
- `computeSpatialLayout(workspace, collapsedIds?, overrideMode?, options?)` returns `{ nodes, edges, resolvedPositions }` and emits both structural hierarchy edges (carrying `branchQuestion`, `proposalStatus`, `proposalBatchId` from the target node) and dashed semantic `CrossLink` edges (carrying `proposalStatus`, `proposalBatchId`).

## 3. Bi-Directional Markdown & Mermaid Sync (`src/lib/sync/markdown-mermaid.ts`)
- `workspaceToMarkdown()` appends trailing `<!-- id:<nodeId> -->` comments on headings (`#`, `##`) and bullets (`- **...**`), keeping outlines human-readable while preserving permanent node identities.
- `markdownToRootNode()` strips trailing `<!-- id:<nodeId> -->` comments before parsing titles/bullets, resolves existing nodes by ID first (falling back to normalized topic only when no ID comment is present), deduplicates pasted duplicate IDs, allows branch summary paragraphs to update existing summaries, and preserves `anchors`, `lenses`, `mastery`, `masteryScore`, `masteryFeedback`, `detailedNotes`, `isCollapsed`, `isClozeMasked`, `branchQuestion`, `exploreLater`, `proposalStatus`, and `proposalBatchId`.
- `workspaceToMermaid()` emits `flowchart LR` definitions with stable sanitized node IDs, solid `-->` hierarchy edges, and dashed `-. "label" .->` cross-links.
- `mermaidToRootNode(mermaidText, existingRoot, existingCrossLinks?)` parses dashed cross-links (`-. "label" .->` and `-.->`) separately from hierarchy edges, resolves existing nodes by ID first (normalized topic fallback), preserves all node and cross-link metadata (`id`, `relation`, `rationale`, `isAiSuggested`, `proposalStatus`, `proposalBatchId`), and returns `{ rootNode, crossLinks }`.

## 4. Client-Side Multi-Format Exporters (`src/lib/export/exporters.ts`)
- **SVG Vector:** Deterministic standalone SVG document with wrapped labels, citation tags, semantic colors, and cubic Bezier paths.
- **4x Retina PNG:** Rasterizes the exported SVG onto an offscreen HTML `<canvas>` scaled `4x`.
- **Obsidian Canvas (`.canvas`):** JSON Canvas 1.0 schema (`nodes[]` + `edges[]`) with color mapping.
- **Anki Flashcard Deck (`.csv`):** Escaped CSV rows pairing hierarchical topic paths with summaries, citations, and applied lenses.
