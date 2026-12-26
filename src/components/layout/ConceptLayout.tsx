import React, { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  BookOpen,
  Bookmark,
  CheckSquare,
  ChevronDown,
  FileText,
  FlaskConical,
  PenTool,
  SlidersHorizontal,
  Square,
  X,
} from 'lucide-react'
import { MANIM_HEX, type MathModuleContract } from '../../types/curriculum'
import { getFormulaAnatomyForModule } from '../../data/formulaAnatomies'
import { useAppStore, type WorkspaceTab } from '../../store/useAppStore'
import { KaTeXBlock } from '../common/KaTeXBlock'
import { ModuleErrorBoundary } from '../common/ModuleErrorBoundary'
import { FormulaAnatomyBar } from '../guide/FormulaAnatomyBar'
import { LiveExpressionLab } from '../guide/LiveExpressionLab'
import { getLiveExpressionConfig } from '../../modules/liveExpressionBridge'
import { PracticeDeck } from '../practice/PracticeDeck'
import { CourseMaterialsView } from '../materials/CourseMaterialsView'

interface ConceptLayoutProps {
  module: MathModuleContract
}

function kindLabel(kind?: MathModuleContract['kind']): string {
  if (kind === 'algebraic-lab') return 'Interactive Algebraic Lab'
  if (kind === 'chapter') return 'Interactive Syllabus Simulation'
  return 'Interactive Visualizer'
}

const TABS: Array<{ id: WorkspaceTab; label: string; icon: React.ComponentType<{ className?: string }>; keyHint: string }> = [
  { id: 'lab', label: 'Lab', icon: FlaskConical, keyHint: '1' },
  { id: 'theory', label: 'Theory & Proofs', icon: BookOpen, keyHint: '2' },
  { id: 'practice', label: 'Practice', icon: PenTool, keyHint: '3' },
  { id: 'materials', label: 'Materials', icon: FileText, keyHint: '4' },
]

