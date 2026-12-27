'use client';

import { useEffect, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import {
  ArrowLeft,
  ChevronDown,
  Download,
  Eye,
  GraduationCap,
  KeyRound,
  LayoutGrid,
  Moon,
  PanelLeft,
  PanelRight,
  Radar,
  Redo2,
  Search,
  Share2,
  ShieldCheck,
  Sun,
  Undo2,
} from 'lucide-react';
import {
  downloadRetinaPng,
  downloadSvg,
  downloadTextFile,
  exportToAnkiCsv,
  exportToObsidianCanvas,
} from '@/lib/export/exporters';
import type { SpatialFlowEdge, SpatialFlowNode } from '@/lib/layout/spatial-engine';
import type { LayoutMode } from '@/lib/schemas';
import { encodeWorkspaceHash } from '@/lib/storage/workspace-db';
import { workspaceToMarkdown } from '@/lib/sync/markdown-mermaid';
import {
  resolveDefaultGroundingMode,
  useWorkspaceStore,
} from '@/store/workspace-store';
import { resolveByokStatus } from './studio-ui-helpers';

interface StudioHeaderProps {
  flowNodes: SpatialFlowNode[];
  flowEdges: SpatialFlowEdge[];
}

const LAYOUT_MODES: Array<{ id: LayoutMode; label: string }> = [
  { id: 'balanced', label: 'Balanced' },
  { id: 'logic_tree', label: 'Logic Tree' },
  { id: 'radial', label: 'Radial' },
  { id: 'flowchart', label: 'Flowchart' },
];

export default function StudioHeader({ flowNodes, flowEdges }: StudioHeaderProps) {
  const {
    workspace,
    byokConfig,
    serverAiReady,
    studyMode,
    leftDrawerOpen,
    rightDrawerOpen,
    isScanningBlindSpots,
    historyPast,
    historyFuture,
    spotlightOpen,
    spotlightQuery,
    spotlightFacet,
    setView,
    updateWorkspaceTitle,
    setLayoutMode,
    toggleGroundingMode,
    setStudyMode,
    setLeftDrawer,
    setRightDrawer,
    setByokModalOpen,
    setSpotlightOpen,
    undo,
    redo,
    tidyLayout,
    detectBlindSpots,
    showToast,
  } = useWorkspaceStore(
    useShallow((s) => ({
      workspace: s.workspace,
      byokConfig: s.byokConfig,
      serverAiReady: s.serverAiReady,
      studyMode: s.studyMode,
      leftDrawerOpen: s.leftDrawerOpen,
      rightDrawerOpen: s.rightDrawerOpen,
      isScanningBlindSpots: s.isScanningBlindSpots,
      historyPast: s.historyPast,
      historyFuture: s.historyFuture,
      spotlightOpen: s.spotlightOpen,
      spotlightQuery: s.spotlightQuery,
      spotlightFacet: s.spotlightFacet,
      setView: s.setView,
      updateWorkspaceTitle: s.updateWorkspaceTitle,
      setLayoutMode: s.setLayoutMode,
      toggleGroundingMode: s.toggleGroundingMode,
      setStudyMode: s.setStudyMode,
      setLeftDrawer: s.setLeftDrawer,
      setRightDrawer: s.setRightDrawer,
      setByokModalOpen: s.setByokModalOpen,
      setSpotlightOpen: s.setSpotlightOpen,
      undo: s.undo,
      redo: s.redo,
      tidyLayout: s.tidyLayout,
      detectBlindSpots: s.detectBlindSpots,
      showToast: s.showToast,
    }))
  );

  const [exportOpen, setExportOpen] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!exportOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setExportOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExportOpen(false);
    };
    window.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, [exportOpen]);

  if (!workspace) return null;

  const groundingMode = resolveDefaultGroundingMode(workspace);
  const isStrictSource = groundingMode === 'strict_source';
  const isSpotlightActive = spotlightQuery.trim().length > 0 || spotlightFacet !== 'all';
  const byokStatus = resolveByokStatus(byokConfig, serverAiReady);
  const lastUndoLabel = historyPast[historyPast.length - 1]?.label;
  const lastRedoLabel = historyFuture[historyFuture.length - 1]?.label;

  const toggleTheme = () => {
    const nextDark = !document.documentElement.classList.contains('dark');
    document.documentElement.classList.toggle('dark', nextDark);
    localStorage.setItem('mindweave_theme_v1', nextDark ? 'dark' : 'light');
  };

  const slug =
    workspace.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48) || 'mindweave';

  const handleCopyShareLink = async () => {
    const hash = encodeWorkspaceHash(workspace);
    const fullUrl = `${window.location.origin}${window.location.pathname}${hash}`;
    window.history.replaceState(null, '', hash);
    await navigator.clipboard.writeText(fullUrl).catch(() => {});
    setExportOpen(false);
    showToast('Copied compressed shareable snapshot URL to clipboard');
  };

  const enamelBtnStyle = {
    borderColor: 'var(--mw-header-border)',
    backgroundColor: 'transparent',
    color: 'var(--mw-header-ink)',
  };

  return (
    <header
      className="h-[52px] px-2 sm:px-2.5 flex items-center justify-between gap-1.5 border-b-2 flex-shrink-0 z-30 overflow-hidden"
      style={{
        backgroundColor: 'var(--mw-header)',
        borderColor: 'var(--mw-header-border)',
        color: 'var(--mw-header-ink)',
      }}
    >
      {/* Left: Back, Left Drawer, Editable Title, Source Count */}
      <div className="flex items-center gap-1.5 min-w-0 flex-1 max-w-[230px] 2xl:max-w-[300px]">
        <button
          type="button"
          onClick={() => setView('launchpad')}
          className="w-8 h-8 rounded-[4px] border flex items-center justify-center flex-shrink-0 hover:bg-white/10 transition-colors"
          style={enamelBtnStyle}
          aria-label="Back to launchpad"
          title="Back to Launchpad"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => setLeftDrawer(!leftDrawerOpen)}
          aria-pressed={leftDrawerOpen}
          className="w-8 h-8 rounded-[4px] border flex items-center justify-center flex-shrink-0 transition-colors"
          style={{
            borderColor: leftDrawerOpen ? 'var(--mw-signal-blue)' : 'var(--mw-header-border)',
            backgroundColor: leftDrawerOpen ? 'var(--mw-signal-blue)' : 'transparent',
            color: leftDrawerOpen ? 'var(--mw-primary-ink)' : 'var(--mw-header-ink)',
          }}
          aria-label={leftDrawerOpen ? 'Close sources & sync drawer' : 'Open sources & sync drawer'}
          title="Toggle Sources, Outline & Markdown Sync"
        >
          <PanelLeft className="w-4 h-4" aria-hidden="true" />
        </button>

        {editingTitle ? (
          <input
            type="text"
            autoFocus
            value={titleDraft}
            onChange={(e) => setTitleDraft(e.target.value)}
            onBlur={() => {
              updateWorkspaceTitle(titleDraft);
              setEditingTitle(false);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                updateWorkspaceTitle(titleDraft);
                setEditingTitle(false);
              } else if (e.key === 'Escape') {
                setEditingTitle(false);
              }
            }}
            aria-label="Workspace title"
            className="h-8 px-2 rounded-[4px] border-2 text-sm font-bold w-40 sm:w-52 outline-none"
            style={{
              backgroundColor: 'var(--mw-card)',
              borderColor: 'var(--mw-signal-blue)',
              color: 'var(--mw-ink)',
            }}
          />
        ) : (
          <button
            type="button"
            onClick={() => {
              setTitleDraft(workspace.title);
              setEditingTitle(true);
            }}
            className="text-sm font-bold truncate max-w-[116px] sm:max-w-[160px] xl:max-w-[190px] 2xl:max-w-[240px] text-left hover:underline"
            style={{ color: 'var(--mw-header-ink)' }}
            title={`Rename workspace: ${workspace.title}`}
          >
            {workspace.title}
          </button>
        )}

        <span
          className="hidden 2xl:inline-flex font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded-[4px] border tabular-nums flex-shrink-0"
          style={{
            borderColor: 'var(--mw-header-border)',
            color: 'var(--mw-header-muted)',
          }}
        >
          {workspace.sources.length} src
        </span>
      </div>

      {/* Center: Layout Modes, Source-Only Guardrail, Compact Study Toggles */}
      <div className="hidden lg:flex items-center gap-1.5 flex-shrink-0">
        <div
          className="flex items-center p-0.5 rounded-[4px] border"
          style={{ borderColor: 'var(--mw-header-border)', backgroundColor: '#202329' }}
          role="group"
          aria-label="Spatial layout algorithm"
        >
          {LAYOUT_MODES.map((m) => {
            const active = workspace.layoutMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setLayoutMode(m.id)}
                aria-pressed={active}
                className="h-7 px-1.5 2xl:px-2 rounded-[3px] text-[11px] font-bold whitespace-nowrap transition-colors"
                style={{
                  backgroundColor: active ? 'var(--mw-header-ink)' : 'transparent',
                  color: active ? '#141517' : 'var(--mw-header-muted)',
                }}
              >
                {m.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={toggleGroundingMode}
          aria-pressed={isStrictSource}
          className="h-8 px-2 2xl:px-2.5 rounded-full border text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap flex-shrink-0 transition-colors"
          style={{
            backgroundColor: isStrictSource ? 'var(--mw-emerald)' : '#202329',
            borderColor: isStrictSource ? 'var(--mw-emerald)' : 'var(--mw-header-border)',
            color: isStrictSource ? 'var(--mw-primary-ink)' : 'var(--mw-header-muted)',
          }}
          title={
            isStrictSource
              ? 'Strict Source-Only is ON — AI refuses claims unsupported by your sources. Click to allow Open Explore.'
              : 'Open Explore is ON — AI may draw beyond your sources. Click to enforce Strict Source-Only.'
          }
        >
          <ShieldCheck className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
          <span className="hidden xl:inline">
            {isStrictSource ? 'Source-Only ON' : 'Open Explore'}
          </span>
          <span className="xl:hidden">
            {isStrictSource ? 'Source-Only' : 'Open'}
          </span>
        </button>

        <div
          className="flex items-center p-0.5 rounded-[4px] border"
          style={{ borderColor: 'var(--mw-header-border)', backgroundColor: '#202329' }}
          role="group"
          aria-label="Study mode toggles"
        >
          <button
            type="button"
            onClick={() => setStudyMode(studyMode === 'cloze' ? 'explore' : 'cloze')}
            aria-pressed={studyMode === 'cloze'}
            aria-label="Toggle Active Recall Cloze Mode"
            className="h-7 px-1.5 2xl:px-2 rounded-[3px] text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap transition-colors"
            style={{
              backgroundColor: studyMode === 'cloze' ? 'var(--mw-signal-blue)' : 'transparent',
              color:
                studyMode === 'cloze' ? 'var(--mw-primary-ink)' : 'var(--mw-header-muted)',
            }}
            title="Toggle Active Recall Cloze Mode"
          >
            <Eye className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
            <span className="hidden xl:inline">Recall</span>
          </button>
          <button
            type="button"
            onClick={() =>
              setStudyMode(studyMode === 'walkthrough' ? 'explore' : 'walkthrough')
            }
            aria-pressed={studyMode === 'walkthrough'}
            aria-label="Toggle Guided Story Walkthrough"
            className="h-7 px-1.5 2xl:px-2 rounded-[3px] text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap transition-colors"
            style={{
              backgroundColor:
                studyMode === 'walkthrough' ? 'var(--mw-signal-blue)' : 'transparent',
              color:
                studyMode === 'walkthrough'
                  ? 'var(--mw-primary-ink)'
                  : 'var(--mw-header-muted)',
            }}
            title="Toggle Guided Story Walkthrough"
          >
            <GraduationCap className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
            <span className="hidden xl:inline">Tour</span>
          </button>
        </div>
      </div>

      {/* Right: Spotlight, Undo/Redo, Tidy, Blind Spots, Export, BYOK, Theme, Right Dock */}
      <div className="flex items-center gap-1 flex-shrink-0">
        <button
          type="button"
          onClick={() => setSpotlightOpen(!spotlightOpen)}
          aria-pressed={spotlightOpen}
          className="h-8 px-2 rounded-[4px] border text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors flex-shrink-0"
          style={{
            borderColor:
              spotlightOpen || isSpotlightActive
                ? 'var(--mw-signal-blue)'
                : 'var(--mw-header-border)',
            backgroundColor:
              spotlightOpen || isSpotlightActive ? 'var(--mw-signal-blue)' : '#202329',
            color:
              spotlightOpen || isSpotlightActive
                ? 'var(--mw-primary-ink)'
                : 'var(--mw-header-ink)',
          }}
          aria-label="Open Spotlight filter"
          title="Filter canvas nodes (Ctrl+K or /)"
        >
          <Search className="w-3.5 h-3.5" aria-hidden="true" />
          <kbd
            className="hidden xl:inline font-mono text-[10px] font-semibold px-1 py-0.5 rounded-[3px] whitespace-nowrap"
            style={{
              backgroundColor:
                spotlightOpen || isSpotlightActive
                  ? 'rgba(0,0,0,0.22)'
                  : 'rgba(255,255,255,0.1)',
            }}
          >
            Ctrl+K
          </kbd>
        </button>

        <button
          type="button"
          onClick={() => undo()}
          disabled={historyPast.length === 0}
          className="hidden md:flex w-8 h-8 rounded-[4px] border items-center justify-center disabled:opacity-35 hover:bg-white/10 transition-colors"
          style={enamelBtnStyle}
          aria-label="Undo"
          title={lastUndoLabel ? `Undo: ${lastUndoLabel} (Ctrl+Z)` : 'Nothing to undo (Ctrl+Z)'}
        >
          <Undo2 className="w-4 h-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => redo()}
          disabled={historyFuture.length === 0}
          className="hidden md:flex w-8 h-8 rounded-[4px] border items-center justify-center disabled:opacity-35 hover:bg-white/10 transition-colors"
          style={enamelBtnStyle}
          aria-label="Redo"
          title={
            lastRedoLabel ? `Redo: ${lastRedoLabel} (Ctrl+Shift+Z)` : 'Nothing to redo (Ctrl+Shift+Z)'
          }
        >
          <Redo2 className="w-4 h-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={tidyLayout}
          className="hidden sm:flex w-8 h-8 rounded-[4px] border items-center justify-center hover:bg-white/10 transition-colors"
          style={enamelBtnStyle}
          aria-label="Tidy layout"
          title="Tidy Layout (re-run full automatic layout, undoable)"
        >
          <LayoutGrid className="w-4 h-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => void detectBlindSpots()}
          disabled={isScanningBlindSpots}
          className="hidden sm:flex h-8 w-8 xl:w-auto xl:px-2 rounded-[4px] border text-[11px] font-bold items-center justify-center gap-1 disabled:opacity-55 hover:bg-white/10 transition-colors"
          style={enamelBtnStyle}
          aria-label="Detect blind spots"
          title="Analyze graph topology for structural blind spots"
        >
          <Radar className={`w-3.5 h-3.5 ${isScanningBlindSpots ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span className="hidden xl:inline">Gaps</span>
        </button>

        {/* Export Menu */}
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setExportOpen((o) => !o)}
            className="h-8 px-2 rounded-[4px] border text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
            style={{
              backgroundColor: 'var(--mw-signal-blue)',
              borderColor: 'var(--mw-signal-blue)',
              color: 'var(--mw-primary-ink)',
            }}
            aria-expanded={exportOpen}
            aria-haspopup="menu"
            aria-label="Export and share menu"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Export</span>
            <ChevronDown className="w-3 h-3" aria-hidden="true" />
          </button>

          {exportOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-1.5 w-60 rounded-[6px] border-2 p-1.5 z-50 space-y-0.5"
              style={{
                backgroundColor: 'var(--mw-card)',
                borderColor: 'var(--mw-border-strong)',
                color: 'var(--mw-ink)',
                boxShadow: 'var(--mw-shadow-lift)',
              }}
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  downloadSvg(workspace, flowNodes, flowEdges);
                  setExportOpen(false);
                  showToast('Exported crisp SVG vector map');
                }}
                className="w-full text-left px-3 py-2 rounded-[4px] text-xs font-semibold hover:bg-[var(--mw-panel)] flex items-center justify-between"
              >
                <span>Vector Diagram (.svg)</span>
                <span className="font-mono text-[10px]" style={{ color: 'var(--mw-muted)' }}>
                  SVG
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  void downloadRetinaPng(workspace, flowNodes, flowEdges).then(() => {
                    showToast('Exported 4x Retina PNG image');
                  });
                  setExportOpen(false);
                }}
                className="w-full text-left px-3 py-2 rounded-[4px] text-xs font-semibold hover:bg-[var(--mw-panel)] flex items-center justify-between"
              >
                <span>4x Retina Image (.png)</span>
                <span className="font-mono text-[10px]" style={{ color: 'var(--mw-muted)' }}>
                  PNG
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  downloadTextFile(
                    `${slug}.md`,
                    workspaceToMarkdown(workspace.rootNode),
                    'text/markdown;charset=utf-8'
                  );
                  setExportOpen(false);
                  showToast('Exported Markdown outline');
                }}
                className="w-full text-left px-3 py-2 rounded-[4px] text-xs font-semibold hover:bg-[var(--mw-panel)] flex items-center justify-between"
              >
                <span>Markdown Outline (.md)</span>
                <span className="font-mono text-[10px]" style={{ color: 'var(--mw-muted)' }}>
                  MD
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  downloadTextFile(
                    `${slug}.canvas`,
                    exportToObsidianCanvas(workspace, flowNodes, flowEdges),
                    'application/json;charset=utf-8'
                  );
                  setExportOpen(false);
                  showToast('Exported Obsidian Canvas (.canvas)');
                }}
                className="w-full text-left px-3 py-2 rounded-[4px] text-xs font-semibold hover:bg-[var(--mw-panel)] flex items-center justify-between"
              >
                <span>Obsidian Canvas (.canvas)</span>
                <span className="font-mono text-[10px]" style={{ color: 'var(--mw-muted)' }}>
                  JSON
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  downloadTextFile(
                    `${slug}-anki.csv`,
                    exportToAnkiCsv(workspace),
                    'text/csv;charset=utf-8'
                  );
                  setExportOpen(false);
                  showToast('Exported Anki flashcard deck (.csv)');
                }}
                className="w-full text-left px-3 py-2 rounded-[4px] text-xs font-semibold hover:bg-[var(--mw-panel)] flex items-center justify-between"
              >
                <span>Anki Flashcards (.csv)</span>
                <span className="font-mono text-[10px]" style={{ color: 'var(--mw-muted)' }}>
                  CSV
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  downloadTextFile(
                    `${slug}.mindweave.json`,
                    JSON.stringify(workspace, null, 2),
                    'application/json;charset=utf-8'
                  );
                  setExportOpen(false);
                  showToast('Exported portable MindWeave workspace');
                }}
                className="w-full text-left px-3 py-2 rounded-[4px] text-xs font-semibold hover:bg-[var(--mw-panel)] flex items-center justify-between"
              >
                <span>Workspace Archive (.json)</span>
                <span className="font-mono text-[10px]" style={{ color: 'var(--mw-muted)' }}>
                  BACKUP
                </span>
              </button>

              <div
                role="separator"
                className="my-1 border-t"
                style={{ borderColor: 'var(--mw-border)' }}
              />
              <button
                type="button"
                role="menuitem"
                onClick={() => void handleCopyShareLink()}
                className="w-full text-left px-3 py-2 rounded-[4px] text-xs font-bold hover:bg-[var(--mw-panel)] flex items-center gap-2"
                style={{ color: 'var(--mw-signal-blue)' }}
              >
                <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy Shareable Snapshot URL</span>
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setByokModalOpen(true)}
          className="relative w-8 h-8 rounded-[4px] border flex items-center justify-center hover:bg-white/10 transition-colors"
          style={enamelBtnStyle}
          aria-label={`AI settings: ${byokStatus.label}`}
          title={byokStatus.label}
        >
          <KeyRound className="w-4 h-4" aria-hidden="true" />
          <span
            className="absolute top-1 right-1 w-2 h-2 rounded-full ring-1 ring-[#141517]"
            style={{ backgroundColor: byokStatus.dotColor }}
            aria-hidden="true"
          />
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          className="w-8 h-8 rounded-[4px] border flex items-center justify-center hover:bg-white/10 transition-colors"
          style={enamelBtnStyle}
          aria-label="Toggle color theme"
          title="Toggle Light / Night Transit theme"
        >
          <Sun className="w-4 h-4 hidden dark:block" aria-hidden="true" />
          <Moon className="w-4 h-4 block dark:hidden" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => setRightDrawer(!rightDrawerOpen)}
          aria-pressed={rightDrawerOpen}
          className="w-8 h-8 rounded-[4px] border flex items-center justify-center flex-shrink-0 transition-colors"
          style={{
            borderColor: rightDrawerOpen ? 'var(--mw-signal-blue)' : 'var(--mw-header-border)',
            backgroundColor: rightDrawerOpen ? 'var(--mw-signal-blue)' : 'transparent',
            color: rightDrawerOpen ? 'var(--mw-primary-ink)' : 'var(--mw-header-ink)',
          }}
          aria-label={
            rightDrawerOpen ? 'Close cognitive inspector dock' : 'Open cognitive inspector dock'
          }
          title="Toggle Node Inspector, Feynman Chat & Blind Spots"
        >
          <PanelRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
