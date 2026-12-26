'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { Loader2 } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import ByokSettingsModal from '@/components/ByokSettingsModal';
import StudioLaunchpad from '@/components/StudioLaunchpad';
import { isEditableTarget } from '@/components/canvas/canvas-utils';
import CanvasSpotlightBar from '@/components/studio/CanvasSpotlightBar';
import LeftSourceAndSyncDrawer from '@/components/studio/LeftSourceAndSyncDrawer';
import RightCognitiveDock from '@/components/studio/RightCognitiveDock';
import StudioHeader from '@/components/studio/StudioHeader';
import WalkthroughAndStudyBar from '@/components/studio/WalkthroughAndStudyBar';
import { resolveStudioShortcut } from '@/components/studio/studio-ui-helpers';
import type { SpatialFlowEdge, SpatialFlowNode } from '@/lib/layout/spatial-engine';
import { useWorkspaceStore } from '@/store/workspace-store';

const SpatialCanvas = dynamic(() => import('@/components/canvas/SpatialCanvas'), {
  ssr: false,
  loading: () => (
    <div
      className="w-full h-full flex items-center justify-center p-6 mw-stone-grid"
      role="status"
      aria-label="Loading spatial canvas"
    >
      <div
        className="w-full max-w-md rounded-[6px] border-2 p-5 space-y-3 animate-pulse"
        style={{ backgroundColor: 'var(--mw-card)', borderColor: 'var(--mw-border-strong)' }}
      >
        <div className="h-4 w-44 rounded-[4px]" style={{ backgroundColor: 'var(--mw-panel)' }} />
        <div className="h-3 w-full rounded-[4px]" style={{ backgroundColor: 'var(--mw-putty)' }} />
        <div className="h-3 w-4/5 rounded-[4px]" style={{ backgroundColor: 'var(--mw-putty)' }} />
      </div>
    </div>
  ),
});

