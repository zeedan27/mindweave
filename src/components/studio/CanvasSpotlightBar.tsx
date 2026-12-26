'use client';

import { useEffect, useMemo, useRef } from 'react';
import { RotateCcw, Search, X } from 'lucide-react';
import {
  computeSpotlightMatches,
  useWorkspaceStore,
} from '@/store/workspace-store';
import { buildSpotlightFacets } from './studio-ui-helpers';

export default function CanvasSpotlightBar() {
  const workspace = useWorkspaceStore((s) => s.workspace);
  const spotlightOpen = useWorkspaceStore((s) => s.spotlightOpen);
  const spotlightQuery = useWorkspaceStore((s) => s.spotlightQuery);
  const spotlightFacet = useWorkspaceStore((s) => s.spotlightFacet);
  const spotlightSourceId = useWorkspaceStore((s) => s.spotlightSourceId);

  const setSpotlightQuery = useWorkspaceStore((s) => s.setSpotlightQuery);
  const setSpotlightFacet = useWorkspaceStore((s) => s.setSpotlightFacet);
  const clearSpotlight = useWorkspaceStore((s) => s.clearSpotlight);
  const selectNode = useWorkspaceStore((s) => s.selectNode);

  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!spotlightOpen) return;
    const frame = requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    });
    return () => cancelAnimationFrame(frame);
  }, [spotlightOpen]);

  const facetBundle = useMemo(
    () => (workspace ? buildSpotlightFacets(workspace) : { primary: [], sourceFacets: [] }),
    [workspace]
  );

  const totalNodes = facetBundle.primary[0]?.count ?? 0;

  const matchedIds = useMemo(() => {
    if (!workspace) return null;
    return computeSpotlightMatches(workspace, {
      query: spotlightQuery,
      facet: spotlightFacet,
      sourceId: spotlightSourceId,
    });
  }, [workspace, spotlightQuery, spotlightFacet, spotlightSourceId]);

  if (!spotlightOpen || !workspace) return null;

  const isFilterActive = spotlightQuery.trim().length > 0 || spotlightFacet !== 'all';
  const matchCount = matchedIds ? matchedIds.size : totalNodes;

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      clearSpotlight();
      return;
    }
    if (e.key === 'Enter' && matchedIds && matchedIds.size > 0) {
      e.preventDefault();
      const firstId = matchedIds.values().next().value;
      if (firstId) selectNode(firstId);
    }
  };

  return (
    <div
      role="search"
      aria-label="Canvas Spotlight Filter"
      className="flex-shrink-0 border-b-2 px-3 py-2 space-y-2 z-20"
      style={{
        backgroundColor: 'var(--mw-panel)',
        borderColor: 'var(--mw-border-strong)',
      }}
    >
      <div className="flex items-center gap-2">
        <div
          className="flex-1 min-w-0 flex items-center gap-2 px-2.5 h-9 rounded-[6px] border-2"
          style={{
            backgroundColor: 'var(--mw-card)',
            borderColor: 'var(--mw-border-strong)',
          }}
        >
          <Search
            className="w-4 h-4 flex-shrink-0"
            style={{ color: 'var(--mw-signal-blue)' }}
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            name="spotlightQuery"
            type="search"
            autoComplete="off"
            value={spotlightQuery}
            onChange={(e) => setSpotlightQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="Filter nodes by topic, summary, question, or citation…"
            aria-label="Spotlight filter canvas nodes"
            className="flex-1 min-w-0 bg-transparent text-xs font-medium outline-none"
            style={{ color: 'var(--mw-ink)' }}
          />
          <span
            className="font-mono text-[11px] font-semibold tabular-nums whitespace-nowrap flex-shrink-0 px-1.5 py-0.5 rounded-[4px]"
            style={{
              backgroundColor:
                isFilterActive && matchCount === 0
                  ? 'var(--mw-crimson-bg)'
                  : 'var(--mw-panel)',
              color:
                isFilterActive && matchCount === 0
                  ? 'var(--mw-crimson)'
                  : 'var(--mw-muted)',
            }}
            aria-live="polite"
          >
            {isFilterActive && matchCount === 0
              ? 'No matches'
              : `${matchCount} / ${totalNodes}`}
          </span>
        </div>

        {isFilterActive && (
          <button
            type="button"
            onClick={() => {
              setSpotlightQuery('');
              setSpotlightFacet('all');
              inputRef.current?.focus();
            }}
            className="h-9 px-2.5 rounded-[6px] border-2 text-xs font-semibold inline-flex items-center gap-1 flex-shrink-0"
            style={{
              backgroundColor: 'var(--mw-card)',
              borderColor: 'var(--mw-border-strong)',
              color: 'var(--mw-ink)',
            }}
            title="Reset spotlight query and facet"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        )}

        <button
          type="button"
          onClick={clearSpotlight}
          className="h-9 px-2.5 rounded-[6px] border-2 text-xs font-semibold inline-flex items-center gap-1.5 flex-shrink-0"
          style={{
            backgroundColor: 'var(--mw-header)',
            borderColor: 'var(--mw-header)',
            color: 'var(--mw-header-ink)',
          }}
          aria-label="Close spotlight filter"
          title="Close Spotlight (Esc)"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="hidden sm:inline font-mono text-[10px]">Esc</span>
        </button>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto mw-scroll pb-0.5">
        {facetBundle.primary.map((opt) => {
          const active = spotlightFacet === opt.facet;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSpotlightFacet(opt.facet)}
              aria-pressed={active}
              className="h-7 px-2.5 rounded-[4px] border-2 text-[11px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap flex-shrink-0 transition-colors"
              style={{
                backgroundColor: active ? 'var(--mw-signal-blue)' : 'var(--mw-card)',
                borderColor: active ? 'var(--mw-signal-blue)' : 'var(--mw-border-strong)',
                color: active ? 'var(--mw-primary-ink)' : 'var(--mw-ink)',
              }}
            >
              <span>{opt.label}</span>
              <span
                className="font-mono text-[10px] tabular-nums opacity-85"
              >
                {opt.count}
              </span>
            </button>
          );
        })}

        {facetBundle.sourceFacets.length > 0 && (
          <span
            className="w-px h-5 mx-1 flex-shrink-0"
            style={{ backgroundColor: 'var(--mw-border)' }}
            aria-hidden="true"
          />
        )}

        {facetBundle.sourceFacets.map((opt) => {
          const active =
            spotlightFacet === 'source' && spotlightSourceId === opt.sourceId;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSpotlightFacet('source', opt.sourceId ?? null)}
              aria-pressed={active}
              className="h-7 px-2.5 rounded-[4px] border-2 text-[11px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap flex-shrink-0 max-w-[190px] transition-colors"
              style={{
                backgroundColor: active ? 'var(--mw-signal-blue)' : 'var(--mw-card)',
                borderColor: active ? 'var(--mw-signal-blue)' : 'var(--mw-border-strong)',
                color: active ? 'var(--mw-primary-ink)' : 'var(--mw-ink)',
              }}
              title={`Filter nodes citing ${opt.label}`}
            >
              <span className="truncate">{opt.label}</span>
              <span className="font-mono text-[10px] tabular-nums opacity-85">
                {opt.count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
