import { describe, expect, it } from 'vitest';
import { createFlagshipDemoWorkspace } from '@/lib/demo-workspace';
import {
  boxesCollideWithGap,
  MIN_NODE_GAP,
  resolveNonOverlappingPosition,
} from '@/lib/layout/local-placement';
import { computeSpatialLayout, estimateNodeDimensions } from '@/lib/layout/spatial-engine';
import type { LayoutMode, MindMapNode, MindMapWorkspace } from '@/lib/schemas';

function makeChildNode(
  id: string,
  parentId: string,
  level: number,
  topic: string,
  extra?: Partial<MindMapNode>
): MindMapNode {
  return {
    id,
    parentId,
    topic,
    summary: `Summary for ${topic}`,
    level,
    children: [],
    anchors: [],
    lenses: [],
    mastery: 'untested',
    ...extra,
  };
}

function appendChildrenToNode(
  root: MindMapNode,
  parentId: string,
  newChildren: MindMapNode[]
): MindMapNode {
  if (root.id === parentId) {
    return { ...root, children: [...root.children, ...newChildren] };
  }
  return {
    ...root,
    children: root.children.map((c) => appendChildrenToNode(c, parentId, newChildren)),
  };
}

describe('Cycle 2 Slice C2-2: Layout stability, pinned positions & local AABB placement', () => {
  it('detects AABB overlap with strict 24px minimum gap and nudges deterministically', () => {
    expect(MIN_NODE_GAP).toBe(24);
    const a = { x: 0, y: 0, width: 200, height: 100 };
    const bGap24 = { x: 224, y: 0, width: 200, height: 100 };
    const bGap23 = { x: 223, y: 0, width: 200, height: 100 };

    expect(boxesCollideWithGap(a, bGap24, 24)).toBe(false);
    expect(boxesCollideWithGap(a, bGap23, 24)).toBe(true);

    const obstacle = { x: 300, y: 100, width: 240, height: 120 };
    const desired = { x: 300, y: 100, width: 240, height: 120 };
    const nudgedY = resolveNonOverlappingPosition(desired, [obstacle], 'y');
    expect(
      boxesCollideWithGap({ ...desired, x: nudgedY.x, y: nudgedY.y }, obstacle, 24)
    ).toBe(false);

    const nudgedX = resolveNonOverlappingPosition(desired, [obstacle], 'x');
    expect(
      boxesCollideWithGap({ ...desired, x: nudgedX.x, y: nudgedX.y }, obstacle, 24)
    ).toBe(false);
  });

  it('preserves every pinned coordinate unchanged (0px drift) when new branches are added', async () => {
    const base = createFlagshipDemoWorkspace();
    const initial = await computeSpatialLayout(base, new Set(), 'balanced');
    expect(initial.resolvedPositions).toBeDefined();

    const pinned = {
      ...initial.resolvedPositions,
      n_qkv: { x: 420, y: -180 },
    };

    const wsWithNewBranch: MindMapWorkspace = {
      ...base,
      nodePositions: { balanced: pinned },
      rootNode: appendChildrenToNode(base.rootNode, 'n_qkv', [
        makeChildNode('n_q_1', 'n_qkv', 2, 'Why Scale by sqrt(d_k)', {
          branchQuestion: 'Why divide by sqrt(d_k)?',
          proposalStatus: 'proposed',
          proposalBatchId: 'batch_q1',
        }),
        makeChildNode('n_q_2', 'n_qkv', 2, 'Softmax Saturation Risk'),
        makeChildNode('n_q_3', 'n_qkv', 2, 'Variance Under Unit Inputs'),
      ]),
    };

    const result = await computeSpatialLayout(wsWithNewBranch, new Set(), 'balanced');
    expect(result.nodes.length).toBe(11);

    for (const [id, expectedPos] of Object.entries(pinned)) {
      const node = result.nodes.find((n) => n.id === id);
      expect(node?.position).toEqual(expectedPos);
      expect(result.resolvedPositions[id]).toEqual(expectedPos);
    }

    for (const newId of ['n_q_1', 'n_q_2', 'n_q_3']) {
      const node = result.nodes.find((n) => n.id === newId);
      expect(node).toBeDefined();
      expect(Number.isFinite(node?.position.x)).toBe(true);
      expect(Number.isFinite(node?.position.y)).toBe(true);
      expect(result.resolvedPositions[newId]).toEqual(node?.position);
    }
  });

  it('places new nodes with zero AABB overlap and >= 24px gap in all 4 layout modes', async () => {
    const modes: LayoutMode[] = ['balanced', 'logic_tree', 'radial', 'flowchart'];

    for (const mode of modes) {
      const base = createFlagshipDemoWorkspace();
      const initial = await computeSpatialLayout(base, new Set(), mode);
      const pinnedIds = new Set(Object.keys(initial.resolvedPositions));

      let nextRoot = appendChildrenToNode(base.rootNode, 'n_qkv', [
        makeChildNode('new_1', 'n_qkv', 2, 'New Branch One'),
        makeChildNode('new_2', 'n_qkv', 2, 'New Branch Two'),
      ]);
      nextRoot = appendChildrenToNode(nextRoot, 'n_mha', [
        makeChildNode('new_3', 'n_mha', 2, 'New Branch Three'),
        makeChildNode('new_4', 'n_mha', 2, 'New Branch Four'),
      ]);

      const ws: MindMapWorkspace = {
        ...base,
        layoutMode: mode,
        nodePositions: { [mode]: initial.resolvedPositions },
        rootNode: nextRoot,
      };

      const result = await computeSpatialLayout(ws, new Set(), mode);
      const boxes = result.nodes.map((n) => ({
        id: n.id,
        x: n.position.x,
        y: n.position.y,
        width: n.data.width,
        height: n.data.height,
      }));

      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          if (pinnedIds.has(boxes[i].id) && pinnedIds.has(boxes[j].id)) continue;
          expect(boxesCollideWithGap(boxes[i], boxes[j], 24)).toBe(false);
        }
      }

      const qkvBox = boxes.find((b) => b.id === 'n_qkv')!;
      const new1Box = boxes.find((b) => b.id === 'new_1')!;
      if (mode === 'logic_tree') {
        expect(new1Box.x).toBeGreaterThan(qkvBox.x);
      } else if (mode === 'flowchart') {
        expect(new1Box.y).toBeGreaterThan(qkvBox.y);
      }
    }
  });

  it('runs full ELK and relocates messy pinned coordinates when forceFullLayout is true', async () => {
    const base = createFlagshipDemoWorkspace();
    const initial = await computeSpatialLayout(base, new Set(), 'balanced');
    const messyWs: MindMapWorkspace = {
      ...base,
      nodePositions: {
        balanced: {
          ...initial.resolvedPositions,
          n_qkv: { x: 9999, y: 9999 },
        },
      },
    };

    const tidied = await computeSpatialLayout(messyWs, new Set(), 'balanced', {
      forceFullLayout: true,
    });
    const qkv = tidied.nodes.find((n) => n.id === 'n_qkv')!;
    expect(qkv.position.x).not.toBe(9999);
    expect(qkv.position.y).not.toBe(9999);
    expect(tidied.resolvedPositions.n_qkv).toEqual(qkv.position);
  });

  it('preserves hidden collapsed pinned coordinates in resolvedPositions', async () => {
    const base = createFlagshipDemoWorkspace();
    const initial = await computeSpatialLayout(base, new Set(), 'balanced');
    const customFlashPos = { x: 777, y: 333 };
    const ws: MindMapWorkspace = {
      ...base,
      nodePositions: {
        balanced: {
          ...initial.resolvedPositions,
          n_flash: customFlashPos,
        },
      },
    };

    const result = await computeSpatialLayout(ws, new Set(['n_complexity']), 'balanced');
    expect(result.nodes.some((n) => n.id === 'n_flash')).toBe(false);
    expect(result.resolvedPositions.n_flash).toEqual(customFlashPos);

    // Also preserve hidden collapsed pins when NO visible node is pinned (fallback ELK run)
    const onlyHiddenPinWs: MindMapWorkspace = {
      ...base,
      nodePositions: {
        balanced: {
          n_flash: customFlashPos,
          n_bad: { x: Number.NaN, y: 10 },
        },
      },
    };
    const fallbackResult = await computeSpatialLayout(
      onlyHiddenPinWs,
      new Set(['n_complexity']),
      'balanced'
    );
    expect(fallbackResult.resolvedPositions.n_flash).toEqual(customFlashPos);
    expect(fallbackResult.resolvedPositions.n_bad).toBeUndefined();
  });

  it('propagates branchQuestion, proposalStatus, and proposalBatchId onto SpatialEdgeData', async () => {
    const base = createFlagshipDemoWorkspace();
    const ws: MindMapWorkspace = {
      ...base,
      rootNode: appendChildrenToNode(base.rootNode, 'n_qkv', [
        makeChildNode('n_proposed_1', 'n_qkv', 2, 'Proposed Insight', {
          branchQuestion: 'Who disagrees with this?',
          proposalStatus: 'proposed',
          proposalBatchId: 'batch_q1',
        }),
      ]),
      crossLinks: [
        {
          ...base.crossLinks[0],
          proposalStatus: 'proposed',
          proposalBatchId: 'batch_bs1',
        },
        ...base.crossLinks.slice(1),
      ],
    };

    const result = await computeSpatialLayout(ws, new Set(), 'balanced');
    const hierarchyEdge = result.edges.find((e) => e.id === 'h_n_qkv_n_proposed_1');
    expect(hierarchyEdge?.data?.branchQuestion).toBe('Who disagrees with this?');
    expect(hierarchyEdge?.data?.proposalStatus).toBe('proposed');
    expect(hierarchyEdge?.data?.proposalBatchId).toBe('batch_q1');

    const crossEdge = result.edges.find((e) => e.id === `xl_${base.crossLinks[0].id}`);
    expect(crossEdge?.data?.proposalStatus).toBe('proposed');
    expect(crossEdge?.data?.proposalBatchId).toBe('batch_bs1');
  });

  it('adds +76px height headroom for proposed nodes and preserves >= 24px AABB gap on staged batches', async () => {
    const acceptedNode = makeChildNode('n_headroom', 'n_qkv', 2, 'Headroom Check', {
      proposalStatus: 'accepted',
    });
    const proposedNode = { ...acceptedNode, proposalStatus: 'proposed' as const };
    expect(
      estimateNodeDimensions(proposedNode).height - estimateNodeDimensions(acceptedNode).height
    ).toBe(76);

    const base = createFlagshipDemoWorkspace();
    const initial = await computeSpatialLayout(base, new Set(), 'balanced');
    const ws: MindMapWorkspace = {
      ...base,
      nodePositions: { balanced: initial.resolvedPositions },
      rootNode: appendChildrenToNode(base.rootNode, 'n_qkv', [
        makeChildNode('n_prop_1', 'n_qkv', 2, 'Proposed One', {
          proposalStatus: 'proposed',
          proposalBatchId: 'batch_headroom',
        }),
        makeChildNode('n_prop_2', 'n_qkv', 2, 'Proposed Two', {
          proposalStatus: 'proposed',
          proposalBatchId: 'batch_headroom',
        }),
        makeChildNode('n_prop_3', 'n_qkv', 2, 'Proposed Three', {
          proposalStatus: 'proposed',
          proposalBatchId: 'batch_headroom',
        }),
      ]),
    };

    const result = await computeSpatialLayout(ws, new Set(), 'balanced');
    const propIds = new Set(['n_prop_1', 'n_prop_2', 'n_prop_3']);
    const boxes = result.nodes.map((n) => ({
      id: n.id,
      x: n.position.x,
      y: n.position.y,
      width: n.data.width,
      height: n.data.height,
    }));

    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        if (!propIds.has(boxes[i].id) && !propIds.has(boxes[j].id)) continue;
        expect(boxesCollideWithGap(boxes[i], boxes[j], 24)).toBe(false);
      }
    }
  });
});
