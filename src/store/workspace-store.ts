'use client';

import { create } from 'zustand';
import { createFlagshipDemoWorkspace } from '@/lib/demo-workspace';
import {
  rankRelevantSegments,
  sampleStratifiedSegments,
} from '@/lib/ingestion/segment-ranker';
import {
  BlindSpotInsight,
  ChatMessage,
  CrossLink,
  CrossLinkRelation,
  GroundingMode,
  LayoutMode,
  LayoutNodePositions,
  MindMapNode,
  MindMapWorkspace,
  MindMapWorkspaceSchema,
  NodeLensCard,
  NodeLensType,
  NodeMasteryState,
  NodePosition,
  RuntimeAIConfig,
  SourceAnchor,
  SourceType,
  WalkthroughStep,
  WorkspaceHistoryEntry,
} from '@/lib/schemas';
import {
  decodeWorkspaceHash,
  deleteWorkspaceFromStorage,
  encodeByokHeader,
  listSavedWorkspaces,
  loadByokConfig,
  saveByokConfig,
  saveWorkspaceToStorage,
} from '@/lib/storage/workspace-db';
import { markdownToRootNode, mermaidToRootNode } from '@/lib/sync/markdown-mermaid';
import {
  MAX_NODE_LEVEL,
  PendingJob,
  PendingJobKind,
  ProposedBatchSummary,
  SpotlightFacet,
  SpotlightFilter,
  acceptProposalBatchInGraph,
  acceptProposalNodeInGraph,
  appendNodeToTrail,
  applyHistoryEntry,
  areModePositionsEqual,
  buildTrailWalkthrough,
  collectAllNodeIds,
  computeFocusPathCollapsedIds,
  computeSpotlightMatches,
  createHistoryEntry,
  discardProposalBatchInGraph,
  discardProposalNodeInGraph,
  findNodeInTree,
  flattenNodesOutline,
  insertChildNode,
  insertSiblingNode,
  listProposedBatches,
  pruneActiveWalkthroughSteps,
  pruneStalePositions,
  pushHistoryEntry,
  removeNodeFromTree,
  resolveDefaultGroundingMode,
  tagCrossLinksAsProposed,
  tagNodesAsProposed,
  updateNodeInTree,
} from './workspace-helpers';

export {
  buildTrailWalkthrough,
  computeSpotlightMatches,
  findNodeInTree,
  flattenNodesOutline,
  listProposedBatches,
  resolveDefaultGroundingMode,
};
export type {
  PendingJob,
  PendingJobKind,
  ProposedBatchSummary,
  SpotlightFacet,
  SpotlightFilter,
};

export type StudioView = 'launchpad' | 'studio';
export type StudyMode = 'explore' | 'cloze' | 'walkthrough';
export type LeftTab = 'sources' | 'outline' | 'sync';
export type RightTab = 'inspector' | 'chat' | 'blindspots';

export interface ActiveSourceJump {
  sourceId: string;
  segmentId?: string;
  pageNumber?: number;
  timestampSec?: number;
  nonce: number;
}

export interface StagedSourceItem {
  id: string;
  type: 'topic' | 'youtube' | 'file' | 'text';
  title: string;
  content: string;
  file?: File;
}

export interface ExpandNodeOptions {
  question?: string;
}

function isCompactViewport(): boolean {
  return typeof window !== 'undefined' && window.innerWidth < 1024;
}

function getDefaultDrawerState(): { leftDrawerOpen: boolean; rightDrawerOpen: boolean } {
  if (typeof window === 'undefined') {
    return { leftDrawerOpen: true, rightDrawerOpen: true };
  }
  if (window.innerWidth < 1024) {
    return { leftDrawerOpen: false, rightDrawerOpen: false };
  }
  if (window.innerWidth <= 1360) {
    return { leftDrawerOpen: false, rightDrawerOpen: true };
  }
  return { leftDrawerOpen: true, rightDrawerOpen: true };
}

function buildApiHeaders(byok: RuntimeAIConfig, isJson = true): HeadersInit {
  const headers: Record<string, string> = {};
  if (isJson) headers['Content-Type'] = 'application/json';
  const encoded = encodeByokHeader(byok);
  if (encoded) headers['x-mindweave-ai-config'] = encoded;
  return headers;
}

function makeShortId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function filterFinitePositionMap(
  raw: Record<string, NodePosition>
): Record<string, NodePosition> {
  const clean: Record<string, NodePosition> = {};
  for (const [id, pos] of Object.entries(raw)) {
    if (pos && Number.isFinite(pos.x) && Number.isFinite(pos.y)) {
      clean[id] = { x: pos.x, y: pos.y };
    }
  }
  return clean;
}

const RESET_EPHEMERAL_STATE = {
  historyPast: [] as WorkspaceHistoryEntry[],
  historyFuture: [] as WorkspaceHistoryEntry[],
  focusPathActive: false,
  preFocusCollapsedIds: null as Set<string> | null,
  activeWalkthroughSteps: null as WalkthroughStep[] | null,
  spotlightOpen: false,
  spotlightQuery: '',
  spotlightFacet: 'all' as SpotlightFacet,
  spotlightSourceId: null as string | null,
  expandingNodeIds: new Set<string>(),
  loadingLensKey: null as string | null,
  evaluatingNodeIds: new Set<string>(),
  isScanningBlindSpots: false,
  isChatLoading: false,
};

interface WorkspaceState {
  view: StudioView;
  workspace: MindMapWorkspace | null;
  savedWorkspaces: MindMapWorkspace[];
  byokConfig: RuntimeAIConfig;
  serverAiReady: boolean;
  byokModalOpen: boolean;

  studyMode: StudyMode;
  walkthroughIndex: number;
  activeWalkthroughSteps: WalkthroughStep[] | null;
  selectedNodeId: string | null;
  collapsedIds: Set<string>;
  revealedClozeIds: Set<string>;

  focusPathActive: boolean;
  preFocusCollapsedIds: Set<string> | null;

  historyPast: WorkspaceHistoryEntry[];
  historyFuture: WorkspaceHistoryEntry[];
  layoutNonce: number;

  spotlightOpen: boolean;
  spotlightQuery: string;
  spotlightFacet: SpotlightFacet;
  spotlightSourceId: string | null;

  leftDrawerOpen: boolean;
  leftTab: LeftTab;
  rightDrawerOpen: boolean;
  rightTab: RightTab;
  chatMode: 'ask' | 'feynman';
  activeSourceJump: ActiveSourceJump | null;

  isInitializing: boolean;
  isWeaving: boolean;
  isScanningBlindSpots: boolean;
  isChatLoading: boolean;
  expandingNodeIds: Set<string>;
  loadingLensKey: string | null;
  evaluatingNodeIds: Set<string>;
  pendingJobs: PendingJob[];

  errorMessage: string | null;
  toastMessage: string | null;

  initStore: () => Promise<void>;
  setView: (view: StudioView) => void;
  setByokModalOpen: (open: boolean) => void;
  updateByokConfig: (config: RuntimeAIConfig) => void;
  dismissError: () => void;
  showToast: (msg: string | null) => void;

  loadDemoWorkspace: () => Promise<void>;
  openSavedWorkspace: (ws: MindMapWorkspace) => void;
  deleteSavedWorkspace: (id: string) => Promise<void>;
  importWorkspaceJson: (rawJson: string) => Promise<boolean>;

  weaveNewWorkspace: (items: StagedSourceItem[]) => Promise<void>;
  updateWorkspaceTitle: (title: string) => void;
  setLayoutMode: (mode: LayoutMode) => void;
  setGroundingMode: (mode: GroundingMode) => void;
  toggleGroundingMode: () => void;
  setStudyMode: (mode: StudyMode) => void;
  setWalkthroughIndex: (index: number) => void;

