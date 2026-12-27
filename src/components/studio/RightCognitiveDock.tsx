'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { useShallow } from 'zustand/react/shallow';
import {
  AlertTriangle,
  Bookmark,
  Check,
  CheckCircle2,
  FileText,
  GraduationCap,
  Layers,
  Link2,
  Loader2,
  MessageSquare,
  Pin,
  Play,
  Plus,
  Radar,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { CrossLinkRelation, NodeLensType } from '@/lib/schemas';
import {
  findNodeInTree,
  flattenNodesOutline,
  resolveDefaultGroundingMode,
  useWorkspaceStore,
} from '@/store/workspace-store';
import RichBlockRenderer from '@/components/canvas/RichBlockRenderer';

const LENS_BUTTONS: Array<{ type: NodeLensType; label: string }> = [
  { type: 'eli5', label: 'ELI5 Analogy' },
  { type: 'critic', label: 'Critic Lens' },
  { type: 'first_principles', label: 'First Principles' },
  { type: 'code_math', label: 'Code / Math / Flow' },
];

function isStrictRefusalMessage(content: string): boolean {
  return /not answered in your sources/i.test(content.slice(0, 140));
}

export default function RightCognitiveDock() {
  const {
    workspace,
    rightDrawerOpen,
    rightTab,
    selectedNodeId,
    chatMode,
    isChatLoading,
    isScanningBlindSpots,
    loadingLensKey,
    evaluatingNodeIds,
    pendingJobs,
    setRightDrawer,
    setChatMode,
    toggleGroundingMode,
    toggleExploreLater,
    acceptProposalBatch,
    acceptProposalNode,
    discardProposalBatch,
    discardProposalNode,
    updateNodeDetails,
    applyNodeLens,
    addCrossLink,
    removeCrossLink,
    detectBlindSpots,
    weaveBlindSpot,
    evaluateStudyAttempt,
    sendChatMessage,
    jumpToSourceAnchor,
  } = useWorkspaceStore(
    useShallow((s) => ({
      workspace: s.workspace,
      rightDrawerOpen: s.rightDrawerOpen,
      rightTab: s.rightTab,
      selectedNodeId: s.selectedNodeId,
      chatMode: s.chatMode,
      isChatLoading: s.isChatLoading,
      isScanningBlindSpots: s.isScanningBlindSpots,
      loadingLensKey: s.loadingLensKey,
      evaluatingNodeIds: s.evaluatingNodeIds,
      pendingJobs: s.pendingJobs,
      setRightDrawer: s.setRightDrawer,
      setChatMode: s.setChatMode,
      toggleGroundingMode: s.toggleGroundingMode,
      toggleExploreLater: s.toggleExploreLater,
      acceptProposalBatch: s.acceptProposalBatch,
      acceptProposalNode: s.acceptProposalNode,
      discardProposalBatch: s.discardProposalBatch,
      discardProposalNode: s.discardProposalNode,
      updateNodeDetails: s.updateNodeDetails,
      applyNodeLens: s.applyNodeLens,
      addCrossLink: s.addCrossLink,
      removeCrossLink: s.removeCrossLink,
      detectBlindSpots: s.detectBlindSpots,
      weaveBlindSpot: s.weaveBlindSpot,
      evaluateStudyAttempt: s.evaluateStudyAttempt,
      sendChatMessage: s.sendChatMessage,
      jumpToSourceAnchor: s.jumpToSourceAnchor,
    }))
  );

  const [nodeDraft, setNodeDraft] = useState<{
    nodeId: string;
    topic: string;
    summary: string;
  } | null>(null);
  const [linkTargetId, setLinkTargetId] = useState('');
  const [linkRelation, setLinkRelation] = useState<CrossLinkRelation>('supports');
  const [linkLabel, setLinkLabel] = useState('');
  const [chatInput, setChatInput] = useState('');
  const chatBottomRef = useRef<HTMLDivElement>(null);

  const selectedMatch = useMemo(() => {
    if (!workspace) return null;
    const id = selectedNodeId || workspace.rootNode.id;
    return findNodeInTree(workspace.rootNode, id);
  }, [workspace, selectedNodeId]);

  const activeNode = selectedMatch?.node || workspace?.rootNode || null;

  const topicDraft =
    activeNode && nodeDraft?.nodeId === activeNode.id
      ? nodeDraft.topic
      : activeNode?.topic || '';
  const summaryDraft =
    activeNode && nodeDraft?.nodeId === activeNode.id
      ? nodeDraft.summary
      : activeNode?.summary || '';

  const outlineNodes = useMemo(() => {
    if (!workspace) return [];
    return flattenNodesOutline(workspace.rootNode);
  }, [workspace]);

  const activeWorkspaceJobs = useMemo(() => {
    if (!workspace) return [];
    return pendingJobs.filter(
      (job) => !job.workspaceId || job.workspaceId === workspace.id
    );
  }, [pendingJobs, workspace]);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [workspace?.chatMessages.length, isChatLoading]);

  if (!rightDrawerOpen || !workspace || !activeNode) return null;

  const otherNodes = outlineNodes.filter((n) => n.id !== activeNode.id);
  const isEvaluatingFeynman = evaluatingNodeIds.has(activeNode.id);
  const isStrictSource = resolveDefaultGroundingMode(workspace) === 'strict_source';
  const isPinnedInMode = Boolean(
    workspace.nodePositions?.[workspace.layoutMode]?.[activeNode.id]
  );
  const isProposedNode = activeNode.proposalStatus === 'proposed';

  const masteryStyle =
    activeNode.mastery === 'mastered'
      ? { bg: 'var(--mw-emerald-bg)', color: 'var(--mw-emerald)', label: 'Mastered' }
      : activeNode.mastery === 'partial'
        ? { bg: 'var(--mw-ochre-bg)', color: 'var(--mw-amber-ink)', label: 'Partial' }
        : activeNode.mastery === 'needs_review'
          ? { bg: 'var(--mw-crimson-bg)', color: 'var(--mw-crimson)', label: 'Review' }
          : { bg: 'var(--mw-putty)', color: 'var(--mw-muted)', label: 'Untested' };

  const handleSaveNode = (e: React.FormEvent) => {
    e.preventDefault();
    updateNodeDetails(activeNode.id, topicDraft, summaryDraft);
  };

  const handleCreateCrossLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkTargetId) return;
    addCrossLink(
      activeNode.id,
      linkTargetId,
      linkRelation,
      linkLabel || linkRelation.replace('_', ' '),
      `Connects "${activeNode.topic}" (${linkRelation}) to target branch.`
    );
    setLinkLabel('');
  };

  const handleSubmitChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text) return;
    setChatInput('');
    if (chatMode === 'feynman') {
      await evaluateStudyAttempt(activeNode.id, 'feynman', text);
    } else {
      await sendChatMessage(text);
    }
  };

  const unresolvedBlindSpots = workspace.blindSpots.filter((b) => !b.resolved).length;

  return (
    <aside
      className="fixed lg:static inset-y-[52px] right-0 z-30 lg:z-20 w-[380px] max-w-[92vw] border-l-2 flex flex-col flex-shrink-0"
      style={{
        backgroundColor: 'var(--mw-panel-right)',
        borderColor: 'var(--mw-border-strong)',
      }}
      aria-label="Cognitive Inspector, Chat, and Blind Spots Dock"
    >
      {/* Civic Transit Tab Bar with Signal Blue bottom underline */}
      <div
        className="flex items-stretch justify-between border-b-2 flex-shrink-0"
        style={{
          backgroundColor: 'var(--mw-card)',
          borderColor: 'var(--mw-border-strong)',
        }}
      >
        <div
          className="grid grid-cols-3 flex-1"
          role="tablist"
          aria-label="Right cognitive dock views"
        >
          {(
            [
              { id: 'inspector', label: 'Inspector', Icon: Layers },
              { id: 'chat', label: 'Ask / Feynman', Icon: MessageSquare },
              {
                id: 'blindspots',
                label:
                  unresolvedBlindSpots > 0 ? `Blind Spots (${unresolvedBlindSpots})` : 'Blind Spots',
                Icon: Radar,
              },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = rightTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setRightDrawer(true, id)}
                className="h-10 px-1.5 text-[11px] font-bold inline-flex items-center justify-center gap-1 border-b-[3px] -mb-[2px] transition-colors min-w-0"
                style={{
                  borderBottomColor: active ? 'var(--mw-signal-blue)' : 'transparent',
                  color: active ? 'var(--mw-signal-blue)' : 'var(--mw-muted)',
                  backgroundColor: active ? 'var(--mw-panel-right)' : 'transparent',
                }}
              >
                <Icon className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => setRightDrawer(false)}
          className="lg:hidden w-10 h-10 flex items-center justify-center border-l-2"
          style={{
            color: 'var(--mw-ink)',
            borderColor: 'var(--mw-border)',
          }}
          aria-label="Close right dock"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Panel-Safe In-Flight Jobs Status Strip (persists across tabs) */}
      {activeWorkspaceJobs.length > 0 && (
        <div
          role="status"
          aria-live="polite"
          className="px-3 py-2 border-b-2 flex items-center gap-2 text-[11px] flex-shrink-0"
          style={{
            backgroundColor: 'var(--mw-header)',
            borderColor: 'var(--mw-header-border)',
            color: 'var(--mw-header-ink)',
          }}
        >
          <Loader2
            className="w-3.5 h-3.5 animate-spin flex-shrink-0"
            style={{ color: 'var(--mw-header-ink)' }}
          />
          <div className="min-w-0 flex-1">
            <div className="font-bold truncate">
              {activeWorkspaceJobs.length === 1
                ? activeWorkspaceJobs[0].label
                : `${activeWorkspaceJobs.length} background jobs running`}
            </div>
            <div
              className="text-[10px] truncate"
              style={{ color: 'var(--mw-header-muted)' }}
            >
              Safe to switch tabs or close this dock — results land on the map automatically.
            </div>
          </div>
        </div>
      )}

      {/* Tab 1: Inspector, Staged Proposals, 2×2 Lenses & Cross-Links */}
      {rightTab === 'inspector' && (
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain mw-scroll p-3 space-y-3.5">
          {/* Staged AI Proposal Review Banner */}
          {isProposedNode && (
            <div className="mw-card-proposal p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span
                  className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase"
                  style={{ color: 'var(--mw-amber-ink)' }}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  STAGED AI PROPOSAL
                </span>
                {activeNode.proposalBatchId && (
                  <span
                    className="font-mono text-[10px] truncate max-w-[120px]"
                    style={{ color: 'var(--mw-muted)' }}
                    title={`Batch ${activeNode.proposalBatchId}`}
                  >
                    {activeNode.proposalBatchId}
                  </span>
                )}
              </div>

              <p className="text-xs leading-snug" style={{ color: 'var(--mw-ink)' }}>
                Review this proposed addition before locking it into your permanent map.
              </p>

              {activeNode.proposalBatchId ? (
                <div className="space-y-1.5">
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => acceptProposalBatch(activeNode.proposalBatchId!)}
                      className="h-8 px-2 rounded-[4px] text-xs font-bold inline-flex items-center justify-center gap-1"
                      style={{
                        backgroundColor: 'var(--mw-emerald)',
                        color: 'var(--mw-primary-ink)',
                      }}
                    >
                      <Check className="w-3.5 h-3.5" />
                      Accept Branch
                    </button>
                    <button
                      type="button"
                      onClick={() => discardProposalBatch(activeNode.proposalBatchId!)}
                      className="h-8 px-2 rounded-[4px] border-2 text-xs font-bold inline-flex items-center justify-center gap-1"
                      style={{
                        backgroundColor: 'var(--mw-card)',
                        borderColor: 'var(--mw-crimson)',
                        color: 'var(--mw-crimson)',
                      }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Discard Branch
                    </button>
                  </div>
                  <div
                    className="flex items-center justify-between gap-2 pt-1 border-t text-[11px]"
                    style={{ borderColor: 'var(--mw-proposal-border)' }}
                  >
                    <span style={{ color: 'var(--mw-muted)' }}>This node only:</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => acceptProposalNode(activeNode.id)}
                        className="font-bold underline"
                        style={{ color: 'var(--mw-emerald)' }}
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => discardProposalNode(activeNode.id)}
                        className="font-bold underline"
                        style={{ color: 'var(--mw-crimson)' }}
                      >
                        Discard
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => acceptProposalNode(activeNode.id)}
                    className="h-8 px-2 rounded-[4px] text-xs font-bold inline-flex items-center justify-center gap-1"
                    style={{
                      backgroundColor: 'var(--mw-emerald)',
                      color: 'var(--mw-primary-ink)',
                    }}
                  >
                    <Check className="w-3.5 h-3.5" />
                    Accept Node
                  </button>
                  <button
                    type="button"
                    onClick={() => discardProposalNode(activeNode.id)}
                    className="h-8 px-2 rounded-[4px] border-2 text-xs font-bold inline-flex items-center justify-center gap-1"
                    style={{
                      backgroundColor: 'var(--mw-card)',
                      borderColor: 'var(--mw-crimson)',
                      color: 'var(--mw-crimson)',
                    }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Discard Node
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Node Edit Form & Metadata Readouts */}
          <form
            onSubmit={handleSaveNode}
            className="rounded-[6px] border-2 p-3 space-y-2.5"
            style={{
              backgroundColor: 'var(--mw-card)',
              borderColor: 'var(--mw-border-strong)',
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className="px-1.5 py-0.5 rounded-[4px] font-mono text-[10px] font-bold"
                  style={{
                    backgroundColor: 'var(--mw-header)',
                    color: 'var(--mw-header-ink)',
                  }}
                >
                  {activeNode.id === 'root' ? 'ROOT' : `L${activeNode.level}`}
                </span>
                <span
                  className="px-1.5 py-0.5 rounded-[4px] font-mono text-[10px] font-bold tabular-nums"
                  style={{ backgroundColor: masteryStyle.bg, color: masteryStyle.color }}
                >
                  {masteryStyle.label}
                  {activeNode.mastery !== 'untested' && activeNode.masteryScore !== undefined
                    ? ` · ${activeNode.masteryScore}%`
                    : ''}
                </span>
                <span
                  className="px-1.5 py-0.5 rounded-[4px] border font-mono text-[10px] font-semibold inline-flex items-center gap-1"
                  style={{
                    backgroundColor: 'var(--mw-bg)',
                    borderColor: isPinnedInMode ? 'var(--mw-signal-blue)' : 'var(--mw-border)',
                    color: isPinnedInMode ? 'var(--mw-signal-blue)' : 'var(--mw-muted)',
                  }}
                  title={
                    isPinnedInMode
                      ? 'Coordinates are cached for the current layout mode (click Tidy Layout to re-compute)'
                      : 'Node position will be auto-placed on next layout'
                  }
                >
                  <Pin className="w-2.5 h-2.5" />
                  {isPinnedInMode ? 'Saved Pos' : 'Auto'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => toggleExploreLater(activeNode.id)}
                aria-pressed={Boolean(activeNode.exploreLater)}
                className="h-6 px-2 rounded-[4px] border text-[10px] font-bold inline-flex items-center gap-1 transition-colors"
                style={{
                  backgroundColor: activeNode.exploreLater
                    ? 'var(--mw-proposal-bg)'
                    : 'var(--mw-bg)',
                  borderColor: activeNode.exploreLater
                    ? 'var(--mw-amber)'
                    : 'var(--mw-border-strong)',
                  color: activeNode.exploreLater ? 'var(--mw-amber-ink)' : 'var(--mw-ink)',
                }}
              >
                <Bookmark
                  className={`w-3 h-3 ${activeNode.exploreLater ? 'fill-current' : ''}`}
                />
                {activeNode.exploreLater ? 'Saved' : 'Later'}
              </button>
            </div>

            {activeNode.branchQuestion && (
              <div
                className="px-2.5 py-1.5 rounded-[4px] text-[11px] font-bold inline-flex items-center gap-1.5 max-w-full"
                style={{
                  backgroundColor: 'var(--mw-header)',
                  color: 'var(--mw-header-ink)',
                }}
              >
                <span className="font-mono" style={{ color: 'var(--mw-amber)' }}>
                  ?
                </span>
                <span className="truncate">{activeNode.branchQuestion}</span>
              </div>
            )}

            <input
              type="text"
              value={topicDraft}
              onChange={(e) =>
                setNodeDraft({
                  nodeId: activeNode.id,
                  topic: e.target.value,
                  summary: summaryDraft,
                })
              }
              aria-label="Node topic"
              className="w-full h-9 px-2.5 rounded-[4px] border-2 text-sm font-bold"
              style={{
                backgroundColor: 'var(--mw-bg)',
                borderColor: 'var(--mw-border-strong)',
                color: 'var(--mw-ink)',
              }}
            />
            <textarea
              value={summaryDraft}
              onChange={(e) =>
                setNodeDraft({
                  nodeId: activeNode.id,
                  topic: topicDraft,
                  summary: e.target.value,
                })
              }
              rows={3}
              aria-label="Node summary"
              className="w-full p-2.5 rounded-[4px] border-2 text-xs leading-relaxed resize-none"
              style={{
                backgroundColor: 'var(--mw-bg)',
                borderColor: 'var(--mw-border-strong)',
                color: 'var(--mw-ink)',
              }}
            />
            <div className="flex justify-end">
              <button
                type="submit"
                className="h-8 px-3 rounded-[4px] text-xs font-bold"
                style={{
                  backgroundColor: 'var(--mw-signal-blue)',
                  color: 'var(--mw-primary-ink)',
                }}
              >
                Update Node
              </button>
            </div>
          </form>

          {/* Grounded Citations */}
          {activeNode.anchors.length > 0 && (
            <div
              className="rounded-[6px] border-2 p-3 space-y-2"
              style={{
                backgroundColor: 'var(--mw-card)',
                borderColor: 'var(--mw-border-strong)',
              }}
            >
              <h3 className="text-xs font-bold" style={{ color: 'var(--mw-ink)' }}>
                Source Citations
              </h3>
              <div className="space-y-2">
                {activeNode.anchors.map((a, idx) => {
                  const isYt = a.sourceType === 'youtube';
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => jumpToSourceAnchor(a)}
                      className="w-full text-left rounded-[4px] border-2 p-2.5 text-xs space-y-1 transition-colors hover:bg-[var(--mw-panel)]"
                      style={{
                        backgroundColor: 'var(--mw-bg)',
                        borderColor: 'var(--mw-border)',
                      }}
                    >
                      <div
                        className="flex items-center gap-1.5 font-mono text-[11px] font-bold tabular-nums"
                        style={{
                          color: isYt ? 'var(--mw-crimson)' : 'var(--mw-cite-ink)',
                        }}
                      >
                        {isYt ? (
                          <Play className="w-3 h-3 fill-current" />
                        ) : (
                          <FileText className="w-3 h-3" />
                        )}
                        <span>{a.label}</span>
                      </div>
                      <p className="line-clamp-2" style={{ color: 'var(--mw-muted)' }}>
                        &ldquo;{a.excerpt}&rdquo;
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 2×2 Contextual Cognitive Lens Grid */}
          <div
            className="rounded-[6px] border-2 p-3 space-y-2.5"
            style={{
              backgroundColor: 'var(--mw-card)',
              borderColor: 'var(--mw-border-strong)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold" style={{ color: 'var(--mw-ink)' }}>
                Cognitive Lenses
              </h3>
              <span
                className="text-[10px] font-mono font-semibold"
                style={{ color: 'var(--mw-muted)' }}
              >
                2×2 Grid
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {LENS_BUTTONS.map((btn) => {
                const key = `${activeNode.id}:${btn.type}`;
                const loading = loadingLensKey === key;
                const applied = activeNode.lenses.some((l) => l.type === btn.type);
                return (
                  <button
                    key={btn.type}
                    type="button"
                    onClick={() => void applyNodeLens(activeNode.id, btn.type)}
                    disabled={loading}
                    aria-pressed={applied}
                    className="h-9 px-2 rounded-[4px] border-2 text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-55"
                    style={{
                      backgroundColor: applied ? 'var(--mw-cite-bg)' : 'var(--mw-bg)',
                      borderColor: applied ? 'var(--mw-signal-blue)' : 'var(--mw-border-strong)',
                      color: applied ? 'var(--mw-cite-ink)' : 'var(--mw-ink)',
                    }}
                  >
                    {loading ? (
                      <Loader2 className="w-3 h-3 animate-spin flex-shrink-0" />
                    ) : (
                      <Sparkles className="w-3 h-3 flex-shrink-0" />
                    )}
                    <span className="truncate">{btn.label}</span>
                  </button>
                );
              })}
            </div>

            {activeNode.lenses.length > 0 && (
              <div className="space-y-2 pt-1">
                {activeNode.lenses.map((lens) => (
                  <RichBlockRenderer key={lens.id} lens={lens} />
                ))}
              </div>
            )}
          </div>

          {/* Semantic Cross-Links */}
          <div
            className="rounded-[6px] border-2 p-3 space-y-2.5"
            style={{
              backgroundColor: 'var(--mw-card)',
              borderColor: 'var(--mw-border-strong)',
            }}
          >
            <div className="flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5" style={{ color: 'var(--mw-signal-blue)' }} />
              <h3 className="text-xs font-bold" style={{ color: 'var(--mw-ink)' }}>
                Cross-Branch Semantic Links
              </h3>
            </div>

            <form onSubmit={handleCreateCrossLink} className="space-y-2">
              <select
                value={linkTargetId}
                onChange={(e) => setLinkTargetId(e.target.value)}
                aria-label="Target node for cross-link"
                className="w-full h-9 px-2 rounded-[4px] border-2 text-xs font-medium"
                style={{
                  backgroundColor: 'var(--mw-bg)',
                  borderColor: 'var(--mw-border-strong)',
                  color: 'var(--mw-ink)',
                }}
              >
                <option value="">Connect &ldquo;{activeNode.topic}&rdquo; to...</option>
                {otherNodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.topic}
                  </option>
                ))}
              </select>

              <div className="grid grid-cols-2 gap-1.5">
                <select
                  value={linkRelation}
                  onChange={(e) => setLinkRelation(e.target.value as CrossLinkRelation)}
                  aria-label="Cross-link relation"
                  className="h-9 px-2 rounded-[4px] border-2 text-xs font-medium"
                  style={{
                    backgroundColor: 'var(--mw-bg)',
                    borderColor: 'var(--mw-border-strong)',
                    color: 'var(--mw-ink)',
                  }}
                >
                  <option value="supports">supports</option>
                  <option value="causes">causes</option>
                  <option value="depends_on">depends on</option>
                  <option value="contradicts">contradicts</option>
                  <option value="bridges">bridges</option>
                </select>

                <input
                  type="text"
                  name="crossLinkLabel"
                  autoComplete="off"
                  aria-label="Cross-link edge label"
                  value={linkLabel}
                  onChange={(e) => setLinkLabel(e.target.value)}
                  placeholder="Edge label (optional)…"
                  className="h-9 px-2 rounded-[4px] border-2 text-xs"
                  style={{
                    backgroundColor: 'var(--mw-bg)',
                    borderColor: 'var(--mw-border-strong)',
                    color: 'var(--mw-ink)',
                  }}
                />
              </div>

              <button
                type="submit"
                disabled={!linkTargetId}
                className="w-full h-8 rounded-[4px] border-2 text-xs font-bold disabled:opacity-45"
                style={{
                  backgroundColor: 'var(--mw-bg)',
                  borderColor: 'var(--mw-border-strong)',
                  color: 'var(--mw-ink)',
                }}
              >
                Add Semantic Link
              </button>
            </form>

            {workspace.crossLinks.length > 0 && (
              <div className="space-y-1.5 pt-1">
                {workspace.crossLinks.map((xl) => {
                  const isProposedLink = xl.proposalStatus === 'proposed';
                  return (
                    <div
                      key={xl.id}
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[4px] border-2 text-[11px]"
                      style={{
                        backgroundColor: isProposedLink
                          ? 'var(--mw-proposal-bg)'
                          : 'var(--mw-bg)',
                        borderColor: isProposedLink
                          ? 'var(--mw-amber)'
                          : 'var(--mw-border)',
                        borderStyle: isProposedLink ? 'dashed' : 'solid',
                      }}
                    >
                      <span className="flex items-center gap-1.5 min-w-0 flex-1">
                        <span className="truncate min-w-0">
                          <strong className="font-mono">{xl.relation}</strong>: {xl.label}
                        </span>
                        {isProposedLink && (
                          <span
                            className="px-1 py-0.5 rounded-[3px] border font-mono text-[9px] font-bold uppercase flex-shrink-0"
                            style={{
                              borderColor: 'var(--mw-amber)',
                              color: 'var(--mw-amber-ink)',
                            }}
                          >
                            Proposed
                          </span>
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeCrossLink(xl.id)}
                        className="p-1 hover:opacity-75 flex-shrink-0"
                        style={{ color: 'var(--mw-muted)' }}
                        aria-label={`Remove link ${xl.label}`}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Grounded Chat & Feynman "Explain It Back" Grader */}
      {rightTab === 'chat' && (
        <div className="flex-1 min-h-0 flex flex-col">
          {/* Ask vs Feynman Mode Switch + Grounding Status */}
          <div
            className="p-2.5 border-b-2 space-y-2"
            style={{ borderColor: 'var(--mw-border)' }}
          >
            <div
              className="grid grid-cols-2 gap-1 p-0.5 rounded-[4px] border-2"
              style={{
                backgroundColor: 'var(--mw-card)',
                borderColor: 'var(--mw-border-strong)',
              }}
            >
              <button
                type="button"
                onClick={() => setChatMode('ask')}
                aria-pressed={chatMode === 'ask'}
                className="h-8 rounded-[3px] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                style={{
                  backgroundColor: chatMode === 'ask' ? 'var(--mw-header)' : 'transparent',
                  color: chatMode === 'ask' ? 'var(--mw-header-ink)' : 'var(--mw-muted)',
                }}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Ask Sources
              </button>
              <button
                type="button"
                onClick={() => setChatMode('feynman')}
                aria-pressed={chatMode === 'feynman'}
                className="h-8 rounded-[3px] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                style={{
                  backgroundColor:
                    chatMode === 'feynman' ? 'var(--mw-signal-blue)' : 'transparent',
                  color:
                    chatMode === 'feynman' ? 'var(--mw-primary-ink)' : 'var(--mw-muted)',
                }}
              >
                <GraduationCap className="w-3.5 h-3.5" />
                Feynman Check
              </button>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div
                className="text-[11px] font-mono truncate min-w-0"
                style={{ color: 'var(--mw-muted)' }}
              >
                {chatMode === 'feynman'
                  ? `Explain "${activeNode.topic}"`
                  : `Focus: ${activeNode.topic}`}
              </div>
              <button
                type="button"
                onClick={toggleGroundingMode}
                aria-pressed={isStrictSource}
                className="h-6 px-2 rounded-full border text-[10px] font-bold inline-flex items-center gap-1 flex-shrink-0"
                style={{
                  backgroundColor: isStrictSource ? 'var(--mw-emerald)' : 'var(--mw-putty)',
                  borderColor: isStrictSource
                    ? 'var(--mw-emerald)'
                    : 'var(--mw-border-strong)',
                  color: isStrictSource ? 'var(--mw-primary-ink)' : 'var(--mw-ink)',
                }}
                title="Toggle Strict Source-Only grounding"
              >
                <ShieldCheck className="w-3 h-3" />
                {isStrictSource ? 'Source-Only ON' : 'Open Explore'}
              </button>
            </div>
          </div>

          {/* Chat Messages */}
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain mw-scroll p-3 space-y-3">
            {workspace.chatMessages.length === 0 ? (
              <div
                className="rounded-[6px] border-2 p-4 text-xs space-y-2"
                style={{
                  backgroundColor: 'var(--mw-card)',
                  borderColor: 'var(--mw-border-strong)',
                }}
              >
                <p className="font-bold" style={{ color: 'var(--mw-ink)' }}>
                  {chatMode === 'feynman'
                    ? `Test your grasp of "${activeNode.topic}"`
                    : `Ask anything about "${activeNode.topic}"`}
                </p>
                <p className="leading-relaxed" style={{ color: 'var(--mw-muted)' }}>
                  {chatMode === 'feynman'
                    ? 'Teach the concept simply below. MindWeave scores completeness (0–100), highlights missed points, and updates your mastery badge.'
                    : 'Answers cite grounded PDF pages and YouTube timestamps from your woven sources. With Strict Source-Only ON, unsupported questions are refused honestly.'}
                </p>
              </div>
            ) : (
              workspace.chatMessages.map((msg) => {
                const isRefusal =
                  msg.role === 'assistant' &&
                  msg.mode === 'ask' &&
                  !msg.feynmanEvaluation &&
                  isStrictRefusalMessage(msg.content);

                if (isRefusal) {
                  return (
                    <div key={msg.id} className="flex flex-col items-start">
                      <div
                        role="note"
                        className="max-w-[95%] mw-card-proposal p-3 text-xs space-y-2"
                      >
                        <div
                          className="flex items-center gap-1.5 font-bold"
                          style={{ color: 'var(--mw-amber-ink)' }}
                        >
                          <ShieldAlert className="w-4 h-4 flex-shrink-0" />
                          <span>Not answered in your sources</span>
                        </div>
                        <p className="leading-relaxed" style={{ color: 'var(--mw-ink)' }}>
                          {msg.content}
                        </p>
                        {isStrictSource && (
                          <button
                            type="button"
                            onClick={toggleGroundingMode}
                            className="h-7 px-2.5 rounded-[4px] border-2 text-[11px] font-bold"
                            style={{
                              backgroundColor: 'var(--mw-card)',
                              borderColor: 'var(--mw-amber)',
                              color: 'var(--mw-amber-ink)',
                            }}
                          >
                            Switch to Open Explore
                          </button>
                        )}
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col gap-1 ${
                      msg.role === 'user' ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className="max-w-[92%] rounded-[6px] border-2 px-3 py-2.5 text-xs leading-relaxed space-y-2"
                      style={{
                        backgroundColor:
                          msg.role === 'user' ? 'var(--mw-signal-blue)' : 'var(--mw-card)',
                        borderColor:
                          msg.role === 'user'
                            ? 'var(--mw-signal-blue)'
                            : 'var(--mw-border-strong)',
                        color:
                          msg.role === 'user' ? 'var(--mw-primary-ink)' : 'var(--mw-ink)',
                      }}
                    >
                      {msg.feynmanEvaluation && (
                        <div
                          className="rounded-[4px] px-2.5 py-1.5 font-mono text-[11px] font-bold tabular-nums flex items-center justify-between gap-2"
                          style={{
                            backgroundColor:
                              msg.feynmanEvaluation.mastery === 'mastered'
                                ? 'var(--mw-emerald-bg)'
                                : msg.feynmanEvaluation.mastery === 'partial'
                                  ? 'var(--mw-ochre-bg)'
                                  : 'var(--mw-crimson-bg)',
                            color:
                              msg.feynmanEvaluation.mastery === 'mastered'
                                ? 'var(--mw-emerald)'
                                : msg.feynmanEvaluation.mastery === 'partial'
                                  ? 'var(--mw-amber-ink)'
                                  : 'var(--mw-crimson)',
                          }}
                        >
                          <span>Feynman Score: {msg.feynmanEvaluation.score}/100</span>
                          <span className="uppercase">{msg.feynmanEvaluation.mastery}</span>
                        </div>
                      )}

                      <div className="prose prose-xs max-w-none">
                        <ReactMarkdown>{msg.content}</ReactMarkdown>
                      </div>

                      {msg.feynmanEvaluation &&
                        msg.feynmanEvaluation.missedConcepts.length > 0 && (
                          <div
                            className="pt-1 border-t text-[11px]"
                            style={{ borderColor: 'var(--mw-border)' }}
                          >
                            <span className="font-bold">Missed: </span>
                            {msg.feynmanEvaluation.missedConcepts.join(', ')}
                          </div>
                        )}

                      {msg.citations && msg.citations.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-1">
                          {msg.citations.map((c, idx) => {
                            const isYt = c.sourceType === 'youtube';
                            return (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => jumpToSourceAnchor(c)}
                                className="px-1.5 py-0.5 rounded-[4px] font-mono text-[10px] font-bold tabular-nums border"
                                style={{
                                  backgroundColor: isYt
                                    ? 'var(--mw-crimson-bg)'
                                    : 'var(--mw-cite-bg)',
                                  color: isYt ? 'var(--mw-crimson)' : 'var(--mw-cite-ink)',
                                  borderColor: isYt
                                    ? 'var(--mw-crimson)'
                                    : 'var(--mw-cite-border)',
                                }}
                              >
                                {c.label}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}

            {(isChatLoading || isEvaluatingFeynman) && (
              <div
                className="rounded-[6px] border-2 px-3 py-2 text-xs font-semibold inline-flex items-center gap-2"
                style={{
                  backgroundColor: 'var(--mw-card)',
                  borderColor: 'var(--mw-border-strong)',
                  color: 'var(--mw-ink)',
                }}
              >
                <Loader2
                  className="w-3.5 h-3.5 animate-spin"
                  style={{ color: 'var(--mw-signal-blue)' }}
                />
                <span>
                  {isEvaluatingFeynman
                    ? 'Evaluating Feynman explanation…'
                    : 'Synthesizing answer…'}
                </span>
              </div>
            )}
            <div ref={chatBottomRef} />
          </div>

          {/* Input Form */}
          <form
            onSubmit={handleSubmitChat}
            className="p-2.5 border-t-2 flex gap-2"
            style={{
              backgroundColor: 'var(--mw-card)',
              borderColor: 'var(--mw-border-strong)',
            }}
          >
            <input
              type="text"
              name="chatInput"
              autoComplete="off"
              aria-label={
                chatMode === 'feynman'
                  ? `Explain ${activeNode.topic} in your own words`
                  : `Ask a question about ${activeNode.topic}`
              }
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={
                chatMode === 'feynman'
                  ? `Explain "${activeNode.topic}" simply…`
                  : `Ask about "${activeNode.topic}"…`
              }
              disabled={isChatLoading || isEvaluatingFeynman}
              className="flex-1 h-10 px-3 rounded-[4px] border-2 text-xs font-medium"
              style={{
                backgroundColor: 'var(--mw-bg)',
                borderColor: 'var(--mw-border-strong)',
                color: 'var(--mw-ink)',
              }}
            />
            <button
              type="submit"
              disabled={!chatInput.trim() || isChatLoading || isEvaluatingFeynman}
              className="w-10 h-10 rounded-[4px] flex items-center justify-center disabled:opacity-45"
              style={{
                backgroundColor: 'var(--mw-signal-blue)',
                color: 'var(--mw-primary-ink)',
              }}
              aria-label="Send message"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      )}

      {/* Tab 3: Blind Spots & Staged Proposal Weaving */}
      {rightTab === 'blindspots' && (
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain mw-scroll p-3 space-y-3">
          <div
            className="rounded-[6px] border-2 p-3 flex items-center justify-between gap-2"
            style={{
              backgroundColor: 'var(--mw-card)',
              borderColor: 'var(--mw-border-strong)',
            }}
          >
            <div className="text-xs min-w-0">
              <div className="font-bold" style={{ color: 'var(--mw-ink)' }}>
                Graph Gap Detector
              </div>
              <div style={{ color: 'var(--mw-muted)' }}>
                Woven gaps land as Staged AI Proposals for review.
              </div>
            </div>
            <button
              type="button"
              onClick={() => void detectBlindSpots()}
              disabled={isScanningBlindSpots}
              className="h-8 px-3 rounded-[4px] text-xs font-bold inline-flex items-center gap-1.5 flex-shrink-0 disabled:opacity-55"
              style={{
                backgroundColor: 'var(--mw-signal-blue)',
                color: 'var(--mw-primary-ink)',
              }}
            >
              <Radar className={`w-3.5 h-3.5 ${isScanningBlindSpots ? 'animate-spin' : ''}`} />
              <span>Re-scan</span>
            </button>
          </div>

          {workspace.blindSpots.length === 0 ? (
            <div
              className="rounded-[6px] border-2 p-6 text-center text-xs space-y-2"
              style={{
                backgroundColor: 'var(--mw-card)',
                borderColor: 'var(--mw-border-strong)',
              }}
            >
              <AlertTriangle className="w-6 h-6 mx-auto" style={{ color: 'var(--mw-amber)' }} />
              <p className="font-bold" style={{ color: 'var(--mw-ink)' }}>
                No blind spots scanned yet
              </p>
              <p style={{ color: 'var(--mw-muted)' }}>
                Click Re-scan to detect unstated assumptions and structural gaps in this map.
              </p>
            </div>
          ) : (
            workspace.blindSpots.map((bs) => (
              <div
                key={bs.id}
                className="rounded-[6px] border-2 p-3 space-y-2 text-xs"
                style={{
                  backgroundColor: 'var(--mw-card)',
                  borderColor: 'var(--mw-border-strong)',
                }}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-bold text-[13px]" style={{ color: 'var(--mw-ink)' }}>
                    {bs.title}
                  </span>
                  {bs.resolved && (
                    <span
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[4px] font-mono text-[10px] font-bold flex-shrink-0"
                      style={{
                        backgroundColor: 'var(--mw-emerald-bg)',
                        color: 'var(--mw-emerald)',
                      }}
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      Woven
                    </span>
                  )}
                </div>

                <p className="leading-relaxed" style={{ color: 'var(--mw-muted)' }}>
                  {bs.missingPerspective}
                </p>
                <p className="text-[11px]" style={{ color: 'var(--mw-ink)' }}>
                  <strong>Why it matters:</strong> {bs.whyItMatters}
                </p>

                {!bs.resolved && (
                  <button
                    type="button"
                    onClick={() => weaveBlindSpot(bs.id)}
                    className="w-full h-8 px-2 rounded-[4px] border-2 text-xs font-bold inline-flex items-center justify-center gap-1.5"
                    style={{
                      backgroundColor: 'var(--mw-proposal-bg)',
                      borderColor: 'var(--mw-amber)',
                      borderStyle: 'dashed',
                      color: 'var(--mw-amber-ink)',
                    }}
                  >
                    <Plus className="w-3.5 h-3.5 flex-shrink-0" />
                    <span className="truncate">
                      Propose &ldquo;{bs.suggestedTopic}&rdquo; on Map
                    </span>
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </aside>
  );
}
