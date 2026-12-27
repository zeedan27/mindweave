import type {
  CrossLink,
  GroundingMode,
  LayoutMode,
  LayoutNodePositions,
  MindMapNode,
  MindMapWorkspace,
  NodeMasteryState,
  NodePosition,
  WalkthroughStep,
  WorkspaceHistoryEntry,
} from '@/lib/schemas';

export const MAX_HISTORY_ENTRIES = 50;
export const MAX_TRAIL_LENGTH = 40;
export const MAX_NODE_LEVEL = 16;

export type SpotlightFacet =
  | 'all'
  | 'proposed'
  | 'explore_later'
  | 'contradictions'
  | 'untested'
  | 'source';

export interface SpotlightFilter {
  query: string;
  facet: SpotlightFacet;
  sourceId?: string | null;
}

export type PendingJobKind =
  | 'weave'
  | 'expand'
  | 'branch_question'
  | 'lens'
  | 'blindspots'
  | 'chat'
  | 'evaluate';

export interface PendingJob {
  id: string;
  kind: PendingJobKind;
  label: string;
  nodeId?: string;
  workspaceId?: string;
  startedAt: number;
}

export interface ProposedBatchSummary {
  batchId: string;
  nodeIds: string[];
  crossLinkIds: string[];
}

export interface FlattenedOutlineNode {
  id: string;
  parentId: string | null;
  topic: string;
  summary: string;
  level: number;
  mastery: NodeMasteryState;
}

export function findNodeInTree(
  root: MindMapNode,
  nodeId: string,
  ancestors: string[] = [],
  parentChildren: MindMapNode[] = []
): { node: MindMapNode; ancestorTopics: string[]; siblingTopics: string[] } | null {
  if (root.id === nodeId) {
    return {
      node: root,
      ancestorTopics: ancestors,
      siblingTopics: parentChildren.filter((s) => s.id !== nodeId).map((s) => s.topic),
    };
  }
  for (const child of root.children) {
    const hit = findNodeInTree(child, nodeId, [...ancestors, root.topic], root.children);
    if (hit) return hit;
  }
  return null;
}

export function flattenNodesOutline(root: MindMapNode): FlattenedOutlineNode[] {
  const out: FlattenedOutlineNode[] = [];
  function walk(node: MindMapNode) {
    out.push({
      id: node.id,
      parentId: node.parentId,
      topic: node.topic,
      summary: node.summary,
      level: node.level,
      mastery: node.mastery,
    });
    for (const c of node.children) walk(c);
  }
  walk(root);
  return out;
}

export function getAncestorIds(
  root: MindMapNode,
  nodeId: string,
  trail: string[] = []
): string[] | null {
  if (root.id === nodeId) return trail;
  for (const child of root.children) {
    const hit = getAncestorIds(child, nodeId, [...trail, root.id]);
    if (hit) return hit;
  }
  return null;
}

export function collectAllNodeIds(root: MindMapNode): Set<string> {
  const ids = new Set<string>();
  function walk(node: MindMapNode) {
    ids.add(node.id);
    for (const c of node.children) walk(c);
  }
  walk(root);
  return ids;
}

export function collectSubtreeNodeIds(node: MindMapNode): Set<string> {
  return collectAllNodeIds(node);
}

export function updateNodeInTree(
  root: MindMapNode,
  nodeId: string,
  updater: (node: MindMapNode) => MindMapNode
): MindMapNode {
  if (root.id === nodeId) return updater(root);
  return {
    ...root,
    children: root.children.map((c) => updateNodeInTree(c, nodeId, updater)),
  };
}

export function removeNodeFromTree(root: MindMapNode, nodeId: string): MindMapNode {
  return {
    ...root,
    children: root.children
      .filter((c) => c.id !== nodeId)
      .map((c) => removeNodeFromTree(c, nodeId)),
  };
}

export function insertChildNode(
  root: MindMapNode,
  parentId: string,
  newNode: MindMapNode
): { rootNode: MindMapNode; inserted: boolean } {
  let inserted = false;
  const nextRoot = updateNodeInTree(root, parentId, (parent) => {
    if (parent.level >= MAX_NODE_LEVEL) return parent;
    inserted = true;
    return {
      ...parent,
      children: [
        ...parent.children,
        {
          ...newNode,
          parentId: parent.id,
          level: parent.level + 1,
        },
      ],
    };
  });
  return { rootNode: nextRoot, inserted };
}