  undo: () => boolean;
  redo: () => boolean;
  commitNodeDrag: (nodeId: string, position: NodePosition) => void;
  cacheLayoutPositions: (layoutMode: LayoutMode, positions: Record<string, NodePosition>) => void;
  tidyLayout: () => void;

  acceptProposalBatch: (batchId: string) => void;
  acceptProposalNode: (nodeId: string) => void;
  discardProposalBatch: (batchId: string) => void;
  discardProposalNode: (nodeId: string) => void;

  setSpotlightOpen: (open: boolean) => void;
  setSpotlightQuery: (query: string) => void;
  setSpotlightFacet: (facet: SpotlightFacet, sourceId?: string | null) => void;
  clearSpotlight: () => void;

  setLeftDrawer: (open: boolean, tab?: LeftTab) => void;
  setRightDrawer: (open: boolean, tab?: RightTab) => void;
  setChatMode: (mode: 'ask' | 'feynman') => void;
  selectNode: (nodeId: string | null) => void;
  toggleCollapseNode: (nodeId: string) => void;
  toggleExploreLater: (nodeId: string) => void;
  toggleFocusPath: () => void;
  replayTrail: () => boolean;
  revealClozeNode: (nodeId: string) => void;
  resetAllCloze: () => void;
  jumpToSourceAnchor: (anchor: SourceAnchor) => void;

  addManualChildNode: (parentId: string, topic?: string, summary?: string) => string | null;
  addManualSiblingNode: (targetNodeId: string, topic?: string, summary?: string) => string | null;
  updateNodeDetails: (nodeId: string, topic: string, summary: string, detailedNotes?: string) => void;
  deleteNodeById: (nodeId: string) => void;
  addCrossLink: (
    sourceNodeId: string,
    targetNodeId: string,
    relation: CrossLinkRelation,
    label: string,
    rationale: string
  ) => void;
  removeCrossLink: (id: string) => void;

  expandNodeById: (nodeId: string, options?: ExpandNodeOptions) => Promise<void>;
  applyNodeLens: (nodeId: string, lensType: NodeLensType) => Promise<void>;
  detectBlindSpots: () => Promise<void>;
  weaveBlindSpot: (blindSpotId: string) => void;
  evaluateStudyAttempt: (
    nodeId: string,
    mode: 'cloze' | 'feynman',
    userAnswer: string
  ) => Promise<void>;
  sendChatMessage: (message: string) => Promise<void>;

  syncFromMarkdown: (markdown: string) => void;
  syncFromMermaid: (mermaid: string) => void;
}