export default function HomePage() {
  const {
    view,
    workspace,
    byokModalOpen,
    spotlightOpen,
    pendingJobs,
    errorMessage,
    toastMessage,
    initStore,
    dismissError,
    setByokModalOpen,
    setSpotlightOpen,
    clearSpotlight,
    undo,
    redo,
    showToast,
  } = useWorkspaceStore(
    useShallow((s) => ({
      view: s.view,
      workspace: s.workspace,
      byokModalOpen: s.byokModalOpen,
      spotlightOpen: s.spotlightOpen,
      pendingJobs: s.pendingJobs,
      errorMessage: s.errorMessage,
      toastMessage: s.toastMessage,
      initStore: s.initStore,
      dismissError: s.dismissError,
      setByokModalOpen: s.setByokModalOpen,
      setSpotlightOpen: s.setSpotlightOpen,
      clearSpotlight: s.clearSpotlight,
      undo: s.undo,
      redo: s.redo,
      showToast: s.showToast,
    }))
  );

  const [flowNodes, setFlowNodes] = useState<SpatialFlowNode[]>([]);
  const [flowEdges, setFlowEdges] = useState<SpatialFlowEdge[]>([]);

  useEffect(() => {
    void initStore();
  }, [initStore]);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => showToast(null), 3500);
    return () => clearTimeout(t);
  }, [toastMessage, showToast]);

  // Global guarded Studio keyboard shortcuts (Ctrl/Cmd+K, /, Undo/Redo, Escape)
  useEffect(() => {
    if (view !== 'studio' || !workspace) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (byokModalOpen) return;

      if (e.key === 'Escape' && spotlightOpen) {
        if (e.defaultPrevented) return;
        const activeTarget = e.target as HTMLElement | null;
        if (activeTarget?.closest('[role="dialog"], [role="menu"]')) return;
        e.preventDefault();
        clearSpotlight();
        return;
      }

      const action = resolveStudioShortcut(e, isEditableTarget(e.target));
      if (!action) return;

      if (action === 'toggle_spotlight') {
        e.preventDefault();
        setSpotlightOpen(!spotlightOpen);
      } else if (action === 'open_spotlight') {
        e.preventDefault();
        setSpotlightOpen(true);
      } else if (action === 'undo') {
        e.preventDefault();
        undo();
      } else if (action === 'redo') {
        e.preventDefault();
        redo();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    view,
    workspace,
    byokModalOpen,
    spotlightOpen,
    setSpotlightOpen,
    clearSpotlight,
    undo,
    redo,
  ]);

  const activeWorkspaceJobs = useMemo(() => {
    if (!workspace) return [];
    return pendingJobs.filter(
      (job) => !job.workspaceId || job.workspaceId === workspace.id
    );
  }, [pendingJobs, workspace]);

  const handleLayoutReady = useCallback(
    (nodes: SpatialFlowNode[], edges: SpatialFlowEdge[]) => {
      setFlowNodes(nodes);
      setFlowEdges(edges);
    },
    []
  );

  return (
    <>
      {view === 'launchpad' || !workspace ? (
        <StudioLaunchpad />
      ) : (
        <div className="h-[100dvh] w-full flex flex-col overflow-hidden">
          <StudioHeader flowNodes={flowNodes} flowEdges={flowEdges} />

          {errorMessage && (
            <div
              className="px-4 py-2 border-b-2 flex items-center justify-between gap-3 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--mw-crimson-bg)',
                borderColor: 'var(--mw-crimson)',
                color: 'var(--mw-crimson)',
              }}
              role="alert"
            >
              <span className="min-w-0 truncate">{errorMessage}</span>
              <div className="flex items-center gap-3 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => setByokModalOpen(true)}
                  className="underline font-bold"
                >
                  Open AI Settings
                </button>
                <button type="button" onClick={dismissError} className="font-bold underline">
                  Dismiss
                </button>
              </div>
            </div>
          )}

          <main id="main-workspace" className="flex-1 min-h-0 flex relative overflow-hidden">
            <LeftSourceAndSyncDrawer />

            <div className="flex-1 min-w-0 flex flex-col relative">
              <CanvasSpotlightBar />

              <div className="flex-1 min-h-0 relative">
                <SpatialCanvas onLayoutReady={handleLayoutReady} />
                <WalkthroughAndStudyBar />

                {activeWorkspaceJobs.length > 0 && (
                  <div
                    role="status"
                    aria-live="polite"
                    className="pointer-events-none absolute top-3 right-3 z-20 px-2.5 py-1.5 rounded-[4px] border-2 inline-flex items-center gap-2 text-[11px] font-bold"
                    style={{
                      backgroundColor: 'var(--mw-header)',
                      borderColor: 'var(--mw-header-border)',
                      color: 'var(--mw-header-ink)',
                      boxShadow: 'var(--mw-shadow-lift)',
                    }}
                  >
                    <Loader2
                      className="w-3.5 h-3.5 animate-spin flex-shrink-0"
                      style={{ color: 'var(--mw-signal-blue)' }}
                      aria-hidden="true"
                    />
                    <span className="max-w-[200px] truncate">
                      {activeWorkspaceJobs.length === 1
                        ? activeWorkspaceJobs[0].label
                        : `${activeWorkspaceJobs.length} background jobs`}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <RightCognitiveDock />
          </main>
        </div>
      )}

      <ByokSettingsModal />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-16 left-1/2 -translate-x-1/2 max-w-[calc(100vw-2rem)] z-50 px-4 py-2 rounded-[6px] border-2 text-xs font-bold text-center"
          style={{
            backgroundColor: 'var(--mw-header)',
            color: 'var(--mw-header-ink)',
            borderColor: 'var(--mw-header-border)',
            boxShadow: 'var(--mw-shadow-lift)',
          }}
        >
          {toastMessage}
        </div>
      )}
    </>
  );
}