export const ConceptLayout: React.FC<ConceptLayoutProps> = ({ module }) => {
  const {
    activeWorkspaceTab,
    controlsDrawerOpen,
    completedStepIds,
    hoveredTermId,
    studyNotes,
    bookmarks,
    setActiveWorkspaceTab,
    toggleControlsDrawer,
    toggleGuidedStep,
    setStudyNote,
    addBookmark,
    removeBookmark,
  } = useAppStore()

  const [activeHintId, setActiveHintId] = useState<string | null>(null)
  const [expandedStep, setExpandedStep] = useState<number | null>(0)
  const [formulaOpen, setFormulaOpen] = useState(false)
  const [mobileControlsOpen, setMobileControlsOpen] = useState(false)
  const scrollRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    setActiveHintId(null)
    setExpandedStep(0)
    if (scrollRef.current) scrollRef.current.scrollTop = 0
  }, [module.id, activeWorkspaceTab])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if (e.key === '1') setActiveWorkspaceTab('lab')
      else if (e.key === '2') setActiveWorkspaceTab('theory')
      else if (e.key === '3') setActiveWorkspaceTab('practice')
      else if (e.key === '4') setActiveWorkspaceTab('materials')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setActiveWorkspaceTab])

  const anatomy = module.formulaAnatomy ?? getFormulaAnatomyForModule(module.id)
  const activeTerm = anatomy?.terms.find((t) => t.id === hoveredTermId) ?? null
  const hasLiveExpr = !!getLiveExpressionConfig(module.id)

  const totalSteps = module.guidedSteps.length
  const doneSteps = module.guidedSteps.filter((s) => !!completedStepIds[s.id]).length
  const existingBookmark = bookmarks.find((b) => b.moduleId === module.id)
  const isLightFriendly = module.kind === 'chapter'

  const { CanvasComponent, ControlsComponent } = module

  const controlsContent = (
    <div className="space-y-4">
      {hasLiveExpr && (
        <div
          className="rounded-lg border overflow-hidden"
          style={{
            borderColor: 'var(--border-grid)',
            backgroundColor: 'var(--bg-elevated)',
          }}
        >
          <button
            type="button"
            onClick={() => setFormulaOpen((v) => !v)}
            className="w-full px-3 py-2 flex items-center justify-between text-left cursor-pointer hover:bg-[var(--bg-hover)] transition-colors"
          >
            <span
              className="font-mono-num text-[10px] uppercase tracking-[0.14em]"
              style={{ color: 'var(--hl-amber)' }}
            >
              Custom Formula Input
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${formulaOpen ? 'rotate-180' : ''}`}
              style={{ color: 'var(--fg-muted)' }}
            />
          </button>
          {formulaOpen && (
            <div className="px-3 pb-3">
              <LiveExpressionLab moduleId={module.id} />
            </div>
          )}
        </div>
      )}

      <ModuleErrorBoundary
        key={`${module.id}-controls`}
        scopeLabel={`${module.title} Controls`}
      >
        <ControlsComponent />
      </ModuleErrorBoundary>
    </div>
  )

  return (
    <div
      className="flex-1 flex flex-col min-h-0 overflow-hidden"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      {/* Compact Module Header + Workspace Tabs */}
      <div
        className="no-print border-b px-4 sm:px-6 pt-3 shrink-0"
        style={{
          backgroundColor: 'var(--bg-panel)',
          borderColor: 'var(--border-grid)',
        }}
      >
        <div className="max-w-[1600px] mx-auto space-y-2.5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0 space-y-0.5">
              <div
                className="flex flex-wrap items-center gap-2 font-mono-num text-[10px] uppercase tracking-[0.14em]"
                style={{ color: 'var(--fg-muted)' }}
              >
                <span
                  className="px-1.5 py-0.5 rounded border"
                  style={{
                    borderColor: 'var(--border-grid)',
                    color: 'var(--hl-sky)',
                    backgroundColor: 'var(--hl-sky-soft)',
                  }}
                >
                  {module.courseCode}
                </span>
                <span>{kindLabel(module.kind)}</span>
                <span className="hidden sm:inline">·</span>
                <span className="hidden sm:inline">
                  {doneSteps}/{totalSteps} guided
                </span>
              </div>
              <h1
                className="text-lg sm:text-xl font-semibold tracking-tight truncate"
                style={{ color: 'var(--fg-primary)' }}
              >
                {module.title}
              </h1>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (existingBookmark) {
                    removeBookmark(existingBookmark.id)
                  } else {
                    addBookmark({
                      courseCode: module.courseCode,
                      moduleId: module.id,
                      label: module.title,
                      payload: null,
                    })
                  }
                }}
                title={existingBookmark ? 'Remove bookmark' : 'Bookmark module'}
                className="h-7 px-2.5 rounded-md border inline-flex items-center gap-1.5 text-[11px] font-medium cursor-pointer transition-colors hover:bg-[var(--bg-hover)]"
                style={{
                  borderColor: existingBookmark
                    ? 'var(--hl-amber)'
                    : 'var(--border-grid)',
                  backgroundColor: existingBookmark
                    ? 'var(--hl-amber-soft)'
                    : 'var(--bg-elevated)',
                  color: existingBookmark
                    ? 'var(--hl-amber)'
                    : 'var(--fg-secondary)',
                }}
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">
                  {existingBookmark ? 'Saved' : 'Bookmark'}
                </span>
              </button>

              {activeWorkspaceTab === 'lab' && (
                <>
                  <button
                    type="button"
                    onClick={toggleControlsDrawer}
                    className="hidden lg:inline-flex h-7 px-2.5 rounded-md border items-center gap-1.5 text-[11px] font-medium cursor-pointer transition-colors hover:bg-[var(--bg-hover)]"
                    style={{
                      borderColor: 'var(--border-grid)',
                      backgroundColor: controlsDrawerOpen
                        ? 'var(--bg-elevated)'
                        : 'transparent',
                      color: 'var(--fg-secondary)',
                    }}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>{controlsDrawerOpen ? 'Hide Controls' : 'Controls'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileControlsOpen(true)}
                    className="lg:hidden h-7 px-2.5 rounded-md border inline-flex items-center gap-1.5 text-[11px] font-medium cursor-pointer transition-colors hover:bg-[var(--bg-hover)]"
                    style={{
                      borderColor: 'var(--border-grid)',
                      backgroundColor: 'var(--bg-elevated)',
                      color: 'var(--fg-primary)',
                    }}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>Controls</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto -mb-px">
            {TABS.map((tab) => {
              const Icon = tab.icon
              const isActive = activeWorkspaceTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveWorkspaceTab(tab.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-[12px] font-medium border-b-2 whitespace-nowrap cursor-pointer transition-colors"
                  style={{
                    borderBottomColor: isActive ? 'var(--hl-sky)' : 'transparent',
                    color: isActive ? 'var(--fg-primary)' : 'var(--fg-muted)',
                  }}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                  <kbd
                    className="hidden sm:inline font-mono-num text-[9px] px-1 rounded"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      color: 'var(--fg-muted)',
                    }}
                  >
                    {tab.keyHint}
                  </kbd>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Active Tab Content */}
      <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto">
        {activeWorkspaceTab === 'lab' && (
          <div className="max-w-[1600px] mx-auto h-full flex flex-col p-3 sm:p-4 gap-3">
            <FormulaAnatomyBar module={module} />

            <div
              className={`flex-1 min-h-[500px] grid gap-3 items-stretch ${
                controlsDrawerOpen
                  ? 'grid-cols-1 lg:grid-cols-[minmax(0,1fr)_330px]'
                  : 'grid-cols-1'
              }`}
            >
              {/* Main Stage — unmounts cleanly when leaving Lab tab */}
              <div
                className={`studio-canvas-stage ${
                  isLightFriendly ? 'light-friendly-canvas' : ''
                } relative rounded-xl border flex flex-col overflow-hidden min-h-[460px]`}
                style={{
                  borderColor: activeTerm
                    ? `${MANIM_HEX[activeTerm.color]}88`
                    : 'var(--border-grid)',
                  transition: 'border-color 180ms ease',
                }}
              >
                <ModuleErrorBoundary key={module.id} scopeLabel={module.title}>
                  <CanvasComponent />
                </ModuleErrorBoundary>

                {activeTerm && activeTerm.visualHint && (
                  <div
                    className="absolute bottom-3 left-3 right-3 sm:right-auto sm:max-w-md pointer-events-none px-3 py-1.5 rounded-lg border text-[11.5px] backdrop-blur-md"
                    style={{
                      backgroundColor: 'rgba(11, 13, 18, 0.90)',
                      borderColor: `${MANIM_HEX[activeTerm.color]}80`,
                      color: '#f3f5f9',
                    }}
                  >
                    <span
                      className="font-semibold mr-1.5"
                      style={{ color: MANIM_HEX[activeTerm.color] }}
                    >
                      {activeTerm.label}:
                    </span>
                    {activeTerm.visualHint}
                  </div>
                )}
              </div>

              {/* Desktop Controls Drawer */}
              {controlsDrawerOpen && (
                <aside
                  className="hidden lg:flex flex-col rounded-xl border p-4 overflow-y-auto max-h-[calc(100vh-200px)]"
                  style={{
                    backgroundColor: 'var(--bg-panel)',
                    borderColor: 'var(--border-grid)',
                  }}
                >
                  <div
                    className="pb-2 mb-3 border-b font-mono-num text-[10px] uppercase tracking-[0.16em]"
                    style={{
                      borderColor: 'var(--border-grid)',
                      color: 'var(--fg-muted)',
                    }}
                  >
                    Controls &amp; Parameters
                  </div>
                  {controlsContent}
                </aside>
              )}
            </div>

            {/* Mobile Controls Sheet */}
            {mobileControlsOpen && (
              <div className="lg:hidden fixed inset-0 z-50 flex items-end no-print">
                <div
                  className="absolute inset-0 backdrop-blur-[2px]"
                  style={{ backgroundColor: 'var(--bg-overlay)' }}
                  onClick={() => setMobileControlsOpen(false)}
                />
                <div
                  className="relative z-10 w-full max-h-[75vh] rounded-t-2xl border-t p-4 overflow-y-auto shadow-2xl"
                  style={{
                    backgroundColor: 'var(--bg-panel)',
                    borderColor: 'var(--border-strong)',
                  }}
                >
                  <div
                    className="flex items-center justify-between pb-3 mb-3 border-b"
                    style={{ borderColor: 'var(--border-grid)' }}
                  >
                    <span
                      className="font-mono-num text-[11px] uppercase tracking-[0.14em]"
                      style={{ color: 'var(--fg-primary)' }}
                    >
                      Controls &amp; Parameters
                    </span>
                    <button
                      type="button"
                      onClick={() => setMobileControlsOpen(false)}
                      className="p-1 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
                      style={{ color: 'var(--fg-muted)' }}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  {controlsContent}
                </div>
              </div>
            )}
          </div>
        )}

        {activeWorkspaceTab === 'theory' && (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8 pb-16">
            {/* Overview Summary */}
            <section
              className="rounded-xl border p-5 space-y-2"
              style={{
                backgroundColor: 'var(--bg-panel)',
                borderColor: 'var(--border-grid)',
              }}
            >
              <div
                className="font-mono-num text-[10px] uppercase tracking-[0.14em]"
                style={{ color: 'var(--hl-sky)' }}
              >
                Core Intuition
              </div>
              <p
                className="text-[14px] leading-relaxed"
                style={{ color: 'var(--fg-primary)' }}
              >
                {module.beginnerSummary}
              </p>
            </section>

            {/* Worked Derivations */}
            {module.workedDerivations && module.workedDerivations.length > 0 && (
              <section className="space-y-3">
                <div
                  className="pb-2 border-b flex items-center justify-between"
                  style={{ borderColor: 'var(--border-grid)' }}
                >
                  <h2
                    className="font-mono-num text-[11px] uppercase tracking-[0.16em]"
                    style={{ color: 'var(--fg-secondary)' }}
                  >
                    Step-by-Step Worked Derivation
                  </h2>
                  <button
                    type="button"
                    onClick={() => setExpandedStep(expandedStep === -1 ? 0 : -1)}
                    className="font-mono-num text-[10.5px] cursor-pointer transition-colors hover:underline"
                    style={{ color: 'var(--hl-sky)' }}
                  >
                    {expandedStep === -1 ? 'Collapse all' : 'Expand all'}
                  </button>
                </div>

                <div className="space-y-2.5">
                  {module.workedDerivations.map((step, idx) => {
                    const isOpen = expandedStep === -1 || expandedStep === idx
                    return (
                      <div
                        key={step.title}
                        className="rounded-xl border overflow-hidden"
                        style={{
                          borderColor: 'var(--border-grid)',
                          backgroundColor: 'var(--bg-panel)',
                        }}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedStep(isOpen && expandedStep !== -1 ? null : idx)
                          }
                          className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-[var(--bg-hover)] transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            <span
                              className="font-mono-num text-[10.5px]"
                              style={{ color: 'var(--fg-muted)' }}
                            >
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span
                              className="text-[13.5px] font-medium"
                              style={{ color: 'var(--fg-primary)' }}
                            >
                              {step.title}
                            </span>
                          </div>
                          <ChevronDown
                            className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                            style={{ color: 'var(--fg-muted)' }}
                          />
                        </button>
                        {isOpen && (
                          <div
                            className="px-4 pb-4 pt-2 border-t space-y-2.5"
                            style={{ borderColor: 'var(--border-grid)' }}
                          >
                            <div className="overflow-x-auto py-1">
                              <KaTeXBlock math={step.latex} displayMode throttleMs={0} />
                            </div>
                            <p
                              className="text-[13px] leading-relaxed"
                              style={{ color: 'var(--fg-secondary)' }}
                            >
                              {step.explanation}
                            </p>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </section>
            )}

            {/* Formal Theorems & Hypotheses */}
            <section className="space-y-3">
              <h2
                className="font-mono-num text-[11px] uppercase tracking-[0.16em] pb-2 border-b"
                style={{
                  color: 'var(--fg-secondary)',
                  borderColor: 'var(--border-grid)',
                }}
              >
                Formal Statements, Proofs &amp; Hypotheses
              </h2>
              <div className="space-y-2.5">
                {module.theoryLatex.map((tex, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border px-5 py-3.5 overflow-x-auto"
                    style={{
                      borderColor: 'var(--border-grid)',
                      backgroundColor: 'var(--bg-panel)',
                    }}
                  >
                    <KaTeXBlock math={tex} displayMode throttleMs={0} />
                  </div>
                ))}
              </div>
              <ul className="space-y-2 pt-1">
                {module.hypotheses.map((h, i) => (
                  <li
                    key={i}
                    className="text-[13px] leading-relaxed flex items-start gap-2.5"
                    style={{ color: 'var(--fg-secondary)' }}
                  >
                    <span
                      className="font-mono-num text-[10.5px] mt-1 shrink-0"
                      style={{ color: 'var(--fg-muted)' }}
                    >
                      {i + 1}.
                    </span>
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* Glossary */}
            <section className="space-y-3">
              <h2
                className="font-mono-num text-[11px] uppercase tracking-[0.16em] pb-2 border-b"
                style={{
                  color: 'var(--fg-secondary)',
                  borderColor: 'var(--border-grid)',
                }}
              >
                Symbol &amp; Term Glossary
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {module.glossary.map((g) => (
                  <div
                    key={g.term}
                    className="rounded-xl border p-3.5 space-y-1"
                    style={{
                      borderColor: 'var(--border-grid)',
                      backgroundColor: 'var(--bg-panel)',
                    }}
                  >
                    <div className="flex items-baseline gap-2">
                      <span
                        className="text-[13px] font-semibold"
                        style={{ color: 'var(--fg-primary)' }}
                      >
                        {g.term}
                      </span>
                      {g.symbol && (
                        <span className="text-[12px]" style={{ color: 'var(--hl-sky)' }}>
                          <KaTeXBlock math={g.symbol} throttleMs={0} />
                        </span>
                      )}
                    </div>
                    <p
                      className="text-[12.5px] leading-relaxed"
                      style={{ color: 'var(--fg-secondary)' }}
                    >
                      {g.plainEnglish}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Personal Quick Study Notes */}
            <section className="space-y-2">
              <label
                htmlFor="module-study-note"
                className="block font-mono-num text-[11px] uppercase tracking-[0.16em]"
                style={{ color: 'var(--fg-secondary)' }}
              >
                Personal Study Notes (Saved Locally)
              </label>
              <textarea
                id="module-study-note"
                rows={4}
                value={studyNotes[module.id] ?? ''}
                onChange={(e) => setStudyNote(module.id, e.target.value)}
                placeholder="Write reminders, proof shortcuts, or exam traps for this module..."
                className="w-full rounded-xl border p-3.5 text-[13px] leading-relaxed outline-none resize-y transition-colors focus:border-[var(--hl-sky)]"
                style={{
                  backgroundColor: 'var(--bg-panel)',
                  borderColor: 'var(--border-grid)',
                  color: 'var(--fg-primary)',
                }}
              />
            </section>
          </div>
        )}

        {activeWorkspaceTab === 'practice' && (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8 pb-16">
            {/* Guided Explorations Checklist */}
            <section className="space-y-3">
              <div
                className="pb-2 border-b flex items-center justify-between gap-2"
                style={{ borderColor: 'var(--border-grid)' }}
              >
                <h2
                  className="font-mono-num text-[11px] uppercase tracking-[0.16em]"
                  style={{ color: 'var(--fg-secondary)' }}
                >
                  Guided Lab Explorations ({doneSteps}/{totalSteps})
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveWorkspaceTab('lab')}
                  className="inline-flex items-center gap-1 font-mono-num text-[10.5px] cursor-pointer hover:underline"
                  style={{ color: 'var(--hl-sky)' }}
                >
                  <span>Open Lab</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
              <div className="space-y-2">
                {module.guidedSteps.map((step) => {
                  const done = !!completedStepIds[step.id]
                  const showHint = activeHintId === step.id
                  return (
                    <div
                      key={step.id}
                      className="rounded-xl border p-4 space-y-2 transition-colors"
                      style={{
                        borderColor: done
                          ? 'var(--hl-emerald)'
                          : 'var(--border-grid)',
                        backgroundColor: 'var(--bg-panel)',
                      }}
                    >
                      <div className="flex items-start gap-2.5">
                        <button
                          type="button"
                          onClick={() => toggleGuidedStep(step.id)}
                          className="mt-0.5 cursor-pointer shrink-0"
                          style={{
                            color: done ? 'var(--hl-emerald)' : 'var(--fg-muted)',
                          }}
                          aria-label={`Mark step complete: ${step.prompt}`}
                        >
                          {done ? (
                            <CheckSquare className="w-4 h-4" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>
                        <p
                          className="text-[13.5px] leading-relaxed"
                          style={{
                            color: done
                              ? 'var(--fg-secondary)'
                              : 'var(--fg-primary)',
                          }}
                        >
                          {step.prompt}
                        </p>
                      </div>
                      <div className="pl-6">
                        <button
                          type="button"
                          onClick={() => setActiveHintId(showHint ? null : step.id)}
                          className="font-mono-num text-[10.5px] cursor-pointer hover:underline"
                          style={{ color: 'var(--hl-amber)' }}
                        >
                          {showHint ? 'Hide hint' : 'Show hint'}
                        </button>
                        {showHint && (
                          <p
                            className="mt-1.5 text-[12.5px] leading-relaxed border-l-2 pl-3"
                            style={{
                              color: 'var(--fg-secondary)',
                              borderColor: 'var(--hl-amber)',
                            }}
                          >
                            {step.hint}
                          </p>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>

            <PracticeDeck moduleId={module.id} />
          </div>
        )}

        {activeWorkspaceTab === 'materials' && (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-16">
            <CourseMaterialsView courseCode={module.courseCode} />
          </div>
        )}
      </div>
    </div>
  )
}
