import type {
  AIProviderId,
  MindMapNode,
  MindMapWorkspace,
  RuntimeAIConfig,
} from '@/lib/schemas';
import type { SpotlightFacet } from '@/store/workspace-helpers';

export interface SpotlightFacetOption {
  id: string;
  facet: SpotlightFacet;
  sourceId?: string;
  label: string;
  count: number;
}

export interface SpotlightFacetBundle {
  primary: SpotlightFacetOption[];
  sourceFacets: SpotlightFacetOption[];
}

export interface ExplorationTrailStop {
  id: string;
  topic: string;
  isProposed: boolean;
  isExploreLater: boolean;
}

export interface ExplorationTrailInfo {
  stops: ExplorationTrailStop[];
  canReplay: boolean;
  replayTooltip: string;
}

export interface ExploreLaterItem {
  id: string;
  topic: string;
  summary: string;
  level: number;
  isProposed: boolean;
}

export interface ByokStatusInfo {
  tone: 'configured' | 'server' | 'offline';
  label: string;
  dotColor: string;
}

export interface ShortcutEventLike {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
}

export type StudioShortcutAction =
  | 'toggle_spotlight'
  | 'open_spotlight'
  | 'undo'
  | 'redo'
  | null;

const PROVIDER_DISPLAY_NAMES: Record<AIProviderId, string> = {
  openai: 'OpenAI',
  groq: 'Groq',
  google: 'Gemini',
  anthropic: 'Anthropic',
  tokens_bd: 'Tokens.bd',
  ollama: 'Ollama',
};

export function resolveExplorationTrail(workspace: MindMapWorkspace): ExplorationTrailInfo {
  const rawTrail = workspace.trail || [];
  const nodeMap = new Map<string, MindMapNode>();

  function index(node: MindMapNode) {
    nodeMap.set(node.id, node);
    for (const child of node.children) index(child);
  }
  index(workspace.rootNode);

  const stops: ExplorationTrailStop[] = [];
  for (const id of rawTrail) {
    const node = nodeMap.get(id);
    if (!node) continue;
    if (stops[stops.length - 1]?.id === id) continue;
    stops.push({
      id: node.id,
      topic: node.topic,
      isProposed: node.proposalStatus === 'proposed',
      isExploreLater: Boolean(node.exploreLater),
    });
  }

  const canReplay = stops.length >= 2;
  return {
    stops,
    canReplay,
    replayTooltip: canReplay
      ? `Replay ${stops.length}-step exploration trail`
      : 'Visit at least 2 nodes to replay your trail',
  };
}

export function buildSpotlightFacets(workspace: MindMapWorkspace): SpotlightFacetBundle {
  const contradictionIds = new Set<string>();
  for (const xl of workspace.crossLinks) {
    if (xl.relation === 'contradicts') {
      contradictionIds.add(xl.sourceNodeId);
      contradictionIds.add(xl.targetNodeId);
    }
  }

  let totalCount = 0;
  let proposedCount = 0;
  let exploreLaterCount = 0;
  let contradictionCount = 0;
  let untestedCount = 0;
  const sourceCounts = new Map<string, number>();

  function walk(node: MindMapNode) {
    totalCount += 1;
    if (node.proposalStatus === 'proposed') proposedCount += 1;
    if (node.exploreLater) exploreLaterCount += 1;
    if (
      contradictionIds.has(node.id) ||
      node.anchors.some((a) => a.agreement === 'contradiction')
    ) {
      contradictionCount += 1;
    }
    if (node.mastery === 'untested') untestedCount += 1;

    const seenSourcesForNode = new Set<string>();
    for (const anchor of node.anchors) {
      if (seenSourcesForNode.has(anchor.sourceId)) continue;
      seenSourcesForNode.add(anchor.sourceId);
      sourceCounts.set(anchor.sourceId, (sourceCounts.get(anchor.sourceId) || 0) + 1);
    }

    for (const child of node.children) walk(child);
  }
  walk(workspace.rootNode);

  const primary: SpotlightFacetOption[] = [
    { id: 'all', facet: 'all', label: 'All', count: totalCount },
    { id: 'proposed', facet: 'proposed', label: 'Proposed', count: proposedCount },
    {
      id: 'explore_later',
      facet: 'explore_later',
      label: 'Explore Later',
      count: exploreLaterCount,
    },
    {
      id: 'contradictions',
      facet: 'contradictions',
      label: 'Contradictions',
      count: contradictionCount,
    },
    { id: 'untested', facet: 'untested', label: 'Untested', count: untestedCount },
  ];

  const sourceFacets: SpotlightFacetOption[] = workspace.sources.map((src) => ({
    id: `source:${src.id}`,
    facet: 'source',
    sourceId: src.id,
    label: src.title,
    count: sourceCounts.get(src.id) || 0,
  }));

  return { primary, sourceFacets };
}

export function listExploreLaterNodes(rootNode: MindMapNode): ExploreLaterItem[] {
  const items: ExploreLaterItem[] = [];
  function walk(node: MindMapNode) {
    if (node.exploreLater) {
      items.push({
        id: node.id,
        topic: node.topic,
        summary: node.summary,
        level: node.level,
        isProposed: node.proposalStatus === 'proposed',
      });
    }
    for (const child of node.children) walk(child);
  }
  walk(rootNode);
  return items;
}

export function resolveByokStatus(
  byokConfig: RuntimeAIConfig,
  serverAiReady: boolean
): ByokStatusInfo {
  const hasApiKey = Boolean(byokConfig.apiKey && byokConfig.apiKey.trim().length > 0);
  const hasExplicitOllama =
    byokConfig.provider === 'ollama' && Boolean(byokConfig.explicitlyConfigured);

  if (hasApiKey || hasExplicitOllama) {
    const providerLabel = PROVIDER_DISPLAY_NAMES[byokConfig.provider] || byokConfig.provider;
    return {
      tone: 'configured',
      label: `AI Ready (${providerLabel})`,
      dotColor: 'var(--mw-emerald)',
    };
  }

  if (serverAiReady) {
    return {
      tone: 'server',
      label: 'Server AI Ready',
      dotColor: 'var(--mw-signal-blue)',
    };
  }

  return {
    tone: 'offline',
    label: 'Offline Demo Mode (add API key)',
    dotColor: 'var(--mw-amber)',
  };
}

export function resolveStudioShortcut(
  event: ShortcutEventLike,
  isEditable: boolean
): StudioShortcutAction {
  const key = event.key.toLowerCase();
  const hasMod = event.ctrlKey || event.metaKey;

  if (event.altKey) return null;

  if (hasMod && key === 'k' && !event.shiftKey) {
    return 'toggle_spotlight';
  }

  if (isEditable) return null;

  if (!hasMod && !event.shiftKey && event.key === '/') {
    return 'open_spotlight';
  }

  if (hasMod && key === 'z') {
    return event.shiftKey ? 'redo' : 'undo';
  }

  if (hasMod && key === 'y' && !event.shiftKey) {
    return 'redo';
  }

  return null;
}