export const useWorkspaceStore = create<WorkspaceState>((set, get) => {
  const persistCurrent = (ws: MindMapWorkspace, extra?: Partial<WorkspaceState>) => {
    const stamped = { ...ws, updatedAt: Date.now() };
    set((state) => ({
      ...extra,
      workspace: stamped,
      savedWorkspaces: [
        stamped,
        ...state.savedWorkspaces.filter((w) => w.id !== stamped.id),
      ],
    }));
    void saveWorkspaceToStorage(stamped);
  };

  const commitMutation = (
    label: string,
    baseWorkspace: MindMapWorkspace,
    nextWorkspace: MindMapWorkspace,
    extra?: Partial<WorkspaceState>
  ) => {
    const entry = createHistoryEntry(label, baseWorkspace);
    const nextPast = pushHistoryEntry(get().historyPast, entry);
    persistCurrent(nextWorkspace, {
      ...extra,
      historyPast: nextPast,
      historyFuture: [],
    });
  };

  const addPendingJob = (
    kind: PendingJobKind,
    label: string,
    nodeId?: string,
    workspaceId?: string
  ): string => {
    const id = makeShortId('job');
    const job: PendingJob = { id, kind, label, nodeId, workspaceId, startedAt: Date.now() };
    set((state) => ({ pendingJobs: [...state.pendingJobs, job] }));
    return id;
  };

  let navigationToken = 0;

  const removePendingJob = (jobId: string) => {
    set((state) => ({ pendingJobs: state.pendingJobs.filter((j) => j.id !== jobId) }));
  };

  return {
    view: 'launchpad',
    workspace: null,
    savedWorkspaces: [],
    byokConfig: { provider: 'openai', explicitlyConfigured: false },
    serverAiReady: false,
    byokModalOpen: false,

    studyMode: 'explore',
    walkthroughIndex: 0,
    activeWalkthroughSteps: null,
    selectedNodeId: null,
    collapsedIds: new Set<string>(),
    revealedClozeIds: new Set<string>(),

    focusPathActive: false,
    preFocusCollapsedIds: null,

    historyPast: [],
    historyFuture: [],
    layoutNonce: 0,

    spotlightOpen: false,
    spotlightQuery: '',
    spotlightFacet: 'all',
    spotlightSourceId: null,

    leftDrawerOpen: true,
    leftTab: 'sources',
    rightDrawerOpen: true,
    rightTab: 'inspector',
    chatMode: 'ask',
    activeSourceJump: null,

    isInitializing: true,
    isWeaving: false,
    isScanningBlindSpots: false,
    isChatLoading: false,
    expandingNodeIds: new Set<string>(),
    loadingLensKey: null,
    evaluatingNodeIds: new Set<string>(),
    pendingJobs: [],

    errorMessage: null,
    toastMessage: null,

    initStore: async () => {
      const byok = loadByokConfig();
      set({ byokConfig: byok });

      const saved = await listSavedWorkspaces();
      set({ savedWorkspaces: saved });

      if (typeof window !== 'undefined' && window.location.hash.startsWith('#mw=')) {
        const shared = decodeWorkspaceHash(window.location.hash);
        const drawers = getDefaultDrawerState();
        if (shared) {
          set({
            ...RESET_EPHEMERAL_STATE,
            workspace: shared,
            view: 'studio',
            selectedNodeId: shared.rootNode.id,
            leftDrawerOpen: drawers.leftDrawerOpen,
            rightDrawerOpen: drawers.rightDrawerOpen,
            toastMessage: `Loaded shared workspace "${shared.title}"`,
          });
          await saveWorkspaceToStorage(shared);
        }
      }

      try {
        const res = await fetch('/api/healthz/ready', {
          headers: buildApiHeaders(byok, false),
        });
        if (res.ok) {
          const data = (await res.json()) as { aiServerConfigured?: boolean };
          set({ serverAiReady: Boolean(data.aiServerConfigured) });
        }
      } catch {
        // Offline ready check fallback
      } finally {
        set({ isInitializing: false });
      }
    },

    setView: (view) => set({ view }),
    setByokModalOpen: (open) => set({ byokModalOpen: open }),
    updateByokConfig: (config) => {
      saveByokConfig(config);
      set({
        byokConfig: config,
        serverAiReady: Boolean(
          config.apiKey || (config.provider === 'ollama' && config.explicitlyConfigured)
        ),
        toastMessage: `AI provider saved (${config.provider})`,
      });
    },
    dismissError: () => set({ errorMessage: null }),
    showToast: (msg) => set({ toastMessage: msg }),

    loadDemoWorkspace: async () => {
      navigationToken += 1;
      const demo = createFlagshipDemoWorkspace();
      const drawers = getDefaultDrawerState();
      set({
        ...RESET_EPHEMERAL_STATE,
        workspace: demo,
        view: 'studio',
        studyMode: 'explore',
        walkthroughIndex: 0,
        selectedNodeId: 'n_qkv',
        collapsedIds: new Set<string>(),
        revealedClozeIds: new Set<string>(),
        leftDrawerOpen: drawers.leftDrawerOpen,
        leftTab: 'sources',
        rightDrawerOpen: drawers.rightDrawerOpen,
        rightTab: 'inspector',
        errorMessage: null,
        toastMessage: 'Loaded Interactive Flagship Demo Workspace',
      });
      await saveWorkspaceToStorage(demo);
      const saved = await listSavedWorkspaces();
      set({ savedWorkspaces: saved });
    },

    openSavedWorkspace: (ws) => {
      navigationToken += 1;
      const drawers = getDefaultDrawerState();
      set({
        ...RESET_EPHEMERAL_STATE,
        workspace: ws,
        view: 'studio',
        studyMode: 'explore',
        walkthroughIndex: 0,
        selectedNodeId: ws.rootNode.id,
        collapsedIds: new Set<string>(),
        revealedClozeIds: new Set<string>(),
        leftDrawerOpen: drawers.leftDrawerOpen,
        rightDrawerOpen: drawers.rightDrawerOpen,
        errorMessage: null,
      });
    },

    deleteSavedWorkspace: async (id) => {
      await deleteWorkspaceFromStorage(id);
      set((state) => ({
        savedWorkspaces: state.savedWorkspaces.filter((w) => w.id !== id),
        toastMessage: 'Workspace removed from local library',
      }));
    },

    importWorkspaceJson: async (rawJson) => {
      try {
        const parsed = MindMapWorkspaceSchema.safeParse(JSON.parse(rawJson));
        if (!parsed.success) {
          set({ errorMessage: 'Invalid .mindweave.json workspace file format.' });
          return false;
        }
        navigationToken += 1;
        await saveWorkspaceToStorage(parsed.data);
        const saved = await listSavedWorkspaces();
        const drawers = getDefaultDrawerState();
        set({
          ...RESET_EPHEMERAL_STATE,
          workspace: parsed.data,
          savedWorkspaces: saved,
          view: 'studio',
          studyMode: 'explore',
          walkthroughIndex: 0,
          selectedNodeId: parsed.data.rootNode.id,
          collapsedIds: new Set<string>(),
          revealedClozeIds: new Set<string>(),
          leftDrawerOpen: drawers.leftDrawerOpen,
          rightDrawerOpen: drawers.rightDrawerOpen,
          errorMessage: null,
          toastMessage: `Imported "${parsed.data.title}"`,
        });
        return true;
      } catch {
        set({ errorMessage: 'Could not parse JSON workspace file.' });
        return false;
      }
    },

    weaveNewWorkspace: async (items) => {
      if (items.length === 0) return;
      const startNavToken = ++navigationToken;
      const jobId = addPendingJob('weave', `Weaving ${items.length} source(s)`);
      set({ isWeaving: true, errorMessage: null });

      try {
        const { byokConfig } = get();
        const formData = new FormData();
        const meta: Array<{ type: SourceType; title?: string; content: string }> = [];

        for (const item of items) {
          if (item.type === 'file' && item.file) {
            formData.append('files', item.file);
          } else {
            meta.push({
              type: item.type === 'file' ? 'text' : item.type,
              title: item.title,
              content: item.content,
            });
          }
        }
        if (meta.length > 0) {
          formData.append('sourcesMeta', JSON.stringify(meta));
        }

        const res = await fetch('/api/weave', {
          method: 'POST',
          headers: buildApiHeaders(byokConfig, false),
          body: formData,
        });

        const json = await res.json();
        if (navigationToken !== startNavToken) return;

        if (!res.ok || !json.ok) {
          set({
            errorMessage: json?.error?.message || 'Failed to weave sources into workspace.',
          });
          return;
        }

        const ws = json.data.workspace as MindMapWorkspace;
        const drawers = getDefaultDrawerState();
        persistCurrent(ws, {
          ...RESET_EPHEMERAL_STATE,
          view: 'studio',
          studyMode: 'explore',
          walkthroughIndex: 0,
          selectedNodeId: ws.rootNode.id,
          collapsedIds: new Set<string>(),
          revealedClozeIds: new Set<string>(),
          leftDrawerOpen: drawers.leftDrawerOpen,
          leftTab: 'sources',
          rightDrawerOpen: drawers.rightDrawerOpen,
          rightTab: 'inspector',
          toastMessage: json.data.usedFallback
            ? 'Woven in offline grounded mode (configure an AI key for deep LLM synthesis)'
            : `Woven "${ws.title}" from ${ws.sources.length} source(s)`,
        });
      } catch {
        if (navigationToken === startNavToken) {
          set({ errorMessage: 'Network error while weaving sources.' });
        }
      } finally {
        removePendingJob(jobId);
        if (navigationToken === startNavToken) {
          set({ isWeaving: false });
        }
      }
    },

    updateWorkspaceTitle: (title) => {
      const { workspace } = get();
      if (!workspace || !title.trim()) return;
      persistCurrent({ ...workspace, title: title.trim() });
    },

    setLayoutMode: (mode) => {
      const { workspace } = get();
      if (!workspace || workspace.layoutMode === mode) return;
      persistCurrent({ ...workspace, layoutMode: mode });
    },

    setGroundingMode: (mode) => {
      const { workspace } = get();
      if (!workspace) return;
      persistCurrent({ ...workspace, groundingMode: mode });
    },

    toggleGroundingMode: () => {
      const { workspace } = get();
      if (!workspace) return;
      const current = resolveDefaultGroundingMode(workspace);
      const next: GroundingMode = current === 'strict_source' ? 'open_explore' : 'strict_source';
      persistCurrent(
        { ...workspace, groundingMode: next },
        {
          toastMessage:
            next === 'strict_source'
              ? 'Strict Source-Only ON — answers stay inside your sources'
              : 'Open Explore ON — AI may draw beyond your loaded sources',
        }
      );
    },

    setStudyMode: (mode) => {
      const { workspace } = get();
      const firstWalkId = workspace?.walkthrough[0]?.nodeId || workspace?.rootNode.id || null;
      set({
        studyMode: mode,
        walkthroughIndex: 0,
        activeWalkthroughSteps: null,
        revealedClozeIds: new Set<string>(),
        ...(mode === 'walkthrough' && firstWalkId ? { selectedNodeId: firstWalkId } : {}),
      });
    },

    setWalkthroughIndex: (index) => {
      const { workspace, activeWalkthroughSteps } = get();
      if (!workspace) return;
      const steps = activeWalkthroughSteps ?? workspace.walkthrough;
      if (steps.length === 0) return;
      const bounded = Math.max(0, Math.min(index, steps.length - 1));
      const targetId = steps[bounded]?.nodeId || null;
      set({ walkthroughIndex: bounded, selectedNodeId: targetId });
    },

    undo: () => {
      const { workspace, historyPast, historyFuture, selectedNodeId, activeWalkthroughSteps, walkthroughIndex, studyMode } = get();
      if (!workspace || historyPast.length === 0) return false;

      const entry = historyPast[historyPast.length - 1];
      const nextPast = historyPast.slice(0, -1);
      const currentSnapshot = createHistoryEntry(entry.label, workspace);
      const nextFuture = pushHistoryEntry(historyFuture, currentSnapshot);
      const restoredBase = applyHistoryEntry(workspace, entry);
      const restored: MindMapWorkspace =
        workspace.title === workspace.rootNode.topic
          ? { ...restoredBase, title: restoredBase.rootNode.topic }
          : restoredBase;
      const validIds = collectAllNodeIds(restored.rootNode);
      const nextSelected =
        selectedNodeId && validIds.has(selectedNodeId) ? selectedNodeId : restored.rootNode.id;
      const nextWalkSteps = pruneActiveWalkthroughSteps(activeWalkthroughSteps, validIds);
      const nextStudyMode = activeWalkthroughSteps && !nextWalkSteps && studyMode === 'walkthrough' ? 'explore' : studyMode;
      const nextWalkIdx = nextWalkSteps ? Math.min(walkthroughIndex, nextWalkSteps.length - 1) : 0;

      persistCurrent(restored, {
        historyPast: nextPast,
        historyFuture: nextFuture,
        selectedNodeId: nextSelected,
        activeWalkthroughSteps: nextWalkSteps,
        studyMode: nextStudyMode,
        walkthroughIndex: nextWalkIdx,
        toastMessage: `Undid: ${entry.label}`,
      });
      return true;
    },

    redo: () => {
      const { workspace, historyPast, historyFuture, selectedNodeId, activeWalkthroughSteps, walkthroughIndex, studyMode } = get();
      if (!workspace || historyFuture.length === 0) return false;

      const entry = historyFuture[historyFuture.length - 1];
      const nextFuture = historyFuture.slice(0, -1);
      const currentSnapshot = createHistoryEntry(entry.label, workspace);
      const nextPast = pushHistoryEntry(historyPast, currentSnapshot);
      const restoredBase = applyHistoryEntry(workspace, entry);
      const restored: MindMapWorkspace =
        workspace.title === workspace.rootNode.topic
          ? { ...restoredBase, title: restoredBase.rootNode.topic }
          : restoredBase;
      const validIds = collectAllNodeIds(restored.rootNode);
      const nextSelected =
        selectedNodeId && validIds.has(selectedNodeId) ? selectedNodeId : restored.rootNode.id;
      const nextWalkSteps = pruneActiveWalkthroughSteps(activeWalkthroughSteps, validIds);
      const nextStudyMode = activeWalkthroughSteps && !nextWalkSteps && studyMode === 'walkthrough' ? 'explore' : studyMode;
      const nextWalkIdx = nextWalkSteps ? Math.min(walkthroughIndex, nextWalkSteps.length - 1) : 0;

      persistCurrent(restored, {
        historyPast: nextPast,
        historyFuture: nextFuture,
        selectedNodeId: nextSelected,
        activeWalkthroughSteps: nextWalkSteps,
        studyMode: nextStudyMode,
        walkthroughIndex: nextWalkIdx,
        toastMessage: `Redid: ${entry.label}`,
      });
      return true;
    },

    commitNodeDrag: (nodeId, position) => {
      const { workspace } = get();
      if (!workspace || !Number.isFinite(position.x) || !Number.isFinite(position.y)) return;
      if (!findNodeInTree(workspace.rootNode, nodeId)) return;

      const mode = workspace.layoutMode;
      const existingModeMap = workspace.nodePositions?.[mode] || {};
      const prev = existingModeMap[nodeId];
      if (prev && Math.hypot(position.x - prev.x, position.y - prev.y) <= 0.5) {
        return;
      }

      const nextPositions: LayoutNodePositions = {
        ...workspace.nodePositions,
        [mode]: {
          ...existingModeMap,
          [nodeId]: { x: position.x, y: position.y },
        },
      };

      commitMutation('Move node', workspace, { ...workspace, nodePositions: nextPositions });
    },

    cacheLayoutPositions: (layoutMode, positions) => {
      const { workspace } = get();
      if (!workspace) return;

      const clean = filterFinitePositionMap(positions);
      const existing = workspace.nodePositions?.[layoutMode];
      if (areModePositionsEqual(existing, clean, 0.01)) return;

      const nextPositions: LayoutNodePositions = {
        ...workspace.nodePositions,
        [layoutMode]: clean,
      };
      // Preserve workspace.updatedAt so background layout caching never wipes unsaved Live Sync drafts.
      const nextWorkspace: MindMapWorkspace = { ...workspace, nodePositions: nextPositions };
      set((state) => ({
        workspace: nextWorkspace,
        savedWorkspaces: [
          nextWorkspace,
          ...state.savedWorkspaces.filter((w) => w.id !== nextWorkspace.id),
        ],
      }));
      void saveWorkspaceToStorage(nextWorkspace, { preserveUpdatedAt: true });
    },

    tidyLayout: () => {
      const { workspace, layoutNonce } = get();
      if (!workspace) return;

      const mode = workspace.layoutMode;
      let nextPositions: LayoutNodePositions | undefined;
      if (workspace.nodePositions) {
        const copy: LayoutNodePositions = { ...workspace.nodePositions };
        delete copy[mode];
        nextPositions = Object.keys(copy).length > 0 ? copy : undefined;
      }

      commitMutation(
        'Tidy layout',
        workspace,
        { ...workspace, nodePositions: nextPositions },
        { layoutNonce: layoutNonce + 1, toastMessage: 'Layout tidied' }
      );
    },

    acceptProposalBatch: (batchId) => {
      const { workspace } = get();
      if (!workspace) return;
      const res = acceptProposalBatchInGraph(workspace.rootNode, workspace.crossLinks, batchId);
      if (!res.changed) return;

      commitMutation(
        'Accept proposed branch',
        workspace,
        { ...workspace, rootNode: res.rootNode, crossLinks: res.crossLinks },
        { toastMessage: 'Accepted proposed branch' }
      );
    },

    acceptProposalNode: (nodeId) => {
      const { workspace } = get();
      if (!workspace) return;
      const res = acceptProposalNodeInGraph(workspace.rootNode, nodeId);
      if (!res.changed) return;

      commitMutation(
        'Accept proposed node',
        workspace,
        { ...workspace, rootNode: res.rootNode },
        { toastMessage: 'Accepted proposed node' }
      );
    },

    discardProposalBatch: (batchId) => {
      const { workspace, selectedNodeId, activeWalkthroughSteps, walkthroughIndex, studyMode } = get();
      if (!workspace) return;
      const res = discardProposalBatchInGraph(
        workspace.rootNode,
        workspace.crossLinks,
        workspace.nodePositions,
        batchId
      );
      if (!res.changed) return;

      const validIds = collectAllNodeIds(res.rootNode);
      const nextSelected =
        selectedNodeId && res.removedIds.has(selectedNodeId)
          ? workspace.rootNode.id
          : selectedNodeId;
      const nextWalkSteps = pruneActiveWalkthroughSteps(activeWalkthroughSteps, validIds);
      const nextStudyMode = activeWalkthroughSteps && !nextWalkSteps && studyMode === 'walkthrough' ? 'explore' : studyMode;
      const nextWalkIdx = nextWalkSteps ? Math.min(walkthroughIndex, nextWalkSteps.length - 1) : 0;

      commitMutation(
        'Discard proposed branch',
        workspace,
        {
          ...workspace,
          rootNode: res.rootNode,
          crossLinks: res.crossLinks,
          nodePositions: res.nodePositions,
        },
        {
          selectedNodeId: nextSelected,
          activeWalkthroughSteps: nextWalkSteps,
          studyMode: nextStudyMode,
          walkthroughIndex: nextWalkIdx,
          toastMessage: 'Discarded proposed branch',
        }
      );
    },

    discardProposalNode: (nodeId) => {
      const { workspace, selectedNodeId, activeWalkthroughSteps, walkthroughIndex, studyMode } = get();
      if (!workspace) return;
      const res = discardProposalNodeInGraph(
        workspace.rootNode,
        workspace.crossLinks,
        workspace.nodePositions,
        nodeId
      );
      if (!res.changed) return;

      const validIds = collectAllNodeIds(res.rootNode);
      const nextSelected =
        selectedNodeId && res.removedIds.has(selectedNodeId)
          ? workspace.rootNode.id
          : selectedNodeId;
      const nextWalkSteps = pruneActiveWalkthroughSteps(activeWalkthroughSteps, validIds);
      const nextStudyMode = activeWalkthroughSteps && !nextWalkSteps && studyMode === 'walkthrough' ? 'explore' : studyMode;
      const nextWalkIdx = nextWalkSteps ? Math.min(walkthroughIndex, nextWalkSteps.length - 1) : 0;

      commitMutation(
        'Discard proposed node',
        workspace,
        {
          ...workspace,
          rootNode: res.rootNode,
          crossLinks: res.crossLinks,
          nodePositions: res.nodePositions,
        },
        {
          selectedNodeId: nextSelected,
          activeWalkthroughSteps: nextWalkSteps,
          studyMode: nextStudyMode,
          walkthroughIndex: nextWalkIdx,
          toastMessage: 'Discarded proposed node',
        }
      );
    },

    setSpotlightOpen: (open) => set({ spotlightOpen: open }),
    setSpotlightQuery: (query) => set({ spotlightQuery: query }),
    setSpotlightFacet: (facet, sourceId = null) =>
      set({
        spotlightFacet: facet,
        spotlightSourceId: facet === 'source' ? sourceId : null,
      }),
    clearSpotlight: () =>
      set({
        spotlightOpen: false,
        spotlightQuery: '',
        spotlightFacet: 'all',
        spotlightSourceId: null,
      }),

    setLeftDrawer: (open, tab) =>
      set((s) => ({
        leftDrawerOpen: open,
        leftTab: tab || s.leftTab,
        ...(open && isCompactViewport() ? { rightDrawerOpen: false } : {}),
      })),
    setRightDrawer: (open, tab) =>
      set((s) => ({
        rightDrawerOpen: open,
        rightTab: tab || s.rightTab,
        ...(open && isCompactViewport() ? { leftDrawerOpen: false } : {}),
      })),
    setChatMode: (mode) => set({ chatMode: mode }),

    selectNode: (nodeId) => {
      const { workspace, focusPathActive } = get();
      if (!workspace) {
        set({ selectedNodeId: nodeId });
        return;
      }

      const validIds = collectAllNodeIds(workspace.rootNode);
      const nextTrail = appendNodeToTrail(workspace.trail, nodeId, validIds);
      const trailChanged =
        nextTrail.length !== (workspace.trail?.length || 0) ||
        nextTrail.some((id, idx) => id !== workspace.trail?.[idx]);

      const nextCollapsed =
        focusPathActive && nodeId && validIds.has(nodeId)
          ? computeFocusPathCollapsedIds(workspace.rootNode, nodeId)
          : undefined;

      if (trailChanged) {
        // Preserve workspace.updatedAt so Live Sync editor drafts are not reset on node selection
        const nextWs = { ...workspace, trail: nextTrail };
        set({
          workspace: nextWs,
          selectedNodeId: nodeId,
          ...(nextCollapsed ? { collapsedIds: nextCollapsed } : {}),
        });
        void saveWorkspaceToStorage(nextWs);
      } else {
        set({
          selectedNodeId: nodeId,
          ...(nextCollapsed ? { collapsedIds: nextCollapsed } : {}),
        });
      }
    },

    toggleCollapseNode: (nodeId) =>
      set((state) => {
        const next = new Set(state.collapsedIds);
        if (next.has(nodeId)) next.delete(nodeId);
        else next.add(nodeId);
        return { collapsedIds: next };
      }),

    toggleExploreLater: (nodeId) => {
      const { workspace } = get();
      if (!workspace) return;
      const found = findNodeInTree(workspace.rootNode, nodeId);
      if (!found) return;
      const nextFlag = !found.node.exploreLater;
      const nextRoot = updateNodeInTree(workspace.rootNode, nodeId, (n) => ({
        ...n,
        exploreLater: nextFlag ? true : undefined,
      }));
      persistCurrent(
        { ...workspace, rootNode: nextRoot },
        {
          toastMessage: nextFlag
            ? `Saved "${found.node.topic}" to Explore Later`
            : `Removed "${found.node.topic}" from Explore Later`,
        }
      );
    },

    toggleFocusPath: () => {
      const { workspace, focusPathActive, preFocusCollapsedIds, collapsedIds, selectedNodeId } =
        get();
      if (!workspace) return;

      if (!focusPathActive) {
        const snapshot = new Set(collapsedIds);
        const focusTarget = selectedNodeId || workspace.rootNode.id;
        const focusedCollapsed = computeFocusPathCollapsedIds(workspace.rootNode, focusTarget);
        set({
          focusPathActive: true,
          preFocusCollapsedIds: snapshot,
          collapsedIds: focusedCollapsed,
          toastMessage: 'Focus Path ON — off-path branches folded',
        });
      } else {
        set({
          focusPathActive: false,
          collapsedIds: new Set(preFocusCollapsedIds || []),
          preFocusCollapsedIds: null,
          toastMessage: 'Focus Path OFF — previous collapse state restored',
        });
      }
    },

    replayTrail: () => {
      const { workspace } = get();
      if (!workspace) return false;
      const steps = buildTrailWalkthrough(workspace);
      if (steps.length < 2) {
        set({ toastMessage: 'Visit at least 2 nodes to replay your trail' });
        return false;
      }

      set({
        activeWalkthroughSteps: steps,
        studyMode: 'walkthrough',
        walkthroughIndex: 0,
        selectedNodeId: steps[0].nodeId,
        toastMessage: `Replaying ${steps.length}-step exploration trail`,
      });
      return true;
    },

    revealClozeNode: (nodeId) =>
      set((state) => {
        const next = new Set(state.revealedClozeIds);
        next.add(nodeId);
        return { revealedClozeIds: next };
      }),

    resetAllCloze: () => set({ revealedClozeIds: new Set<string>() }),

    jumpToSourceAnchor: (anchor) =>
      set({
        leftDrawerOpen: true,
        leftTab: 'sources',
        ...(isCompactViewport() ? { rightDrawerOpen: false } : {}),
        activeSourceJump: {
          sourceId: anchor.sourceId,
          segmentId: anchor.segmentId,
          pageNumber: anchor.pageNumber,
          timestampSec: anchor.timestampSec,
          nonce: Date.now(),
        },
      }),

    addManualChildNode: (parentId, topic = 'New Concept', summary = '') => {
      const { workspace, collapsedIds } = get();
      if (!workspace) return null;
      const parentMatch = findNodeInTree(workspace.rootNode, parentId);
      if (!parentMatch || parentMatch.node.level >= MAX_NODE_LEVEL) return null;

      const newId = makeShortId('node');
      const newNode: MindMapNode = {
        id: newId,
        parentId,
        topic: topic.trim() || 'New Concept',
        summary: summary.trim(),
        level: parentMatch.node.level + 1,
        children: [],
        anchors: [],
        lenses: [],
        mastery: 'untested',
        proposalStatus: 'accepted',
      };

      const { rootNode: nextRoot, inserted } = insertChildNode(workspace.rootNode, parentId, newNode);
      if (!inserted) return null;

      const nextCollapsed = new Set(collapsedIds);
      nextCollapsed.delete(parentId);

      commitMutation(
        'Add child node',
        workspace,
        { ...workspace, rootNode: nextRoot },
        { selectedNodeId: newId, collapsedIds: nextCollapsed }
      );
      return newId;
    },

    addManualSiblingNode: (targetNodeId, topic = 'New Sibling', summary = '') => {
      const { workspace } = get();
      if (!workspace || targetNodeId === workspace.rootNode.id) return null;

      const targetMatch = findNodeInTree(workspace.rootNode, targetNodeId);
      if (!targetMatch || !targetMatch.node.parentId) return null;

      const newId = makeShortId('node');
      const newNode: MindMapNode = {
        id: newId,
        parentId: targetMatch.node.parentId,
        topic: topic.trim() || 'New Sibling',
        summary: summary.trim(),
        level: targetMatch.node.level,
        children: [],
        anchors: [],
        lenses: [],
        mastery: 'untested',
        proposalStatus: 'accepted',
      };

      const { rootNode: nextRoot, inserted } = insertSiblingNode(
        workspace.rootNode,
        targetNodeId,
        newNode
      );
      if (!inserted) return null;

      commitMutation(
        'Add sibling node',
        workspace,
        { ...workspace, rootNode: nextRoot },
        { selectedNodeId: newId }
      );
      return newId;
    },

    updateNodeDetails: (nodeId, topic, summary, detailedNotes) => {
      const { workspace } = get();
      if (!workspace || !findNodeInTree(workspace.rootNode, nodeId)) return;
      const nextRoot = updateNodeInTree(workspace.rootNode, nodeId, (n) => ({
        ...n,
        topic: topic.trim() || n.topic,
        summary: summary.trim(),
        detailedNotes,
      }));
      commitMutation('Edit node', workspace, { ...workspace, rootNode: nextRoot });
    },

    deleteNodeById: (nodeId) => {
      const { workspace, selectedNodeId, activeWalkthroughSteps, walkthroughIndex, studyMode } = get();
      if (!workspace || nodeId === workspace.rootNode.id) return;
      if (!findNodeInTree(workspace.rootNode, nodeId)) return;
      const nextRoot = removeNodeFromTree(workspace.rootNode, nodeId);
      const validIds = collectAllNodeIds(nextRoot);
      const nextCross = workspace.crossLinks.filter(
        (xl) => validIds.has(xl.sourceNodeId) && validIds.has(xl.targetNodeId)
      );
      const nextPositions = pruneStalePositions(workspace.nodePositions, validIds);
      const nextSelected =
        selectedNodeId && validIds.has(selectedNodeId) ? selectedNodeId : null;
      const nextWalkSteps = pruneActiveWalkthroughSteps(activeWalkthroughSteps, validIds);
      const nextStudyMode = activeWalkthroughSteps && !nextWalkSteps && studyMode === 'walkthrough' ? 'explore' : studyMode;
      const nextWalkIdx = nextWalkSteps ? Math.min(walkthroughIndex, nextWalkSteps.length - 1) : 0;

      commitMutation(
        'Delete node',
        workspace,
        {
          ...workspace,
          rootNode: nextRoot,
          crossLinks: nextCross,
          nodePositions: nextPositions,
        },
        {
          selectedNodeId: nextSelected,
          activeWalkthroughSteps: nextWalkSteps,
          studyMode: nextStudyMode,
          walkthroughIndex: nextWalkIdx,
        }
      );
    },

    addCrossLink: (sourceNodeId, targetNodeId, relation, label, rationale) => {
      const { workspace } = get();
      if (!workspace || sourceNodeId === targetNodeId) return;
      const newLink: CrossLink = {
        id: makeShortId('xl'),
        sourceNodeId,
        targetNodeId,
        relation,
        label: label.trim() || relation,
        rationale: rationale.trim() || 'User-defined conceptual link',
        isAiSuggested: false,
      };
      commitMutation(
        'Add cross-link',
        workspace,
        { ...workspace, crossLinks: [...workspace.crossLinks, newLink] },
        { toastMessage: 'Cross-link added between branches' }
      );
    },

    removeCrossLink: (id) => {
      const { workspace } = get();
      if (!workspace || !workspace.crossLinks.some((xl) => xl.id === id)) return;
      commitMutation('Remove cross-link', workspace, {
        ...workspace,
        crossLinks: workspace.crossLinks.filter((xl) => xl.id !== id),
      });
    },

    expandNodeById: async (nodeId, options) => {
      const { workspace, byokConfig, expandingNodeIds } = get();
      if (!workspace || expandingNodeIds.has(nodeId)) return;

      const found = findNodeInTree(workspace.rootNode, nodeId);
      if (!found) return;
      if (found.node.level >= MAX_NODE_LEVEL) {
        set({ toastMessage: 'Maximum branch depth reached.' });
        return;
      }

      const originWorkspaceId = workspace.id;
      const question = options?.question?.trim() || undefined;
      const strictSourceOnly = resolveDefaultGroundingMode(workspace) === 'strict_source';
      const jobId = addPendingJob(
        question ? 'branch_question' : 'expand',
        question ? `Branching "${found.node.topic}"` : `Expanding "${found.node.topic}"`,
        nodeId,
        originWorkspaceId
      );

      const nextExpanding = new Set(expandingNodeIds);
      nextExpanding.add(nodeId);
      set({ expandingNodeIds: nextExpanding });

      try {
        const allSegments = workspace.sources.flatMap((s) => s.segments);
        const expandQuery = `${question || ''} ${found.node.topic} ${found.node.summary} ${found.ancestorTopics.join(' ')}`;
        const res = await fetch('/api/expand', {
          method: 'POST',
          headers: buildApiHeaders(byokConfig),
          body: JSON.stringify({
            workspaceTitle: workspace.title,
            node: { id: found.node.id, topic: found.node.topic, summary: found.node.summary },
            siblingTopics: found.siblingTopics,
            ancestorTopics: found.ancestorTopics,
            sourceSegments: rankRelevantSegments(expandQuery, allSegments, 30),
            ...(question ? { question } : {}),
            strictSourceOnly,
          }),
        });
        const json = await res.json();
        const latestWs = get().workspace;
        if (!latestWs || latestWs.id !== originWorkspaceId) return;

        if (!res.ok || !json.ok) {
          set({ errorMessage: json?.error?.message || 'Node expansion failed.' });
          return;
        }

        if (json.data.insufficientSource === true) {
          set({
            toastMessage:
              json.data.notice || 'Not answered in your sources. Try Open Explore or add a source.',
          });
          return;
        }

        const latestFound = findNodeInTree(latestWs.rootNode, nodeId);
        if (!latestFound) return;

        const batchId = makeShortId('prop');
        const rawChildren = Array.isArray(json.data.children)
          ? (json.data.children as MindMapNode[])
          : [];
        if (rawChildren.length === 0) return;

        const taggedChildren = tagNodesAsProposed(
          rawChildren,
          batchId,
          latestFound.node.level + 1
        ).map((c) => ({ ...c, parentId: nodeId }));

        const nextRoot = updateNodeInTree(latestWs.rootNode, nodeId, (n) => ({
          ...n,
          children: [...n.children, ...taggedChildren],
        }));

        const validIds = collectAllNodeIds(nextRoot);
        const rawLinks = Array.isArray(json.data.newCrossLinks)
          ? (json.data.newCrossLinks as CrossLink[])
          : [];
        const taggedLinks = tagCrossLinksAsProposed(
          rawLinks.filter(
            (xl) => validIds.has(xl.sourceNodeId) && validIds.has(xl.targetNodeId)
          ),
          batchId
        );

        const nextCollapsed = new Set(get().collapsedIds);
        nextCollapsed.delete(nodeId);

        commitMutation(
          question ? 'Branch by question' : 'Expand node',
          latestWs,
          {
            ...latestWs,
            rootNode: nextRoot,
            crossLinks: [...latestWs.crossLinks, ...taggedLinks],
          },
          {
            collapsedIds: nextCollapsed,
            toastMessage: `Proposed ${taggedChildren.length} new branch node(s) — review to accept or discard`,
          }
        );
      } catch {
        const latestWs = get().workspace;
        if (latestWs && latestWs.id === originWorkspaceId) {
          set({ errorMessage: 'Network error expanding node.' });
        }
      } finally {
        removePendingJob(jobId);
        if (get().workspace?.id === originWorkspaceId) {
          set((s) => {
            const copy = new Set(s.expandingNodeIds);
            copy.delete(nodeId);
            return { expandingNodeIds: copy };
          });
        }
      }
    },

    applyNodeLens: async (nodeId, lensType) => {
      const { workspace, byokConfig, loadingLensKey } = get();
      if (!workspace) return;
      const lensKey = `${nodeId}:${lensType}`;
      if (loadingLensKey === lensKey) return;
      const found = findNodeInTree(workspace.rootNode, nodeId);
      if (!found) return;

      const originWorkspaceId = workspace.id;
      const jobId = addPendingJob('lens', `Applying ${lensType} lens`, nodeId, originWorkspaceId);
      set({ loadingLensKey: lensKey });

      try {
        const allSegments = workspace.sources.flatMap((s) => s.segments);
        const lensQuery = `${found.node.topic} ${found.node.summary} ${lensType}`;
        const res = await fetch('/api/lens', {
          method: 'POST',
          headers: buildApiHeaders(byokConfig),
          body: JSON.stringify({
            workspaceTitle: workspace.title,
            node: { id: found.node.id, topic: found.node.topic, summary: found.node.summary },
            lensType,
            sourceSegments: rankRelevantSegments(lensQuery, allSegments, 20),
          }),
        });
        const json = await res.json();
        const latestWs = get().workspace;
        if (!latestWs || latestWs.id !== originWorkspaceId) return;

        if (!res.ok || !json.ok) {
          set({ errorMessage: json?.error?.message || 'Failed to apply lens.' });
          return;
        }

        if (!findNodeInTree(latestWs.rootNode, nodeId)) return;

        const lensCard = json.data.lensCard as NodeLensCard;
        const nextRoot = updateNodeInTree(latestWs.rootNode, nodeId, (n) => ({
          ...n,
          lenses: [lensCard, ...n.lenses.filter((l) => l.type !== lensType)],
        }));
        commitMutation('Apply node lens', latestWs, { ...latestWs, rootNode: nextRoot }, {
          rightDrawerOpen: true,
          rightTab: 'inspector',
          selectedNodeId: nodeId,
        });
      } catch {
        const latestWs = get().workspace;
        if (latestWs && latestWs.id === originWorkspaceId) {
          set({ errorMessage: 'Network error applying node lens.' });
        }
      } finally {
        removePendingJob(jobId);
        if (get().workspace?.id === originWorkspaceId && get().loadingLensKey === lensKey) {
          set({ loadingLensKey: null });
        }
      }
    },

    detectBlindSpots: async () => {
      const { workspace, byokConfig, isScanningBlindSpots } = get();
      if (!workspace || isScanningBlindSpots) return;
      const originWorkspaceId = workspace.id;
      const jobId = addPendingJob(
        'blindspots',
        'Scanning structural blind spots',
        undefined,
        originWorkspaceId
      );
      set({ isScanningBlindSpots: true });

      try {
        const outline = flattenNodesOutline(workspace.rootNode).map((n) => ({
          id: n.id,
          parentId: n.parentId,
          topic: n.topic,
          summary: n.summary,
        }));
        const sourceSummary = workspace.sources
          .map(
            (s) =>
              `${s.title}: ${sampleStratifiedSegments(s.segments, 6)
                .map((seg) => seg.text.slice(0, 280))
                .join(' ')}`
          )
          .join('\n')
          .slice(0, 6000);

        const res = await fetch('/api/blindspots', {
          method: 'POST',
          headers: buildApiHeaders(byokConfig),
          body: JSON.stringify({
            workspaceTitle: workspace.title,
            nodesOutline: outline,
            existingCrossLinks: workspace.crossLinks,
            sourceSummary,
          }),
        });
        const json = await res.json();
        const latestWs = get().workspace;
        if (!latestWs || latestWs.id !== originWorkspaceId) return;

        if (!res.ok || !json.ok) {
          set({ errorMessage: json?.error?.message || 'Failed to scan blind spots.' });
          return;
        }

        const newInsights = json.data.blindSpots as BlindSpotInsight[];
        const rawLinks = json.data.suggestedCrossLinks as CrossLink[];
        const validIds = collectAllNodeIds(latestWs.rootNode);
        const batchId = makeShortId('bslink');
        const taggedLinks = tagCrossLinksAsProposed(
          rawLinks.filter(
            (xl) => validIds.has(xl.sourceNodeId) && validIds.has(xl.targetNodeId)
          ),
          batchId
        );

        commitMutation(
          'Scan blind spots',
          latestWs,
          {
            ...latestWs,
            blindSpots: newInsights,
            crossLinks: [...latestWs.crossLinks, ...taggedLinks],
          },
          {
            rightDrawerOpen: true,
            rightTab: 'blindspots',
            toastMessage: `Surfaced ${newInsights.length} structural blind spot(s)`,
          }
        );
      } catch {
        const latestWs = get().workspace;
        if (latestWs && latestWs.id === originWorkspaceId) {
          set({ errorMessage: 'Network error scanning blind spots.' });
        }
      } finally {
        removePendingJob(jobId);
        if (get().workspace?.id === originWorkspaceId) {
          set({ isScanningBlindSpots: false });
        }
      }
    },

    weaveBlindSpot: (blindSpotId) => {
      const { workspace } = get();
      if (!workspace) return;
      const target = workspace.blindSpots.find((b) => b.id === blindSpotId);
      if (!target || target.resolved) return;

      const parentMatch = findNodeInTree(workspace.rootNode, target.suggestedParentNodeId);
      const parentId = parentMatch ? parentMatch.node.id : workspace.rootNode.id;
      const parentLevel = parentMatch ? parentMatch.node.level : 0;
      if (parentLevel >= MAX_NODE_LEVEL) {
        set({ toastMessage: 'Maximum branch depth reached.' });
        return;
      }
      const batchId = makeShortId('bs');

      const newNode: MindMapNode = {
        id: makeShortId('bs_node'),
        parentId,
        topic: target.suggestedTopic,
        summary: target.suggestedSummary,
        level: Math.min(MAX_NODE_LEVEL, parentLevel + 1),
        children: [],
        anchors: [],
        lenses: [],
        mastery: 'untested',
        proposalStatus: 'proposed',
        proposalBatchId: batchId,
      };

      const nextRoot = updateNodeInTree(workspace.rootNode, parentId, (n) => ({
        ...n,
        children: [...n.children, newNode],
      }));
      const nextBlindSpots = workspace.blindSpots.map((b) =>
        b.id === blindSpotId ? { ...b, resolved: true } : b
      );
      commitMutation(
        'Weave blind spot',
        workspace,
        { ...workspace, rootNode: nextRoot, blindSpots: nextBlindSpots },
        {
          selectedNodeId: newNode.id,
          toastMessage: `Proposed "${newNode.topic}" from blind spot — review to accept`,
        }
      );
    },

    evaluateStudyAttempt: async (nodeId, mode, userAnswer) => {
      const { workspace, byokConfig, evaluatingNodeIds } = get();
      if (!workspace || !userAnswer.trim() || evaluatingNodeIds.has(nodeId)) return;
      const found = findNodeInTree(workspace.rootNode, nodeId);
      if (!found) return;

      const originWorkspaceId = workspace.id;
      const jobId = addPendingJob('evaluate', `Evaluating ${mode} recall`, nodeId, originWorkspaceId);

      const nextEval = new Set(evaluatingNodeIds);
      nextEval.add(nodeId);
      set({ evaluatingNodeIds: nextEval });

      if (mode === 'feynman') {
        const userMsg: ChatMessage = {
          id: makeShortId('msg'),
          role: 'user',
          mode: 'feynman',
          content: userAnswer.trim(),
          nodeId,
          nodeTopic: found.node.topic,
          timestamp: Date.now(),
        };
        persistCurrent({
          ...workspace,
          chatMessages: [...workspace.chatMessages, userMsg],
        });
      }

      try {
        const allSegments = workspace.sources.flatMap((s) => s.segments);
        const studyQuery = `${found.node.topic} ${found.node.summary} ${userAnswer}`;
        const res = await fetch('/api/study/evaluate', {
          method: 'POST',
          headers: buildApiHeaders(byokConfig),
          body: JSON.stringify({
            mode,
            node: {
              id: found.node.id,
              topic: found.node.topic,
              summary: found.node.summary,
              childrenTopics: found.node.children.map((c) => c.topic),
            },
            userAnswer: userAnswer.trim(),
            sourceSegments: rankRelevantSegments(studyQuery, allSegments, 20),
          }),
        });
        const json = await res.json();
        const latestWs = get().workspace;
        if (!latestWs || latestWs.id !== originWorkspaceId) return;

        if (!res.ok || !json.ok) {
          set({ errorMessage: json?.error?.message || 'Evaluation failed.' });
          return;
        }

        if (!findNodeInTree(latestWs.rootNode, nodeId)) return;

        const { score, mastery, feedback, missedConcepts } = json.data as {
          score: number;
          mastery: NodeMasteryState;
          feedback: string;
          missedConcepts: string[];
        };

        const nextRoot = updateNodeInTree(latestWs.rootNode, nodeId, (n) => ({
          ...n,
          mastery,
          masteryScore: score,
          masteryFeedback: feedback,
        }));

        const nextRevealed = new Set(get().revealedClozeIds);
        if (mode === 'cloze') nextRevealed.add(nodeId);

        const extraMsgs: ChatMessage[] =
          mode === 'feynman'
            ? [
                {
                  id: makeShortId('msg_feynman'),
                  role: 'assistant',
                  mode: 'feynman',
                  content: feedback,
                  nodeId,
                  nodeTopic: found.node.topic,
                  feynmanEvaluation: { score, mastery, missedConcepts },
                  timestamp: Date.now(),
                },
              ]
            : [];

        persistCurrent(
          {
            ...latestWs,
            rootNode: nextRoot,
            chatMessages: [...latestWs.chatMessages, ...extraMsgs],
          },
          { revealedClozeIds: nextRevealed }
        );
      } catch {
        const latestWs = get().workspace;
        if (latestWs && latestWs.id === originWorkspaceId) {
          set({ errorMessage: 'Network error grading study response.' });
        }
      } finally {
        removePendingJob(jobId);
        if (get().workspace?.id === originWorkspaceId) {
          set((s) => {
            const copy = new Set(s.evaluatingNodeIds);
            copy.delete(nodeId);
            return { evaluatingNodeIds: copy };
          });
        }
      }
    },

    sendChatMessage: async (message) => {
      const { workspace, byokConfig, selectedNodeId, isChatLoading } = get();
      if (!workspace || !message.trim() || isChatLoading) return;

      const originWorkspaceId = workspace.id;
      const strictSourceOnly = resolveDefaultGroundingMode(workspace) === 'strict_source';
      const found = selectedNodeId ? findNodeInTree(workspace.rootNode, selectedNodeId) : null;
      const jobId = addPendingJob('chat', 'Answering question', found?.node.id, originWorkspaceId);

      const userMsg: ChatMessage = {
        id: makeShortId('msg'),
        role: 'user',
        mode: 'ask',
        content: message.trim(),
        nodeId: found?.node.id,
        nodeTopic: found?.node.topic,
        timestamp: Date.now(),
      };

      const history = workspace.chatMessages
        .slice(-10)
        .map((m) => ({ role: m.role, content: m.content }));

      persistCurrent(
        {
          ...workspace,
          chatMessages: [...workspace.chatMessages, userMsg],
        },
        { isChatLoading: true }
      );

      try {
        const outline = flattenNodesOutline(workspace.rootNode).map((n) => ({
          id: n.id,
          topic: n.topic,
          summary: n.summary,
        }));
        const allSegments = workspace.sources.flatMap((s) => s.segments);
        const chatQuery = `${found?.node.topic || ''} ${found?.node.summary || ''} ${message}`;

        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: buildApiHeaders(byokConfig),
          body: JSON.stringify({
            message: message.trim(),
            history,
            workspaceTitle: workspace.title,
            nodesOutline: outline,
            selectedNode: found
              ? {
                  id: found.node.id,
                  topic: found.node.topic,
                  summary: found.node.summary,
                  childrenTopics: found.node.children.map((c) => c.topic),
                }
              : undefined,
            sourceSegments: rankRelevantSegments(chatQuery, allSegments, 30),
            strictSourceOnly,
          }),
        });

        const json = await res.json();
        const latestWs = get().workspace;
        if (!latestWs || latestWs.id !== originWorkspaceId) return;

        if (!res.ok || !json.ok) {
          persistCurrent({
            ...latestWs,
            chatMessages: [
              ...latestWs.chatMessages,
              {
                id: makeShortId('msg_err'),
                role: 'assistant',
                mode: 'ask',
                content: `Unable to answer: ${json?.error?.message || 'Request failed'}`,
                timestamp: Date.now(),
              },
            ],
          });
          return;
        }

        const aiMsg: ChatMessage = {
          id: makeShortId('msg_ai'),
          role: 'assistant',
          mode: 'ask',
          content: json.data.reply,
          nodeId: found?.node.id,
          nodeTopic: found?.node.topic,
          citations: json.data.citations,
          timestamp: Date.now(),
        };

        persistCurrent({
          ...latestWs,
          chatMessages: [...latestWs.chatMessages, aiMsg],
        });
      } catch {
        const latestWs = get().workspace;
        if (latestWs && latestWs.id === originWorkspaceId) {
          persistCurrent({
            ...latestWs,
            chatMessages: [
              ...latestWs.chatMessages,
              {
                id: makeShortId('msg_net'),
                role: 'assistant',
                mode: 'ask',
                content: 'Network error while reaching the assistant.',
                timestamp: Date.now(),
              },
            ],
          });
        }
      } finally {
        removePendingJob(jobId);
        if (get().workspace?.id === originWorkspaceId) {
          set({ isChatLoading: false });
        }
      }
    },

    syncFromMarkdown: (markdown) => {
      const { workspace } = get();
      if (!workspace) return;
      const nextRoot = markdownToRootNode(markdown, workspace.rootNode);
      const validIds = collectAllNodeIds(nextRoot);
      const nextCross = workspace.crossLinks.filter(
        (xl) => validIds.has(xl.sourceNodeId) && validIds.has(xl.targetNodeId)
      );
      const nextPositions = pruneStalePositions(workspace.nodePositions, validIds);
      commitMutation(
        'Sync from Markdown',
        workspace,
        {
          ...workspace,
          title: nextRoot.topic,
          rootNode: nextRoot,
          crossLinks: nextCross,
          nodePositions: nextPositions,
        },
        { toastMessage: 'Canvas synced from Markdown outline' }
      );
    },

    syncFromMermaid: (mermaid) => {
      const { workspace } = get();
      if (!workspace) return;
      const { rootNode: nextRoot, crossLinks: nextCrossLinks } = mermaidToRootNode(
        mermaid,
        workspace.rootNode,
        workspace.crossLinks
      );
      const validIds = collectAllNodeIds(nextRoot);
      const nextPositions = pruneStalePositions(workspace.nodePositions, validIds);
      commitMutation(
        'Sync from Mermaid',
        workspace,
        {
          ...workspace,
          title: nextRoot.topic,
          rootNode: nextRoot,
          crossLinks: nextCrossLinks,
          nodePositions: nextPositions,
        },
        { toastMessage: 'Canvas synced from Mermaid graph' }
      );
    },
  };
});
