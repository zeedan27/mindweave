import { describe, expect, it } from 'vitest';
import type { MindMapNode, MindMapWorkspace, RuntimeAIConfig } from '@/lib/schemas';
import {
  buildSpotlightFacets,
  listExploreLaterNodes,
  resolveByokStatus,
  resolveExplorationTrail,
  resolveStudioShortcut,
} from '@/components/studio/studio-ui-helpers';

function makeFixtureWorkspace(overrides: Partial<MindMapWorkspace> = {}): MindMapWorkspace {
  const root: MindMapNode = {
    id: 'root',
    parentId: null,
    topic: 'Transformer Architecture',
    summary: 'Root overview of attention.',
    level: 0,
    anchors: [
      {
        sourceId: 'src_paper',
        sourceType: 'pdf',
        label: 'p.1',
        excerpt: 'Attention Is All You Need',
        pageNumber: 1,
      },
    ],
    lenses: [],
    mastery: 'untested',
    children: [
      {
        id: 'n_qkv',
        parentId: 'root',
        topic: 'Scaled Dot-Product Attention',
        summary: 'Q, K, V matrices with scaling.',
        level: 1,
        exploreLater: true,
        anchors: [
          {
            sourceId: 'src_paper',
            sourceType: 'pdf',
            label: 'p.3',
            excerpt: 'Softmax(QK^T / sqrt(d_k))V',
            pageNumber: 3,
          },
          {
            sourceId: 'src_video',
            sourceType: 'youtube',
            label: '02:15',
            excerpt: 'Scaling keeps softmax gradients healthy',
            timestampSec: 135,
            agreement: 'contradiction',
          },
        ],
        lenses: [],
        mastery: 'mastered',
        children: [
          {
            id: 'n_proposed',
            parentId: 'n_qkv',
            topic: 'FlashAttention IO',
            summary: 'Proposed child branch.',
            level: 2,
            proposalStatus: 'proposed',
            proposalBatchId: 'batch_1',
            exploreLater: true,
            anchors: [
              {
                sourceId: 'src_video',
                sourceType: 'youtube',
                label: '05:00',
                excerpt: 'Tiling reduces HBM traffic',
                timestampSec: 300,
              },
            ],
            lenses: [],
            mastery: 'untested',
            children: [],
          },
        ],
      },
      {
        id: 'n_rnn',
        parentId: 'root',
        topic: 'RNN Comparison',
        summary: 'Sequential hidden state bottleneck.',
        level: 1,
        anchors: [],
        lenses: [],
        mastery: 'partial',
        children: [],
      },
    ],
  };

  return {
    id: 'ws_test',
    schemaVersion: 1,
    title: 'Transformer Architecture',
    subtitle: 'Test workspace',
    layoutMode: 'balanced',
    groundingMode: 'strict_source',
    sources: [
      {
        id: 'src_paper',
        type: 'pdf',
        title: 'Attention Paper',
        originLabel: 'attention.pdf',
        rawTextHash: 'hash_paper_1',
        segments: [],
        createdAt: 1000,
      },
      {
        id: 'src_video',
        type: 'youtube',
        title: 'Lecture Notes',
        originLabel: 'YouTube',
        rawTextHash: 'hash_video_1',
        segments: [],
        createdAt: 2000,
      },
    ],
    rootNode: root,
    crossLinks: [
      {
        id: 'xl_1',
        sourceNodeId: 'n_qkv',
        targetNodeId: 'n_rnn',
        relation: 'contradicts',
        label: 'parallel vs sequential',
        rationale: 'Attention avoids recurrence.',
        isAiSuggested: true,
      },
    ],
    blindSpots: [],
    walkthrough: [],
    chatMessages: [],
    trail: ['root', 'n_qkv'],
    createdAt: 1000,
    updatedAt: 2000,
    ...overrides,
  };
}

