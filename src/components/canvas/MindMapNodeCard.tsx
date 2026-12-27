'use client';

import { memo, useRef, useState } from 'react';
import { Handle, NodeProps, Position, useStore } from '@xyflow/react';
import {
  Bookmark,
  Check,
  ChevronDown,
  ChevronRight,
  Eye,
  FileText,
  HelpCircle,
  Layers,
  Loader2,
  Play,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type { SpatialNodeData } from '@/lib/layout/spatial-engine';
import { resolveDefaultGroundingMode, useWorkspaceStore } from '@/store/workspace-store';
import BranchQuestionPopover from './BranchQuestionPopover';
import RichBlockRenderer from './RichBlockRenderer';
import { getZoomLodTier } from './canvas-utils';

interface ExtendedSpatialNodeData extends SpatialNodeData {
  isSpotlightDimmed?: boolean;
  isSpotlightActive?: boolean;
}

const HANDLE_SIDES: Array<{ side: 'top' | 'right' | 'bottom' | 'left'; position: Position }> = [
  { side: 'top', position: Position.Top },
  { side: 'right', position: Position.Right },
  { side: 'bottom', position: Position.Bottom },
  { side: 'left', position: Position.Left },
];

const MASTERY_STYLES = {
  mastered: {
    label: 'Mastered',
    bg: 'var(--mw-emerald-bg)',
    color: 'var(--mw-emerald)',
    dot: 'var(--mw-emerald)',
  },
  partial: {
    label: 'Partial',
    bg: 'var(--mw-ochre-bg)',
    color: 'var(--mw-amber-ink)',
    dot: 'var(--mw-amber)',
  },
  needs_review: {
    label: 'Review',
    bg: 'var(--mw-crimson-bg)',
    color: 'var(--mw-crimson)',
    dot: 'var(--mw-crimson)',
  },
  untested: null,
} as const;

const AGREEMENT_STYLES = {
  consensus: { label: 'Consensus', bg: 'var(--mw-emerald-bg)', color: 'var(--mw-emerald)' },
  unique: { label: 'Unique', bg: 'var(--mw-ochre-bg)', color: 'var(--mw-amber-ink)' },
  contradiction: {
    label: 'Contradiction',
    bg: 'var(--mw-crimson-bg)',
    color: 'var(--mw-crimson)',
  },
} as const;

function MindMapNodeCardInner({ id, data }: NodeProps) {
  const nodeData = data as unknown as ExtendedSpatialNodeData;
  const { node, isRoot, childCount } = nodeData;
  const isSpotlightDimmed = Boolean(nodeData.isSpotlightDimmed);
  const isSpotlightActive = Boolean(nodeData.isSpotlightActive);

  // Derived-state Zoom LOD: re-renders ONLY when crossing 0.55 or 1.05 thresholds
  const zoomLod = useStore((s) => getZoomLodTier(s.transform[2]));

  const isSelected = useWorkspaceStore((s) => s.selectedNodeId === id);
  const studyMode = useWorkspaceStore((s) => s.studyMode);
  const isCollapsed = useWorkspaceStore(
    (s) => s.collapsedIds.has(id) || Boolean(node.isCollapsed)
  );
  const isClozeRevealed = useWorkspaceStore((s) => s.revealedClozeIds.has(id));
  const isExpanding = useWorkspaceStore((s) => s.expandingNodeIds.has(id));
  const isEvaluating = useWorkspaceStore((s) => s.evaluatingNodeIds.has(id));
  const isStrictSourceOnly = useWorkspaceStore((s) =>
    s.workspace ? resolveDefaultGroundingMode(s.workspace) === 'strict_source' : false
  );

  const selectNode = useWorkspaceStore((s) => s.selectNode);
  const toggleCollapseNode = useWorkspaceStore((s) => s.toggleCollapseNode);
  const toggleExploreLater = useWorkspaceStore((s) => s.toggleExploreLater);
  const revealClozeNode = useWorkspaceStore((s) => s.revealClozeNode);
  const jumpToSourceAnchor = useWorkspaceStore((s) => s.jumpToSourceAnchor);
  const expandNodeById = useWorkspaceStore((s) => s.expandNodeById);
  const deleteNodeById = useWorkspaceStore((s) => s.deleteNodeById);
  const evaluateStudyAttempt = useWorkspaceStore((s) => s.evaluateStudyAttempt);
  const setRightDrawer = useWorkspaceStore((s) => s.setRightDrawer);
  const acceptProposalBatch = useWorkspaceStore((s) => s.acceptProposalBatch);
  const acceptProposalNode = useWorkspaceStore((s) => s.acceptProposalNode);
  const discardProposalBatch = useWorkspaceStore((s) => s.discardProposalBatch);
  const discardProposalNode = useWorkspaceStore((s) => s.discardProposalNode);

  const [hovered, setHovered] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [questionOpen, setQuestionOpen] = useState(false);
  const [popoverAlign, setPopoverAlign] = useState<'left' | 'right'>('left');
  const [clozeInput, setClozeInput] = useState('');
  const cardRef = useRef<HTMLDivElement | null>(null);
  const askButtonRef = useRef<HTMLButtonElement | null>(null);

  const isProposed = node.proposalStatus === 'proposed';
  const isEnamelRoot = isRoot && !isProposed;
  const isClozeMasked =
    studyMode === 'cloze' && !isRoot && !isClozeRevealed && node.mastery !== 'mastered';

  const masteryMeta = MASTERY_STYLES[node.mastery];
  const primaryAgreement = node.anchors.find((a) => a.agreement)?.agreement;
  const agreementMeta = primaryAgreement ? AGREEMENT_STYLES[primaryAgreement] : null;
  const isDetail = zoomLod === 'detail';
  const isMacro = zoomLod === 'macro';
  const showQuestionPopover = questionOpen && isSelected && !isMacro && !isClozeMasked;

  const handleClozeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!clozeInput.trim() || isEvaluating) return;
    await evaluateStudyAttempt(id, 'cloze', clozeInput.trim());
    setClozeInput('');
  };

  const cardBg = isProposed
    ? 'var(--mw-proposal-bg)'
    : isEnamelRoot
      ? 'var(--mw-hub-bg)'
      : 'var(--mw-card)';

  const cardText = isEnamelRoot ? 'var(--mw-header-ink)' : 'var(--mw-ink)';
  const cardMuted = isEnamelRoot ? 'var(--mw-header-muted)' : 'var(--mw-muted)';

  const cardBorder = isProposed
    ? '2px dashed var(--mw-proposal-border)'
    : isSelected || (isSpotlightActive && !isSpotlightDimmed)
      ? '2px solid var(--mw-signal-blue)'
      : '2px solid var(--mw-border-strong)';

  return (
    <div
      ref={cardRef}
      data-node-card={id}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false);
        setConfirmDelete(false);
      }}
      onClick={(e) => {
        e.stopPropagation();
        selectNode(id);
      }}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && e.key === ' ') {
          e.preventDefault();
          e.stopPropagation();
          selectNode(id);
        }
      }}
      tabIndex={0}
      role="group"
      aria-label={`Node ${node.topic}${isProposed ? ', staged AI proposal' : ''}${isSelected ? ', selected' : ''}`}
      className="relative rounded-[6px] select-none transition-shadow duration-150 cursor-pointer"
      style={{
        width: nodeData.width || 240,
        padding: isMacro ? '10px 12px' : '11px 13px',
        backgroundColor: cardBg,
        color: cardText,
        border: cardBorder,
        opacity: isSpotlightDimmed ? 0.24 : 1,
        filter: isSpotlightDimmed ? 'grayscale(0.35)' : undefined,
        boxShadow: isSelected
          ? 'var(--mw-focus-ring)'
          : hovered
            ? 'var(--mw-shadow-lift)'
            : undefined,
      }}
    >
      {/* 4-Side Directional Handles */}
      {HANDLE_SIDES.map(({ side, position }) => (
        <Handle
          key={`t-${side}`}
          id={`target-${side}`}
          type="target"
          position={position}
          style={{ width: 8, height: 8, opacity: 0, pointerEvents: 'none' }}
        />
      ))}
      {HANDLE_SIDES.map(({ side, position }) => (
        <Handle
          key={`s-${side}`}
          id={`source-${side}`}
          type="source"
          position={position}
          style={{ width: 8, height: 8, opacity: 0, pointerEvents: 'none' }}
        />
      ))}

      {/* MACRO LOD (z < 0.55): clean territory framing */}
      {isMacro && !isClozeMasked ? (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5">
              <span
                className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-[4px]"
                style={{
                  backgroundColor: isEnamelRoot
                    ? 'rgba(244,243,238,0.16)'
                    : isProposed
                      ? 'var(--mw-ochre-bg)'
                      : 'var(--mw-panel)',
                  color: isEnamelRoot
                    ? 'var(--mw-header-ink)'
                    : isProposed
                      ? 'var(--mw-amber-ink)'
                      : 'var(--mw-ink)',
                }}
              >
                {isRoot ? 'ROOT' : `L${node.level}`}
              </span>
              {childCount > 0 && (
                <span
                  className="font-mono text-[10px] font-semibold tabular-nums"
                  style={{ color: cardMuted }}
                >
                  +{childCount}
                </span>
              )}
              {masteryMeta && (
                <span
                  className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                  style={{ backgroundColor: masteryMeta.dot }}
                  title={masteryMeta.label}
                  aria-label={`Mastery: ${masteryMeta.label}`}
                />
              )}
              {isProposed && (
                <span
                  className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                  style={{ backgroundColor: 'var(--mw-amber)' }}
                  title="Staged AI proposal"
                  aria-label="Staged AI proposal"
                />
              )}
            </div>

            {childCount > 0 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleCollapseNode(id);
                }}
                className="nodrag nopan w-6 h-6 rounded-[4px] flex items-center justify-center cursor-pointer"
                style={{
                  backgroundColor: isEnamelRoot ? 'rgba(244,243,238,0.16)' : 'var(--mw-bg)',
                  color: cardText,
                }}
                aria-label={isCollapsed ? `Show ${childCount} children` : `Hide ${childCount} children`}
              >
                {isCollapsed ? (
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
            )}
          </div>
          <div className="text-[15px] font-bold leading-snug tracking-[-0.015em] line-clamp-2">
            {node.topic}
          </div>
        </div>
      ) : (
        <>
          {/* Top Metadata Strip (Standard & Detail LOD) */}
          <div className="flex items-start justify-between gap-1.5 mb-1.5">
            <div className="flex items-center gap-1 flex-wrap min-w-0">
              <span
                className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-[4px]"
                style={{
                  backgroundColor: isEnamelRoot ? 'rgba(244,243,238,0.16)' : 'var(--mw-panel)',
                  color: isEnamelRoot ? 'var(--mw-header-ink)' : 'var(--mw-ink)',
                }}
              >
                {isRoot ? 'ROOT' : `L${node.level}`}
              </span>

              {isProposed && (
                <span
                  className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-[4px]"
                  style={{
                    backgroundColor: 'var(--mw-ochre-bg)',
                    color: 'var(--mw-amber-ink)',
                  }}
                >
                  STAGED AI PROPOSAL
                </span>
              )}

              {agreementMeta && !isRoot && !isProposed && (
                <span
                  className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded-[4px]"
                  style={{ backgroundColor: agreementMeta.bg, color: agreementMeta.color }}
                >
                  {agreementMeta.label}
                </span>
              )}

              {masteryMeta && !isRoot && !isProposed && (
                <span
                  className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded-[4px] tabular-nums"
                  style={{ backgroundColor: masteryMeta.bg, color: masteryMeta.color }}
                >
                  {masteryMeta.label}
                  {node.masteryScore !== undefined ? ` ${node.masteryScore}%` : ''}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1 flex-shrink-0 nodrag nopan">
              {!isClozeMasked && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleExploreLater(id);
                  }}
                  aria-pressed={Boolean(node.exploreLater)}
                  aria-label={
                    node.exploreLater
                      ? `Remove ${node.topic} from Explore Later`
                      : `Save ${node.topic} to Explore Later`
                  }
                  title={node.exploreLater ? 'Saved in Explore Later' : 'Explore Later'}
                  className="w-6 h-6 rounded-[4px] border flex items-center justify-center cursor-pointer"
                  style={{
                    backgroundColor: node.exploreLater
                      ? 'var(--mw-ochre-bg)'
                      : isEnamelRoot
                        ? 'rgba(244,243,238,0.12)'
                        : 'var(--mw-bg)',
                    borderColor: node.exploreLater
                      ? 'var(--mw-amber)'
                      : isEnamelRoot
                        ? 'rgba(244,243,238,0.22)'
                        : 'var(--mw-border)',
                    color: node.exploreLater ? 'var(--mw-amber-ink)' : cardMuted,
                  }}
                >
                  <Bookmark
                    className="w-3 h-3"
                    fill={node.exploreLater ? 'currentColor' : 'none'}
                  />
                </button>
              )}

              {childCount > 0 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleCollapseNode(id);
                  }}
                  className="w-6 h-6 rounded-[4px] border flex items-center justify-center cursor-pointer"
                  style={{
                    backgroundColor: isEnamelRoot ? 'rgba(244,243,238,0.12)' : 'var(--mw-bg)',
                    borderColor: isEnamelRoot ? 'rgba(244,243,238,0.22)' : 'var(--mw-border)',
                    color: cardText,
                  }}
                  aria-label={isCollapsed ? `Show ${childCount} children` : `Hide ${childCount} children`}
                  title={isCollapsed ? `Expand ${childCount} child nodes` : 'Collapse branch'}
                >
                  {isCollapsed ? (
                    <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Node Body OR Active Recall Cloze Mask */}
          {isClozeMasked ? (
            <div className="space-y-2 nodrag nopan" onClick={(e) => e.stopPropagation()}>
              <div
                className="rounded-[4px] border-2 border-dashed px-2.5 py-2 text-xs font-mono"
                style={{ backgroundColor: 'var(--mw-bg)', borderColor: 'var(--mw-signal-blue)' }}
              >
                [ ? ] Recall sub-concept under {node.parentId === 'root' ? 'root' : 'parent'}
              </div>
              <form onSubmit={handleClozeSubmit} className="flex gap-1">
                <input
                  type="text"
                  autoComplete="off"
                  value={clozeInput}
                  onChange={(e) => setClozeInput(e.target.value)}
                  placeholder="Type concept & reason…"
                  aria-label={`Recall answer for ${node.topic}`}
                  className="flex-1 min-w-0 h-8 px-2 rounded-[4px] border-2 text-xs"
                  style={{
                    backgroundColor: 'var(--mw-card)',
                    borderColor: 'var(--mw-border-strong)',
                    color: 'var(--mw-ink)',
                  }}
                />
                <button
                  type="submit"
                  disabled={isEvaluating || !clozeInput.trim()}
                  className="h-8 px-2.5 rounded-[4px] border-2 text-[11px] font-bold disabled:opacity-50 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--mw-header)',
                    borderColor: 'var(--mw-border-strong)',
                    color: 'var(--mw-header-ink)',
                  }}
                >
                  {isEvaluating ? '...' : 'Check'}
                </button>
              </form>
              <button
                type="button"
                onClick={() => revealClozeNode(id)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold underline cursor-pointer"
                style={{ color: cardMuted }}
              >
                <Eye className="w-3 h-3" aria-hidden="true" />
                Reveal answer
              </button>
            </div>
          ) : (
            <>
              <div className="text-sm font-bold leading-snug tracking-[-0.015em]">
                {node.topic}
              </div>

              {node.branchQuestion && (
                <div
                  className="mt-1.5 inline-flex items-center gap-1 max-w-full px-1.5 py-0.5 rounded-[4px] border font-mono text-[10px] font-semibold"
                  style={{
                    backgroundColor: isProposed ? 'var(--mw-ochre-bg)' : 'var(--mw-panel)',
                    borderColor: isProposed ? 'var(--mw-amber)' : 'var(--mw-border)',
                    color: isProposed ? 'var(--mw-amber-ink)' : 'var(--mw-ink)',
                  }}
                  title={node.branchQuestion}
                >
                  <HelpCircle className="w-2.5 h-2.5 flex-shrink-0" />
                  <span className="truncate">{node.branchQuestion}</span>
                </div>
              )}

              {node.summary && (
                <p
                  className={`text-xs mt-1 leading-relaxed ${isDetail ? 'line-clamp-4' : 'line-clamp-2'}`}
                  style={{ color: cardMuted }}
                >
                  {node.summary}
                </p>
              )}

              {/* Grounded Citation & Timestamp Pills */}
              {node.anchors.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2 nodrag nopan">
                  {node.anchors.slice(0, isDetail ? 4 : 2).map((anchor, idx) => {
                    const isVideo = anchor.sourceType === 'youtube';
                    return (
                      <button
                        key={`${anchor.sourceId}-${idx}`}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          selectNode(id);
                          jumpToSourceAnchor(anchor);
                        }}
                        className="inline-flex items-center gap-1 min-h-[26px] px-2 py-0.5 rounded-[4px] font-mono text-[10px] font-semibold border transition-opacity hover:opacity-85 cursor-pointer"
                        style={{
                          backgroundColor: isEnamelRoot
                            ? 'rgba(244,243,238,0.14)'
                            : isVideo
                              ? 'var(--mw-crimson-bg)'
                              : 'var(--mw-cite-bg)',
                          color: isEnamelRoot
                            ? 'var(--mw-header-ink)'
                            : isVideo
                              ? 'var(--mw-crimson)'
                              : 'var(--mw-cite-ink)',
                          borderColor: isEnamelRoot
                            ? 'rgba(244,243,238,0.28)'
                            : isVideo
                              ? 'var(--mw-crimson)'
                              : 'var(--mw-cite-border)',
                        }}
                        title={`Jump to ${anchor.label}: "${anchor.excerpt}"`}
                      >
                        {isVideo ? (
                          <Play className="w-2.5 h-2.5 fill-current" />
                        ) : (
                          <FileText className="w-2.5 h-2.5" />
                        )}
                        <span>{anchor.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Detail LOD Evidence Excerpt & Inline Lens Preview */}
              {isDetail && node.anchors[0]?.excerpt && (
                <div
                  className="mt-2 rounded-[4px] border px-2 py-1 font-mono text-[10px] leading-relaxed line-clamp-2"
                  style={{
                    backgroundColor: isEnamelRoot ? 'rgba(244,243,238,0.08)' : 'var(--mw-bg)',
                    borderColor: isEnamelRoot ? 'rgba(244,243,238,0.2)' : 'var(--mw-border)',
                    color: cardMuted,
                  }}
                >
                  &ldquo;{node.anchors[0].excerpt}&rdquo;
                </div>
              )}

              {isDetail && node.lenses.length > 0 && (
                <div className="mt-2 nodrag nopan" style={{ color: 'var(--mw-ink)' }}>
                  <RichBlockRenderer lens={node.lenses[0]} compact />
                </div>
              )}

              {isDetail && node.exploreLater && (
                <div
                  className="mt-2 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[4px] font-mono text-[10px] font-semibold"
                  style={{
                    backgroundColor: 'var(--mw-ochre-bg)',
                    color: 'var(--mw-amber-ink)',
                  }}
                >
                  <Bookmark className="w-2.5 h-2.5" fill="currentColor" />
                  <span>Saved for later</span>
                </div>
              )}

              {isDetail && node.masteryFeedback && (
                <p className="mt-1.5 text-[11px] leading-snug line-clamp-2" style={{ color: cardMuted }}>
                  {node.masteryFeedback}
                </p>
              )}

              {/* Applied Lenses Pills (all in Standard LOD, secondary lenses 1..n in Detail LOD) */}
              {(isDetail ? node.lenses.slice(1) : node.lenses).length > 0 && (
                <div className="flex flex-wrap gap-1 mt-1.5 nodrag nopan">
                  {(isDetail ? node.lenses.slice(1) : node.lenses).map((lens) => (
                    <button
                      key={lens.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        selectNode(id);
                        setRightDrawer(true, 'inspector');
                      }}
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[4px] font-mono text-[10px] font-semibold border cursor-pointer"
                      style={{
                        backgroundColor: isEnamelRoot
                          ? 'rgba(244,243,238,0.14)'
                          : 'var(--mw-primary-soft)',
                        color: isEnamelRoot ? 'var(--mw-header-ink)' : 'var(--mw-signal-blue)',
                        borderColor: isEnamelRoot
                          ? 'rgba(244,243,238,0.24)'
                          : 'var(--mw-cite-border)',
                      }}
                    >
                      <Layers className="w-2.5 h-2.5" />
                      <span>{lens.type.replace('_', ' ')}</span>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}

          {/* Always-Visible Staged AI Proposal Action Bar */}
          {isProposed && !isClozeMasked && (
            <div
              className="nodrag nopan mt-2 pt-2 border-t-2 border-dashed space-y-1.5"
              style={{ borderColor: 'var(--mw-proposal-border)' }}
            >
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (node.proposalBatchId) acceptProposalBatch(node.proposalBatchId);
                    else acceptProposalNode(id);
                  }}
                  className="flex-1 min-w-0 min-h-[28px] px-2 rounded-[4px] text-[11px] font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer"
                  style={{
                    backgroundColor: 'var(--mw-emerald)',
                    color: 'var(--mw-primary-ink)',
                  }}
                >
                  <Check className="w-3 h-3 flex-shrink-0" />
                  <span>Accept Branch</span>
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (node.proposalBatchId) discardProposalBatch(node.proposalBatchId);
                    else discardProposalNode(id);
                  }}
                  className="flex-shrink-0 min-h-[28px] px-2.5 rounded-[4px] border-2 text-[11px] font-bold whitespace-nowrap cursor-pointer"
                  style={{
                    backgroundColor: 'var(--mw-card)',
                    borderColor: 'var(--mw-border-strong)',
                    color: 'var(--mw-crimson)',
                  }}
                >
                  Discard
                </button>
              </div>

              {node.proposalBatchId && (
                <div className="flex items-center justify-between gap-1.5">
                  <span className="font-mono text-[10px] font-medium" style={{ color: 'var(--mw-muted)' }}>
                    This node only:
                  </span>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        acceptProposalNode(id);
                      }}
                      aria-label={`Accept only ${node.topic}`}
                      title="Accept only this node"
                      className="w-7 h-6 rounded-[4px] border inline-flex items-center justify-center flex-shrink-0 cursor-pointer"
                      style={{
                        backgroundColor: 'var(--mw-emerald-bg)',
                        borderColor: 'var(--mw-emerald)',
                        color: 'var(--mw-emerald)',
                      }}
                    >
                      <Check className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        discardProposalNode(id);
                      }}
                      aria-label={`Discard only ${node.topic}`}
                      title="Discard only this node"
                      className="w-7 h-6 rounded-[4px] border inline-flex items-center justify-center flex-shrink-0 cursor-pointer"
                      style={{
                        backgroundColor: 'var(--mw-crimson-bg)',
                        borderColor: 'var(--mw-crimson)',
                        color: 'var(--mw-crimson)',
                      }}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Quick Hover/Selected Action Bar */}
          {(hovered || isSelected || isExpanding || showQuestionPopover) && !isClozeMasked && (
            <div
              className="nodrag nopan flex items-center justify-between gap-1 mt-2.5 pt-2 border-t text-[11px]"
              style={{
                borderColor: isEnamelRoot ? 'rgba(244,243,238,0.22)' : 'var(--mw-border)',
              }}
            >
              <div className="flex items-center gap-1 flex-wrap">
                <button
                  ref={askButtonRef}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    selectNode(id);
                    const rect = cardRef.current?.getBoundingClientRect();
                    if (rect && typeof window !== 'undefined') {
                      const rightSpace = window.innerWidth - rect.left;
                      setPopoverAlign(rightSpace < 640 ? 'right' : 'left');
                    }
                    setQuestionOpen((prev) => !prev);
                  }}
                  aria-expanded={showQuestionPopover}
                  aria-label={`Ask a question to branch from ${node.topic}`}
                  className="min-h-[26px] px-2 rounded-[4px] font-semibold inline-flex items-center gap-1 border cursor-pointer"
                  style={{
                    backgroundColor: showQuestionPopover
                      ? 'var(--mw-ochre-bg)'
                      : isEnamelRoot
                        ? 'rgba(244,243,238,0.14)'
                        : 'var(--mw-bg)',
                    borderColor: showQuestionPopover
                      ? 'var(--mw-amber)'
                      : isEnamelRoot
                        ? 'rgba(244,243,238,0.26)'
                        : 'var(--mw-border)',
                    color: showQuestionPopover ? 'var(--mw-amber-ink)' : cardText,
                  }}
                  title="Branch by Question"
                >
                  <HelpCircle className="w-3 h-3" />
                  <span>Ask ?</span>
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    void expandNodeById(id);
                  }}
                  disabled={isExpanding}
                  className="min-h-[26px] px-2 rounded-[4px] font-semibold inline-flex items-center gap-1 border disabled:opacity-50 cursor-pointer"
                  style={{
                    backgroundColor: isEnamelRoot ? 'rgba(244,243,238,0.14)' : 'var(--mw-bg)',
                    borderColor: isEnamelRoot ? 'rgba(244,243,238,0.26)' : 'var(--mw-border)',
                    color: cardText,
                  }}
                  title="AI Expand child concepts"
                >
                  {isExpanding ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Plus className="w-3 h-3" />
                  )}
                  <span>Expand</span>
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    selectNode(id);
                    setRightDrawer(true, 'inspector');
                  }}
                  className="min-h-[26px] px-2 rounded-[4px] font-semibold inline-flex items-center gap-1 border cursor-pointer"
                  style={{
                    backgroundColor: isEnamelRoot ? 'rgba(244,243,238,0.14)' : 'var(--mw-bg)',
                    borderColor: isEnamelRoot ? 'rgba(244,243,238,0.26)' : 'var(--mw-border)',
                    color: cardText,
                  }}
                >
                  <Layers className="w-3 h-3" />
                  <span>Lenses</span>
                </button>
              </div>

              {!isRoot && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!confirmDelete) setConfirmDelete(true);
                    else deleteNodeById(id);
                  }}
                  className="min-h-[26px] min-w-[26px] px-1.5 rounded-[4px] inline-flex items-center justify-center border cursor-pointer"
                  style={{
                    backgroundColor: confirmDelete ? 'var(--mw-crimson-bg)' : 'var(--mw-bg)',
                    borderColor: confirmDelete ? 'var(--mw-crimson)' : 'var(--mw-border)',
                    color: confirmDelete ? 'var(--mw-crimson)' : 'var(--mw-muted)',
                  }}
                  aria-label={confirmDelete ? `Confirm delete ${node.topic}` : `Delete ${node.topic}`}
                  title={confirmDelete ? 'Click again to delete' : 'Delete branch'}
                >
                  {confirmDelete ? <Check className="w-3 h-3" aria-hidden="true" /> : <Trash2 className="w-3 h-3" aria-hidden="true" />}
                </button>
              )}
            </div>
          )}
        </>
      )}

      {showQuestionPopover && (
        <BranchQuestionPopover
          nodeTopic={node.topic}
          isBusy={isExpanding}
          isStrictSourceOnly={isStrictSourceOnly}
          align={popoverAlign}
          onSubmit={(question) => {
            void expandNodeById(id, { question });
          }}
          onClose={(restoreFocus) => {
            setQuestionOpen(false);
            if (restoreFocus) {
              requestAnimationFrame(() => askButtonRef.current?.focus());
            }
          }}
        />
      )}
    </div>
  );
}

const MindMapNodeCard = memo(MindMapNodeCardInner);
export default MindMapNodeCard;
