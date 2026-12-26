import type { CrossLink, MindMapNode } from '@/lib/schemas';

function normalizeTopicKey(topic: string): string {
  return topic.trim().toLowerCase().replace(/\s+/g, ' ');
}

function sanitizeCommentId(id: string): string {
  return id.replace(/-->/g, '').replace(/[^a-zA-Z0-9_.:-]/g, '_').trim();
}

function extractTrailingId(raw: string): { text: string; explicitId?: string } {
  const match = raw.match(/\s*<!--\s*id:([a-zA-Z0-9_.:-]+)\s*-->\s*$/);
  if (!match) return { text: raw };
  return {
    text: raw.slice(0, match.index).trimEnd(),
    explicitId: match[1],
  };
}

function copyPreservedMetadata(prev?: MindMapNode) {
  return {
    detailedNotes: prev?.detailedNotes,
    anchors: prev?.anchors || [],
    lenses: prev?.lenses || [],
    mastery: prev?.mastery || ('untested' as const),
    masteryScore: prev?.masteryScore,
    masteryFeedback: prev?.masteryFeedback,
    isCollapsed: prev?.isCollapsed,
    isClozeMasked: prev?.isClozeMasked,
    branchQuestion: prev?.branchQuestion,
    exploreLater: prev?.exploreLater,
    proposalStatus: prev?.proposalStatus,
    proposalBatchId: prev?.proposalBatchId,
  };
}

function sanitizeMermaidId(id: string): string {
  return id.replace(/[^a-zA-Z0-9_]/g, '_');
}

function buildExistingLookups(root: MindMapNode): {
  byId: Map<string, MindMapNode>;
  bySanitizedId: Map<string, MindMapNode>;
  byTopic: Map<string, MindMapNode>;
} {
  const byId = new Map<string, MindMapNode>();
  const bySanitizedId = new Map<string, MindMapNode>();
  const byTopic = new Map<string, MindMapNode>();

  function walk(node: MindMapNode) {
    byId.set(node.id, node);
    bySanitizedId.set(sanitizeMermaidId(node.id), node);
    const topicKey = normalizeTopicKey(node.topic);
    if (!byTopic.has(topicKey)) byTopic.set(topicKey, node);
    for (const child of node.children) walk(child);
  }
  walk(root);
  return { byId, bySanitizedId, byTopic };
}

export function workspaceToMarkdown(rootNode: MindMapNode): string {
  const lines: string[] = [];
  lines.push(`# ${rootNode.topic} <!-- id:${sanitizeCommentId(rootNode.id)} -->`);
  if (rootNode.summary) {
    lines.push(`> ${rootNode.summary}`);
  }
  lines.push('');

  function walk(node: MindMapNode, depth: number) {
    const idTag = ` <!-- id:${sanitizeCommentId(node.id)} -->`;
    if (depth === 1) {
      lines.push(`## ${node.topic}${idTag}`);
      if (node.summary) lines.push(`${node.summary}`);
      lines.push('');
    } else if (depth >= 2) {
      const indent = '  '.repeat(depth - 2);
      const summaryPart = node.summary ? `: ${node.summary}` : '';
      lines.push(`${indent}- **${node.topic}**${summaryPart}${idTag}`);
    }
    for (const child of node.children) {
      walk(child, depth + 1);
    }
    if (depth === 1) lines.push('');
  }

  for (const branch of rootNode.children) {
    walk(branch, 1);
  }

  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}

