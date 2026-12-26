'use client';

import '@xyflow/react/dist/style.css';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow,
  useStore,
} from '@xyflow/react';
import {
  computeSpatialLayout,
  SpatialFlowEdge,
  SpatialFlowNode,
  SpatialNodeData,
} from '@/lib/layout/spatial-engine';
import { computeSpotlightMatches, useWorkspaceStore } from '@/store/workspace-store';
import MindMapNodeCard from './MindMapNodeCard';
import SemanticCrossEdge from './SemanticCrossEdge';
import {
  LayoutSnapshotKey,
  getZoomLodTier,
  isEditableTarget,
  isInteractiveControlTarget,
  isNodeCardTarget,
  shouldSkipRedundantLayout,
} from './canvas-utils';

const nodeTypes = { mindmapNode: MindMapNodeCard };
const edgeTypes = { semanticEdge: SemanticCrossEdge };

function ZoomLodReadout() {
  const zoomPct = useStore((s) => Math.round(s.transform[2] * 100));
  const tier = useStore((s) => getZoomLodTier(s.transform[2]));

  return (
    <div
      className="pointer-events-none absolute left-14 top-3 z-20 px-2 py-1 rounded-[4px] border-2 font-mono text-[10px] font-bold tabular-nums"
      style={{
        backgroundColor: 'var(--mw-card)',
        borderColor: 'var(--mw-border-strong)',
        color: 'var(--mw-ink)',
      }}
      title={`Zoom level ${zoomPct}% (${tier} detail tier)`}
    >
      {zoomPct}% · {tier.toUpperCase()}
    </div>
  );
}

interface SpatialCanvasInnerProps {
  onLayoutReady?: (nodes: SpatialFlowNode[], edges: SpatialFlowEdge[]) => void;
}

