import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MindMapNode, MindMapWorkspace, SourceDocument } from '@/lib/schemas';
import {
  MAX_HISTORY_ENTRIES,
  MAX_TRAIL_LENGTH,
  buildTrailWalkthrough,
  computeSpotlightMatches,
  listProposedBatches,
  resolveDefaultGroundingMode,
} from '@/store/workspace-helpers';
import { useWorkspaceStore } from '@/store/workspace-store';

function makeNode(
  id: string,
  parentId: string | null,
  topic: string,
  level: number,
  overrides: Partial<MindMapNode> = {}
): MindMapNode {
  return {
    id,
    parentId,
    topic,
    summary: `${topic} summary`,
    level,
    children: [],
    anchors: [],
    lenses: [],
    mastery: 'untested',
    ...overrides,
  };
}

function makePdfSource(id = 'src_pdf_1'): SourceDocument {
  return {
    id,
    type: 'pdf',
    title: 'Attention Paper',
    originLabel: 'attention.pdf',
    fileName: 'attention.pdf',
    rawTextHash: 'hash_pdf_1234',
    segments: [
      {
        id: `${id}-seg-0`,
        sourceId: id,
        index: 0,
        text: 'Scaled dot-product attention divides logits by sqrt(d_k).',
        pageNumber: 3,
      },
    ],
    createdAt: 1700000000000,
  };
}

function makeTopicSource(id = 'src_topic_1'): SourceDocument {
  return {
    id,
    type: 'topic',
    title: 'Transformer Notes',
    originLabel: 'Topic Prompt',
    rawTextHash: 'hash_topic_1234',
    segments: [
      {
        id: `${id}-seg-0`,
        sourceId: id,
        index: 0,
        text: 'Overview notes on sequence modeling.',
      },
    ],
    createdAt: 1700000000000,
  };
}

function makeWorkspace(overrides: Partial<MindMapWorkspace> = {}): MindMapWorkspace {
  const leafA1 = makeNode('n_a1', 'n_a', 'Leaf A1', 2, {
    mastery: 'mastered',
    anchors: [
      {
        sourceId: 'src_pdf_1',
        segmentId: 'src_pdf_1-seg-0',
        sourceType: 'pdf',
        label: 'Page 3',
        excerpt: 'Scaled dot-product attention divides logits.',
        pageNumber: 3,
        agreement: 'consensus',
      },
    ],
  });
  const branchA = makeNode('n_a', 'root', 'Branch Alpha', 1, {
    children: [leafA1],
    exploreLater: true,
    mastery: 'partial',
    anchors: [
      {
        sourceId: 'src_pdf_1',
        sourceType: 'pdf',
        label: 'Page 2',
        excerpt: 'Conflicting scaling evidence noted here.',
        pageNumber: 2,
        agreement: 'contradiction',
      },
    ],
  });
  const leafB1 = makeNode('n_b1', 'n_b', 'Leaf B1', 2, {
    branchQuestion: 'Why use multi-head projection?',
    proposalStatus: 'proposed',
    proposalBatchId: 'batch_init',
    mastery: 'untested',
  });
  const branchB = makeNode('n_b', 'root', 'Branch Beta', 1, {
    children: [leafB1],
    mastery: 'untested',
  });
  const root = makeNode('root', null, 'Root Topic', 0, {
    children: [branchA, branchB],
  });

  return {
    id: 'ws_test_1',
    schemaVersion: 1,
    title: 'Test Workspace',
    subtitle: 'Store state machine test fixture',
    layoutMode: 'balanced',
    sources: [makePdfSource('src_pdf_1')],
    rootNode: root,
    crossLinks: [
      {
        id: 'xl_1',
        sourceNodeId: 'n_b',
        targetNodeId: 'n_a',
        relation: 'contradicts',
        label: 'challenges',
        rationale: 'Tests contradiction spotlight matching',
        isAiSuggested: true,
      },
    ],
    blindSpots: [
      {
        id: 'bs_1',
        title: 'Missing ablation',
        missingPerspective: 'No empirical baseline without scaling',
        whyItMatters: 'Establishes causal necessity',
        suggestedParentNodeId: 'n_a',
        suggestedTopic: 'Scaling Ablation',
        suggestedSummary: 'Compare scaled vs unscaled softmax saturation.',
        resolved: false,
      },
    ],
    walkthrough: [
      {
        stepIndex: 0,
        nodeId: 'root',
        headline: 'Existing Step 0',
        narrative: 'Must remain intact on trail replay.',
        durationSec: 5,
      },
    ],
    chatMessages: [],
    createdAt: 1700000000000,
    updatedAt: 1700000000000,
    ...overrides,
  };
}