export function markdownToRootNode(markdown: string, existingRoot: MindMapNode): MindMapNode {
  const lookups = buildExistingLookups(existingRoot);
  const lines = markdown.split(/\r?\n/);

  let rootTopic = existingRoot.topic;
  let rootSummary = existingRoot.summary;
  const usedIds = new Set<string>(['root']);

  // Pre-reserve explicit IDs present in the document so earlier topic-only lines cannot steal them
  const reservedExplicitIds = new Set<string>();
  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;
    const { text: lineNoId, explicitId } = extractTrailingId(trimmed);
    if (explicitId && (lineNoId.startsWith('## ') || /^[-*]\s+/.test(lineNoId))) {
      reservedExplicitIds.add(explicitId);
    }
  }

  const allocateUniqueId = (base: string): string => {
    let candidate = base;
    let suffix = 1;
    while (usedIds.has(candidate) || reservedExplicitIds.has(candidate)) {
      suffix += 1;
      candidate = `${base}_${suffix}`;
    }
    usedIds.add(candidate);
    return candidate;
  };

  const makeNode = (
    topic: string,
    summary: string,
    fallbackId: string,
    parentId: string | null,
    level: number,
    explicitId?: string
  ): MindMapNode => {
    let prev: MindMapNode | undefined;
    let nodeId: string;

    if (explicitId) {
      if (!usedIds.has(explicitId)) {
        prev = lookups.byId.get(explicitId);
        nodeId = explicitId;
        usedIds.add(nodeId);
      } else {
        // Duplicate pasted ID comment: allocate a fresh unique ID without reusing metadata
        nodeId = allocateUniqueId(fallbackId);
      }
    } else {
      const topicMatch = lookups.byTopic.get(normalizeTopicKey(topic));
      if (
        topicMatch &&
        !usedIds.has(topicMatch.id) &&
        !reservedExplicitIds.has(topicMatch.id)
      ) {
        prev = topicMatch;
        nodeId = topicMatch.id;
        usedIds.add(nodeId);
      } else {
        nodeId = allocateUniqueId(fallbackId);
      }
    }

    return {
      id: nodeId,
      parentId,
      topic: topic.trim(),
      summary: summary.trim() || prev?.summary || '',
      level,
      children: [],
      ...copyPreservedMetadata(prev),
    };
  };

  const rootChildren: MindMapNode[] = [];
  let currentBranch: MindMapNode | null = null;
  let branchSummaryEdited = false;
  const bulletStack: Array<{ indent: number; node: MindMapNode }> = [];
  let autoSeq = 0;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    const { text: lineNoId, explicitId } = extractTrailingId(trimmed);

    if (lineNoId.startsWith('# ')) {
      rootTopic = lineNoId.slice(2).trim() || rootTopic;
      continue;
    }

    if (lineNoId.startsWith('> ') && rootChildren.length === 0 && !currentBranch) {
      rootSummary = lineNoId.slice(2).trim();
      continue;
    }

    if (lineNoId.startsWith('## ')) {
      const topic = lineNoId.slice(3).trim();
      if (!topic) continue;
      autoSeq += 1;
      currentBranch = makeNode(topic, '', `md_b_${autoSeq}`, 'root', 1, explicitId);
      branchSummaryEdited = false;
      rootChildren.push(currentBranch);
      bulletStack.length = 0;
      continue;
    }

    const rawNoId = extractTrailingId(rawLine);
    const bulletMatch = rawNoId.text.match(/^(\s*)[-*]\s+(.+)$/);
    if (bulletMatch) {
      const indent = bulletMatch[1].length;
      const body = bulletMatch[2].trim();
      const boldSplit = body.match(/^\*\*(.+?)\*\*(?::\s*(.*))?$/);
      const colonSplit = body.match(/^([^:]{2,70}):\s+(.+)$/);

      const topic = boldSplit
        ? boldSplit[1]
        : colonSplit
          ? colonSplit[1]
          : body;
      const summary = boldSplit
        ? boldSplit[2] || ''
        : colonSplit
          ? colonSplit[2]
          : '';

      if (!currentBranch) {
        autoSeq += 1;
        currentBranch = makeNode(
          topic,
          summary,
          `md_b_${autoSeq}`,
          'root',
          1,
          rawNoId.explicitId
        );
        branchSummaryEdited = Boolean(summary.trim());
        rootChildren.push(currentBranch);
        bulletStack.length = 0;
        continue;
      }

      while (bulletStack.length > 0 && bulletStack[bulletStack.length - 1].indent >= indent) {
        bulletStack.pop();
      }
      const parent =
        bulletStack.length > 0
          ? bulletStack[bulletStack.length - 1].node
          : currentBranch;

      autoSeq += 1;
      const childNode = makeNode(
        topic,
        summary,
        `md_n_${autoSeq}`,
        parent.id,
        parent.level + 1,
        rawNoId.explicitId
      );
      parent.children.push(childNode);
      bulletStack.push({ indent, node: childNode });
      continue;
    }

    if (currentBranch && !branchSummaryEdited && !lineNoId.startsWith('#')) {
      currentBranch.summary = lineNoId.trim();
      branchSummaryEdited = true;
    }
  }

  return {
    ...existingRoot,
    id: 'root',
    parentId: null,
    topic: rootTopic,
    summary: rootSummary,
    level: 0,
    children: rootChildren.length > 0 ? rootChildren : existingRoot.children,
  };
}

