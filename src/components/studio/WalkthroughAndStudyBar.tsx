'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Pause,
  Play,
  Redo2,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Undo2,
  X,
} from 'lucide-react';
import type { LayoutMode } from '@/lib/schemas';
import {
  flattenNodesOutline,
  resolveDefaultGroundingMode,
  StudyMode,
  useWorkspaceStore,
} from '@/store/workspace-store';
import {
  listExploreLaterNodes,
  resolveExplorationTrail,
} from './studio-ui-helpers';

export default function WalkthroughAndStudyBar() {
  const {
    workspace,
    studyMode,
    walkthroughIndex,
    activeWalkthroughSteps,
    selectedNodeId,
    focusPathActive,
    historyPast,
    historyFuture,
    setWalkthroughIndex,
    setStudyMode,
    setLayoutMode,
    toggleGroundingMode,
    selectNode,
    toggleExploreLater,
    toggleFocusPath,
    replayTrail,
    undo,
    redo,
    resetAllCloze,
  } = useWorkspaceStore(
    useShallow((s) => ({
      workspace: s.workspace,
      studyMode: s.studyMode,
      walkthroughIndex: s.walkthroughIndex,
      activeWalkthroughSteps: s.activeWalkthroughSteps,
      selectedNodeId: s.selectedNodeId,
      focusPathActive: s.focusPathActive,
      historyPast: s.historyPast,
      historyFuture: s.historyFuture,
      setWalkthroughIndex: s.setWalkthroughIndex,
      setStudyMode: s.setStudyMode,
      setLayoutMode: s.setLayoutMode,
      toggleGroundingMode: s.toggleGroundingMode,
      selectNode: s.selectNode,
      toggleExploreLater: s.toggleExploreLater,
      toggleFocusPath: s.toggleFocusPath,
      replayTrail: s.replayTrail,
      undo: s.undo,
      redo: s.redo,
      resetAllCloze: s.resetAllCloze,
    }))
  );

  const [autoPlaySession, setAutoPlaySession] = useState<string | null>(null);
  const [laterOpen, setLaterOpen] = useState(false);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
  const laterRef = useRef<HTMLDivElement>(null);

  const walkthroughSteps = useMemo(() => {
    if (!workspace) return [];
    return activeWalkthroughSteps ?? workspace.walkthrough;
  }, [workspace, activeWalkthroughSteps]);

  const isTrailReplay = activeWalkthroughSteps !== null;
  const activeSessionKey = `${studyMode}:${isTrailReplay ? 'trail' : 'tour'}`;
  const autoPlay = studyMode === 'walkthrough' && autoPlaySession === activeSessionKey;

  const masteryCounts = useMemo(() => {
    if (!workspace) return { mastered: 0, partial: 0, needs_review: 0, untested: 0 };
    const all = flattenNodesOutline(workspace.rootNode).filter((n) => n.level > 0);
    return all.reduce(
      (acc, n) => {
        acc[n.mastery] += 1;
        return acc;
      },
      { mastered: 0, partial: 0, needs_review: 0, untested: 0 }
    );
  }, [workspace]);

  const trailInfo = useMemo(
    () => (workspace ? resolveExplorationTrail(workspace) : { stops: [], canReplay: false, replayTooltip: '' }),
    [workspace]
  );

  const exploreLaterItems = useMemo(
    () => (workspace ? listExploreLaterNodes(workspace.rootNode) : []),
    [workspace]
  );

  useEffect(() => {
    if (!autoPlay || studyMode !== 'walkthrough' || walkthroughSteps.length === 0) return;

    const timer = setInterval(() => {
      if (walkthroughIndex + 1 >= walkthroughSteps.length) {
        setAutoPlaySession(null);
      } else {
        setWalkthroughIndex(walkthroughIndex + 1);
      }
    }, 5500);
    return () => clearInterval(timer);
  }, [autoPlay, studyMode, walkthroughIndex, walkthroughSteps.length, setWalkthroughIndex]);

  useEffect(() => {
    if (!laterOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (laterRef.current && !laterRef.current.contains(e.target as Node)) {
        setLaterOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLaterOpen(false);
    };
    window.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, [laterOpen]);

  if (!workspace) return null;

  const isStrictSource = resolveDefaultGroundingMode(workspace) === 'strict_source';

  if (studyMode === 'walkthrough') {
    const safeIndex =
      walkthroughSteps.length > 0
        ? Math.min(Math.max(0, walkthroughIndex), walkthroughSteps.length - 1)
        : 0;
    const step = walkthroughSteps[safeIndex];

    return (
      <div
        className="absolute bottom-3 sm:bottom-4 left-3 right-3 sm:left-4 sm:right-auto sm:w-[min(560px,calc(100%-240px))] z-20 rounded-[6px] border-2 overflow-hidden"
        style={{
          backgroundColor: 'var(--mw-card)',
          borderColor: 'var(--mw-border-strong)',
          boxShadow: 'var(--mw-shadow-lift)',
        }}
        role="region"
        aria-label={isTrailReplay ? 'Exploration Trail Replay' : 'Guided Story Walkthrough'}
      >
        <div
          className="px-3 py-2 flex items-center justify-between gap-2 border-b-2"
          style={{
            backgroundColor: 'var(--mw-header)',
            borderColor: 'var(--mw-header-border)',
            color: 'var(--mw-header-ink)',
          }}
        >
          <span className="font-mono text-[11px] font-bold tabular-nums">
            {isTrailReplay ? 'TRAIL REPLAY' : 'GUIDED TOUR'} · STEP{' '}
            {walkthroughSteps.length > 0 ? safeIndex + 1 : 0} OF {walkthroughSteps.length}
          </span>
          <div className="flex items-center gap-1.5">
            {walkthroughSteps.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setAutoPlaySession((cur) =>
                    cur === activeSessionKey ? null : activeSessionKey
                  )
                }
                className="h-7 px-2.5 rounded-[4px] border text-[11px] font-bold inline-flex items-center gap-1"
                style={{
                  borderColor: 'var(--mw-header-border)',
                  backgroundColor: autoPlay ? 'var(--mw-signal-blue)' : 'transparent',
                  color: autoPlay ? 'var(--mw-primary-ink)' : 'var(--mw-header-ink)',
                }}
              >
                {autoPlay ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                <span>{autoPlay ? 'Pause' : 'Auto-Tour'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setAutoPlaySession(null);
                setStudyMode('explore');
              }}
              className="h-7 px-2.5 rounded-[4px] border text-[11px] font-bold"
              style={{
                borderColor: 'var(--mw-header-border)',
                color: 'var(--mw-header-ink)',
              }}
            >
              Exit Tour
            </button>
          </div>
        </div>

        <div className="p-3.5 space-y-2.5">
          {step ? (
            <>
              <div>
                <h3 className="text-sm font-bold" style={{ color: 'var(--mw-ink)' }}>
                  {step.headline}
                </h3>
                <p
                  className="text-xs mt-1 leading-relaxed"
                  style={{ color: 'var(--mw-muted)' }}
                >
                  {step.narrative}
                </p>
              </div>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => setWalkthroughIndex(safeIndex - 1)}
                  disabled={safeIndex === 0}
                  className="h-8 px-3 rounded-[4px] border-2 text-xs font-bold inline-flex items-center gap-1 disabled:opacity-40"
                  style={{
                    borderColor: 'var(--mw-border-strong)',
                    backgroundColor: 'var(--mw-bg)',
                    color: 'var(--mw-ink)',
                  }}
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() => setWalkthroughIndex(safeIndex + 1)}
                  disabled={safeIndex >= walkthroughSteps.length - 1}
                  className="h-8 px-3 rounded-[4px] border-2 text-xs font-bold inline-flex items-center gap-1 disabled:opacity-40"
                  style={{
                    backgroundColor: 'var(--mw-signal-blue)',
                    borderColor: 'var(--mw-signal-blue)',
                    color: 'var(--mw-primary-ink)',
                  }}
                >
                  Next
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </>
          ) : (
            <p className="text-xs" style={{ color: 'var(--mw-muted)' }}>
              No tour steps are available for this map yet. Visit at least 2 nodes to replay your
              exploration trail.
            </p>
          )}
        </div>
      </div>
    );
  }

  if (studyMode === 'cloze') {
    return (
      <div
        className="absolute bottom-3 sm:bottom-4 left-3 right-3 sm:left-4 sm:right-auto sm:w-[min(560px,calc(100%-240px))] z-20 rounded-[6px] border-2 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2"
        style={{
          backgroundColor: 'var(--mw-card)',
          borderColor: 'var(--mw-border-strong)',
          boxShadow: 'var(--mw-shadow-lift)',
        }}
        role="region"
        aria-label="Active Recall Cloze Status"
      >
        <div className="flex items-center gap-2 font-mono text-[11px] font-bold flex-wrap tabular-nums">
          <span
            className="px-2 py-0.5 rounded-[4px]"
            style={{ backgroundColor: 'var(--mw-emerald-bg)', color: 'var(--mw-emerald)' }}
          >
            Mastered: {masteryCounts.mastered}
          </span>
          <span
            className="px-2 py-0.5 rounded-[4px]"
            style={{ backgroundColor: 'var(--mw-ochre-bg)', color: 'var(--mw-amber-ink)' }}
          >
            Partial: {masteryCounts.partial}
          </span>
          <span
            className="px-2 py-0.5 rounded-[4px]"
            style={{ backgroundColor: 'var(--mw-crimson-bg)', color: 'var(--mw-crimson)' }}
          >
            Review: {masteryCounts.needs_review}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={resetAllCloze}
            className="h-7 px-2.5 rounded-[4px] border-2 text-xs font-bold inline-flex items-center gap-1"
            style={{
              borderColor: 'var(--mw-border-strong)',
              backgroundColor: 'var(--mw-bg)',
              color: 'var(--mw-ink)',
            }}
          >
            <RotateCcw className="w-3 h-3" />
            Mask Again
          </button>
          <button
            type="button"
            onClick={() => setStudyMode('explore')}
            className="h-7 px-2.5 rounded-[4px] text-xs font-bold"
            style={{
              backgroundColor: 'var(--mw-signal-blue)',
              color: 'var(--mw-primary-ink)',
            }}
          >
            Done
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="absolute bottom-3 left-3 right-3 sm:right-auto sm:bottom-4 sm:left-4 sm:w-[min(calc(100%-192px),680px)] z-20 flex flex-col gap-2"
      role="region"
      aria-label="Exploration Trail"
    >
      {/* Mobile-only expandable studio controls */}
      {mobileToolsOpen && (
        <div
          className="lg:hidden rounded-[6px] border-2 p-2.5 flex flex-wrap items-center gap-2"
          style={{
            backgroundColor: 'var(--mw-card)',
            borderColor: 'var(--mw-border-strong)',
            boxShadow: 'var(--mw-shadow-lift)',
          }}
        >
          <select
            value={workspace.layoutMode}
            onChange={(e) => setLayoutMode(e.target.value as LayoutMode)}
            aria-label="Layout algorithm"
            className="h-8 px-2 rounded-[4px] border-2 text-xs font-semibold"
            style={{
              backgroundColor: 'var(--mw-bg)',
              borderColor: 'var(--mw-border-strong)',
              color: 'var(--mw-ink)',
            }}
          >
            <option value="balanced">Balanced</option>
            <option value="logic_tree">Logic Tree</option>
            <option value="radial">Radial</option>
            <option value="flowchart">Flowchart</option>
          </select>

          <select
            value={studyMode}
            onChange={(e) => setStudyMode(e.target.value as StudyMode)}
            aria-label="Study mode"
            className="h-8 px-2 rounded-[4px] border-2 text-xs font-semibold"
            style={{
              backgroundColor: 'var(--mw-bg)',
              borderColor: 'var(--mw-border-strong)',
              color: 'var(--mw-ink)',
            }}
          >
            <option value="explore">Explore</option>
            <option value="cloze">Active Recall</option>
            <option value="walkthrough">Walkthrough</option>
          </select>

          <button
            type="button"
            onClick={toggleGroundingMode}
            aria-pressed={isStrictSource}
            className="h-8 px-2.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1"
            style={{
              backgroundColor: isStrictSource ? 'var(--mw-emerald)' : 'var(--mw-panel)',
              color: isStrictSource ? 'var(--mw-primary-ink)' : 'var(--mw-ink)',
            }}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{isStrictSource ? 'Source-Only ON' : 'Open Explore'}</span>
          </button>

          <div className="flex items-center gap-1 ml-auto">
            <button
              type="button"
              onClick={() => undo()}
              disabled={historyPast.length === 0}
              className="w-8 h-8 rounded-[4px] border-2 flex items-center justify-center disabled:opacity-35"
              style={{
                borderColor: 'var(--mw-border-strong)',
                color: 'var(--mw-ink)',
              }}
              aria-label="Undo"
            >
              <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => redo()}
              disabled={historyFuture.length === 0}
              className="w-8 h-8 rounded-[4px] border-2 flex items-center justify-center disabled:opacity-35"
              style={{
                borderColor: 'var(--mw-border-strong)',
                color: 'var(--mw-ink)',
              }}
              aria-label="Redo"
            >
              <Redo2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Floating Jet-Black Enamel Exploration Trail Bar */}
      <div
        className="rounded-[6px] border-2 px-2.5 py-2 flex items-center gap-2"
        style={{
          backgroundColor: 'var(--mw-header)',
          borderColor: 'var(--mw-header-border)',
          color: 'var(--mw-header-ink)',
          boxShadow: 'var(--mw-shadow-lift)',
        }}
      >
        {/* Scrollable breadcrumb trail stops */}
        <nav
          aria-label="Exploration breadcrumb trail"
          className="flex items-center gap-1 overflow-x-auto mw-scroll-hidden min-w-0 flex-1 pr-1"
        >
          {trailInfo.stops.length === 0 ? (
            <span
              className="text-[11px] font-medium whitespace-nowrap"
              style={{ color: 'var(--mw-header-muted)' }}
            >
              Select nodes to build your trail
            </span>
          ) : (
            trailInfo.stops.map((stop, idx) => {
              const isCurrent = stop.id === selectedNodeId;
              return (
                <div key={`${stop.id}-${idx}`} className="flex items-center gap-1 flex-shrink-0">
                  {idx > 0 && (
                    <ChevronRight
                      className="w-3 h-3 flex-shrink-0"
                      style={{ color: 'var(--mw-header-muted)' }}
                      aria-hidden="true"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => selectNode(stop.id)}
                    aria-current={isCurrent ? 'location' : undefined}
                    className="h-7 px-2 rounded-[4px] text-[11px] font-semibold inline-flex items-center gap-1.5 max-w-[140px] whitespace-nowrap transition-colors"
                    style={{
                      backgroundColor: isCurrent ? 'var(--mw-signal-blue)' : '#202329',
                      color: isCurrent ? 'var(--mw-primary-ink)' : 'var(--mw-header-ink)',
                    }}
                    title={stop.topic}
                  >
                    {stop.isProposed && (
                      <span
                        className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                        style={{ backgroundColor: 'var(--mw-amber)' }}
                        aria-label="Proposed"
                      />
                    )}
                    <span className="truncate">{stop.topic}</span>
                    {stop.isExploreLater && (
                      <Bookmark
                        className="w-3 h-3 flex-shrink-0"
                        style={{ color: isCurrent ? 'var(--mw-primary-ink)' : 'var(--mw-amber)' }}
                      />
                    )}
                  </button>
                </div>
              );
            })
          )}
        </nav>

        <div
          className="w-px h-5 flex-shrink-0"
          style={{ backgroundColor: 'var(--mw-header-border)' }}
          aria-hidden="true"
        />

        {/* Action controls: Focus Path, Explore Later (N), Replay Trail, Mobile Tools */}
        <div className="flex items-center gap-1 flex-shrink-0">
          <button
            type="button"
            onClick={toggleFocusPath}
            aria-pressed={focusPathActive}
            className="h-7 px-2 rounded-[4px] border text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap transition-colors"
            style={{
              backgroundColor: focusPathActive ? 'var(--mw-signal-blue)' : 'transparent',
              borderColor: focusPathActive
                ? 'var(--mw-signal-blue)'
                : 'var(--mw-header-border)',
              color: focusPathActive ? 'var(--mw-primary-ink)' : 'var(--mw-header-ink)',
            }}
            title={
              focusPathActive
                ? 'Focus Path ON — click to restore previous branch collapse state'
                : 'Fold off-path sibling branches to focus on the current path'
            }
          >
            <Crosshair className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
            <span className="hidden 2xl:inline">Focus Path</span>
          </button>

          <div className="relative" ref={laterRef}>
            <button
              type="button"
              onClick={() => setLaterOpen((o) => !o)}
              aria-expanded={laterOpen}
              aria-haspopup="dialog"
              className="h-7 px-2 rounded-[4px] border text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap transition-colors"
              style={{
                backgroundColor: laterOpen ? 'var(--mw-amber)' : 'transparent',
                borderColor:
                  laterOpen || exploreLaterItems.length > 0
                    ? 'var(--mw-amber)'
                    : 'var(--mw-header-border)',
                color: laterOpen ? '#141517' : 'var(--mw-header-ink)',
              }}
              title="Open Explore Later bookmarks"
            >
              <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Later</span>
              <span className="font-mono text-[10px] tabular-nums">
                ({exploreLaterItems.length})
              </span>
            </button>

            {laterOpen && (
              <div
                role="dialog"
                aria-label="Explore Later Bookmarks"
                className="fixed left-3 right-3 bottom-20 sm:absolute sm:left-auto sm:right-0 sm:bottom-full sm:mb-2 sm:w-72 max-h-64 overflow-y-auto overscroll-contain mw-scroll rounded-[6px] border-2 p-2 space-y-1.5 z-50"
                style={{
                  backgroundColor: 'var(--mw-card)',
                  borderColor: 'var(--mw-border-strong)',
                  color: 'var(--mw-ink)',
                  boxShadow: 'var(--mw-shadow-lift)',
                }}
              >
                <div className="flex items-center justify-between px-1 pb-1 border-b" style={{ borderColor: 'var(--mw-border)' }}>
                  <span className="text-xs font-bold">
                    Explore Later ({exploreLaterItems.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setLaterOpen(false)}
                    className="p-0.5 rounded hover:bg-[var(--mw-panel)]"
                    aria-label="Close Explore Later list"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>

                {exploreLaterItems.length === 0 ? (
                  <p className="text-xs px-1 py-2" style={{ color: 'var(--mw-muted)' }}>
                    No bookmarked nodes yet. Bookmark any node from the map or inspector to jump
                    back to it later.
                  </p>
                ) : (
                  exploreLaterItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start justify-between gap-2 p-1.5 rounded-[4px] border hover:bg-[var(--mw-panel)]"
                      style={{ borderColor: 'var(--mw-border)' }}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          selectNode(item.id);
                          setLaterOpen(false);
                        }}
                        className="flex-1 min-w-0 text-left"
                      >
                        <div className="text-xs font-bold truncate">{item.topic}</div>
                        {item.summary && (
                          <div
                            className="text-[11px] line-clamp-1"
                            style={{ color: 'var(--mw-muted)' }}
                          >
                            {item.summary}
                          </div>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleExploreLater(item.id)}
                        className="p-1 rounded hover:bg-[var(--mw-bg)] flex-shrink-0"
                        aria-label={`Remove ${item.topic} from Explore Later`}
                        title="Remove bookmark"
                      >
                        <X className="w-3 h-3" style={{ color: 'var(--mw-muted)' }} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          <span title={trailInfo.replayTooltip} className="inline-flex">
            <button
              type="button"
              onClick={() => {
                replayTrail();
              }}
              disabled={!trailInfo.canReplay}
              className="h-7 px-2 rounded-[4px] border text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              style={{
                backgroundColor: trailInfo.canReplay ? 'var(--mw-emerald)' : 'transparent',
                borderColor: trailInfo.canReplay
                  ? 'var(--mw-emerald)'
                  : 'var(--mw-header-border)',
                color: trailInfo.canReplay ? 'var(--mw-primary-ink)' : 'var(--mw-header-muted)',
              }}
              title={trailInfo.replayTooltip}
            >
              <Play className="w-3 h-3 flex-shrink-0" aria-hidden="true" />
              <span className="hidden 2xl:inline">Replay Trail</span>
            </button>
          </span>

          <button
            type="button"
            onClick={() => setMobileToolsOpen((o) => !o)}
            aria-expanded={mobileToolsOpen}
            aria-label="Toggle mobile layout and study controls"
            className="lg:hidden h-7 w-7 rounded-[4px] border flex items-center justify-center flex-shrink-0"
            style={{
              borderColor: mobileToolsOpen ? 'var(--mw-signal-blue)' : 'var(--mw-header-border)',
              backgroundColor: mobileToolsOpen ? 'var(--mw-signal-blue)' : 'transparent',
              color: mobileToolsOpen ? 'var(--mw-primary-ink)' : 'var(--mw-header-ink)',
            }}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
