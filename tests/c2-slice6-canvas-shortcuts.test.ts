import { describe, expect, it } from 'vitest';
import {
  BRANCH_QUESTION_PRESETS,
  getZoomLodTier,
  isEditableTarget,
  isInteractiveControlTarget,
  isNodeCardTarget,
  normalizeBranchQuestion,
  resolveSemanticEdgeStyle,
} from '@/components/canvas/canvas-utils';

describe('Slice C2-6: Canvas Utilities (Zoom LOD, Editable Guard, Edge Styling & Question Presets)', () => {
  it('getZoomLodTier maps exact zoom thresholds to macro, standard, and detail', () => {
    expect(getZoomLodTier(0.2)).toBe('macro');
    expect(getZoomLodTier(0.549)).toBe('macro');
    expect(getZoomLodTier(0.55)).toBe('standard');
    expect(getZoomLodTier(0.85)).toBe('standard');
    expect(getZoomLodTier(1.049)).toBe('standard');
    expect(getZoomLodTier(1.05)).toBe('detail');
    expect(getZoomLodTier(1.8)).toBe('detail');
    expect(getZoomLodTier(Number.NaN)).toBe('standard');
    expect(getZoomLodTier(Number.POSITIVE_INFINITY)).toBe('standard');
  });

  it('isEditableTarget accurately detects inputs, textareas, selects, and contenteditable elements', () => {
    expect(isEditableTarget(null)).toBe(false);
    expect(isEditableTarget(undefined)).toBe(false);

    expect(isEditableTarget({ tagName: 'INPUT' } as unknown as EventTarget)).toBe(true);
    expect(isEditableTarget({ tagName: 'textarea' } as unknown as EventTarget)).toBe(true);
    expect(isEditableTarget({ tagName: 'SELECT' } as unknown as EventTarget)).toBe(true);
    expect(
      isEditableTarget({ tagName: 'DIV', isContentEditable: true } as unknown as EventTarget)
    ).toBe(true);
    expect(
      isEditableTarget({
        tagName: 'SPAN',
        getAttribute: (k: string) => (k === 'contenteditable' ? '' : null),
      } as unknown as EventTarget)
    ).toBe(true);
    expect(
      isEditableTarget({
        tagName: 'SPAN',
        getAttribute: (k: string) => (k === 'contenteditable' ? 'false' : null),
      } as unknown as EventTarget)
    ).toBe(false);
    expect(
      isEditableTarget({
        tagName: 'SPAN',
        getAttribute: (k: string) => (k === 'contenteditable' ? 'FALSE' : null),
      } as unknown as EventTarget)
    ).toBe(false);
    expect(
      isEditableTarget({
        tagName: 'SPAN',
        getAttribute: (k: string) => (k === 'contenteditable' ? 'inherit' : null),
      } as unknown as EventTarget)
    ).toBe(false);
    expect(
      isEditableTarget({
        tagName: 'SPAN',
        closest: (sel: string) => (sel.includes('contenteditable="true"') ? {} : null),
      } as unknown as EventTarget)
    ).toBe(true);
    expect(
      isEditableTarget({ tagName: 'DIV', isContentEditable: false } as unknown as EventTarget)
    ).toBe(false);
    expect(isEditableTarget({ tagName: 'BUTTON' } as unknown as EventTarget)).toBe(false);
  });

  it('isInteractiveControlTarget detects nested buttons, links, and menu items', () => {
    expect(isInteractiveControlTarget(null)).toBe(false);
    expect(
      isInteractiveControlTarget({
        tagName: 'BUTTON',
        closest: () => ({}),
      } as unknown as EventTarget)
    ).toBe(true);
    expect(
      isInteractiveControlTarget({
        tagName: 'DIV',
        closest: () => null,
      } as unknown as EventTarget)
    ).toBe(false);
    expect(
      isNodeCardTarget({
        hasAttribute: (k: string) => k === 'data-node-card',
      } as unknown as EventTarget)
    ).toBe(true);
    expect(
      isNodeCardTarget({
        hasAttribute: () => false,
        getAttribute: () => null,
      } as unknown as EventTarget)
    ).toBe(false);
  });

  it('resolveSemanticEdgeStyle returns Civic Transit curved edge styles and dims cleanly', () => {
    const accepted = resolveSemanticEdgeStyle({ kind: 'hierarchy', level: 1 }, false);
    expect(accepted).toMatchObject({
      stroke: 'var(--mw-border-strong)',
      strokeDasharray: undefined,
      strokeLinecap: 'round',
      curvature: 0.25,
      isProposed: false,
      isCross: false,
      pillText: null,
      pillVariant: null,
      opacity: 0.85,
    });

    const acceptedQ = resolveSemanticEdgeStyle(
      { kind: 'hierarchy', level: 1, branchQuestion: 'Why did this happen?' },
      false
    );
    expect(acceptedQ.pillVariant).toBe('question');
    expect(acceptedQ.pillText).toBe('Why did this happen?');

    const longQuestion = 'Why did the original Transformer architecture discard recurrence?';
    expect(longQuestion.length).toBeGreaterThan(42);
    const truncatedQ = resolveSemanticEdgeStyle(
      { kind: 'hierarchy', level: 1, branchQuestion: longQuestion },
      false
    );
    expect(truncatedQ.pillText?.length).toBeLessThanOrEqual(42);
    expect(truncatedQ.pillText?.endsWith('...')).toBe(true);

    const proposedQ = resolveSemanticEdgeStyle(
      { kind: 'hierarchy', proposalStatus: 'proposed', branchQuestion: 'Who disagrees?' },
      false
    );
    expect(proposedQ).toMatchObject({
      isProposed: true,
      stroke: 'var(--mw-amber)',
      strokeDasharray: '6 4',
      pillVariant: 'question',
      pillText: 'Who disagrees?',
    });

    const contradiction = resolveSemanticEdgeStyle(
      { kind: 'crosslink', relation: 'contradicts', label: 'opposes' },
      false
    );
    expect(contradiction).toMatchObject({
      isCross: true,
      stroke: 'var(--mw-crimson)',
      strokeDasharray: '6 4',
      curvature: 0.35,
      pillVariant: 'crosslink',
      pillText: 'opposes',
    });

    const proposedCross = resolveSemanticEdgeStyle(
      { kind: 'crosslink', relation: 'bridges', label: 'suggested', proposalStatus: 'proposed' },
      false
    );
    expect(proposedCross).toMatchObject({
      isProposed: true,
      stroke: 'var(--mw-amber)',
      strokeDasharray: '6 4',
      pillVariant: 'proposed',
      pillText: 'suggested',
      pillTextColor: 'var(--mw-amber-ink)',
    });

    const dimmed = resolveSemanticEdgeStyle({ kind: 'hierarchy', level: 1 }, true);
    expect(dimmed.opacity).toBe(0.18);
  });

  it('exposes exact 4 branch question presets and normalizes custom questions within 1..240 chars', () => {
    expect(BRANCH_QUESTION_PRESETS).toEqual([
      'Why did this happen?',
      'What came next?',
      'Who disagrees?',
      'What should I know first?',
    ]);
    expect(normalizeBranchQuestion('  Why?  ')).toBe('Why?');
    expect(normalizeBranchQuestion('   ')).toBeNull();
    expect(normalizeBranchQuestion('a'.repeat(240))).toBe('a'.repeat(240));
    expect(normalizeBranchQuestion('a'.repeat(241))).toBeNull();
  });
});
