import type { LayoutMode, MindMapNode, NodePosition } from '@/lib/schemas';

export const MIN_NODE_GAP = 24;

export interface BoxRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function boxesCollideWithGap(
  a: BoxRect,
  b: BoxRect,
  gap: number = MIN_NODE_GAP
): boolean {
  return (
    a.x < b.x + b.width + gap &&
    a.x + a.width + gap > b.x &&
    a.y < b.y + b.height + gap &&
    a.y + a.height + gap > b.y
  );
}

function hasAnyCollision(candidate: BoxRect, occupied: BoxRect[], gap: number): boolean {
  return occupied.some((box) => boxesCollideWithGap(candidate, box, gap));
}

function resolveAlongAxis(
  desired: BoxRect,
  occupied: BoxRect[],
  axis: 'y' | 'x',
  gap: number
): NodePosition {
  const maxIterations = Math.max(8, occupied.length * 4 + 4);

  const walkDirection = (sign: 1 | -1): BoxRect => {
    const cand: BoxRect = { ...desired };
    for (let i = 0; i < maxIterations; i++) {
      const hit = occupied.find((box) => boxesCollideWithGap(cand, box, gap));
      if (!hit) return cand;
      if (axis === 'y') {
        cand.y = sign === 1 ? hit.y + hit.height + gap : hit.y - cand.height - gap;
      } else {
        cand.x = sign === 1 ? hit.x + hit.width + gap : hit.x - cand.width - gap;
      }
    }
    return cand;
  };

  const positive = walkDirection(1);
  const negative = walkDirection(-1);

  const posDist =
    axis === 'y' ? Math.abs(positive.y - desired.y) : Math.abs(positive.x - desired.x);
  const negDist =
    axis === 'y' ? Math.abs(negative.y - desired.y) : Math.abs(negative.x - desired.x);

  const chosen = posDist <= negDist ? positive : negative;
  return { x: chosen.x, y: chosen.y };
}

export function resolveNonOverlappingPosition(
  desired: BoxRect,
  occupied: BoxRect[],
  axis: 'y' | 'x' | 'radial',
  options?: {
    gap?: number;
    origin?: { x: number; y: number };
    baseAngle?: number;
  }
): NodePosition {
  const gap = options?.gap ?? MIN_NODE_GAP;
  if (!hasAnyCollision(desired, occupied, gap)) {
    return { x: desired.x, y: desired.y };
  }

  if (axis === 'y' || axis === 'x') {
    return resolveAlongAxis(desired, occupied, axis, gap);
  }

  const origin = options?.origin ?? {
    x: desired.x + desired.width / 2,
    y: desired.y + desired.height / 2,
  };
  const desiredCx = desired.x + desired.width / 2;
  const desiredCy = desired.y + desired.height / 2;
  const baseRadius = Math.max(
    180,
    Math.hypot(desiredCx - origin.x, desiredCy - origin.y)
  );
  const baseAngle =
    options?.baseAngle ?? Math.atan2(desiredCy - origin.y, desiredCx - origin.x);

  const angleOffsets = [
    0,
    0.35,
    -0.35,
    0.7,
    -0.7,
    1.05,
    -1.05,
    Math.PI / 2,
    -Math.PI / 2,
    Math.PI,
  ];

  for (let ring = 0; ring <= 12; ring++) {
    const r = baseRadius + ring * 120;
    for (const offset of angleOffsets) {
      const angle = baseAngle + offset;
      const cand: BoxRect = {
        x: origin.x + Math.cos(angle) * r - desired.width / 2,
        y: origin.y + Math.sin(angle) * r - desired.height / 2,
        width: desired.width,
        height: desired.height,
      };
      if (!hasAnyCollision(cand, occupied, gap)) {
        return { x: cand.x, y: cand.y };
      }
    }
  }

  // Guaranteed terminating fallback
  return resolveAlongAxis(desired, occupied, 'y', gap);
}

export interface LocalPlacementInput {
  rootNode: MindMapNode;
  visibleNodes: MindMapNode[];
  pinnedPositions: Record<string, NodePosition>;
  dimensions: Map<string, { width: number; height: number }>;
  mode: LayoutMode;
  gap?: number;
}