describe('Slice C2-7: Studio UI Helpers (Trail, Spotlight Facets, Explore Later, BYOK Status & Shortcuts)', () => {
  it('resolveExplorationTrail handles empty, single, stale, duplicate-consecutive, and valid >= 2 trails', () => {
    const empty = resolveExplorationTrail(makeFixtureWorkspace({ trail: [] }));
    expect(empty.stops).toEqual([]);
    expect(empty.canReplay).toBe(false);
    expect(empty.replayTooltip).toBe('Visit at least 2 nodes to replay your trail');

    const single = resolveExplorationTrail(makeFixtureWorkspace({ trail: ['root'] }));
    expect(single.stops.map((s) => s.id)).toEqual(['root']);
    expect(single.canReplay).toBe(false);
    expect(single.replayTooltip).toBe('Visit at least 2 nodes to replay your trail');

    const stale = resolveExplorationTrail(makeFixtureWorkspace({ trail: ['root', 'missing_id'] }));
    expect(stale.stops.map((s) => s.id)).toEqual(['root']);
    expect(stale.canReplay).toBe(false);

    const dup = resolveExplorationTrail(makeFixtureWorkspace({ trail: ['root', 'root'] }));
    expect(dup.stops.map((s) => s.id)).toEqual(['root']);
    expect(dup.canReplay).toBe(false);

    const valid = resolveExplorationTrail(makeFixtureWorkspace({ trail: ['root', 'n_qkv'] }));
    expect(valid.stops).toEqual([
      { id: 'root', topic: 'Transformer Architecture', isProposed: false, isExploreLater: false },
      { id: 'n_qkv', topic: 'Scaled Dot-Product Attention', isProposed: false, isExploreLater: true },
    ]);
    expect(valid.canReplay).toBe(true);
    expect(valid.replayTooltip).toBe('Replay 2-step exploration trail');
  });

  it('buildSpotlightFacets computes literal counts for primary and per-source facets', () => {
    const bundle = buildSpotlightFacets(makeFixtureWorkspace());
    expect(bundle.primary).toEqual([
      { id: 'all', facet: 'all', label: 'All', count: 4 },
      { id: 'proposed', facet: 'proposed', label: 'Proposed', count: 1 },
      { id: 'explore_later', facet: 'explore_later', label: 'Explore Later', count: 2 },
      { id: 'contradictions', facet: 'contradictions', label: 'Contradictions', count: 2 },
      { id: 'untested', facet: 'untested', label: 'Untested', count: 2 },
    ]);
    expect(bundle.sourceFacets).toEqual([
      { id: 'source:src_paper', facet: 'source', sourceId: 'src_paper', label: 'Attention Paper', count: 2 },
      { id: 'source:src_video', facet: 'source', sourceId: 'src_video', label: 'Lecture Notes', count: 2 },
    ]);

    const noSources = buildSpotlightFacets(makeFixtureWorkspace({ sources: [] }));
    expect(noSources.sourceFacets).toEqual([]);
  });

  it('listExploreLaterNodes returns pre-order bookmarked nodes and [] when empty', () => {
    const ws = makeFixtureWorkspace();
    expect(listExploreLaterNodes(ws.rootNode)).toEqual([
      {
        id: 'n_qkv',
        topic: 'Scaled Dot-Product Attention',
        summary: 'Q, K, V matrices with scaling.',
        level: 1,
        isProposed: false,
      },
      {
        id: 'n_proposed',
        topic: 'FlashAttention IO',
        summary: 'Proposed child branch.',
        level: 2,
        isProposed: true,
      },
    ]);

    const emptyRoot: MindMapNode = { ...ws.rootNode, children: [] };
    expect(listExploreLaterNodes(emptyRoot)).toEqual([]);
  });

  it('resolveByokStatus distinguishes configured BYOK, explicit Ollama, server env, and offline demo', () => {
    const byokKey: RuntimeAIConfig = { provider: 'openai', apiKey: 'sk-test-123' };
    expect(resolveByokStatus(byokKey, false)).toEqual({
      tone: 'configured',
      label: 'AI Ready (OpenAI)',
      dotColor: 'var(--mw-emerald)',
    });

    const ollamaExplicit: RuntimeAIConfig = {
      provider: 'ollama',
      explicitlyConfigured: true,
      model: 'llama3.2',
    };
    expect(resolveByokStatus(ollamaExplicit, false)).toEqual({
      tone: 'configured',
      label: 'AI Ready (Ollama)',
      dotColor: 'var(--mw-emerald)',
    });

    const serverFallback: RuntimeAIConfig = { provider: 'openai' };
    expect(resolveByokStatus(serverFallback, true)).toEqual({
      tone: 'server',
      label: 'Server AI Ready',
      dotColor: 'var(--mw-signal-blue)',
    });

    expect(resolveByokStatus(serverFallback, false)).toEqual({
      tone: 'offline',
      label: 'Offline Demo Mode (add API key)',
      dotColor: 'var(--mw-amber)',
    });
  });

  it('resolveStudioShortcut guards editable targets and ignores invalid modifier chords', () => {
    expect(
      resolveStudioShortcut({ key: 'k', ctrlKey: true, metaKey: false, shiftKey: false, altKey: false }, false)
    ).toBe('toggle_spotlight');
    expect(
      resolveStudioShortcut({ key: 'K', ctrlKey: false, metaKey: true, shiftKey: false, altKey: false }, true)
    ).toBe('toggle_spotlight');
    expect(
      resolveStudioShortcut({ key: 'k', ctrlKey: true, metaKey: false, shiftKey: true, altKey: false }, false)
    ).toBeNull();
    expect(
      resolveStudioShortcut({ key: 'k', ctrlKey: true, metaKey: false, shiftKey: false, altKey: true }, false)
    ).toBeNull();

    expect(
      resolveStudioShortcut({ key: '/', ctrlKey: false, metaKey: false, shiftKey: false, altKey: false }, false)
    ).toBe('open_spotlight');
    expect(
      resolveStudioShortcut({ key: '/', ctrlKey: false, metaKey: false, shiftKey: false, altKey: false }, true)
    ).toBeNull();
    expect(
      resolveStudioShortcut({ key: '/', ctrlKey: true, metaKey: false, shiftKey: false, altKey: false }, false)
    ).toBeNull();

    expect(
      resolveStudioShortcut({ key: 'z', ctrlKey: true, metaKey: false, shiftKey: false, altKey: false }, false)
    ).toBe('undo');
    expect(
      resolveStudioShortcut({ key: 'z', ctrlKey: false, metaKey: true, shiftKey: false, altKey: false }, true)
    ).toBeNull();

    expect(
      resolveStudioShortcut({ key: 'z', ctrlKey: true, metaKey: false, shiftKey: true, altKey: false }, false)
    ).toBe('redo');
    expect(
      resolveStudioShortcut({ key: 'Z', ctrlKey: false, metaKey: true, shiftKey: true, altKey: false }, false)
    ).toBe('redo');
    expect(
      resolveStudioShortcut({ key: 'y', ctrlKey: true, metaKey: false, shiftKey: false, altKey: false }, false)
    ).toBe('redo');
    expect(
      resolveStudioShortcut({ key: 'y', ctrlKey: true, metaKey: false, shiftKey: false, altKey: false }, true)
    ).toBeNull();
    expect(
      resolveStudioShortcut({ key: 'z', ctrlKey: true, metaKey: false, shiftKey: false, altKey: true }, false)
    ).toBeNull();
  });
});