export function insertSiblingNode(
  root: MindMapNode,
  targetNodeId: string,
  newNode: MindMapNode
): { rootNode: MindMapNode; inserted: boolean } {
  if (root.id === targetNodeId) return { rootNode: root, inserted: false };
  let inserted = false;

  function walk(node: MindMapNode): MindMapNode {
    const idx = node.children.findIndex((c) => c.id === targetNodeId);
    if (idx !== -1) {
      inserted = true;
      const target = node.children[idx];
      const nextChild: MindMapNode = {
        ...newNode,
        parentId: node.id,
        level: target.level,
      };
      const nextChildren = [...node.children];
      nextChildren.splice(idx + 1, 0, nextChild);
      return { ...node, children: nextChildren };
    }
    if (node.children.length === 0) return node;
    let changed = false;
    const mapped = node.children.map((c) => {
      const res = walk(c);
      if (res !== c) changed = true;
      return res;
    });
    return changed ? { ...node, children: mapped } : node;
  }

  const rootNode = walk(root);
  return { rootNode, inserted };
}

export function pruneStalePositions(
  positions: LayoutNodePositions | undefined,
  validIds: Set<string>
): LayoutNodePositions | undefined {
  if (!positions) return undefined;
  const next: LayoutNodePositions = {};
  let hasAnyMode = false;

  for (const mode of Object.keys(positions) as LayoutMode[]) {
    const modeMap = positions[mode];
    if (!modeMap) continue;
    const filtered: Record<string, NodePosition> = {};
    let hasAnyNode = false;
    for (const [id, pos] of Object.entries(modeMap)) {
      if (validIds.has(id) && pos && Number.isFinite(pos.x) && Number.isFinite(pos.y)) {
        filtered[id] = { x: pos.x, y: pos.y };
        hasAnyNode = true;
      }
    }
    if (hasAnyNode) {
      next[mode] = filtered;
      hasAnyMode = true;
    }
  }

  return hasAnyMode ? next : undefined;
}

export function areModePositionsEqual(
  a: Record<string, NodePosition> | undefined,
  b: Record<string, NodePosition> | undefined,
  epsilon = 0.01
): boolean {
  const keysA = a ? Object.keys(a) : [];
  const keysB = b ? Object.keys(b) : [];
  if (keysA.length !== keysB.length) return false;
  if (!a || !b) return true;
  for (const k of keysA) {
    const pa = a[k];
    const pb = b[k];
    if (!pa || !pb) return false;
    if (Math.abs(pa.x - pb.x) > epsilon || Math.abs(pa.y - pb.y) > epsilon) {
      return false;
    }
  }
  return true;
}

export function createHistoryEntry(
  label: string,
  workspace: MindMapWorkspace
): WorkspaceHistoryEntry {
  return {
    label,
    timestamp: Date.now(),
    rootNode: structuredClone(workspace.rootNode),
    crossLinks: structuredClone(workspace.crossLinks),
    blindSpots: structuredClone(workspace.blindSpots),
    ...(workspace.nodePositions
      ? { nodePositions: structuredClone(workspace.nodePositions) }
      : {}),
  };
}

export function pushHistoryEntry(
  past: WorkspaceHistoryEntry[],
  entry: WorkspaceHistoryEntry,
  maxEntries = MAX_HISTORY_ENTRIES
): WorkspaceHistoryEntry[] {
  return [...past, entry].slice(-maxEntries);
}

export function applyHistoryEntry(
  workspace: MindMapWorkspace,
  entry: WorkspaceHistoryEntry
): MindMapWorkspace {
  return {
    ...workspace,
    rootNode: structuredClone(entry.rootNode),
    crossLinks: structuredClone(entry.crossLinks),
    blindSpots: structuredClone(entry.blindSpots),
    nodePositions: entry.nodePositions ? structuredClone(entry.nodePositions) : undefined,
    updatedAt: Date.now(),
  };
}

export function resolveDefaultGroundingMode(workspace: MindMapWorkspace): GroundingMode {
  if (workspace.groundingMode) return workspace.groundingMode;
  return workspace.sources.some((s) => s.type !== 'topic') ? 'strict_source' : 'open_explore';
}