function resetStore(ws: MindMapWorkspace) {
  useWorkspaceStore.setState({
    view: 'studio',
    workspace: ws,
    savedWorkspaces: [ws],
    byokConfig: { provider: 'openai', explicitlyConfigured: false },
    serverAiReady: false,
    byokModalOpen: false,
    studyMode: 'explore',
    walkthroughIndex: 0,
    selectedNodeId: ws.rootNode.id,
    collapsedIds: new Set<string>(),
    revealedClozeIds: new Set<string>(),
    leftDrawerOpen: true,
    leftTab: 'sources',
    rightDrawerOpen: true,
    rightTab: 'inspector',
    chatMode: 'ask',
    activeSourceJump: null,
    isInitializing: false,
    isWeaving: false,
    isScanningBlindSpots: false,
    isChatLoading: false,
    expandingNodeIds: new Set<string>(),
    loadingLensKey: null,
    evaluatingNodeIds: new Set<string>(),
    errorMessage: null,
    toastMessage: null,
    historyPast: [],
    historyFuture: [],
    layoutNonce: 0,
    focusPathActive: false,
    preFocusCollapsedIds: null,
    activeWalkthroughSteps: null,
    spotlightOpen: false,
    spotlightQuery: '',
    spotlightFacet: 'all',
    spotlightSourceId: null,
    pendingJobs: [],
  });
}

