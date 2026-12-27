'use client';

import { useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Clock,
  FileText,
  KeyRound,
  Moon,
  Play,
  ShieldCheck,
  Sun,
  Trash2,
  Upload,
  Youtube,
} from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import type { MindMapWorkspace } from '@/lib/schemas';
import { flattenNodesOutline, useWorkspaceStore } from '@/store/workspace-store';
import MultiSourceTray from './MultiSourceTray';

function formatRelativeTime(ts: number): string {
  const diffMins = Math.floor((Date.now() - ts) / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHrs = Math.floor(diffMins / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  return new Date(ts).toLocaleDateString();
}

export default function StudioLaunchpad() {
  const {
    savedWorkspaces,
    serverAiReady,
    byokConfig,
    isWeaving,
    isInitializing,
    errorMessage,
    dismissError,
    setByokModalOpen,
    loadDemoWorkspace,
    openSavedWorkspace,
    deleteSavedWorkspace,
    importWorkspaceJson,
    weaveNewWorkspace,
  } = useWorkspaceStore(
    useShallow((s) => ({
      savedWorkspaces: s.savedWorkspaces,
      serverAiReady: s.serverAiReady,
      byokConfig: s.byokConfig,
      isWeaving: s.isWeaving,
      isInitializing: s.isInitializing,
      errorMessage: s.errorMessage,
      dismissError: s.dismissError,
      setByokModalOpen: s.setByokModalOpen,
      loadDemoWorkspace: s.loadDemoWorkspace,
      openSavedWorkspace: s.openSavedWorkspace,
      deleteSavedWorkspace: s.deleteSavedWorkspace,
      importWorkspaceJson: s.importWorkspaceJson,
      weaveNewWorkspace: s.weaveNewWorkspace,
    }))
  );

  const importInputRef = useRef<HTMLInputElement>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const toggleTheme = () => {
    const nextDark = !document.documentElement.classList.contains('dark');
    document.documentElement.classList.toggle('dark', nextDark);
    localStorage.setItem('mindweave_theme_v1', nextDark ? 'dark' : 'light');
  };

  const handleImportJson = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    await importWorkspaceJson(text);
  };

  const aiReady = Boolean(serverAiReady || byokConfig.explicitlyConfigured);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Jet-Black Enamel Top Bar */}
      <header
        className="sticky top-0 z-30 border-b-2"
        style={{
          backgroundColor: 'var(--mw-header)',
          borderColor: 'var(--mw-header-border)',
          color: 'var(--mw-header-ink)',
        }}
      >
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 h-[52px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <svg width="26" height="26" viewBox="0 0 28 28" aria-hidden="true">
              <rect
                width="28"
                height="28"
                rx="5"
                fill="var(--mw-header-ink)"
              />
              <path
                d="M7.5 14C12 14 13 8.5 19.5 8.5"
                stroke="var(--mw-signal-blue)"
                strokeWidth="2.4"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M7.5 14C12 14 13 19.5 19.5 19.5"
                stroke="var(--mw-emerald)"
                strokeWidth="2.4"
                strokeLinecap="round"
                fill="none"
              />
              <circle cx="7.5" cy="14" r="2.6" fill="var(--mw-header)" />
              <circle cx="19.5" cy="8.5" r="2.3" fill="var(--mw-signal-blue)" />
              <circle cx="19.5" cy="19.5" r="2.3" fill="var(--mw-emerald)" />
            </svg>
            <span className="text-base font-extrabold tracking-tight">MindWeave</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setByokModalOpen(true)}
              className="h-9 px-3 rounded-md border text-xs font-bold inline-flex items-center gap-2 hover:opacity-90"
              style={{
                backgroundColor: 'transparent',
                borderColor: 'var(--mw-header-border)',
                color: 'var(--mw-header-ink)',
              }}
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{
                  backgroundColor: aiReady ? 'var(--mw-emerald)' : 'var(--mw-amber)',
                }}
                aria-hidden="true"
              />
              <KeyRound className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate max-w-[160px]">
                {serverAiReady
                  ? `AI: ${byokConfig.explicitlyConfigured ? byokConfig.provider : 'Server Ready'}`
                  : byokConfig.explicitlyConfigured
                    ? `AI: ${byokConfig.provider}`
                    : 'Configure AI Key'}
              </span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="w-9 h-9 rounded-md border flex items-center justify-center hover:opacity-90"
              style={{
                backgroundColor: 'transparent',
                borderColor: 'var(--mw-header-border)',
                color: 'var(--mw-header-ink)',
              }}
              aria-label="Toggle color theme"
            >
              <Sun className="w-4 h-4 hidden dark:block" aria-hidden="true" />
              <Moon className="w-4 h-4 block dark:hidden" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main id="main-workspace" className="flex-1">
        {/* Error Banner (Partial Error State) */}
        {errorMessage && (
          <div className="max-w-[1380px] mx-auto px-4 sm:px-6 pt-4">
            <div
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-md border-2 text-sm"
              style={{
                backgroundColor: 'var(--mw-crimson-bg)',
                borderColor: 'var(--mw-crimson)',
                color: 'var(--mw-crimson)',
              }}
              role="alert"
            >
              <span className="font-semibold">{errorMessage}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setByokModalOpen(true)}
                  className="px-2.5 py-1 rounded-sm border-2 text-xs font-bold"
                  style={{
                    borderColor: 'var(--mw-crimson)',
                    backgroundColor: 'var(--mw-card)',
                    color: 'var(--mw-crimson)',
                  }}
                >
                  Open AI Settings
                </button>
                <button
                  type="button"
                  onClick={dismissError}
                  className="text-xs font-bold underline"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Warm Matte-Stone Hero */}
        <section className="mw-stone-grid">
          <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-10 lg:py-14">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
              {/* Left 6 columns: Core Thesis + Multi-Source Synthesis Tray */}
              <div className="lg:col-span-6 space-y-5">
                <h1
                  className="text-4xl sm:text-5xl font-extrabold leading-[1.04] tracking-[-0.03em] text-balance"
                  style={{ color: 'var(--mw-ink)' }}
                >
                  Follow every question across papers, lectures, and notes.
                </h1>

                <p
                  className="text-base font-medium leading-relaxed max-w-xl"
                  style={{ color: 'var(--mw-muted)' }}
                >
                  Combine up to 5 sources into one spatial map. Anchor concepts to exact PDF pages
                  and video timestamps, stage AI branch proposals without overwriting your work, and
                  keep a clickable trail back.
                </p>

                <MultiSourceTray isWeaving={isWeaving} onWeave={weaveNewWorkspace} />

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => void loadDemoWorkspace()}
                    className="h-11 px-4 rounded-md border-2 text-sm font-bold inline-flex items-center gap-2 transition-colors hover:opacity-90"
                    style={{
                      backgroundColor: 'var(--mw-card)',
                      borderColor: 'var(--mw-border-strong)',
                      color: 'var(--mw-ink)',
                    }}
                  >
                    <Play className="w-3.5 h-3.5" style={{ color: 'var(--mw-emerald)' }} aria-hidden="true" />
                    Open Interactive Flagship Demo
                  </button>
                  <span className="text-xs font-mono" style={{ color: 'var(--mw-muted)' }}>
                    Local IndexedDB · Offline demo or BYOK
                  </span>
                </div>
              </div>

              {/* Right 6 columns: Curved-Bezier Civic Transit Mini-Map Preview */}
              <div className="lg:col-span-6">
                <div
                  className="rounded-md border-2 overflow-hidden"
                  style={{
                    backgroundColor: 'var(--mw-bg)',
                    borderColor: 'var(--mw-border-strong)',
                  }}
                >
                  {/* Mini Enamel Studio Header */}
                  <div
                    className="px-3.5 py-2.5 border-b-2 flex flex-wrap items-center justify-between gap-2"
                    style={{
                      backgroundColor: 'var(--mw-header)',
                      borderColor: 'var(--mw-header-border)',
                      color: 'var(--mw-header-ink)',
                    }}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs font-bold truncate">Transformer Architecture</span>
                      <span
                        className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-sm border shrink-0"
                        style={{
                          borderColor: 'var(--mw-header-border)',
                          color: 'var(--mw-amber)',
                        }}
                      >
                        Interactive Sample
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 font-mono text-[10px]">
                      <span
                        className="px-2 py-0.5 rounded-sm border"
                        style={{
                          borderColor: 'var(--mw-header-border)',
                          color: 'var(--mw-header-muted)',
                        }}
                      >
                        Balanced ELK
                      </span>
                      <span
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold"
                        style={{
                          backgroundColor: 'var(--mw-emerald)',
                          color: 'var(--mw-primary-ink)',
                        }}
                      >
                        <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                        Source-Only ON
                      </span>
                    </div>
                  </div>

                  {/* Curved Bezier Route Map Preview */}
                  <div className="relative p-4 sm:p-5 mw-stone-grid">
                    {/* Smooth Cubic Bezier Connector Geometry (desktop non-scaling strokes) */}
                    <svg
                      className="hidden sm:block absolute inset-0 w-full h-full pointer-events-none"
                      viewBox="0 0 600 310"
                      preserveAspectRatio="xMidYMid slice"
                      aria-hidden="true"
                    >
                      <path
                        d="M 224 88 C 282 88, 286 68, 340 68"
                        stroke="var(--mw-signal-blue)"
                        strokeWidth="2.8"
                        strokeLinecap="round"
                        vectorEffect="non-scaling-stroke"
                        fill="none"
                      />
                      <circle
                        cx="340"
                        cy="68"
                        r="4"
                        fill="var(--mw-card)"
                        stroke="var(--mw-signal-blue)"
                        strokeWidth="2.2"
                        vectorEffect="non-scaling-stroke"
                      />
                      <path
                        d="M 224 102 C 284 102, 272 178, 336 178"
                        stroke="var(--mw-amber)"
                        strokeWidth="2.4"
                        strokeDasharray="6 5"
                        strokeLinecap="round"
                        vectorEffect="non-scaling-stroke"
                        fill="none"
                      />
                      <path
                        d="M 118 148 C 118 222, 130 258, 178 258"
                        stroke="var(--mw-crimson)"
                        strokeWidth="2.2"
                        strokeDasharray="5 5"
                        strokeLinecap="round"
                        vectorEffect="non-scaling-stroke"
                        fill="none"
                      />
                    </svg>

                    <div className="relative grid grid-cols-1 sm:grid-cols-12 sm:gap-4 items-start">
                      {/* Root L0 Hub Node */}
                      <div className="sm:col-span-5 sm:mt-4">
                        <div
                          className="rounded-md border-2 p-3.5"
                          style={{
                            backgroundColor: 'var(--mw-hub-bg)',
                            borderColor: 'var(--mw-border-strong)',
                            color: 'var(--mw-header-ink)',
                          }}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <span
                              className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-sm"
                              style={{
                                backgroundColor: 'var(--mw-signal-blue)',
                                color: 'var(--mw-primary-ink)',
                              }}
                            >
                              L0 HUB
                            </span>
                            <span
                              className="font-mono text-[10px]"
                              style={{ color: 'var(--mw-header-muted)' }}
                            >
                              3 sources
                            </span>
                          </div>
                          <div className="text-sm font-extrabold leading-snug">
                            Scaled Dot-Product Attention
                          </div>
                          <p
                            className="text-xs mt-1 leading-snug"
                            style={{ color: 'var(--mw-header-muted)' }}
                          >
                            Projects Q, K, V matrices and scales by 1/sqrt(d_k) before softmax.
                          </p>
                        </div>
                      </div>

                      {/* Mobile vertical curved Bezier connector (Hub -> Evidence) */}
                      <svg
                        className="sm:hidden w-full h-6 pointer-events-none"
                        viewBox="0 0 240 24"
                        fill="none"
                        aria-hidden="true"
                      >
                        <path
                          d="M 60 0 C 60 14, 120 10, 120 24"
                          stroke="var(--mw-signal-blue)"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                        />
                        <circle
                          cx="120"
                          cy="20"
                          r="3.5"
                          fill="var(--mw-card)"
                          stroke="var(--mw-signal-blue)"
                          strokeWidth="2"
                        />
                      </svg>

                      {/* Right Route Destinations */}
                      <div className="sm:col-span-7 space-y-0 sm:space-y-3.5">
                        {/* Accepted Evidence Node */}
                        <div
                          className="rounded-md border-2 p-3 space-y-2"
                          style={{
                            backgroundColor: 'var(--mw-card)',
                            borderColor: 'var(--mw-border-strong)',
                          }}
                        >
                          <div className="flex flex-wrap gap-1.5 font-mono text-[10px] font-bold">
                            <span
                              className="px-1.5 py-0.5 rounded-sm border"
                              style={{
                                backgroundColor: 'var(--mw-cite-bg)',
                                borderColor: 'var(--mw-cite-border)',
                                color: 'var(--mw-cite-ink)',
                              }}
                            >
                              Page 3 · Sec 3.2.1
                            </span>
                            <span
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm"
                              style={{
                                backgroundColor: 'var(--mw-crimson-bg)',
                                color: 'var(--mw-crimson)',
                              }}
                            >
                              <Play className="w-2.5 h-2.5 fill-current" aria-hidden="true" />
                              04:12
                            </span>
                            <span
                              className="px-1.5 py-0.5 rounded-sm"
                              style={{
                                backgroundColor: 'var(--mw-emerald-bg)',
                                color: 'var(--mw-emerald)',
                              }}
                            >
                              Consensus
                            </span>
                          </div>
                          <div className="text-xs font-bold">Variance Stabilization</div>
                          <p className="text-[11px] leading-snug" style={{ color: 'var(--mw-muted)' }}>
                            Keeps dot-product variance near 1 so softmax gradients never stall.
                          </p>
                        </div>

                        {/* Mobile vertical curved dashed amber connector (Evidence -> Proposal) */}
                        <svg
                          className="sm:hidden w-full h-6 pointer-events-none"
                          viewBox="0 0 240 24"
                          fill="none"
                          aria-hidden="true"
                        >
                          <path
                            d="M 120 0 C 120 12, 82 12, 82 24"
                            stroke="var(--mw-amber)"
                            strokeWidth="2.2"
                            strokeDasharray="5 4"
                            strokeLinecap="round"
                          />
                        </svg>

                        {/* Question Pill + Staged AI Proposal Node */}
                        <div className="space-y-1.5">
                          <div
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-mono text-[10px] font-bold border"
                            style={{
                              backgroundColor: 'var(--mw-header)',
                              borderColor: 'var(--mw-amber)',
                              color: 'var(--mw-header-ink)',
                            }}
                          >
                            <span style={{ color: 'var(--mw-amber)' }}>?</span>
                            Why scale by sqrt(d_k)?
                          </div>
                          <div className="mw-card-proposal p-3 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className="font-mono text-[10px] font-bold"
                                style={{ color: 'var(--mw-amber-ink)' }}
                              >
                                STAGED AI PROPOSAL
                              </span>
                              <div className="flex items-center gap-1 text-[10px] font-bold">
                                <span
                                  className="px-2 py-0.5 rounded-sm"
                                  style={{
                                    backgroundColor: 'var(--mw-emerald)',
                                    color: 'var(--mw-primary-ink)',
                                  }}
                                >
                                  Accept Branch
                                </span>
                                <span
                                  className="px-1.5 py-0.5 rounded-sm border"
                                  style={{
                                    borderColor: 'var(--mw-border-strong)',
                                    color: 'var(--mw-ink)',
                                  }}
                                >
                                  Discard
                                </span>
                              </div>
                            </div>
                            <div className="text-xs font-bold">Large d_k Saturation Risk</div>
                            <p
                              className="text-[11px] leading-snug"
                              style={{ color: 'var(--mw-muted)' }}
                            >
                              Unscaled logits grow linearly with d_k, pushing softmax into flat tails.
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Mobile vertical curved dashed crimson connector (Proposal -> Tension) */}
                    <svg
                      className="sm:hidden w-full h-6 pointer-events-none"
                      viewBox="0 0 240 24"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M 82 0 C 82 12, 138 12, 138 24"
                        stroke="var(--mw-crimson)"
                        strokeWidth="2.2"
                        strokeDasharray="5 4"
                        strokeLinecap="round"
                      />
                    </svg>

                    {/* Cross-Source Tension Strip */}
                    <div
                      className="relative sm:mt-4 sm:ml-14 rounded-md border-2 px-3 py-2 flex flex-wrap items-center justify-between gap-2"
                      style={{
                        backgroundColor: 'var(--mw-card)',
                        borderColor: 'var(--mw-crimson)',
                      }}
                    >
                      <span className="text-[11px] font-medium">
                        <strong className="font-bold">Cross-Source Tension:</strong> Paper O(n²)
                        matrix vs. FlashAttention SRAM tiling
                      </span>
                      <span
                        className="px-2 py-0.5 rounded-sm font-mono text-[10px] font-bold"
                        style={{
                          backgroundColor: 'var(--mw-crimson-bg)',
                          color: 'var(--mw-crimson)',
                        }}
                      >
                        Contradicts
                      </span>
                    </div>
                  </div>

                  {/* Mini Jet-Black Exploration Trail Bar */}
                  <div
                    className="px-3.5 py-2 border-t-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]"
                    style={{
                      backgroundColor: 'var(--mw-header)',
                      borderColor: 'var(--mw-header-border)',
                      color: 'var(--mw-header-muted)',
                    }}
                  >
                    <span className="inline-flex items-center gap-1 truncate">
                      <strong style={{ color: 'var(--mw-header-ink)' }}>Trail:</strong>
                      <span>Root</span>
                      <ArrowRight className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                      <span>Attention</span>
                      <ArrowRight className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                      <span>Variance</span>
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span>Focus Path</span>
                      <span
                        className="px-1.5 py-0.5 rounded-sm font-bold"
                        style={{
                          backgroundColor: 'var(--mw-amber)',
                          color: '#141517',
                        }}
                      >
                        Later (2)
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Local Saved Library Section */}
        <section
          className="border-t-2 py-10"
          style={{
            borderColor: 'var(--mw-border-strong)',
            backgroundColor: 'var(--mw-panel)',
          }}
        >
          <div className="max-w-[1380px] mx-auto px-4 sm:px-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold tracking-tight">Local Workspaces</h2>
                <p className="text-sm font-medium" style={{ color: 'var(--mw-muted)' }}>
                  Stored privately in your browser IndexedDB with portable JSON & Obsidian Canvas
                  exports.
                </p>
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => importInputRef.current?.click()}
                  className="h-10 px-3.5 rounded-md border-2 text-xs font-bold inline-flex items-center gap-1.5"
                  style={{
                    backgroundColor: 'var(--mw-card)',
                    borderColor: 'var(--mw-border-strong)',
                    color: 'var(--mw-ink)',
                  }}
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  Import .mindweave.json
                </button>
                <input
                  ref={importInputRef}
                  type="file"
                  accept=".json,.mindweave.json"
                  className="hidden"
                  onChange={(e) => {
                    void handleImportJson(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </div>
            </div>

            {isInitializing ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="h-36 rounded-md border-2 animate-pulse"
                    style={{
                      backgroundColor: 'var(--mw-card)',
                      borderColor: 'var(--mw-border)',
                    }}
                  />
                ))}
              </div>
            ) : savedWorkspaces.length === 0 ? (
              <div
                className="rounded-md border-2 p-8 text-center space-y-3"
                style={{
                  backgroundColor: 'var(--mw-card)',
                  borderColor: 'var(--mw-border-strong)',
                }}
              >
                <BookOpen className="w-8 h-8 mx-auto" style={{ color: 'var(--mw-signal-blue)' }} aria-hidden="true" />
                <h3 className="text-base font-bold">No local workspaces yet</h3>
                <p className="text-sm max-w-md mx-auto" style={{ color: 'var(--mw-muted)' }}>
                  Weave a topic, YouTube lecture, or PDF above — or open the Interactive Flagship
                  Demo to explore multi-source citations, curved routes, and Feynman grading.
                </p>
                <button
                  type="button"
                  onClick={() => void loadDemoWorkspace()}
                  className="h-9 px-4 rounded-md border-2 text-xs font-bold inline-flex items-center gap-1.5"
                  style={{
                    backgroundColor: 'var(--mw-primary)',
                    borderColor: 'var(--mw-border-strong)',
                    color: 'var(--mw-primary-ink)',
                  }}
                >
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  Open Demo Workspace
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {savedWorkspaces.map((ws: MindMapWorkspace) => {
                  const nodeCount = flattenNodesOutline(ws.rootNode).length;
                  const isConfirmingDelete = confirmDeleteId === ws.id;
                  return (
                    <div
                      key={ws.id}
                      onMouseLeave={() => {
                        if (isConfirmingDelete) setConfirmDeleteId(null);
                      }}
                      className="mw-card-interactive p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex flex-wrap gap-1.5">
                            {ws.sources.slice(0, 3).map((src) => (
                              <span
                                key={src.id}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm font-mono text-[11px] font-bold"
                                style={{
                                  backgroundColor:
                                    src.type === 'youtube'
                                      ? 'var(--mw-crimson-bg)'
                                      : 'var(--mw-cite-bg)',
                                  color:
                                    src.type === 'youtube'
                                      ? 'var(--mw-crimson)'
                                      : 'var(--mw-cite-ink)',
                                }}
                              >
                                {src.type === 'youtube' ? (
                                  <Youtube className="w-3 h-3" aria-hidden="true" />
                                ) : (
                                  <FileText className="w-3 h-3" aria-hidden="true" />
                                )}
                                {src.type}
                              </span>
                            ))}
                            {ws.groundingMode === 'strict_source' && (
                              <span
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm font-mono text-[10px] font-bold"
                                style={{
                                  backgroundColor: 'var(--mw-emerald-bg)',
                                  color: 'var(--mw-emerald)',
                                }}
                              >
                                Source-Only
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              if (!isConfirmingDelete) {
                                setConfirmDeleteId(ws.id);
                              } else {
                                setConfirmDeleteId(null);
                                void deleteSavedWorkspace(ws.id);
                              }
                            }}
                            onBlur={() => {
                              if (isConfirmingDelete) setConfirmDeleteId(null);
                            }}
                            className="p-1.5 rounded-sm hover:opacity-85 inline-flex items-center gap-1 text-[11px] font-bold border"
                            style={{
                              color: isConfirmingDelete ? 'var(--mw-crimson)' : 'var(--mw-muted)',
                              borderColor: isConfirmingDelete ? 'var(--mw-crimson)' : 'transparent',
                              backgroundColor: isConfirmingDelete ? 'var(--mw-crimson-bg)' : 'transparent',
                            }}
                            aria-label={isConfirmingDelete ? `Confirm delete ${ws.title}` : `Delete ${ws.title}`}
                            title={isConfirmingDelete ? 'Click again to confirm deletion' : 'Delete workspace'}
                          >
                            {isConfirmingDelete ? (
                              <>
                                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Delete?</span>
                              </>
                            ) : (
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                          </button>
                        </div>

                        <h3 className="text-base font-bold leading-snug line-clamp-2">
                          {ws.title}
                        </h3>
                        <p className="text-xs line-clamp-2" style={{ color: 'var(--mw-muted)' }}>
                          {ws.subtitle}
                        </p>
                      </div>

                      <div
                        className="flex items-center justify-between pt-2.5 border-t text-xs"
                        style={{ borderColor: 'var(--mw-border)' }}
                      >
                        <span
                          className="inline-flex items-center gap-1 font-mono"
                          style={{ color: 'var(--mw-muted)' }}
                        >
                          <Clock className="w-3 h-3" aria-hidden="true" />
                          {formatRelativeTime(ws.updatedAt)} · {nodeCount} nodes
                        </span>
                        <button
                          type="button"
                          onClick={() => openSavedWorkspace(ws)}
                          className="h-8 px-3 rounded-md border font-bold text-xs"
                          style={{
                            backgroundColor: 'var(--mw-primary)',
                            borderColor: 'var(--mw-border-strong)',
                            color: 'var(--mw-primary-ink)',
                          }}
                        >
                          Open Studio
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
