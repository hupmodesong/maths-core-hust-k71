import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  Bookmark,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { MANIM_HEX, type MathModuleContract } from '../../types/curriculum'
import { HUST_K71_COURSES } from '../../data/syllabus'
import { getFormulaAnatomyForModule } from '../../data/formulaAnatomies'
import { getProblemsForModule } from '../../data/practiceProblems'
import { getLiveExpressionConfig } from '../../modules/liveExpressionBridge'
import { useAppStore, type WorkspaceTab } from '../../store/useAppStore'
import { KaTeXBlock } from '../common/KaTeXBlock'
import { ModuleErrorBoundary } from '../common/ModuleErrorBoundary'
import { FormulaAnatomyBar } from '../guide/FormulaAnatomyBar'
import { LiveExpressionLab } from '../guide/LiveExpressionLab'
import { PracticeDeck } from '../practice/PracticeDeck'
import { CourseMaterialsView } from '../materials/CourseMaterialsView'

interface ConceptLayoutProps {
  module: MathModuleContract
}

const TABS: Array<{ id: WorkspaceTab; label: string }> = [
  { id: 'learn', label: 'Lesson' },
  { id: 'practice', label: 'Practice' },
  { id: 'materials', label: 'Resources' },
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

  const [guidedIdx, setGuidedIdx] = useState(0)
  const [showHint, setShowHint] = useState(false)
  const [expandedStep, setExpandedStep] = useState<number | null>(0)
  const [formulaOpen, setFormulaOpen] = useState(false)
  const [notesOpen, setNotesOpen] = useState(false)
  const [mobileControlsOpen, setMobileControlsOpen] = useState(false)
  const scrollRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    setGuidedIdx(0)
    setShowHint(false)
    setExpandedStep(0)
    setNotesOpen(false)
    if (scrollRef.current) scrollRef.current.scrollTop = 0
  }, [module.id, activeWorkspaceTab])

  useEffect(() => {
    setShowHint(false)
  }, [guidedIdx])

  const course = useMemo(
    () => HUST_K71_COURSES.find((c) => c.code === module.courseCode),
    [module.courseCode],
  )
  const practiceCount = useMemo(
    () => getProblemsForModule(module.id).length,
    [module.id],
  )

  const anatomy = module.formulaAnatomy ?? getFormulaAnatomyForModule(module.id)
  const activeTerm = anatomy?.terms.find((t) => t.id === hoveredTermId) ?? null
  const hasLiveExpr = !!getLiveExpressionConfig(module.id)
  const existingBookmark = bookmarks.find((b) => b.moduleId === module.id)

  const totalGuided = module.guidedSteps.length
  const safeGuidedIdx = Math.min(guidedIdx, Math.max(0, totalGuided - 1))
  const currentGuided = module.guidedSteps[safeGuidedIdx]
  const currentGuidedDone = currentGuided ? !!completedStepIds[currentGuided.id] : false

  const { CanvasComponent, ControlsComponent } = module

  const controlsContent = (
    <div className="space-y-4">
      {hasLiveExpr && (
        <div
          className="rounded-lg border overflow-hidden"
          style={{ borderColor: '#1f1f1f', backgroundColor: '#000000' }}
        >
          <button
            type="button"
            onClick={() => setFormulaOpen((v) => !v)}
            className="w-full px-3 py-2 flex items-center justify-between text-left cursor-pointer hover:bg-[#111111] transition-colors"
          >
            <span className="font-mono-num text-[10px] uppercase tracking-[0.14em] text-[#a3a3a3]">
              Custom Formula
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 text-[#666666] transition-transform ${
                formulaOpen ? 'rotate-180' : ''
              }`}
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
      style={{ backgroundColor: '#000000' }}
    >
      {/* Clean 3-Tab Sub-Navigation Strip */}
      <div
        className="no-print border-b px-4 sm:px-6 shrink-0"
        style={{ backgroundColor: '#000000', borderColor: '#1f1f1f' }}
      >
        <div className="max-w-[1360px] mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-1 -mb-px">
            {TABS.map((tab) => {
              const isActive = activeWorkspaceTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveWorkspaceTab(tab.id)}
                  className="px-3.5 py-2.5 text-[12.5px] font-medium border-b-2 cursor-pointer transition-colors"
                  style={{
                    borderBottomColor: isActive ? '#ffffff' : 'transparent',
                    color: isActive ? '#ffffff' : '#666666',
                  }}
                >
                  {tab.label}
                  {tab.id === 'practice' && practiceCount > 0 && (
                    <span className="ml-1.5 font-mono-num text-[10px] text-[#555555]">
                      {practiceCount}
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-1.5">
            {activeWorkspaceTab === 'learn' && (
              <>
                <button
                  type="button"
                  onClick={toggleControlsDrawer}
                  className="hidden lg:inline-flex h-7 px-2.5 rounded-md border items-center gap-1.5 text-[11px] text-[#a3a3a3] hover:text-white hover:bg-[#141414] cursor-pointer transition-colors"
                  style={{ borderColor: '#1f1f1f', backgroundColor: '#000000' }}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>{controlsDrawerOpen ? 'Hide controls' : 'Controls'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMobileControlsOpen(true)}
                  className="lg:hidden h-7 px-2.5 rounded-md border inline-flex items-center gap-1.5 text-[11px] text-white cursor-pointer"
                  style={{ borderColor: '#2e2e2e', backgroundColor: '#090909' }}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Controls</span>
                </button>
              </>
            )}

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
              title={existingBookmark ? 'Remove bookmark' : 'Bookmark lesson'}
              aria-label={existingBookmark ? 'Remove bookmark' : 'Bookmark lesson'}
              className="h-7 w-7 rounded-md border flex items-center justify-center cursor-pointer transition-colors hover:bg-[#141414]"
              style={{
                borderColor: existingBookmark ? '#F4D03F66' : '#1f1f1f',
                color: existingBookmark ? '#F4D03F' : '#737373',
                backgroundColor: '#000000',
              }}
            >
              <Bookmark className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Scrollable Viewport */}
      <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto">
        {activeWorkspaceTab === 'learn' && (
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-7 pb-20">
            {/* 1. Title & Plain-English Intuition (Always Visible First!) */}
            <header className="space-y-2.5 max-w-3xl">
              <div className="font-mono-num text-[10.5px] uppercase tracking-[0.16em] text-[#666666]">
                {module.courseCode}
                {course ? ` · ${course.name}` : ''}
              </div>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
                {module.title}
              </h1>
              <p className="text-[15px] text-[#b3b3b3] leading-relaxed">
                {module.beginnerSummary}
              </p>
            </header>

            {/* 2. 3Blue1Brown Color-Coded Formula Breakdown */}
            <FormulaAnatomyBar module={module} />

            {/* 3. Full-Width Visual / Algebraic Stage + Clean Controls */}
            <section
              className={`grid gap-4 items-stretch ${
                controlsDrawerOpen
                  ? 'grid-cols-1 lg:grid-cols-[minmax(0,1fr)_310px]'
                  : 'grid-cols-1'
              }`}
            >
              <div
                className="relative rounded-xl border flex flex-col overflow-hidden min-h-[460px] lg:min-h-[520px]"
                style={{
                  backgroundColor: '#000000',
                  borderColor: activeTerm
                    ? `${MANIM_HEX[activeTerm.color]}88`
                    : '#1f1f1f',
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
                      backgroundColor: 'rgba(0, 0, 0, 0.92)',
                      borderColor: `${MANIM_HEX[activeTerm.color]}80`,
                      color: '#ffffff',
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

              {controlsDrawerOpen && (
                <aside
                  className="hidden lg:flex flex-col rounded-xl border p-4 overflow-y-auto max-h-[600px]"
                  style={{
                    backgroundColor: '#000000',
                    borderColor: '#1f1f1f',
                  }}
                >
                  <div
                    className="pb-2 mb-3 border-b font-mono-num text-[10px] uppercase tracking-[0.16em] text-[#666666]"
                    style={{ borderColor: '#1f1f1f' }}
                  >
                    Controls
                  </div>
                  {controlsContent}
                </aside>
              )}
            </section>

            {/* 4. Live "Try This" Guided Discovery Strip (right under the canvas!) */}
            {currentGuided && (
              <section
                className="rounded-xl border px-4 sm:px-5 py-4 space-y-3"
                style={{
                  backgroundColor: '#050505',
                  borderColor: currentGuidedDone ? '#83c16755' : '#1f1f1f',
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono-num text-[10px] uppercase tracking-[0.16em] text-[#888888]">
                      Try This · Step {safeGuidedIdx + 1} of {totalGuided}
                    </span>
                    {currentGuidedDone && (
                      <span className="inline-flex items-center gap-1 font-mono-num text-[10px] text-[#83c167]">
                        <Check className="w-3 h-3" /> Done
                      </span>
                    )}
                  </div>

                  {totalGuided > 1 && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={safeGuidedIdx === 0}
                        onClick={() => setGuidedIdx((i) => Math.max(0, i - 1))}
                        className="p-1 rounded border border-[#1f1f1f] text-[#a3a3a3] hover:text-white disabled:opacity-30 cursor-pointer disabled:cursor-default"
                        aria-label="Previous step"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={safeGuidedIdx === totalGuided - 1}
                        onClick={() =>
                          setGuidedIdx((i) => Math.min(totalGuided - 1, i + 1))
                        }
                        className="p-1 rounded border border-[#1f1f1f] text-[#a3a3a3] hover:text-white disabled:opacity-30 cursor-pointer disabled:cursor-default"
                        aria-label="Next step"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <p className="text-[14px] text-white leading-relaxed">
                  {currentGuided.prompt}
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => toggleGuidedStep(currentGuided.id)}
                    className="h-7 px-3 rounded-md border text-[11.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    style={
                      currentGuidedDone
                        ? {
                            borderColor: '#83c16788',
                            backgroundColor: '#83c1671a',
                            color: '#83c167',
                          }
                        : {
                            borderColor: '#303030',
                            backgroundColor: '#000000',
                            color: '#ffffff',
                          }
                    }
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{currentGuidedDone ? 'Completed' : 'Mark done'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowHint((v) => !v)}
                    className="h-7 px-2.5 text-[11.5px] text-[#888888] hover:text-white cursor-pointer transition-colors"
                  >
                    {showHint ? 'Hide hint' : 'Show hint'}
                  </button>
                </div>

                {showHint && (
                  <p className="text-[12.5px] text-[#a3a3a3] leading-relaxed border-l pl-3 border-[#333333]">
                    {currentGuided.hint}
                  </p>
                )}
              </section>
            )}

            {/* 5. Deep Dive Sections (Derivations, Theorems, Glossary, Notes) */}
            <div className="max-w-4xl space-y-8 pt-2">
              {module.workedDerivations && module.workedDerivations.length > 0 && (
                <section className="space-y-3">
                  <div
                    className="pb-2 border-b flex items-center justify-between"
                    style={{ borderColor: '#1f1f1f' }}
                  >
                    <h2 className="font-mono-num text-[11px] uppercase tracking-[0.16em] text-[#a3a3a3]">
                      Step-by-Step Worked Derivation
                    </h2>
                    <button
                      type="button"
                      onClick={() => setExpandedStep(expandedStep === -1 ? 0 : -1)}
                      className="font-mono-num text-[10.5px] text-[#737373] hover:text-white cursor-pointer"
                    >
                      {expandedStep === -1 ? 'Collapse all' : 'Expand all'}
                    </button>
                  </div>

                  <div className="space-y-2">
                    {module.workedDerivations.map((step, idx) => {
                      const isOpen = expandedStep === -1 || expandedStep === idx
                      return (
                        <div
                          key={step.title}
                          className="rounded-xl border overflow-hidden"
                          style={{ borderColor: '#1f1f1f', backgroundColor: '#000000' }}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedStep(isOpen && expandedStep !== -1 ? null : idx)
                            }
                            className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-[#0d0d0d] transition-colors"
                          >
                            <div className="flex items-center gap-3">
                              <span className="font-mono-num text-[10.5px] text-[#555555]">
                                {String(idx + 1).padStart(2, '0')}
                              </span>
                              <span className="text-[13.5px] font-medium text-white">
                                {step.title}
                              </span>
                            </div>
                            <ChevronDown
                              className={`w-4 h-4 text-[#666666] transition-transform ${
                                isOpen ? 'rotate-180' : ''
                              }`}
                            />
                          </button>
                          {isOpen && (
                            <div
                              className="px-4 pb-4 pt-2 border-t space-y-2.5"
                              style={{ borderColor: '#141414' }}
                            >
                              <div className="overflow-x-auto py-1">
                                <KaTeXBlock math={step.latex} displayMode throttleMs={0} />
                              </div>
                              <p className="text-[13px] text-[#a3a3a3] leading-relaxed">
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

              <section className="space-y-3">
                <h2
                  className="font-mono-num text-[11px] uppercase tracking-[0.16em] pb-2 border-b text-[#a3a3a3]"
                  style={{ borderColor: '#1f1f1f' }}
                >
                  Key Theorems &amp; Conditions
                </h2>
                <div className="space-y-2.5">
                  {module.theoryLatex.map((tex, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border px-5 py-3.5 overflow-x-auto"
                      style={{ borderColor: '#1f1f1f', backgroundColor: '#000000' }}
                    >
                      <KaTeXBlock math={tex} displayMode throttleMs={0} />
                    </div>
                  ))}
                </div>
                <ul className="space-y-1.5 pt-1">
                  {module.hypotheses.map((h, i) => (
                    <li
                      key={i}
                      className="text-[13px] text-[#a3a3a3] leading-relaxed flex items-start gap-2.5"
                    >
                      <span className="font-mono-num text-[10.5px] text-[#555555] mt-1 shrink-0">
                        {i + 1}.
                      </span>
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="space-y-3">
                <h2
                  className="font-mono-num text-[11px] uppercase tracking-[0.16em] pb-2 border-b text-[#a3a3a3]"
                  style={{ borderColor: '#1f1f1f' }}
                >
                  Glossary
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {module.glossary.map((g) => (
                    <div
                      key={g.term}
                      className="rounded-xl border p-3.5 space-y-1"
                      style={{ borderColor: '#1f1f1f', backgroundColor: '#000000' }}
                    >
                      <div className="flex items-baseline gap-2">
                        <span className="text-[13px] font-medium text-white">
                          {g.term}
                        </span>
                        {g.symbol && (
                          <span className="text-[12px] text-[#a3a3a3]">
                            <KaTeXBlock math={g.symbol} throttleMs={0} />
                          </span>
                        )}
                      </div>
                      <p className="text-[12.5px] text-[#888888] leading-relaxed">
                        {g.plainEnglish}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Collapsible Personal Study Notes */}
              <section
                className="rounded-xl border overflow-hidden"
                style={{ borderColor: '#1f1f1f', backgroundColor: '#000000' }}
              >
                <button
                  type="button"
                  onClick={() => setNotesOpen((v) => !v)}
                  className="w-full px-4 py-3 flex items-center justify-between text-left cursor-pointer hover:bg-[#0d0d0d] transition-colors"
                >
                  <span className="font-mono-num text-[10.5px] uppercase tracking-[0.14em] text-[#888888]">
                    Personal Notes
                    {studyNotes[module.id]?.trim() ? ' · Saved' : ''}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#666666] transition-transform ${
                      notesOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {notesOpen && (
                  <div className="px-4 pb-4 pt-1 border-t" style={{ borderColor: '#141414' }}>
                    <textarea
                      rows={4}
                      value={studyNotes[module.id] ?? ''}
                      onChange={(e) => setStudyNote(module.id, e.target.value)}
                      placeholder="Write reminders, proof shortcuts, or exam traps..."
                      className="w-full rounded-lg border p-3 text-[13px] leading-relaxed outline-none resize-y bg-black text-white placeholder:text-[#555555] focus:border-[#404040]"
                      style={{ borderColor: '#1f1f1f' }}
                    />
                  </div>
                )}
              </section>
            </div>

            {/* Mobile Controls Sheet */}
            {mobileControlsOpen && (
              <div className="lg:hidden fixed inset-0 z-50 flex items-end no-print">
                <div
                  className="absolute inset-0 backdrop-blur-[2px]"
                  style={{ backgroundColor: 'rgba(0, 0, 0, 0.82)' }}
                  onClick={() => setMobileControlsOpen(false)}
                />
                <div
                  className="relative z-10 w-full max-h-[75vh] rounded-t-2xl border-t p-4 overflow-y-auto shadow-2xl"
                  style={{ backgroundColor: '#090909', borderColor: '#303030' }}
                >
                  <div
                    className="flex items-center justify-between pb-3 mb-3 border-b"
                    style={{ borderColor: '#1f1f1f' }}
                  >
                    <span className="font-mono-num text-[11px] uppercase tracking-[0.14em] text-white">
                      Controls
                    </span>
                    <button
                      type="button"
                      onClick={() => setMobileControlsOpen(false)}
                      className="p-1 rounded hover:bg-[#1a1a1a] text-[#888888] hover:text-white cursor-pointer"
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

        {activeWorkspaceTab === 'practice' && (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-7 pb-20">
            <PracticeDeck moduleId={module.id} />
          </div>
        )}

        {activeWorkspaceTab === 'materials' && (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-7 pb-20">
            <CourseMaterialsView courseCode={module.courseCode} />
          </div>
        )}
      </div>
    </div>
  )
}