export function tagNodesAsProposed(
  nodes: MindMapNode[],
  batchId: string,
  baseLevel?: number
): MindMapNode[] {
  const safeBatchId = batchId.slice(0, 64);
  return nodes.map((node) => {
    const nextLevel = baseLevel !== undefined ? Math.min(MAX_NODE_LEVEL, baseLevel) : node.level;
    return {
      ...node,
      level: nextLevel,
      proposalStatus: 'proposed',
      proposalBatchId: safeBatchId,
      children:
        node.children.length > 0
          ? tagNodesAsProposed(node.children, safeBatchId, nextLevel + 1)
          : [],
    };
  });
}

export function tagCrossLinksAsProposed(links: CrossLink[], batchId: string): CrossLink[] {
  const safeBatchId = batchId.slice(0, 64);
  return links.map((link) => ({
    ...link,
    proposalStatus: 'proposed',
    proposalBatchId: safeBatchId,
  }));
}

export function acceptProposalBatchInGraph(
  root: MindMapNode,
  crossLinks: CrossLink[],
  batchId: string
): { rootNode: MindMapNode; crossLinks: CrossLink[]; changed: boolean } {
  let changed = false;

  function acceptNode(node: MindMapNode): MindMapNode {
    const nextChildren = node.children.map(acceptNode);
    const shouldAccept = node.proposalStatus === 'proposed' && node.proposalBatchId === batchId;
    if (shouldAccept) {
      changed = true;
      return {
        ...node,
        proposalStatus: 'accepted',
        proposalBatchId: undefined,
        children: nextChildren,
      };
    }
    const childrenChanged = nextChildren.some((c, i) => c !== node.children[i]);
    return childrenChanged ? { ...node, children: nextChildren } : node;
  }

  const rootNode = acceptNode(root);
  const nextCrossLinks = crossLinks.map((xl) => {
    if (xl.proposalStatus === 'proposed' && xl.proposalBatchId === batchId) {
      changed = true;
      return { ...xl, proposalStatus: 'accepted' as const, proposalBatchId: undefined };
    }
    return xl;
  });

  return { rootNode, crossLinks: nextCrossLinks, changed };
}

export function acceptProposalNodeInGraph(
  root: MindMapNode,
  nodeId: string
): { rootNode: MindMapNode; changed: boolean } {
  let changed = false;
  const rootNode = updateNodeInTree(root, nodeId, (node) => {
    if (node.proposalStatus !== 'proposed') return node;
    changed = true;
    return { ...node, proposalStatus: 'accepted', proposalBatchId: undefined };
  });
  return { rootNode, changed };
}

function recomputeSubtreeLevels(node: MindMapNode, parentId: string | null, level: number): MindMapNode {
  const clamped = Math.min(MAX_NODE_LEVEL, level);
  return {
    ...node,
    parentId,
    level: clamped,
    children: node.children.map((c) => recomputeSubtreeLevels(c, node.id, clamped + 1)),
  };
}

export function discardProposalBatchInGraph(
  root: MindMapNode,
  crossLinks: CrossLink[],
  nodePositions: LayoutNodePositions | undefined,
  batchId: string
): {
  rootNode: MindMapNode;
  crossLinks: CrossLink[];
  nodePositions: LayoutNodePositions | undefined;
  removedIds: Set<string>;
  changed: boolean;
} {
  const removedIds = new Set<string>();
  let changed = false;

  // Bottom-up prune: discard proposed nodes in batch while hoisting any accepted/other descendants intact
  function pruneChildren(node: MindMapNode): MindMapNode[] {
    const kept: MindMapNode[] = [];
    for (const child of node.children) {
      const processedDescendants = pruneChildren(child);
      if (child.proposalStatus === 'proposed' && child.proposalBatchId === batchId) {
        removedIds.add(child.id);
        changed = true;
        for (const hoisted of processedDescendants) {
          kept.push(recomputeSubtreeLevels(hoisted, node.id, node.level + 1));
        }
      } else {
        const descendantsChanged =
          processedDescendants.length !== child.children.length ||
          processedDescendants.some((c, i) => c !== child.children[i]);
        kept.push(descendantsChanged ? { ...child, children: processedDescendants } : child);
      }
    }
    return kept;
  }

  const nextRootChildren = pruneChildren(root);
  const rootChanged =
    nextRootChildren.length !== root.children.length ||
    nextRootChildren.some((c, i) => c !== root.children[i]);
  const rootNode = rootChanged ? { ...root, children: nextRootChildren } : root;

  const nextCrossLinks = crossLinks.filter((xl) => {
    const inBatch = xl.proposalStatus === 'proposed' && xl.proposalBatchId === batchId;
    const dangling = removedIds.has(xl.sourceNodeId) || removedIds.has(xl.targetNodeId);
    if (inBatch || dangling) {
      changed = true;
      return false;
    }
    return true;
  });

  const nextPositions =
    removedIds.size > 0
      ? pruneStalePositions(nodePositions, collectAllNodeIds(rootNode))
      : nodePositions;

  return {
    rootNode,
    crossLinks: nextCrossLinks,
    nodePositions: nextPositions,
    removedIds,
    changed,
  };
}

