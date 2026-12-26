'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import {
  Bookmark,
  BookOpen,
  Code2,
  FileText,
  GitBranch,
  Play,
  RefreshCw,
  Search,
  X,
  Youtube,
} from 'lucide-react';
import { formatTimestampSec } from '@/lib/demo-workspace';
import { extractYouTubeId } from '@/lib/ingestion/extractors';
import type { MindMapNode, NodeMasteryState } from '@/lib/schemas';
import { workspaceToMarkdown, workspaceToMermaid } from '@/lib/sync/markdown-mermaid';
import { useWorkspaceStore } from '@/store/workspace-store';

interface OutlineEntry {
  id: string;
  topic: string;
  summary: string;
  level: number;
  mastery: NodeMasteryState;
  isProposed: boolean;
  isExploreLater: boolean;
}

function collectOutlineEntries(root: MindMapNode): OutlineEntry[] {
  const out: OutlineEntry[] = [];
  function walk(node: MindMapNode) {
    out.push({
      id: node.id,
      topic: node.topic,
      summary: node.summary,
      level: node.level,
      mastery: node.mastery,
      isProposed: node.proposalStatus === 'proposed',
      isExploreLater: Boolean(node.exploreLater),
    });
    for (const child of node.children) walk(child);
  }
  walk(root);
  return out;
}