function escapeMermaidLabel(text: string): string {
  return text.replace(/"/g, "'").replace(/\r?\n/g, ' ').trim();
}

export function workspaceToMermaid(rootNode: MindMapNode, crossLinks: CrossLink[] = []): string {
  const lines: string[] = ['flowchart LR'];
  const idMap = new Map<string, string>();

  function declareWalk(node: MindMapNode) {
    const mId = sanitizeMermaidId(node.id);
    idMap.set(node.id, mId);
    lines.push(`  ${mId}["${escapeMermaidLabel(node.topic)}"]`);
    for (const child of node.children) {
      declareWalk(child);
    }
  }

  function edgeWalk(node: MindMapNode) {
    const parentMid = idMap.get(node.id);
    for (const child of node.children) {
      const childMid = idMap.get(child.id);
      if (parentMid && childMid) {
        lines.push(`  ${parentMid} --> ${childMid}`);
      }
      edgeWalk(child);
    }
  }

  declareWalk(rootNode);
  edgeWalk(rootNode);

  for (const xl of crossLinks) {
    const s = idMap.get(xl.sourceNodeId);
    const t = idMap.get(xl.targetNodeId);
    if (s && t) {
      lines.push(`  ${s} -. "${escapeMermaidLabel(xl.label)}" .-> ${t}`);
    }
  }

  return lines.join('\n') + '\n';
}

export function mermaidToRootNode(
  mermaidText: string,
  existingRoot: MindMapNode,
  existingCrossLinks: CrossLink[] = []
): { rootNode: MindMapNode; crossLinks: CrossLink[] } {
  const lookups = buildExistingLookups(existingRoot);
  const labels = new Map<string, string>();
  const childrenLinks = new Map<string, string[]>();
  const incomingCount = new Map<string, number>();
  const parsedCrossLinks: Array<{ srcKey: string; tgtKey: string; label: string }> = [];

  const lines = mermaidText.split(/\r?\n/);

  const parseToken = (raw: string): { key: string; label?: string } => {
    const bracket = raw.trim().match(/^([a-zA-Z0-9_]+)\s*\["?(.+?)"?\]$/);
    if (bracket) {
      return { key: bracket[1], label: bracket[2].trim() };
    }
    const bare = raw.trim().match(/^([a-zA-Z0-9_]+)$/);
    return bare ? { key: bare[1] } : { key: '' };
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (
      !trimmed ||
      trimmed.startsWith('flowchart') ||
      trimmed.startsWith('graph') ||
      trimmed.startsWith('%%')
    ) {
      continue;
    }

    // Parse dashed cross-links BEFORE solid hierarchy edges (supports periods inside quoted labels)
    const quotedDashed = trimmed.match(/^(.+?)\s*-\.\s*"([^"]*?)"\s*\.->\s*(.+)$/);
    const unquotedDashed = !quotedDashed
      ? trimmed.match(/^(.+?)\s*-\.\s*([^".]+?)\s*\.->\s*(.+)$/)
      : null;
    const labeledDashed = quotedDashed || unquotedDashed;
    if (labeledDashed) {
      const src = parseToken(labeledDashed[1]);
      const tgt = parseToken(labeledDashed[3]);
      if (src.key && tgt.key) {
        if (src.label) labels.set(src.key, src.label);
        if (tgt.label) labels.set(tgt.key, tgt.label);
        parsedCrossLinks.push({
          srcKey: src.key,
          tgtKey: tgt.key,
          label: labeledDashed[2].trim() || 'bridges',
        });
      }
      continue;
    }

    const unlabeledDashed = trimmed.match(/^(.+?)\s*-\.->\s*(.+)$/);
    if (unlabeledDashed) {
      const src = parseToken(unlabeledDashed[1]);
      const tgt = parseToken(unlabeledDashed[2]);
      if (src.key && tgt.key) {
        if (src.label) labels.set(src.key, src.label);
        if (tgt.label) labels.set(tgt.key, tgt.label);
        parsedCrossLinks.push({ srcKey: src.key, tgtKey: tgt.key, label: 'bridges' });
      }
      continue;
    }

    const arrowMatch = trimmed.match(/^(.+?)\s*-->\s*(.+)$/);
    if (arrowMatch) {
      const src = parseToken(arrowMatch[1]);
      const tgt = parseToken(arrowMatch[2]);
      if (src.key && tgt.key) {
        if (src.label) labels.set(src.key, src.label);
        if (tgt.label) labels.set(tgt.key, tgt.label);
        const list = childrenLinks.get(src.key) || [];
        if (!list.includes(tgt.key)) list.push(tgt.key);
        childrenLinks.set(src.key, list);
        incomingCount.set(tgt.key, (incomingCount.get(tgt.key) || 0) + 1);
        if (!incomingCount.has(src.key)) incomingCount.set(src.key, 0);
      }
      continue;
    }

    const decl = parseToken(trimmed);
    if (decl.key && decl.label) {
      labels.set(decl.key, decl.label);
      if (!incomingCount.has(decl.key)) incomingCount.set(decl.key, 0);
    }
  }

  const rootKey =
    (labels.has('root') ? 'root' : undefined) ||
    Array.from(incomingCount.entries()).find(([, count]) => count === 0)?.[0];

  if (!rootKey) {
    return { rootNode: existingRoot, crossLinks: existingCrossLinks };
  }

  const visited = new Set<string>();
  const usedIds = new Set<string>();
  const mermaidKeyToNodeId = new Map<string, string>();

  // Pre-reserve existing node IDs referenced anywhere in the Mermaid graph so topic-fallback cannot steal them
  const reservedMermaidIds = new Set<string>();
  const allGraphKeys = new Set<string>([...labels.keys(), ...incomingCount.keys()]);
  for (const k of allGraphKeys) {
    const match = lookups.byId.get(k) ?? lookups.bySanitizedId.get(k);
    if (match) reservedMermaidIds.add(match.id);
  }

  function buildNode(key: string, parentId: string | null, level: number): MindMapNode {
    visited.add(key);
    const topic = labels.get(key) || key;

    const idMatch = lookups.byId.get(key) ?? lookups.bySanitizedId.get(key);
    const prev =
      idMatch && !usedIds.has(idMatch.id)
        ? idMatch
        : (() => {
            const topicMatch = lookups.byTopic.get(normalizeTopicKey(topic));
            return topicMatch &&
              !usedIds.has(topicMatch.id) &&
              !reservedMermaidIds.has(topicMatch.id)
              ? topicMatch
              : undefined;
          })();

    let nodeId: string;
    if (level === 0) {
      nodeId = 'root';
    } else if (prev?.id && !usedIds.has(prev.id)) {
      nodeId = prev.id;
    } else if (!usedIds.has(key)) {
      nodeId = key;
    } else {
      let suffix = 1;
      nodeId = `mm_${key}_${suffix}`;
      while (usedIds.has(nodeId)) {
        suffix += 1;
        nodeId = `mm_${key}_${suffix}`;
      }
    }

    usedIds.add(nodeId);
    mermaidKeyToNodeId.set(key, nodeId);

    const childKeys = (childrenLinks.get(key) || []).filter((ck) => !visited.has(ck));
    return {
      id: nodeId,
      parentId,
      topic,
      summary: prev?.summary || '',
      level,
      ...copyPreservedMetadata(prev),
      children: childKeys.map((ck) => buildNode(ck, nodeId, level + 1)),
    };
  }

  const rootNode = buildNode(rootKey, null, 0);

  const usedExistingXlIds = new Set<string>();
  const seenCrossLinkKeys = new Set<string>();
  const crossLinks: CrossLink[] = [];
  let newXlSeq = 0;

  for (const parsed of parsedCrossLinks) {
    const sourceNodeId = mermaidKeyToNodeId.get(parsed.srcKey);
    const targetNodeId = mermaidKeyToNodeId.get(parsed.tgtKey);
    if (!sourceNodeId || !targetNodeId || sourceNodeId === targetNodeId) continue;

    const normalizedLabel = normalizeTopicKey(parsed.label);
    const dedupeKey = `${sourceNodeId}::${targetNodeId}::${normalizedLabel}`;
    if (seenCrossLinkKeys.has(dedupeKey)) continue;
    seenCrossLinkKeys.add(dedupeKey);

    const exactLabelMatch = existingCrossLinks.find(
      (xl) =>
        !usedExistingXlIds.has(xl.id) &&
        xl.sourceNodeId === sourceNodeId &&
        xl.targetNodeId === targetNodeId &&
        normalizeTopicKey(xl.label) === normalizedLabel
    );
    const endpointMatch =
      exactLabelMatch ||
      existingCrossLinks.find(
        (xl) =>
          !usedExistingXlIds.has(xl.id) &&
          xl.sourceNodeId === sourceNodeId &&
          xl.targetNodeId === targetNodeId
      );

    if (endpointMatch) {
      usedExistingXlIds.add(endpointMatch.id);
      crossLinks.push({
        ...endpointMatch,
        label: parsed.label.slice(0, 60),
      });
    } else {
      newXlSeq += 1;
      crossLinks.push({
        id: `xl_mm_${newXlSeq}`,
        sourceNodeId,
        targetNodeId,
        relation: 'bridges',
        label: parsed.label.slice(0, 60) || 'bridges',
        rationale: 'Added via Mermaid live sync.',
        isAiSuggested: false,
      });
    }
  }

  return { rootNode, crossLinks };
}