export function discardProposalNodeInGraph(
  root: MindMapNode,
  crossLinks: CrossLink[],
  nodePositions: LayoutNodePositions | undefined,
  nodeId: string
): {
  rootNode: MindMapNode;
  crossLinks: CrossLink[];
  nodePositions: LayoutNodePositions | undefined;
  removedIds: Set<string>;
  changed: boolean;
} {
  const removedIds = new Set<string>();
  if (nodeId === root.id) {
    return { rootNode: root, crossLinks, nodePositions, removedIds, changed: false };
  }

  const match = findNodeInTree(root, nodeId);
  if (!match || match.node.proposalStatus !== 'proposed') {
    return { rootNode: root, crossLinks, nodePositions, removedIds, changed: false };
  }

  removedIds.add(nodeId);
  const targetBatchId = match.node.proposalBatchId;

  const isSameBatchProposal = (candidate: MindMapNode): boolean =>
    candidate.proposalStatus === 'proposed' &&
    Boolean(targetBatchId) &&
    candidate.proposalBatchId === targetBatchId;

  // Remove the target proposed node (and same-batch proposed descendants only),
  // hoisting accepted and other-batch proposed children intact to its parent.
  function pruneTarget(node: MindMapNode): MindMapNode {
    const nextChildren: MindMapNode[] = [];
    let mutated = false;
    for (const child of node.children) {
      if (child.id === nodeId) {
        mutated = true;
        for (const grand of child.children) {
          if (isSameBatchProposal(grand)) {
            removedIds.add(grand.id);
            const preservedFromSub = collectPreservedDescendants(grand, node.id, node.level + 1);
            nextChildren.push(...preservedFromSub);
          } else {
            nextChildren.push(recomputeSubtreeLevels(grand, node.id, node.level + 1));
          }
        }
      } else {
        const updated = pruneTarget(child);
        if (updated !== child) mutated = true;
        nextChildren.push(updated);
      }
    }
    return mutated ? { ...node, children: nextChildren } : node;
  }

  function collectPreservedDescendants(
    node: MindMapNode,
    newParentId: string,
    newLevel: number
  ): MindMapNode[] {
    const out: MindMapNode[] = [];
    for (const child of node.children) {
      if (isSameBatchProposal(child)) {
        removedIds.add(child.id);
        out.push(...collectPreservedDescendants(child, newParentId, newLevel));
      } else {
        out.push(recomputeSubtreeLevels(child, newParentId, newLevel));
      }
    }
    return out;
  }

  const rootNode = pruneTarget(root);
  const nextCrossLinks = crossLinks.filter(
    (xl) => !removedIds.has(xl.sourceNodeId) && !removedIds.has(xl.targetNodeId)
  );
  const nextPositions = pruneStalePositions(nodePositions, collectAllNodeIds(rootNode));

  return {
    rootNode,
    crossLinks: nextCrossLinks,
    nodePositions: nextPositions,
    removedIds,
    changed: true,
  };
}

export function pruneActiveWalkthroughSteps(
  steps: WalkthroughStep[] | null,
  validIds: Set<string>
): WalkthroughStep[] | null {
  if (!steps) return null;
  const filtered = steps
    .filter((s) => validIds.has(s.nodeId))
    .map((s, idx) => ({ ...s, stepIndex: idx }));
  return filtered.length > 0 ? filtered : null;
}

export function listProposedBatches(
  root: MindMapNode,
  crossLinks: CrossLink[]
): ProposedBatchSummary[] {
  const batches = new Map<string, { nodeIds: string[]; crossLinkIds: string[] }>();

  function ensure(batchId: string) {
    let entry = batches.get(batchId);
    if (!entry) {
      entry = { nodeIds: [], crossLinkIds: [] };
      batches.set(batchId, entry);
    }
    return entry;
  }

  function walk(node: MindMapNode) {
    if (node.proposalStatus === 'proposed' && node.proposalBatchId) {
      ensure(node.proposalBatchId).nodeIds.push(node.id);
    }
    for (const c of node.children) walk(c);
  }
  walk(root);

  for (const xl of crossLinks) {
    if (xl.proposalStatus === 'proposed' && xl.proposalBatchId) {
      ensure(xl.proposalBatchId).crossLinkIds.push(xl.id);
    }
  }

  return Array.from(batches.entries()).map(([batchId, lists]) => ({
    batchId,
    nodeIds: lists.nodeIds,
    crossLinkIds: lists.crossLinkIds,
  }));
}