describe('Slice C2-4: Store State Machine & Helpers', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    resetStore(makeWorkspace());
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  describe('1. 50-Step Undo/Redo Ring Buffer (sources[] identity preserved)', () => {
    it('caps historyPast at 50 entries, preserves sources reference, supports undo/redo, and clears future on new edit', () => {
      const store = useWorkspaceStore.getState();
      const initialSourcesRef = useWorkspaceStore.getState().workspace!.sources;

      expect(MAX_HISTORY_ENTRIES).toBe(50);

      for (let i = 1; i <= 55; i += 1) {
        store.updateNodeDetails('root', `Root v${i}`, `Summary v${i}`);
      }

      const afterEdits = useWorkspaceStore.getState();
      expect(afterEdits.historyPast.length).toBe(50);
      expect(afterEdits.workspace!.rootNode.topic).toBe('Root v55');
      expect(afterEdits.historyFuture.length).toBe(0);

      const didUndo = useWorkspaceStore.getState().undo();
      expect(didUndo).toBe(true);
      const afterUndo = useWorkspaceStore.getState();
      expect(afterUndo.workspace!.rootNode.topic).toBe('Root v54');
      expect(afterUndo.workspace!.sources).toBe(initialSourcesRef);
      expect(afterUndo.historyPast.length).toBe(49);
      expect(afterUndo.historyFuture.length).toBe(1);

      const didRedo = useWorkspaceStore.getState().redo();
      expect(didRedo).toBe(true);
      expect(useWorkspaceStore.getState().workspace!.rootNode.topic).toBe('Root v55');
      expect(useWorkspaceStore.getState().workspace!.sources).toBe(initialSourcesRef);

      useWorkspaceStore.getState().undo();
      expect(useWorkspaceStore.getState().historyFuture.length).toBe(1);
      useWorkspaceStore.getState().updateNodeDetails('root', 'Root branched', 'Summary branched');
      expect(useWorkspaceStore.getState().historyFuture.length).toBe(0);
      expect(useWorkspaceStore.getState().workspace!.rootNode.topic).toBe('Root branched');
    });

    it('falls back selectedNodeId to root when undoing removes the selected node', () => {
      const newId = useWorkspaceStore.getState().addManualChildNode('n_a', 'Temp Child');
      expect(newId).toBeTruthy();
      expect(useWorkspaceStore.getState().selectedNodeId).toBe(newId);

      useWorkspaceStore.getState().undo();
      expect(useWorkspaceStore.getState().selectedNodeId).toBe('root');
    });
  });

  describe('2. Focus Path & Sequential-Undo Snapshot Restore', () => {
    it('restores exact preFocusCollapsedIds even after multiple node selections while Focus Path is active', () => {
      useWorkspaceStore.setState({
        collapsedIds: new Set(['n_a']),
        selectedNodeId: 'n_b',
      });

      useWorkspaceStore.getState().toggleFocusPath();
      expect(useWorkspaceStore.getState().focusPathActive).toBe(true);
      expect(Array.from(useWorkspaceStore.getState().preFocusCollapsedIds || [])).toEqual(['n_a']);
      // Off-path sibling branch n_a is collapsed; on-path root and n_b remain open
      expect(useWorkspaceStore.getState().collapsedIds.has('n_a')).toBe(true);
      expect(useWorkspaceStore.getState().collapsedIds.has('root')).toBe(false);
      expect(useWorkspaceStore.getState().collapsedIds.has('n_b')).toBe(false);

      // Sequential selections must never overwrite preFocusCollapsedIds
      useWorkspaceStore.getState().selectNode('n_b1');
      useWorkspaceStore.getState().selectNode('n_a');
      useWorkspaceStore.getState().selectNode(null);
      expect(Array.from(useWorkspaceStore.getState().preFocusCollapsedIds || [])).toEqual(['n_a']);

      // Toggling Focus Path off restores exact prior collapse set
      useWorkspaceStore.getState().toggleFocusPath();
      expect(useWorkspaceStore.getState().focusPathActive).toBe(false);
      expect(useWorkspaceStore.getState().preFocusCollapsedIds).toBeNull();
      expect(Array.from(useWorkspaceStore.getState().collapsedIds)).toEqual(['n_a']);
    });
  });

  describe('3. Trail Deduplication, 40-Cap & Walkthrough Replay', () => {
    it('deduplicates consecutive selections, caps at 40, and never pushes history', () => {
      expect(MAX_TRAIL_LENGTH).toBe(40);
      useWorkspaceStore.getState().selectNode('root');
      useWorkspaceStore.getState().selectNode('n_a');
      useWorkspaceStore.getState().selectNode('n_a');
      useWorkspaceStore.getState().selectNode('n_b');

      expect(useWorkspaceStore.getState().workspace!.trail).toEqual(['root', 'n_a', 'n_b']);
      expect(useWorkspaceStore.getState().historyPast.length).toBe(0);

      const ids = ['root', 'n_a', 'n_b'];
      for (let i = 0; i < 45; i += 1) {
        useWorkspaceStore.getState().selectNode(ids[i % ids.length]);
      }
      const trail = useWorkspaceStore.getState().workspace!.trail!;
      expect(trail.length).toBe(40);
    });

    it('returns false when fewer than 2 valid trail nodes exist, and replays without overwriting workspace.walkthrough or trail', () => {
      resetStore(makeWorkspace({ trail: ['root', 'deleted_id'] }));
      expect(useWorkspaceStore.getState().replayTrail()).toBe(false);
      expect(useWorkspaceStore.getState().studyMode).toBe('explore');

      const built = buildTrailWalkthrough(makeWorkspace({ trail: ['root', 'deleted_id', 'n_a'] }));
      expect(built.map((s) => s.nodeId)).toEqual(['root', 'n_a']);
      expect(built.map((s) => s.stepIndex)).toEqual([0, 1]);

      resetStore(makeWorkspace({ trail: ['root', 'deleted_id', 'n_a'] }));
      const originalWalkthrough = useWorkspaceStore.getState().workspace!.walkthrough;
      const replayed = useWorkspaceStore.getState().replayTrail();
      expect(replayed).toBe(true);
      expect(useWorkspaceStore.getState().studyMode).toBe('walkthrough');
      expect(useWorkspaceStore.getState().walkthroughIndex).toBe(0);
      expect(useWorkspaceStore.getState().activeWalkthroughSteps?.map((s) => s.nodeId)).toEqual([
        'root',
        'n_a',
      ]);
      expect(useWorkspaceStore.getState().workspace!.walkthrough).toEqual(originalWalkthrough);

      useWorkspaceStore.getState().setWalkthroughIndex(1);
      expect(useWorkspaceStore.getState().selectedNodeId).toBe('n_a');
      expect(useWorkspaceStore.getState().workspace!.trail).toEqual(['root', 'deleted_id', 'n_a']);
    });
  });

  describe('4. Staged AI Proposals (Expand, Branch-by-Question, Blind Spot Weave, Accept/Discard)', () => {
    it('forwards question and strictSourceOnly, tags returned nodes and cross-links as proposed under one batch, and supports accept/discard with undo', async () => {
      let capturedBody: Record<string, unknown> | null = null;
      globalThis.fetch = vi.fn(async (_url, init) => {
        capturedBody = JSON.parse(String(init?.body || '{}'));
        return new Response(
          JSON.stringify({
            ok: true,
            requestId: 'req_1',
            data: {
              children: [
                makeNode('p_child_1', 'n_a', 'Proposed One', 2, {
                  branchQuestion: 'Why did this happen?',
                }),
                makeNode('p_child_2', 'n_a', 'Proposed Two', 2, {
                  branchQuestion: 'Why did this happen?',
                }),
              ],
              newCrossLinks: [
                {
                  id: 'xl_prop_1',
                  sourceNodeId: 'p_child_1',
                  targetNodeId: 'n_b',
                  relation: 'supports',
                  label: 'supports',
                  rationale: 'Connects branch',
                  isAiSuggested: true,
                },
              ],
              insufficientSource: false,
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }) as typeof fetch;

      await useWorkspaceStore
        .getState()
        .expandNodeById('n_a', { question: 'Why did this happen?' });

      expect(capturedBody).not.toBeNull();
      expect(capturedBody!['question']).toBe('Why did this happen?');
      expect(capturedBody!['strictSourceOnly']).toBe(true);
      expect(useWorkspaceStore.getState().pendingJobs).toEqual([]);

      const batches = listProposedBatches(
        useWorkspaceStore.getState().workspace!.rootNode,
        useWorkspaceStore.getState().workspace!.crossLinks
      );
      const newBatch = batches.find((b) => b.nodeIds.includes('p_child_1'));
      expect(newBatch).toBeDefined();
      expect(newBatch!.nodeIds.sort()).toEqual(['p_child_1', 'p_child_2']);
      expect(newBatch!.crossLinkIds).toEqual(['xl_prop_1']);

      // Refuse discarding an already accepted node
      useWorkspaceStore.getState().discardProposalNode('n_a');
      expect(
        useWorkspaceStore.getState().workspace!.rootNode.children.some((c) => c.id === 'n_a')
      ).toBe(true);

      // Accept single node (undoable)
      useWorkspaceStore.getState().acceptProposalNode('p_child_1');
      const branchAfterAcceptOne = useWorkspaceStore
        .getState()
        .workspace!.rootNode.children.find((c) => c.id === 'n_a')!;
      expect(branchAfterAcceptOne.children.find((c) => c.id === 'p_child_1')?.proposalStatus).toBe(
        'accepted'
      );
      expect(branchAfterAcceptOne.children.find((c) => c.id === 'p_child_2')?.proposalStatus).toBe(
        'proposed'
      );

      // Accept remaining batch (clears proposalBatchId)
      useWorkspaceStore.getState().acceptProposalBatch(newBatch!.batchId);
      const wsAfterBatchAccept = useWorkspaceStore.getState().workspace!;
      const acceptedChild2 = wsAfterBatchAccept.rootNode.children
        .find((c) => c.id === 'n_a')!
        .children.find((c) => c.id === 'p_child_2')!;
      expect(acceptedChild2.proposalStatus).toBe('accepted');
      expect(acceptedChild2.proposalBatchId).toBeUndefined();
      expect(
        wsAfterBatchAccept.crossLinks.find((xl) => xl.id === 'xl_prop_1')?.proposalStatus
      ).toBe('accepted');

      // Undo back before batch accept, then discard batch + undo restore
      useWorkspaceStore.getState().undo();
      useWorkspaceStore.getState().discardProposalBatch(newBatch!.batchId);
      const wsAfterDiscard = useWorkspaceStore.getState().workspace!;
      expect(
        wsAfterDiscard.rootNode.children
          .find((c) => c.id === 'n_a')!
          .children.some((c) => c.id === 'p_child_2')
      ).toBe(false);
      expect(wsAfterDiscard.crossLinks.some((xl) => xl.id === 'xl_prop_1')).toBe(false);

      // Undo restores discarded proposal batch and cross-link
      useWorkspaceStore.getState().undo();
      const wsAfterUndoDiscard = useWorkspaceStore.getState().workspace!;
      expect(
        wsAfterUndoDiscard.rootNode.children
          .find((c) => c.id === 'n_a')!
          .children.some((c) => c.id === 'p_child_2')
      ).toBe(true);
      expect(wsAfterUndoDiscard.crossLinks.some((xl) => xl.id === 'xl_prop_1')).toBe(true);
    });

    it('does not mutate tree or push history on insufficientSource response', async () => {
      globalThis.fetch = vi.fn(async () => {
        return new Response(
          JSON.stringify({
            ok: true,
            requestId: 'req_insuff',
            data: {
              children: [],
              newCrossLinks: [],
              insufficientSource: true,
              notice: 'Not answered in your sources.',
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }) as typeof fetch;

      await useWorkspaceStore
        .getState()
        .expandNodeById('n_a', { question: 'What is Mars gravity?' });

      expect(useWorkspaceStore.getState().historyPast.length).toBe(0);
      expect(useWorkspaceStore.getState().toastMessage).toBe('Not answered in your sources.');
      expect(
        useWorkspaceStore.getState().workspace!.rootNode.children.find((c) => c.id === 'n_a')!
          .children.length
      ).toBe(1);
    });

    it('stages blind spot weaves as proposed nodes and restores resolved=false on undo', () => {
      useWorkspaceStore.getState().weaveBlindSpot('bs_1');
      const ws = useWorkspaceStore.getState().workspace!;
      expect(ws.blindSpots[0].resolved).toBe(true);
      const branchA = ws.rootNode.children.find((c) => c.id === 'n_a')!;
      const woven = branchA.children.find((c) => c.topic === 'Scaling Ablation')!;
      expect(woven).toBeDefined();
      expect(woven.proposalStatus).toBe('proposed');
      expect(woven.proposalBatchId).toBeTruthy();

      useWorkspaceStore.getState().undo();
      const wsUndone = useWorkspaceStore.getState().workspace!;
      expect(wsUndone.blindSpots[0].resolved).toBe(false);
      expect(
        wsUndone.rootNode.children
          .find((c) => c.id === 'n_a')!
          .children.some((c) => c.topic === 'Scaling Ablation')
      ).toBe(false);
    });
  });

  describe('5. Pinned Coordinates, Drag Commit, Layout Cache & Tidy Layout', () => {
    it('caches positions without history, ignores unchanged writes, commits drags > 0.5px, and tidies active layout only', () => {
      useWorkspaceStore.getState().cacheLayoutPositions('balanced', {
        root: { x: 0, y: 0 },
        n_a: { x: 200, y: 50 },
      });
      expect(useWorkspaceStore.getState().historyPast.length).toBe(0);

      const wsRefBeforeNoop = useWorkspaceStore.getState().workspace;
      useWorkspaceStore.getState().cacheLayoutPositions('balanced', {
        root: { x: 0.005, y: -0.004 },
        n_a: { x: 200, y: 50 },
      });
      expect(useWorkspaceStore.getState().workspace).toBe(wsRefBeforeNoop);

      // Seed another layout mode pin to verify tidy only clears active layout
      useWorkspaceStore.getState().cacheLayoutPositions('flowchart', {
        root: { x: 10, y: 20 },
      });

      // Tiny drag <= 0.5px is ignored
      useWorkspaceStore.getState().commitNodeDrag('n_a', { x: 200.2, y: 50.1 });
      expect(useWorkspaceStore.getState().historyPast.length).toBe(0);

      // Real drag records history and updates only n_a in balanced mode
      useWorkspaceStore.getState().commitNodeDrag('n_a', { x: 420, y: 180 });
      expect(useWorkspaceStore.getState().historyPast.length).toBe(1);
      expect(useWorkspaceStore.getState().workspace!.nodePositions?.balanced?.n_a).toEqual({
        x: 420,
        y: 180,
      });

      const nonceBefore = useWorkspaceStore.getState().layoutNonce;
      useWorkspaceStore.getState().tidyLayout();
      expect(useWorkspaceStore.getState().layoutNonce).toBe(nonceBefore + 1);
      expect(useWorkspaceStore.getState().workspace!.nodePositions?.balanced).toBeUndefined();
      expect(useWorkspaceStore.getState().workspace!.nodePositions?.flowchart).toEqual({
        root: { x: 10, y: 20 },
      });

      // Undo restores pre-tidy balanced pins
      useWorkspaceStore.getState().undo();
      expect(useWorkspaceStore.getState().workspace!.nodePositions?.balanced?.n_a).toEqual({
        x: 420,
        y: 180,
      });
    });
  });

  describe('6. Grounding Mode Default & Forwarding', () => {
    it('defaults strictly for non-topic sources and open_explore for topic-only or empty maps', async () => {
      expect(resolveDefaultGroundingMode(makeWorkspace({ sources: [makePdfSource()] }))).toBe(
        'strict_source'
      );
      expect(resolveDefaultGroundingMode(makeWorkspace({ sources: [makeTopicSource()] }))).toBe(
        'open_explore'
      );
      expect(resolveDefaultGroundingMode(makeWorkspace({ sources: [] }))).toBe('open_explore');

      useWorkspaceStore.getState().toggleGroundingMode();
      expect(useWorkspaceStore.getState().workspace!.groundingMode).toBe('open_explore');

      let chatBody: Record<string, unknown> | null = null;
      globalThis.fetch = vi.fn(async (_url, init) => {
        chatBody = JSON.parse(String(init?.body || '{}'));
        return new Response(
          JSON.stringify({
            ok: true,
            requestId: 'req_chat',
            data: { reply: 'Answer', citations: [], insufficientSource: false },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }) as typeof fetch;

      await useWorkspaceStore.getState().sendChatMessage('Explain scaling');
      expect(chatBody!['strictSourceOnly']).toBe(false);

      useWorkspaceStore.getState().toggleGroundingMode();
      expect(useWorkspaceStore.getState().workspace!.groundingMode).toBe('strict_source');
      await useWorkspaceStore.getState().sendChatMessage('Explain scaling again');
      expect(chatBody!['strictSourceOnly']).toBe(true);
    });
  });

  describe('7. Spotlight Matcher (computeSpotlightMatches)', () => {
    it('returns null when inactive and matches every facet plus combined substring queries', () => {
      const ws = makeWorkspace();
      expect(computeSpotlightMatches(ws, { query: '  ', facet: 'all' })).toBeNull();

      expect(
        Array.from(computeSpotlightMatches(ws, { query: '', facet: 'proposed' }) || []).sort()
      ).toEqual(['n_b1']);

      expect(
        Array.from(computeSpotlightMatches(ws, { query: '', facet: 'explore_later' }) || []).sort()
      ).toEqual(['n_a']);

      expect(
        Array.from(computeSpotlightMatches(ws, { query: '', facet: 'contradictions' }) || []).sort()
      ).toEqual(['n_a', 'n_b']);

      expect(
        Array.from(computeSpotlightMatches(ws, { query: '', facet: 'untested' }) || []).sort()
      ).toEqual(['n_b', 'n_b1', 'root']);

      expect(
        Array.from(
          computeSpotlightMatches(ws, { query: '', facet: 'source', sourceId: 'src_pdf_1' }) || []
        ).sort()
      ).toEqual(['n_a', 'n_a1']);

      expect(
        Array.from(
          computeSpotlightMatches(ws, { query: 'multi-head', facet: 'proposed' }) || []
        ).sort()
      ).toEqual(['n_b1']);
    });
  });

  describe('8. Manual Authoring (addManualChildNode & addManualSiblingNode)', () => {
    it('adds child/sibling nodes as accepted, enforces level cap and root guard, and records undo history', () => {
      const childId = useWorkspaceStore.getState().addManualChildNode('n_a', 'Custom Child');
      expect(childId).toBeTruthy();
      const afterChild = useWorkspaceStore.getState().workspace!;
      const branchA = afterChild.rootNode.children.find((c) => c.id === 'n_a')!;
      const inserted = branchA.children.find((c) => c.id === childId)!;
      expect(inserted.level).toBe(2);
      expect(inserted.proposalStatus).toBe('accepted');
      expect(useWorkspaceStore.getState().selectedNodeId).toBe(childId);

      // Cannot add sibling to root
      expect(useWorkspaceStore.getState().addManualSiblingNode('root', 'Bad Sibling')).toBeNull();

      // Add sibling immediately after n_a1
      const sibId = useWorkspaceStore.getState().addManualSiblingNode('n_a1', 'Custom Sibling');
      expect(sibId).toBeTruthy();
      const branchAAfterSib = useWorkspaceStore
        .getState()
        .workspace!.rootNode.children.find((c) => c.id === 'n_a')!;
      expect(branchAAfterSib.children.map((c) => c.id)).toEqual(['n_a1', sibId, childId]);

      // Respect level >= 16 ceiling
      const deepRoot = makeNode('root', null, 'Deep Root', 16);
      resetStore(makeWorkspace({ rootNode: deepRoot }));
      expect(useWorkspaceStore.getState().addManualChildNode('root', 'Too Deep')).toBeNull();
    });
  });

  describe('9. Panel-Safe In-Flight Jobs & Async Workspace-Switch Race Guard', () => {
    it('keeps pendingJobs running when drawers close and lands results safely', async () => {
      let resolveFetch!: (res: Response) => void;
      globalThis.fetch = vi.fn(
        () =>
          new Promise<Response>((resolve) => {
            resolveFetch = resolve;
          })
      ) as typeof fetch;

      const jobPromise = useWorkspaceStore
        .getState()
        .expandNodeById('n_a', { question: 'Background question?' });

      expect(useWorkspaceStore.getState().pendingJobs.length).toBe(1);
      expect(useWorkspaceStore.getState().pendingJobs[0].kind).toBe('branch_question');

      // Closing drawers must not cancel the job
      useWorkspaceStore.getState().setRightDrawer(false);
      useWorkspaceStore.getState().setLeftDrawer(false);
      expect(useWorkspaceStore.getState().pendingJobs.length).toBe(1);

      resolveFetch(
        new Response(
          JSON.stringify({
            ok: true,
            requestId: 'req_bg',
            data: {
              children: [makeNode('bg_1', 'n_a', 'Background Result', 2)],
              newCrossLinks: [],
              insufficientSource: false,
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );
      await jobPromise;

      expect(useWorkspaceStore.getState().pendingJobs).toEqual([]);
      expect(
        useWorkspaceStore
          .getState()
          .workspace!.rootNode.children.find((c) => c.id === 'n_a')!
          .children.some((c) => c.id === 'bg_1')
      ).toBe(true);
    });

    it('drops stale async results if the user switched to another workspace before resolution', async () => {
      let resolveFetch!: (res: Response) => void;
      globalThis.fetch = vi.fn(
        () =>
          new Promise<Response>((resolve) => {
            resolveFetch = resolve;
          })
      ) as typeof fetch;

      const jobPromise = useWorkspaceStore.getState().expandNodeById('n_a');
      expect(useWorkspaceStore.getState().pendingJobs.length).toBe(1);

      const otherWs = makeWorkspace({
        id: 'ws_other',
        title: 'Other Workspace',
        rootNode: makeNode('root', null, 'Other Root', 0),
        crossLinks: [],
        blindSpots: [],
      });
      useWorkspaceStore.getState().openSavedWorkspace(otherWs);

      resolveFetch(
        new Response(
          JSON.stringify({
            ok: true,
            requestId: 'req_stale',
            data: {
              children: [makeNode('stale_1', 'n_a', 'Stale Child', 2)],
              newCrossLinks: [],
              insufficientSource: false,
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );
      await jobPromise;

      expect(useWorkspaceStore.getState().workspace!.id).toBe('ws_other');
      expect(useWorkspaceStore.getState().workspace!.rootNode.children).toEqual([]);
      expect(useWorkspaceStore.getState().pendingJobs).toEqual([]);
    });

    it('drops stale weaveNewWorkspace response when user navigates to another workspace before completion', async () => {
      let resolveFetch!: (res: Response) => void;
      globalThis.fetch = vi.fn(
        () =>
          new Promise<Response>((resolve) => {
            resolveFetch = resolve;
          })
      ) as typeof fetch;

      const weavePromise = useWorkspaceStore.getState().weaveNewWorkspace([
        { id: 's1', type: 'topic', title: 'Stale Topic', content: 'Stale content' },
      ]);

      const manualWs = makeWorkspace({ id: 'ws_manual', title: 'Manual Pick' });
      useWorkspaceStore.getState().openSavedWorkspace(manualWs);

      resolveFetch(
        new Response(
          JSON.stringify({
            ok: true,
            requestId: 'req_weave',
            data: {
              workspace: makeWorkspace({ id: 'ws_woven', title: 'Should Not Hijack' }),
              usedFallback: false,
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );
      await weavePromise;

      expect(useWorkspaceStore.getState().workspace!.id).toBe('ws_manual');
      expect(useWorkspaceStore.getState().pendingJobs).toEqual([]);
    });

    it('guards evaluateStudyAttempt if target node is deleted while evaluation is in flight', async () => {
      let resolveFetch!: (res: Response) => void;
      globalThis.fetch = vi.fn(
        () =>
          new Promise<Response>((resolve) => {
            resolveFetch = resolve;
          })
      ) as typeof fetch;

      const evalPromise = useWorkspaceStore
        .getState()
        .evaluateStudyAttempt('n_b1', 'feynman', 'My plain explanation');
      const messagesAfterUserPost = useWorkspaceStore.getState().workspace!.chatMessages.length;

      useWorkspaceStore.getState().deleteNodeById('n_b1');

      resolveFetch(
        new Response(
          JSON.stringify({
            ok: true,
            requestId: 'req_eval',
            data: {
              score: 85,
              mastery: 'mastered',
              feedback: 'Orphaned feedback',
              missedConcepts: [],
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );
      await evalPromise;

      expect(useWorkspaceStore.getState().workspace!.chatMessages.length).toBe(
        messagesAfterUserPost
      );
      expect(useWorkspaceStore.getState().revealedClozeIds.has('n_b1')).toBe(false);
    });
  });

  describe('10. Review Regression Checks (Hoisting Accepted Descendants, Title Undo, Sync Draft Stability & Missing IDs)', () => {
    it('hoists already-accepted descendants intact when discarding a proposed ancestor node or batch', () => {
      // Add an accepted manual child under proposed node n_b1 (batch_init)
      const acceptedChildId = useWorkspaceStore
        .getState()
        .addManualChildNode('n_b1', 'Accepted Under Proposed')!;
      useWorkspaceStore.getState().addCrossLink(
        acceptedChildId,
        'n_a',
        'supports',
        'kept',
        'Must survive discard'
      );
      useWorkspaceStore.getState().addCrossLink(
        'n_b1',
        'n_a',
        'causes',
        'dropped',
        'Must be removed with n_b1'
      );

      useWorkspaceStore.getState().discardProposalNode('n_b1');
      const afterDiscard = useWorkspaceStore.getState().workspace!;
      const branchB = afterDiscard.rootNode.children.find((c) => c.id === 'n_b')!;
      expect(branchB.children.some((c) => c.id === 'n_b1')).toBe(false);
      const hoisted = branchB.children.find((c) => c.id === acceptedChildId)!;
      expect(hoisted).toBeDefined();
      expect(hoisted.parentId).toBe('n_b');
      expect(hoisted.level).toBe(2);
      expect(afterDiscard.crossLinks.some((xl) => xl.label === 'kept')).toBe(true);
      expect(afterDiscard.crossLinks.some((xl) => xl.label === 'dropped')).toBe(false);

      // Undo and test discardProposalBatch preserves the accepted descendant too
      useWorkspaceStore.getState().undo();
      useWorkspaceStore.getState().discardProposalBatch('batch_init');
      const afterBatch = useWorkspaceStore.getState().workspace!;
      const branchBAfterBatch = afterBatch.rootNode.children.find((c) => c.id === 'n_b')!;
      expect(branchBAfterBatch.children.some((c) => c.id === 'n_b1')).toBe(false);
      expect(branchBAfterBatch.children.some((c) => c.id === acceptedChildId)).toBe(true);
    });

    it('preserves workspace.updatedAt on selectNode so Live Sync drafts are not reset', () => {
      const initialUpdatedAt = useWorkspaceStore.getState().workspace!.updatedAt;
      useWorkspaceStore.getState().selectNode('n_a');
      expect(useWorkspaceStore.getState().workspace!.trail).toEqual(['n_a']);
      expect(useWorkspaceStore.getState().workspace!.updatedAt).toBe(initialUpdatedAt);
    });

    it('restores workspace.title on undo/redo when syncFromMarkdown updates root topic', () => {
      resetStore(
        makeWorkspace({
          title: 'Root Topic',
          rootNode: makeNode('root', null, 'Root Topic', 0, {
            children: [makeNode('n_a', 'root', 'Branch Alpha', 1)],
          }),
        })
      );

      useWorkspaceStore
        .getState()
        .syncFromMarkdown('# Renamed Topic <!-- id:root -->\n\n## Branch Alpha <!-- id:n_a -->');
      expect(useWorkspaceStore.getState().workspace!.title).toBe('Renamed Topic');

      useWorkspaceStore.getState().undo();
      expect(useWorkspaceStore.getState().workspace!.title).toBe('Root Topic');
      expect(useWorkspaceStore.getState().workspace!.rootNode.topic).toBe('Root Topic');

      useWorkspaceStore.getState().redo();
      expect(useWorkspaceStore.getState().workspace!.title).toBe('Renamed Topic');
      expect(useWorkspaceStore.getState().workspace!.rootNode.topic).toBe('Renamed Topic');
    });

    it('prunes deleted node IDs from activeWalkthroughSteps and ignores missing IDs without pushing history', () => {
      expect(useWorkspaceStore.getState().undo()).toBe(false);
      expect(useWorkspaceStore.getState().redo()).toBe(false);

      useWorkspaceStore.getState().commitNodeDrag('missing_id', { x: 100, y: 100 });
      useWorkspaceStore.getState().updateNodeDetails('missing_id', 'X', 'Y');
      useWorkspaceStore.getState().deleteNodeById('missing_id');
      useWorkspaceStore.getState().removeCrossLink('missing_xl');
      expect(useWorkspaceStore.getState().historyPast.length).toBe(0);

      resetStore(makeWorkspace({ trail: ['root', 'n_a', 'n_b'] }));
      expect(useWorkspaceStore.getState().replayTrail()).toBe(true);
      expect(useWorkspaceStore.getState().activeWalkthroughSteps?.length).toBe(3);

      useWorkspaceStore.getState().deleteNodeById('n_a');
      expect(useWorkspaceStore.getState().activeWalkthroughSteps?.map((s) => s.nodeId)).toEqual([
        'root',
        'n_b',
      ]);
      expect(
        useWorkspaceStore.getState().activeWalkthroughSteps?.map((s) => s.stepIndex)
      ).toEqual([0, 1]);
    });

    it('hoists other-batch proposed descendants when discarding a single proposed node and preserves updatedAt in cacheLayoutPositions', () => {
      resetStore(
        makeWorkspace({
          rootNode: makeNode('root', null, 'Root', 0, {
            children: [
              makeNode('n_p1', 'root', 'Batch 1 Proposal', 1, {
                proposalStatus: 'proposed',
                proposalBatchId: 'batch_1',
                children: [
                  makeNode('n_p2', 'n_p1', 'Batch 2 Proposal', 2, {
                    proposalStatus: 'proposed',
                    proposalBatchId: 'batch_2',
                  }),
                  makeNode('n_p1_sub', 'n_p1', 'Batch 1 Child', 2, {
                    proposalStatus: 'proposed',
                    proposalBatchId: 'batch_1',
                  }),
                ],
              }),
            ],
          }),
        })
      );

      useWorkspaceStore.getState().discardProposalNode('n_p1');
      const rootChildren = useWorkspaceStore.getState().workspace!.rootNode.children;
      expect(rootChildren.some((c) => c.id === 'n_p1')).toBe(false);
      expect(rootChildren.some((c) => c.id === 'n_p1_sub')).toBe(false);
      const hoisted = rootChildren.find((c) => c.id === 'n_p2');
      expect(hoisted).toBeDefined();
      expect(hoisted?.parentId).toBe('root');
      expect(hoisted?.level).toBe(1);
      expect(hoisted?.proposalBatchId).toBe('batch_2');

      const stampedBefore = useWorkspaceStore.getState().workspace!.updatedAt;
      useWorkspaceStore.getState().cacheLayoutPositions('balanced', {
        root: { x: 120, y: 240 },
        n_p2: { x: 360, y: 240 },
      });
      expect(useWorkspaceStore.getState().workspace!.updatedAt).toBe(stampedBefore);
      expect(useWorkspaceStore.getState().workspace!.nodePositions?.balanced?.root).toEqual({
        x: 120,
        y: 240,
      });
    });
  });
});
