import { describe, expect, it } from 'vitest';
import {
  buildDeterministicWorkspaceFromSources,
  createFlagshipDemoWorkspace,
} from '@/lib/demo-workspace';
import { MindMapWorkspaceSchema, type SourceDocument } from '@/lib/schemas';
import { collectAllNodeIds } from '@/store/workspace-helpers';

function makeSource(type: SourceDocument['type'], id: string, title: string): SourceDocument {
  return {
    id,
    type,
    title,
    originLabel: `${id}.src`,
    rawTextHash: `hash_${id}`,
    createdAt: 1763596800000,
    segments: [
      {
        id: `${id}-seg-0`,
        sourceId: id,
        index: 0,
        heading: 'Core Finding',
        text: 'Sample grounded content for deterministic workspace synthesis testing.',
      },
    ],
  };
}

describe('Slice C2-5: Demo & Deterministic Workspace Defaults', () => {
  it('createFlagshipDemoWorkspace passes schema validation with strict_source grounding, initial trail, and all 8 nodes', () => {
    const ws = createFlagshipDemoWorkspace();
    const parsed = MindMapWorkspaceSchema.safeParse(ws);

    expect(parsed.success).toBe(true);
    expect(ws.groundingMode).toBe('strict_source');
    expect(ws.trail).toEqual(['root', 'n_qkv']);

    const nodeIds = collectAllNodeIds(ws.rootNode);
    expect(nodeIds.size).toBe(8);
    expect([...nodeIds].sort()).toEqual(
      [
        'n_causal_mask',
        'n_complexity',
        'n_concat_proj',
        'n_flash',
        'n_mha',
        'n_qkv',
        'n_variance',
        'root',
      ].sort()
    );
    for (const trailId of ws.trail ?? []) {
      expect(nodeIds.has(trailId)).toBe(true);
    }
  });

  it('buildDeterministicWorkspaceFromSources defaults a PDF source to strict_source and trail [root]', () => {
    const ws = buildDeterministicWorkspaceFromSources([
      makeSource('pdf', 'src_pdf_1', 'Research Paper'),
    ]);
    const parsed = MindMapWorkspaceSchema.safeParse(ws);

    expect(parsed.success).toBe(true);
    expect(ws.groundingMode).toBe('strict_source');
    expect(ws.trail).toEqual(['root']);
    expect(collectAllNodeIds(ws.rootNode).has('root')).toBe(true);
  });

  it('buildDeterministicWorkspaceFromSources defaults a topic-only source to open_explore and trail [root]', () => {
    const ws = buildDeterministicWorkspaceFromSources([
      makeSource('topic', 'src_topic_1', 'Systems Thinking'),
    ]);
    const parsed = MindMapWorkspaceSchema.safeParse(ws);

    expect(parsed.success).toBe(true);
    expect(ws.groundingMode).toBe('open_explore');
    expect(ws.trail).toEqual(['root']);
    expect(collectAllNodeIds(ws.rootNode).has('root')).toBe(true);
  });

  it('buildDeterministicWorkspaceFromSources defaults mixed topic + text sources to strict_source and trail [root]', () => {
    const ws = buildDeterministicWorkspaceFromSources([
      makeSource('topic', 'src_topic_2', 'Distributed Consensus'),
      makeSource('text', 'src_text_1', 'Raft Notes'),
    ]);
    const parsed = MindMapWorkspaceSchema.safeParse(ws);

    expect(parsed.success).toBe(true);
    expect(ws.groundingMode).toBe('strict_source');
    expect(ws.trail).toEqual(['root']);
    expect(collectAllNodeIds(ws.rootNode).has('root')).toBe(true);
  });
});
