'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowRight, HelpCircle, ShieldCheck, X } from 'lucide-react';
import {
  BRANCH_QUESTION_PRESETS,
  MAX_BRANCH_QUESTION_LENGTH,
  normalizeBranchQuestion,
} from './canvas-utils';

interface BranchQuestionPopoverProps {
  nodeTopic: string;
  isBusy: boolean;
  isStrictSourceOnly: boolean;
  align?: 'left' | 'right';
  onSubmit: (question: string) => void;
  onClose: (restoreFocus?: boolean) => void;
}

export default function BranchQuestionPopover({
  nodeTopic,
  isBusy,
  isStrictSourceOnly,
  align = 'left',
  onSubmit,
  onClose,
}: BranchQuestionPopoverProps) {
  const [customQuestion, setCustomQuestion] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const normalized = normalizeBranchQuestion(customQuestion);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!normalized || isBusy) return;
    onSubmit(normalized);
    onClose(false);
  };

  return (
    <div
      role="dialog"
      aria-label={`Branch by question from ${nodeTopic}`}
      className={`nodrag nopan nowheel absolute top-full mt-2 z-50 w-[276px] rounded-[6px] border-2 p-3 space-y-2.5 cursor-default ${
        align === 'right' ? 'right-0' : 'left-0'
      }`}
      style={{
        backgroundColor: 'var(--mw-card)',
        borderColor: 'var(--mw-border-strong)',
        color: 'var(--mw-ink)',
        boxShadow: 'var(--mw-shadow-lift)',
      }}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onClose(true);
        }
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <HelpCircle className="w-4 h-4 flex-shrink-0" style={{ color: 'var(--mw-amber-ink)' }} />
          <span className="text-xs font-bold tracking-[-0.015em] truncate">
            Branch by Question
          </span>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClose(true);
          }}
          aria-label="Close question popover"
          className="w-6 h-6 rounded-[4px] border-2 inline-flex items-center justify-center flex-shrink-0 cursor-pointer border-[var(--mw-border)] hover:border-[var(--mw-signal-blue)]"
          style={{
            backgroundColor: 'var(--mw-bg)',
            color: 'var(--mw-ink)',
          }}
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-1 gap-1.5">
        {BRANCH_QUESTION_PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            disabled={isBusy}
            onClick={(e) => {
              e.stopPropagation();
              onSubmit(preset);
              onClose(false);
            }}
            className="min-h-[30px] px-2.5 py-1.5 rounded-[4px] border-2 border-[var(--mw-border)] hover:border-[var(--mw-signal-blue)] text-left text-xs font-medium inline-flex items-center justify-between gap-2 transition-colors disabled:opacity-50 cursor-pointer"
            style={{
              backgroundColor: 'var(--mw-bg)',
              color: 'var(--mw-ink)',
            }}
          >
            <span className="truncate">{preset}</span>
            <ArrowRight className="w-3 h-3 flex-shrink-0" style={{ color: 'var(--mw-muted)' }} />
          </button>
        ))}
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-1.5 pt-1 border-t-2"
        style={{ borderColor: 'var(--mw-border)' }}
      >
        <input
          ref={inputRef}
          type="text"
          value={customQuestion}
          maxLength={MAX_BRANCH_QUESTION_LENGTH}
          onChange={(e) => setCustomQuestion(e.target.value)}
          placeholder="Ask a follow-up question..."
          aria-label="Ask a custom follow-up question"
          className="w-full h-9 px-2.5 rounded-[4px] border-2 text-xs font-medium"
          style={{
            backgroundColor: 'var(--mw-bg)',
            borderColor: 'var(--mw-border-strong)',
            color: 'var(--mw-ink)',
          }}
        />
        <div className="flex items-center justify-between gap-2">
          <span
            className="font-mono text-[10px] font-semibold tabular-nums"
            style={{ color: 'var(--mw-muted)' }}
          >
            {customQuestion.length}/{MAX_BRANCH_QUESTION_LENGTH}
          </span>
          <button
            type="submit"
            disabled={!normalized || isBusy}
            className="min-h-[30px] px-3 rounded-[4px] border-2 text-xs font-bold inline-flex items-center gap-1 disabled:opacity-45 cursor-pointer"
            style={{
              backgroundColor: 'var(--mw-header)',
              borderColor: 'var(--mw-border-strong)',
              color: 'var(--mw-header-ink)',
            }}
          >
            <span>Branch</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </form>

      {isStrictSourceOnly && (
        <div
          className="rounded-[4px] border px-2 py-1 text-[11px] font-medium inline-flex items-center gap-1.5 w-full"
          style={{
            backgroundColor: 'var(--mw-emerald-bg)',
            borderColor: 'var(--mw-emerald)',
            color: 'var(--mw-emerald)',
          }}
        >
          <ShieldCheck className="w-3.5 h-3.5 flex-shrink-0" />
          <span>Source-Only ON — answers stay grounded in your sources.</span>
        </div>
      )}
    </div>
  );
}