export function placeMissingNodesLocally({
  rootNode,
  visibleNodes,
  pinnedPositions,
  dimensions,
  mode,
  gap = MIN_NODE_GAP,
}: LocalPlacementInput): Map<string, BoxRect> {
  const positions = new Map<string, BoxRect>();
  const occupied: BoxRect[] = [];

  // 1. Seed all finite pinned positions for visible nodes verbatim (0px drift)
  for (const node of visibleNodes) {
    const pinned = pinnedPositions[node.id];
    if (pinned && Number.isFinite(pinned.x) && Number.isFinite(pinned.y)) {
      const dim = dimensions.get(node.id) ?? { width: 240, height: 100 };
      const box: BoxRect = { x: pinned.x, y: pinned.y, width: dim.width, height: dim.height };
      positions.set(node.id, box);
      occupied.push(box);
    }
  }

  // 2. Ensure root has a box before placing descendants
  if (!positions.has(rootNode.id)) {
    const rootDim = dimensions.get(rootNode.id) ?? { width: 286, height: 104 };
    const desiredRoot: BoxRect = {
      x: -rootDim.width / 2,
      y: -rootDim.height / 2,
      width: rootDim.width,
      height: rootDim.height,
    };
    const resolvedRoot = resolveNonOverlappingPosition(desiredRoot, occupied, 'y', { gap });
    const rootBox: BoxRect = { ...desiredRoot, ...resolvedRoot };
    positions.set(rootNode.id, rootBox);
    occupied.push(rootBox);
  }

  const rootBox = positions.get(rootNode.id)!;
  const rootCx = rootBox.x + rootBox.width / 2;
  const rootCy = rootBox.y + rootBox.height / 2;

  const nodeById = new Map<string, MindMapNode>();
  for (const node of visibleNodes) nodeById.set(node.id, node);

  const siblingIndexCounters = new Map<string, number>();

  // 3. Place unpinned visible nodes in pre-order (parent before child)
  for (const node of visibleNodes) {
    if (positions.has(node.id)) continue;

    const dim = dimensions.get(node.id) ?? { width: 240, height: 100 };
    const parentNode = node.parentId ? nodeById.get(node.parentId) : undefined;
    const parentBox = (node.parentId && positions.get(node.parentId)) || rootBox;
    const parentCx = parentBox.x + parentBox.width / 2;
    const parentCy = parentBox.y + parentBox.height / 2;

    const parentKey = node.parentId ?? rootNode.id;
    const unpinnedIdx = siblingIndexCounters.get(parentKey) ?? 0;
    siblingIndexCounters.set(parentKey, unpinnedIdx + 1);

    const childIndexInParent = parentNode
      ? Math.max(0, parentNode.children.findIndex((c) => c.id === node.id))
      : unpinnedIdx;

    let desired: BoxRect;
    let axis: 'y' | 'x' | 'radial' = 'y';
    let baseAngle: number | undefined;

    if (mode === 'balanced') {
      const side: 1 | -1 =
        parentKey === rootNode.id
          ? childIndexInParent % 2 === 0
            ? 1
            : -1
          : parentCx >= rootCx
            ? 1
            : -1;
      const x =
        side === 1
          ? parentBox.x + parentBox.width + 96
          : parentBox.x - dim.width - 96;
      const yOffset = unpinnedIdx * (dim.height + gap);
      desired = {
        x,
        y: parentCy - dim.height / 2 + yOffset,
        width: dim.width,
        height: dim.height,
      };
      axis = 'y';
    } else if (mode === 'logic_tree') {
      const yOffset = unpinnedIdx * (dim.height + gap);
      desired = {
        x: parentBox.x + parentBox.width + 105,
        y: parentCy - dim.height / 2 + yOffset,
        width: dim.width,
        height: dim.height,
      };
      axis = 'y';
    } else if (mode === 'flowchart') {
      const xOffset = unpinnedIdx * (dim.width + gap);
      desired = {
        x: parentCx - dim.width / 2 + xOffset,
        y: parentBox.y + parentBox.height + 90,
        width: dim.width,
        height: dim.height,
      };
      axis = 'x';
    } else {
      // radial
      const siblingCount = Math.max(1, parentNode?.children.length ?? 1);
      const rawAngle =
        parentKey === rootNode.id
          ? (2 * Math.PI * childIndexInParent) / siblingCount
          : Math.atan2(parentCy - rootCy, parentCx - rootCx) +
            (unpinnedIdx === 0 ? 0 : (unpinnedIdx % 2 === 1 ? 1 : -1) * Math.ceil(unpinnedIdx / 2) * 0.35);
      baseAngle = rawAngle;
      const dist = 260;
      desired = {
        x: parentCx + Math.cos(rawAngle) * dist - dim.width / 2,
        y: parentCy + Math.sin(rawAngle) * dist - dim.height / 2,
        width: dim.width,
        height: dim.height,
      };
      axis = 'radial';
    }

    const resolved = resolveNonOverlappingPosition(desired, occupied, axis, {
      gap,
      origin: { x: parentCx, y: parentCy },
      baseAngle,
    });
    const placedBox: BoxRect = {
      x: resolved.x,
      y: resolved.y,
      width: dim.width,
      height: dim.height,
    };
    positions.set(node.id, placedBox);
    occupied.push(placedBox);
  }

  return positions;
}