function SpatialCanvasInner({ onLayoutReady }: SpatialCanvasInnerProps) {
  const workspace = useWorkspaceStore((s) => s.workspace);
  const wsId = workspace?.id ?? null;
  const wsLayoutMode = workspace?.layoutMode ?? null;
  const wsRootNode = workspace?.rootNode ?? null;
  const wsCrossLinks = workspace?.crossLinks ?? null;
  const wsNodePositions = workspace?.nodePositions ?? null;

  const collapsedIds = useWorkspaceStore((s) => s.collapsedIds);
  const layoutNonce = useWorkspaceStore((s) => s.layoutNonce);
  const selectedNodeId = useWorkspaceStore((s) => s.selectedNodeId);
  const studyMode = useWorkspaceStore((s) => s.studyMode);
  const spotlightQuery = useWorkspaceStore((s) => s.spotlightQuery);
  const spotlightFacet = useWorkspaceStore((s) => s.spotlightFacet);
  const spotlightSourceId = useWorkspaceStore((s) => s.spotlightSourceId);

  const selectNode = useWorkspaceStore((s) => s.selectNode);
  const commitNodeDrag = useWorkspaceStore((s) => s.commitNodeDrag);
  const cacheLayoutPositions = useWorkspaceStore((s) => s.cacheLayoutPositions);
  const addManualChildNode = useWorkspaceStore((s) => s.addManualChildNode);
  const addManualSiblingNode = useWorkspaceStore((s) => s.addManualSiblingNode);
  const clearSpotlight = useWorkspaceStore((s) => s.clearSpotlight);

  const { fitView, setCenter } = useReactFlow();

  const [nodes, setNodes, onNodesChange] = useNodesState<SpatialFlowNode>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<SpatialFlowEdge>([]);
  const workspaceRef = useRef(workspace);
  const lastWorkspaceIdRef = useRef<string | null>(null);
  const lastLayoutModeRef = useRef<string | null>(null);
  const lastLayoutNonceRef = useRef<number>(layoutNonce);
  const lastEmittedLayoutRef = useRef<LayoutSnapshotKey | null>(null);

  useEffect(() => {
    workspaceRef.current = workspace;
  }, [workspace]);

  // Recompute layout only when structural graph, mode, collapse, pins, or Tidy nonce change
  useEffect(() => {
    const currentWs = workspaceRef.current;
    if (!currentWs || !wsId || !wsLayoutMode || !wsRootNode || !wsCrossLinks) return;

    const forceFullLayout = lastLayoutNonceRef.current !== layoutNonce;
    const modePositions = wsNodePositions?.[wsLayoutMode];

    // Skip self-triggered recomputation right after cacheLayoutPositions persists our own resolved positions
    if (
      shouldSkipRedundantLayout(lastEmittedLayoutRef.current, {
        forceFullLayout,
        wsId,
        mode: wsLayoutMode,
        rootNode: wsRootNode,
        crossLinks: wsCrossLinks,
        collapsedIds,
        modePositions,
      })
    ) {
      return;
    }

    let active = true;
    let fitTimer: ReturnType<typeof setTimeout> | null = null;

    void computeSpatialLayout(currentWs, collapsedIds, wsLayoutMode, {
      forceFullLayout,
    }).then(({ nodes: nextNodes, edges: nextEdges, resolvedPositions }) => {
      if (!active) return;

      lastLayoutNonceRef.current = layoutNonce;
      lastEmittedLayoutRef.current = {
        wsId,
        mode: wsLayoutMode,
        rootNode: wsRootNode,
        crossLinks: wsCrossLinks,
        collapsedIds,
        positions: resolvedPositions,
      };
      setNodes(nextNodes);
      setEdges(nextEdges);
      onLayoutReady?.(nextNodes, nextEdges);
      cacheLayoutPositions(wsLayoutMode, resolvedPositions);

      const isNewMapOrMode =
        lastWorkspaceIdRef.current !== wsId || lastLayoutModeRef.current !== wsLayoutMode;

      if (isNewMapOrMode || forceFullLayout) {
        lastWorkspaceIdRef.current = wsId;
        lastLayoutModeRef.current = wsLayoutMode;
        const prefersReduced =
          typeof window !== 'undefined' &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        fitTimer = setTimeout(() => {
          void fitView({ padding: 0.24, duration: prefersReduced ? 0 : 380 });
        }, 60);
      }
    });

    return () => {
      active = false;
      if (fitTimer !== null) clearTimeout(fitTimer);
    };
  }, [
    wsId,
    wsLayoutMode,
    wsRootNode,
    wsCrossLinks,
    wsNodePositions,
    collapsedIds,
    layoutNonce,
    setNodes,
    setEdges,
    fitView,
    onLayoutReady,
    cacheLayoutPositions,
  ]);

  // Smoothly focus camera on selected node during Guided Walkthrough
  useEffect(() => {
    if (!selectedNodeId || studyMode !== 'walkthrough') return;
    const target = nodes.find((n) => n.id === selectedNodeId);
    if (!target) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cx = target.position.x + (target.data.width || 240) / 2;
    const cy = target.position.y + (target.data.height || 100) / 2;

    void setCenter(cx, cy, {
      zoom: 1.05,
      duration: prefersReduced ? 0 : 420,
    });
  }, [selectedNodeId, studyMode, nodes, setCenter]);

  const spotlightMatchIds = useMemo(() => {
    if (!workspace) return null;
    return computeSpotlightMatches(workspace, {
      query: spotlightQuery,
      facet: spotlightFacet,
      sourceId: spotlightSourceId,
    });
  }, [workspace, spotlightQuery, spotlightFacet, spotlightSourceId]);

  const displayNodes = useMemo(() => {
    return nodes.map((n) => {
      const isSelected = n.id === selectedNodeId;
      const isDimmed = spotlightMatchIds !== null && !spotlightMatchIds.has(n.id);
      return {
        ...n,
        selected: isSelected,
        zIndex: isSelected ? 40 : n.data.node.proposalStatus === 'proposed' ? 10 : undefined,
        data:
          spotlightMatchIds === null
            ? n.data
            : {
                ...n.data,
                isSpotlightActive: true,
                isSpotlightDimmed: isDimmed,
              },
      };
    });
  }, [nodes, selectedNodeId, spotlightMatchIds]);

  const displayEdges = useMemo(() => {
    if (spotlightMatchIds === null) return edges;
    return edges.map((e) => ({
      ...e,
      data: {
        ...e.data,
        kind: e.data?.kind || 'hierarchy',
        isSpotlightDimmed:
          !spotlightMatchIds.has(e.source) || !spotlightMatchIds.has(e.target),
      },
    }));
  }, [edges, spotlightMatchIds]);

  const handleNodeDragStop = useCallback(
    (_event: MouseEvent | TouchEvent, draggedNode: SpatialFlowNode) => {
      commitNodeDrag(draggedNode.id, {
        x: draggedNode.position.x,
        y: draggedNode.position.y,
      });
    },
    [commitNodeDrag]
  );

  // Guarded keyboard authoring & traversal
  const handleCanvasKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (isEditableTarget(e.target)) return;

      if (e.key === 'Escape') {
        if (spotlightMatchIds !== null) {
          e.preventDefault();
          clearSpotlight();
        } else if (selectedNodeId) {
          e.preventDefault();
          selectNode(null);
        }
        return;
      }

      if (
        e.key === 'Tab' &&
        selectedNodeId &&
        isNodeCardTarget(e.target) &&
        !isInteractiveControlTarget(e.target) &&
        !e.shiftKey &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey
      ) {
        e.preventDefault();
        e.stopPropagation();
        addManualChildNode(selectedNodeId);
        return;
      }

      if (
        e.key === 'Enter' &&
        selectedNodeId &&
        selectedNodeId !== wsRootNode?.id &&
        isNodeCardTarget(e.target) &&
        !isInteractiveControlTarget(e.target) &&
        !e.shiftKey &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey
      ) {
        e.preventDefault();
        e.stopPropagation();
        addManualSiblingNode(selectedNodeId);
        return;
      }

      if (
        e.key !== 'ArrowDown' &&
        e.key !== 'ArrowRight' &&
        e.key !== 'ArrowUp' &&
        e.key !== 'ArrowLeft'
      ) {
        return;
      }

      const visibleIds = nodes.map((n) => n.id);
      if (visibleIds.length === 0) return;
      e.preventDefault();
      const idx = selectedNodeId ? visibleIds.indexOf(selectedNodeId) : -1;
      const delta = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1;
      const nextIdx = (idx + delta + visibleIds.length) % visibleIds.length;
      selectNode(visibleIds[nextIdx]);
    },
    [
      nodes,
      selectedNodeId,
      wsRootNode,
      spotlightMatchIds,
      selectNode,
      clearSpotlight,
      addManualChildNode,
      addManualSiblingNode,
    ]
  );

  if (!workspace) return null;

  return (
    <div
      className="w-full h-full relative"
      style={{ backgroundColor: 'var(--mw-bg)' }}
      onKeyDown={handleCanvasKeyDown}
      role="region"
      aria-label="Spatial Knowledge Map Canvas"
    >
      <ReactFlow
        nodes={displayNodes}
        edges={displayEdges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeDragStop={handleNodeDragStop}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onPaneClick={() => selectNode(null)}
        disableKeyboardA11y
        deleteKeyCode={null}
        fitView
        fitViewOptions={{ padding: 0.24 }}
        minZoom={0.18}
        maxZoom={2}
        proOptions={{ hideAttribution: true }}
      >
        <Background
          variant={BackgroundVariant.Lines}
          gap={32}
          lineWidth={1}
          color="var(--mw-grid-line)"
        />
        <Controls position="top-left" showInteractive={false} />
        <MiniMap
          className="!hidden sm:!block"
          style={{ width: 148, height: 96 }}
          pannable
          zoomable
          nodeColor={(n) => {
            if (n.id === 'root') return 'var(--mw-header)';
            const data = n.data as Partial<SpatialNodeData> | undefined;
            if (data?.node?.proposalStatus === 'proposed') return 'var(--mw-amber)';
            return 'var(--mw-muted)';
          }}
          maskColor="rgba(20, 21, 23, 0.14)"
        />
      </ReactFlow>
      <ZoomLodReadout />
    </div>
  );
}

export default function SpatialCanvas({
  onLayoutReady,
}: {
  onLayoutReady?: (nodes: SpatialFlowNode[], edges: SpatialFlowEdge[]) => void;
}) {
  return (
    <ReactFlowProvider>
      <SpatialCanvasInner onLayoutReady={onLayoutReady} />
    </ReactFlowProvider>
  );
}
