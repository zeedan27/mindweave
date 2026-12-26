import type { SpatialEdgeData } from '@/lib/layout/spatial-engine';

export const ZOOM_LOD_MACRO_THRESHOLD = 0.55;
export const ZOOM_LOD_DETAIL_THRESHOLD = 1.05;
export const MAX_BRANCH_QUESTION_LENGTH = 240;
export const MAX_QUESTION_PILL_LENGTH = 42;

export type ZoomLodTier = 'macro' | 'standard' | 'detail';

export const BRANCH_QUESTION_PRESETS = [
  'Why did this happen?',
  'What came next?',
  'Who disagrees?',
  'What should I know first?',
] as const;

export type EdgePillVariant = 'question' | 'crosslink' | 'proposed' | null;

export interface ResolvedEdgeStyle {
  stroke: string;
  strokeWidth: number;
  strokeDasharray: string | undefined;
  strokeLinecap: 'round';
  opacity: number;
  curvature: number;
  isCross: boolean;
  isProposed: boolean;
  pillText: string | null;
  pillVariant: EdgePillVariant;
  pillTextColor: string;
}

const RELATION_STROKE: Record<string, string> = {
  contradicts: 'var(--mw-crimson)',
  supports: 'var(--mw-emerald)',
  causes: 'var(--mw-signal-blue)',
  depends_on: 'var(--mw-amber)',
  bridges: 'var(--mw-signal-blue)',
};

const RELATION_TEXT: Record<string, string> = {
  contradicts: 'var(--mw-crimson)',
  supports: 'var(--mw-emerald)',
  causes: 'var(--mw-signal-blue)',
  depends_on: 'var(--mw-amber-ink)',
  bridges: 'var(--mw-signal-blue)',
};

export function getZoomLodTier(zoom: number): ZoomLodTier {
  if (!Number.isFinite(zoom)) return 'standard';
  if (zoom < ZOOM_LOD_MACRO_THRESHOLD) return 'macro';
  if (zoom < ZOOM_LOD_DETAIL_THRESHOLD) return 'standard';
  return 'detail';
}

export function normalizeBranchQuestion(raw: string): string | null {
  const trimmed = raw.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_BRANCH_QUESTION_LENGTH) {
    return null;
  }
  return trimmed;
}

function truncatePillText(text: string, maxLength = MAX_QUESTION_PILL_LENGTH): string {
  const trimmed = text.trim();
  if (trimmed.length <= maxLength) return trimmed;
  return `${trimmed.slice(0, maxLength - 3).trimEnd()}...`;
}

interface TargetLike {
  tagName?: string;
  isContentEditable?: boolean;
  hasAttribute?: (name: string) => boolean;
  getAttribute?: (name: string) => string | null;
  closest?: (selector: string) => unknown;
}

export function isEditableTarget(target: EventTarget | null | undefined): boolean {
  if (!target || typeof target !== 'object') return false;
  const el = target as TargetLike;
  const tag = typeof el.tagName === 'string' ? el.tagName.toUpperCase() : '';
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (el.isContentEditable === true) return true;
  if (typeof el.getAttribute === 'function') {
    const attr = el.getAttribute('contenteditable');
    if (attr !== null) {
      const normalized = attr.trim().toLowerCase();
      if (normalized === '' || normalized === 'true' || normalized === 'plaintext-only') {
        return true;
      }
    }
  }
  if (typeof el.closest === 'function') {
    if (
      el.closest(
        'input, textarea, select, [contenteditable=""], [contenteditable="true"], [contenteditable="plaintext-only"]'
      )
    ) {
      return true;
    }
  }
  return false;
}

export function isInteractiveControlTarget(target: EventTarget | null | undefined): boolean {
  if (!target || typeof target !== 'object') return false;
  const el = target as TargetLike;
  if (typeof el.closest === 'function') {
    return Boolean(el.closest('button, a, [role="menuitem"], [role="dialog"]'));
  }
  const tag = typeof el.tagName === 'string' ? el.tagName.toUpperCase() : '';
  return tag === 'BUTTON' || tag === 'A';
}

export function isNodeCardTarget(target: EventTarget | null | undefined): boolean {
  if (!target || typeof target !== 'object') return false;
  const el = target as TargetLike;
  if (typeof el.hasAttribute === 'function' && el.hasAttribute('data-node-card')) {
    return true;
  }
  if (typeof el.getAttribute === 'function' && el.getAttribute('data-node-card') !== null) {
    return true;
  }
  return false;
}

export function resolveSemanticEdgeStyle(
  edgeData?: SpatialEdgeData,
  isDimmed = false
): ResolvedEdgeStyle {
  const isCross = edgeData?.kind === 'crosslink';
  const isProposed = edgeData?.proposalStatus === 'proposed';
  const relation = edgeData?.relation || 'bridges';
  const branchQuestion = edgeData?.branchQuestion?.trim() || '';
  const crossLabel = edgeData?.label?.trim() || '';

  const stroke = isProposed
    ? 'var(--mw-amber)'
    : isCross
      ? RELATION_STROKE[relation] || 'var(--mw-signal-blue)'
      : 'var(--mw-border-strong)';

  const pillTextColor = isProposed
    ? 'var(--mw-amber-ink)'
    : isCross
      ? RELATION_TEXT[relation] || 'var(--mw-signal-blue)'
      : 'var(--mw-header-ink)';

  let pillText: string | null = null;
  let pillVariant: EdgePillVariant = null;

  if (branchQuestion) {
    pillText = truncatePillText(branchQuestion);
    pillVariant = 'question';
  } else if (isCross && crossLabel) {
    pillText = crossLabel;
    pillVariant = isProposed ? 'proposed' : 'crosslink';
  }

  return {
    stroke,
    strokeWidth: isCross || isProposed || Boolean(branchQuestion) ? 2.2 : 2,
    strokeDasharray: isCross || isProposed ? '6 4' : undefined,
    strokeLinecap: 'round',
    opacity: isDimmed ? 0.18 : isCross || isProposed ? 0.92 : 0.85,
    curvature: isCross ? 0.35 : 0.25,
    isCross,
    isProposed,
    pillText,
    pillVariant,
    pillTextColor,
  };
}