export function appendNodeToTrail(
  currentTrail: string[] | undefined,
  nodeId: string | null,
  validIds: Set<string>,
  maxLength = MAX_TRAIL_LENGTH
): string[] {
  const base = currentTrail ? [...currentTrail] : [];
  if (!nodeId || !validIds.has(nodeId)) return base;
  if (base[base.length - 1] === nodeId) return base;
  return [...base, nodeId].slice(-maxLength);
}

export function buildTrailWalkthrough(workspace: MindMapWorkspace): WalkthroughStep[] {
  const rawTrail = workspace.trail || [];
  if (rawTrail.length === 0) return [];

  const nodeMap = new Map<string, MindMapNode>();
  function index(node: MindMapNode) {
    nodeMap.set(node.id, node);
    for (const c of node.children) index(c);
  }
  index(workspace.rootNode);

  const validTrail: string[] = [];
  for (const id of rawTrail) {
    if (!nodeMap.has(id)) continue;
    if (validTrail[validTrail.length - 1] === id) continue;
    validTrail.push(id);
  }

  return validTrail.map((id, stepIndex) => {
    const node = nodeMap.get(id)!;
    return {
      stepIndex,
      nodeId: id,
      headline: node.topic.slice(0, 180),
      narrative: (
        node.summary ||
        node.branchQuestion ||
        `Visited "${node.topic}" during exploration.`
      ).slice(0, 1200),
      durationSec: 6,
    };
  });
}

export function computeFocusPathCollapsedIds(
  root: MindMapNode,
  focusNodeId: string
): Set<string> {
  const ancestors = getAncestorIds(root, focusNodeId);
  const onPath = new Set<string>(ancestors ? [...ancestors, focusNodeId] : [root.id]);
  const collapsed = new Set<string>();

  function walk(node: MindMapNode) {
    if (onPath.has(node.id)) {
      for (const child of node.children) walk(child);
    } else if (node.children.length > 0) {
      collapsed.add(node.id);
    }
  }
  walk(root);
  return collapsed;
}

export function isSpotlightFilterActive(filter: SpotlightFilter): boolean {
  return filter.query.trim().length > 0 || filter.facet !== 'all';
}

export function computeSpotlightMatches(
  workspace: MindMapWorkspace,
  filter: SpotlightFilter
): Set<string> | null {
  if (!isSpotlightFilterActive(filter)) return null;

  const query = filter.query.trim().toLowerCase();
  const contradictionIds = new Set<string>();
  for (const xl of workspace.crossLinks) {
    if (xl.relation === 'contradicts') {
      contradictionIds.add(xl.sourceNodeId);
      contradictionIds.add(xl.targetNodeId);
    }
  }

  const matched = new Set<string>();

  function walk(node: MindMapNode) {
    let facetOk = true;
    switch (filter.facet) {
      case 'proposed':
        facetOk = node.proposalStatus === 'proposed';
        break;
      case 'explore_later':
        facetOk = Boolean(node.exploreLater);
        break;
      case 'contradictions':
        facetOk =
          contradictionIds.has(node.id) ||
          node.anchors.some((a) => a.agreement === 'contradiction');
        break;
      case 'untested':
        facetOk = node.mastery === 'untested';
        break;
      case 'source':
        facetOk = filter.sourceId
          ? node.anchors.some((a) => a.sourceId === filter.sourceId)
          : node.anchors.length > 0;
        break;
      case 'all':
      default:
        facetOk = true;
        break;
    }

    if (facetOk) {
      if (!query) {
        matched.add(node.id);
      } else {
        const haystack = [
          node.topic,
          node.summary,
          node.detailedNotes || '',
          node.branchQuestion || '',
          ...node.anchors.map((a) => a.excerpt),
        ]
          .join(' ')
          .toLowerCase();
        if (haystack.includes(query)) matched.add(node.id);
      }
    }

    for (const c of node.children) walk(c);
  }

  walk(workspace.rootNode);
  return matched;
}
