'use client';

import { useEffect } from 'react';
import { AlertTriangle, Download, RotateCcw } from 'lucide-react';

export default function GlobalErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('MindWeave fatal boundary:', error.message);
  }, [error]);

  const handleEmergencyBackup = () => {
    try {
      const raw = window.localStorage.getItem('mindweave_workspaces_v1') || '[]';
      const blob = new Blob([raw], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mindweave-emergency-backup-${Date.now()}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      // Best-effort browser backup
    }
  };

  return (
    <main
      id="main-workspace"
      className="mw-stone-grid min-h-screen flex items-center justify-center p-6"
      style={{ color: 'var(--mw-ink)' }}
    >
      <div
        className="w-full max-w-md rounded-[6px] border-2 p-6 space-y-4"
        style={{
          backgroundColor: 'var(--mw-card)',
          borderColor: 'var(--mw-crimson)',
          boxShadow: 'var(--mw-shadow-lift)',
        }}
        role="alert"
      >
        <div className="flex items-start gap-3">
          <div
            className="w-10 h-10 rounded-[4px] border-2 flex items-center justify-center flex-shrink-0"
            style={{
              backgroundColor: 'var(--mw-crimson-bg)',
              borderColor: 'var(--mw-crimson)',
              color: 'var(--mw-crimson)',
            }}
          >
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-[-0.02em] leading-tight">
              Studio encountered an unexpected fault
            </h1>
            <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--mw-muted)' }}>
              Your local IndexedDB & browser workspaces remain intact. Retry rendering or download
              a JSON backup of your saved maps.
            </p>
          </div>
        </div>

        <div
          className="rounded-[4px] border-2 p-3 font-mono text-xs break-words"
          style={{
            backgroundColor: 'var(--mw-bg)',
            borderColor: 'var(--mw-border)',
            color: 'var(--mw-crimson)',
          }}
        >
          {error.message || 'Unhandled client rendering error.'}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={handleEmergencyBackup}
            className="min-h-10 px-3.5 rounded-[6px] border-2 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            style={{
              backgroundColor: 'var(--mw-bg)',
              borderColor: 'var(--mw-border-strong)',
              color: 'var(--mw-ink)',
            }}
          >
            <Download className="w-3.5 h-3.5" />
            Backup Local Maps (.json)
          </button>

          <button
            type="button"
            onClick={reset}
            className="min-h-10 px-4 rounded-[6px] border-2 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            style={{
              backgroundColor: 'var(--mw-header)',
              borderColor: 'var(--mw-border-strong)',
              color: 'var(--mw-header-ink)',
            }}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Retry Workspace
          </button>
        </div>
      </div>
    </main>
  );
}
