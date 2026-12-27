'use client';

import {
  BaseEdge,
  EdgeLabelRenderer,
  EdgeProps,
  getBezierPath,
} from '@xyflow/react';
import type { SpatialEdgeData } from '@/lib/layout/spatial-engine';
import { resolveSemanticEdgeStyle } from './canvas-utils';

interface ExtendedSpatialEdgeData extends SpatialEdgeData {
  isSpotlightDimmed?: boolean;
}

export default function SemanticCrossEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
}: EdgeProps) {
  const edgeData = data as unknown as ExtendedSpatialEdgeData | undefined;
  const isSpotlightDimmed = Boolean(edgeData?.isSpotlightDimmed);
  const style = resolveSemanticEdgeStyle(edgeData, isSpotlightDimmed);

  const isSameColumnBypass =
    edgeData?.kind === 'crosslink' &&
    Math.abs(sourceX - targetX) < 120 &&
    Math.abs(sourceY - targetY) > 160;

  let edgePath: string;
  let labelX: number;
  let labelY: number;

  if (isSameColumnBypass) {
    // Route vertical same-column cross-link smoothly around the outer right margin
    // so the dashed curve and label never slice through intermediate sibling cards.
    const startX = sourceX + 120;
    const endX = targetX + 120;
    const midX = Math.max(startX, endX) + 120;
    edgePath = `M ${sourceX} ${sourceY} C ${midX} ${sourceY}, ${midX} ${targetY}, ${targetX} ${targetY}`;
    labelX = 0.125 * sourceX + 0.375 * midX + 0.375 * midX + 0.125 * targetX;
    labelY = (sourceY + targetY) / 2;
  } else {
    [edgePath, labelX, labelY] = getBezierPath({
      sourceX,
      sourceY,
      sourcePosition,
      targetX,
      targetY,
      targetPosition,
      curvature: style.curvature,
    });
  }

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        style={{
          stroke: style.stroke,
          strokeWidth: style.strokeWidth,
          strokeDasharray: style.strokeDasharray,
          strokeLinecap: style.strokeLinecap,
          opacity: style.opacity,
        }}
      />

      <circle
        cx={targetX}
        cy={targetY}
        r={4.2}
        fill="var(--mw-card)"
        stroke={style.stroke}
        strokeWidth={2.4}
        opacity={style.opacity}
        style={{ pointerEvents: 'none' }}
      />

      {style.pillText && (
        <EdgeLabelRenderer>
          {style.pillVariant === 'question' ? (
            <div
              className="nodrag nopan pointer-events-auto inline-flex items-center gap-1.5 max-w-[210px] px-2 py-0.5 rounded-full text-[10px] font-semibold"
              style={{
                position: 'absolute',
                zIndex: 45,
                transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
                opacity: isSpotlightDimmed ? 0.2 : 1,
                backgroundColor: style.isProposed ? 'var(--mw-proposal-bg)' : 'var(--mw-header)',
                border: style.isProposed
                  ? '2px dashed var(--mw-amber)'
                  : '2px solid var(--mw-border-strong)',
                color: style.isProposed ? 'var(--mw-ink)' : 'var(--mw-header-ink)',
                boxShadow: 'var(--mw-shadow-lift)',
              }}
              title={edgeData?.branchQuestion}
            >
              <span
                className="w-3.5 h-3.5 rounded-full font-mono text-[9px] font-bold inline-flex items-center justify-center flex-shrink-0"
                style={{
                  backgroundColor: style.isProposed
                    ? 'var(--mw-ochre-bg)'
                    : 'rgba(244, 243, 238, 0.2)',
                  color: style.isProposed ? 'var(--mw-amber-ink)' : 'var(--mw-header-ink)',
                }}
              >
                ?
              </span>
              <span className="truncate">{style.pillText}</span>
            </div>
          ) : (
            <div
              className="nodrag nopan pointer-events-auto px-2 py-0.5 rounded-[4px] font-mono text-[10px] font-semibold"
              style={{
                position: 'absolute',
                zIndex: 45,
                transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
                opacity: isSpotlightDimmed ? 0.2 : 1,
                backgroundColor: style.isProposed ? 'var(--mw-proposal-bg)' : 'var(--mw-card)',
                border: style.isProposed
                  ? `2px dashed ${style.stroke}`
                  : `2px solid ${style.stroke}`,
                color: style.pillTextColor,
                boxShadow: 'var(--mw-shadow-lift)',
              }}
              title={edgeData?.rationale}
            >
              {style.pillText}
            </div>
          )}
        </EdgeLabelRenderer>
      )}
    </>
  );
}