export default function LeftSourceAndSyncDrawer() {
  const {
    workspace,
    leftDrawerOpen,
    leftTab,
    selectedNodeId,
    activeSourceJump,
    setLeftDrawer,
    selectNode,
    syncFromMarkdown,
    syncFromMermaid,
  } = useWorkspaceStore(
    useShallow((s) => ({
      workspace: s.workspace,
      leftDrawerOpen: s.leftDrawerOpen,
      leftTab: s.leftTab,
      selectedNodeId: s.selectedNodeId,
      activeSourceJump: s.activeSourceJump,
      setLeftDrawer: s.setLeftDrawer,
      selectNode: s.selectNode,
      syncFromMarkdown: s.syncFromMarkdown,
      syncFromMermaid: s.syncFromMermaid,
    }))
  );

  const [manualSelection, setManualSelection] = useState<{
    sourceId: string;
    seekSec: number;
    afterNonce: number;
  } | null>(null);
  const [outlineFilter, setOutlineFilter] = useState('');
  const [syncFormat, setSyncFormat] = useState<'markdown' | 'mermaid'>('markdown');
  const [editorDraft, setEditorDraft] = useState<{ syncKey: string; text: string } | null>(null);
  const segmentRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Scroll highlighted source segment into view (external DOM effect only)
  useEffect(() => {
    if (!activeSourceJump?.segmentId) return;
    const targetSegId = activeSourceJump.segmentId;
    const timer = setTimeout(() => {
      segmentRefs.current[targetSegId]?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }, 100);
    return () => clearTimeout(timer);
  }, [activeSourceJump]);

  const syncKey = workspace ? `${workspace.id}:${workspace.updatedAt}:${syncFormat}` : '';
  const canonicalSyncText = useMemo(() => {
    if (!workspace) return '';
    return syncFormat === 'markdown'
      ? workspaceToMarkdown(workspace.rootNode)
      : workspaceToMermaid(workspace.rootNode, workspace.crossLinks);
  }, [workspace, syncFormat]);

  const editorText =
    editorDraft && editorDraft.syncKey === syncKey ? editorDraft.text : canonicalSyncText;

  const outlineItems = useMemo(() => {
    if (!workspace) return [];
    const items = collectOutlineEntries(workspace.rootNode);
    const q = outlineFilter.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) => i.topic.toLowerCase().includes(q) || i.summary.toLowerCase().includes(q)
    );
  }, [workspace, outlineFilter]);

  if (!leftDrawerOpen || !workspace) return null;

  const jumpActive =
    Boolean(activeSourceJump) &&
    (!manualSelection || (activeSourceJump?.nonce ?? 0) > manualSelection.afterNonce);
  const effectiveSourceId = jumpActive
    ? activeSourceJump!.sourceId
    : manualSelection?.sourceId || workspace.sources[0]?.id || null;
  const activeSource =
    workspace.sources.find((s) => s.id === effectiveSourceId) || workspace.sources[0];
  const ytSeekSec =
    jumpActive && activeSourceJump?.timestampSec !== undefined
      ? Math.floor(activeSourceJump.timestampSec)
      : manualSelection?.sourceId === activeSource?.id
        ? manualSelection?.seekSec ?? 0
        : 0;
  const ytVideoId = activeSource?.url ? extractYouTubeId(activeSource.url) : null;

  const handleApplySync = () => {
    if (!editorText.trim()) return;
    if (syncFormat === 'markdown') {
      syncFromMarkdown(editorText);
    } else {
      syncFromMermaid(editorText);
    }
  };

  return (
    <aside
      className="fixed lg:static inset-y-[52px] left-0 z-30 lg:z-20 w-[340px] max-w-[90vw] border-r-2 flex flex-col flex-shrink-0"
      style={{
        backgroundColor: 'var(--mw-panel)',
        borderColor: 'var(--mw-border-strong)',
      }}
      aria-label="Sources, Outline, and Sync Drawer"
    >
      {/* Civic Transit Tab Bar with Signal Blue bottom underline */}
      <div
        className="flex items-stretch justify-between border-b-2 flex-shrink-0"
        style={{
          backgroundColor: 'var(--mw-card)',
          borderColor: 'var(--mw-border-strong)',
        }}
      >
        <div className="grid grid-cols-3 flex-1" role="tablist" aria-label="Left drawer views">
          {(
            [
              { id: 'sources', label: 'Sources', Icon: BookOpen },
              { id: 'outline', label: 'Outline', Icon: GitBranch },
              { id: 'sync', label: 'Sync', Icon: Code2 },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = leftTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setLeftDrawer(true, id)}
                className="h-10 px-2 text-xs font-bold inline-flex items-center justify-center gap-1.5 border-b-[3px] -mb-[2px] transition-colors"
                style={{
                  borderBottomColor: active ? 'var(--mw-signal-blue)' : 'transparent',
                  color: active ? 'var(--mw-signal-blue)' : 'var(--mw-muted)',
                  backgroundColor: active ? 'var(--mw-panel)' : 'transparent',
                }}
              >
                <Icon className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => setLeftDrawer(false)}
          className="lg:hidden w-10 h-10 flex items-center justify-center border-l-2"
          style={{
            color: 'var(--mw-ink)',
            borderColor: 'var(--mw-border)',
          }}
          aria-label="Close left drawer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Tab 1: Sources & Citations Reader */}
      {leftTab === 'sources' && (
        <div className="flex-1 min-h-0 flex flex-col">
          {/* Source Selector Buttons */}
          <div
            className="p-2.5 border-b-2 flex flex-wrap gap-1.5"
            style={{
              borderColor: 'var(--mw-border)',
              backgroundColor: 'var(--mw-panel)',
            }}
          >
            {workspace.sources.map((src) => {
              const active = activeSource?.id === src.id;
              return (
                <button
                  key={src.id}
                  type="button"
                  onClick={() => {
                    setManualSelection({
                      sourceId: src.id,
                      seekSec: 0,
                      afterNonce: activeSourceJump?.nonce ?? 0,
                    });
                  }}
                  aria-pressed={active}
                  className="px-2.5 py-1.5 rounded-[4px] border-2 text-xs font-bold inline-flex items-center gap-1.5 max-w-full transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--mw-card)' : 'var(--mw-putty)',
                    borderColor: active ? 'var(--mw-signal-blue)' : 'var(--mw-border-strong)',
                    color: active ? 'var(--mw-ink)' : 'var(--mw-muted)',
                  }}
                >
                  {src.type === 'youtube' ? (
                    <Youtube
                      className="w-3.5 h-3.5 flex-shrink-0"
                      style={{ color: 'var(--mw-crimson)' }}
                    />
                  ) : (
                    <FileText
                      className="w-3.5 h-3.5 flex-shrink-0"
                      style={{ color: 'var(--mw-signal-blue)' }}
                    />
                  )}
                  <span className="truncate max-w-[190px]">{src.title}</span>
                </button>
              );
            })}
          </div>

          {/* Embedded Mini YouTube Player when YouTube source active */}
          {activeSource?.type === 'youtube' && ytVideoId && (
            <div className="p-2.5 border-b-2" style={{ borderColor: 'var(--mw-border)' }}>
              <div
                className="aspect-video w-full rounded-[6px] overflow-hidden border-2 bg-black"
                style={{ borderColor: 'var(--mw-border-strong)' }}
              >
                <iframe
                  key={`${ytVideoId}-${ytSeekSec}`}
                  src={`https://www.youtube-nocookie.com/embed/${ytVideoId}?start=${ytSeekSec}&rel=0`}
                  title={activeSource.title}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
              <p
                className="text-[11px] font-mono font-semibold tabular-nums mt-1.5"
                style={{ color: 'var(--mw-muted)' }}
              >
                Synced at ▶ {formatTimestampSec(ytSeekSec)} · Click any segment below to seek
              </p>
            </div>
          )}

          {/* Source Segments List */}
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain mw-scroll p-2.5 space-y-2">
            {activeSource ? (
              activeSource.segments.map((seg) => {
                const isHighlighted = activeSourceJump?.segmentId === seg.id;
                const badge =
                  seg.startSec !== undefined
                    ? `▶ ${formatTimestampSec(seg.startSec)}`
                    : seg.pageNumber
                      ? `Page ${seg.pageNumber}`
                      : seg.heading || `Segment ${seg.index + 1}`;
                return (
                  <div
                    key={seg.id}
                    ref={(el) => {
                      segmentRefs.current[seg.id] = el;
                    }}
                    className="rounded-[6px] border-2 p-2.5 text-xs space-y-1.5 transition-colors"
                    style={{
                      backgroundColor: isHighlighted ? 'var(--mw-cite-bg)' : 'var(--mw-card)',
                      borderColor: isHighlighted
                        ? 'var(--mw-signal-blue)'
                        : 'var(--mw-border-strong)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      {seg.startSec !== undefined ? (
                        <button
                          type="button"
                          onClick={() =>
                            setManualSelection({
                              sourceId: activeSource.id,
                              seekSec: seg.startSec || 0,
                              afterNonce: activeSourceJump?.nonce ?? 0,
                            })
                          }
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[4px] border font-mono text-[10px] font-bold tabular-nums"
                          style={{
                            backgroundColor: 'var(--mw-crimson-bg)',
                            borderColor: 'var(--mw-crimson)',
                            color: 'var(--mw-crimson)',
                          }}
                        >
                          <Play className="w-2.5 h-2.5 fill-current" />
                          {badge}
                        </button>
                      ) : (
                        <span
                          className="px-1.5 py-0.5 rounded-[4px] border font-mono text-[10px] font-bold tabular-nums"
                          style={{
                            backgroundColor: 'var(--mw-cite-bg)',
                            borderColor: 'var(--mw-cite-border)',
                            color: 'var(--mw-cite-ink)',
                          }}
                        >
                          {badge}
                        </span>
                      )}
                      {seg.heading && seg.pageNumber && (
                        <span
                          className="text-[11px] font-semibold truncate"
                          style={{ color: 'var(--mw-muted)' }}
                        >
                          {seg.heading}
                        </span>
                      )}
                    </div>
                    <p className="leading-relaxed" style={{ color: 'var(--mw-ink)' }}>
                      {seg.text}
                    </p>
                  </div>
                );
              })
            ) : (
              <p className="text-xs p-4 text-center" style={{ color: 'var(--mw-muted)' }}>
                No source segments available for this workspace.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Accessible Outline Tree */}
      {leftTab === 'outline' && (
        <div className="flex-1 min-h-0 flex flex-col">
          <div className="p-2.5 border-b-2" style={{ borderColor: 'var(--mw-border)' }}>
            <div className="relative flex items-center">
              <Search
                className="w-3.5 h-3.5 absolute left-2.5 pointer-events-none"
                style={{ color: 'var(--mw-signal-blue)' }}
                aria-hidden="true"
              />
              <input
                name="outlineFilter"
                type="search"
                autoComplete="off"
                value={outlineFilter}
                onChange={(e) => setOutlineFilter(e.target.value)}
                placeholder="Filter nodes by topic…"
                aria-label="Filter outline tree"
                className="w-full h-9 pl-8 pr-2.5 rounded-[6px] border-2 text-xs font-medium"
                style={{
                  backgroundColor: 'var(--mw-card)',
                  borderColor: 'var(--mw-border-strong)',
                  color: 'var(--mw-ink)',
                }}
              />
            </div>
          </div>

          {outlineItems.length === 0 ? (
            <p
              role="status"
              className="flex-1 min-h-0 overflow-y-auto mw-scroll text-xs text-center p-4"
              style={{ color: 'var(--mw-muted)' }}
            >
              No nodes match &ldquo;{outlineFilter}&rdquo;.
            </p>
          ) : (
            <ul className="flex-1 min-h-0 overflow-y-auto overscroll-contain mw-scroll p-2 space-y-1" role="tree">
              {outlineItems.map((item) => {
                const selected = selectedNodeId === item.id;
                const dotColor =
                  item.mastery === 'mastered'
                    ? 'var(--mw-emerald)'
                    : item.mastery === 'partial'
                      ? 'var(--mw-amber)'
                      : item.mastery === 'needs_review'
                        ? 'var(--mw-crimson)'
                        : 'var(--mw-border-strong)';
                return (
                  <li key={item.id} role="treeitem" aria-selected={selected}>
                    <button
                      type="button"
                      onClick={() => selectNode(item.id)}
                      className="w-full text-left px-2.5 py-2 rounded-[6px] border-2 text-xs flex items-center justify-between gap-2 transition-colors"
                      style={{
                        paddingLeft: `${10 + Math.min(item.level, 6) * 14}px`,
                        backgroundColor: selected
                          ? 'var(--mw-card)'
                          : item.isProposed
                            ? 'var(--mw-proposal-bg)'
                            : 'transparent',
                        borderColor: selected
                          ? 'var(--mw-signal-blue)'
                          : item.isProposed
                            ? 'var(--mw-amber)'
                            : 'transparent',
                        borderStyle: !selected && item.isProposed ? 'dashed' : 'solid',
                        color: 'var(--mw-ink)',
                      }}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2 h-2 rounded-full flex-shrink-0"
                          style={{ backgroundColor: dotColor }}
                        />
                        <span className="truncate font-semibold">{item.topic}</span>
                      </span>

                      <span className="flex items-center gap-1 flex-shrink-0">
                        {item.isProposed && (
                          <span
                            className="px-1.5 py-0.5 rounded-[3px] border font-mono text-[9px] font-bold uppercase"
                            style={{
                              backgroundColor: 'var(--mw-proposal-bg)',
                              borderColor: 'var(--mw-amber)',
                              color: 'var(--mw-amber-ink)',
                            }}
                          >
                            Proposed
                          </span>
                        )}
                        {item.isExploreLater && (
                          <Bookmark
                            className="w-3.5 h-3.5 flex-shrink-0"
                            style={{ color: 'var(--mw-amber-ink)' }}
                            aria-label="Saved to Explore Later"
                          />
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {/* Tab 3: Bi-Directional Permanent-ID Markdown & Mermaid Sync */}
      {leftTab === 'sync' && (
        <div className="flex-1 min-h-0 flex flex-col p-2.5 gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <div
              className="flex p-0.5 rounded-[4px] border-2"
              style={{
                backgroundColor: 'var(--mw-card)',
                borderColor: 'var(--mw-border-strong)',
              }}
              role="group"
              aria-label="Sync format"
            >
              <button
                type="button"
                onClick={() => setSyncFormat('markdown')}
                aria-pressed={syncFormat === 'markdown'}
                className="h-7 px-2.5 rounded-[3px] text-xs font-bold transition-colors"
                style={{
                  backgroundColor:
                    syncFormat === 'markdown' ? 'var(--mw-header)' : 'transparent',
                  color:
                    syncFormat === 'markdown' ? 'var(--mw-header-ink)' : 'var(--mw-muted)',
                }}
              >
                Markdown
              </button>
              <button
                type="button"
                onClick={() => setSyncFormat('mermaid')}
                aria-pressed={syncFormat === 'mermaid'}
                className="h-7 px-2.5 rounded-[3px] text-xs font-bold transition-colors"
                style={{
                  backgroundColor:
                    syncFormat === 'mermaid' ? 'var(--mw-header)' : 'transparent',
                  color:
                    syncFormat === 'mermaid' ? 'var(--mw-header-ink)' : 'var(--mw-muted)',
                }}
              >
                Mermaid
              </button>
            </div>

            <button
              type="button"
              onClick={handleApplySync}
              className="h-8 px-3 rounded-[4px] text-xs font-bold inline-flex items-center gap-1.5"
              style={{
                backgroundColor: 'var(--mw-signal-blue)',
                color: 'var(--mw-primary-ink)',
              }}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Apply
            </button>
          </div>

          <textarea
            value={editorText}
            onChange={(e) => setEditorDraft({ syncKey, text: e.target.value })}
            spellCheck={false}
            aria-label={`Bi-directional ${syncFormat} editor`}
            className="flex-1 w-full p-3 rounded-[6px] border-2 font-mono text-xs leading-relaxed resize-none overscroll-contain mw-scroll"
            style={{
              backgroundColor: 'var(--mw-card)',
              borderColor: 'var(--mw-border-strong)',
              color: 'var(--mw-ink)',
            }}
          />

          <p className="text-[11px] leading-snug" style={{ color: 'var(--mw-muted)' }}>
            Permanent IDs (<code className="font-mono">&lt;!-- id:... --&gt;</code> in Markdown,
            node IDs in Mermaid) preserve citations, lenses, mastery, and bookmarks when you
            rename items.
          </p>
        </div>
      )}
    </aside>
  );
}
