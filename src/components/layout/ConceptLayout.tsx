import React, { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ChevronDown, ChevronUp, X } from 'lucide-react'
import { MANIM_HEX, type MathModuleContract } from '../../types/curriculum'
import { HUST_K71_COURSES } from '../../data/syllabus'
import { getInteractivePack } from '../../data/interactive'
import { getProblemsForModule } from '../../data/practiceProblems'
import { getFormulaAnatomyForModule } from '../../data/formulaAnatomies'
import { ALL_MODULES, getModulesForCourse } from '../../modules/registry'
import { useAppStore } from '../../store/useAppStore'
import { KaTeXBlock } from '../common/KaTeXBlock'
import { MathText } from '../common/MathText'
import { ModuleErrorBoundary } from '../common/ModuleErrorBoundary'
import { FormulaAnatomyBar } from '../guide/FormulaAnatomyBar'
import { StoryChallengeBar } from '../guide/StoryChallengeBar'
import { PracticeDrawer } from '../practice/PracticeDrawer'
import { CourseMaterialsView } from '../materials/CourseMaterialsView'
import { UI_TEXT, pickText } from '../../data/i18n'

interface ConceptLayoutProps {
  module: MathModuleContract
}

type RefPanelMode = 'none' | 'derivation' | 'theorems' | 'both'

export const ConceptLayout: React.FC<ConceptLayoutProps> = ({ module }) => {
  const {
    language,
    activeWorkspaceTab,
    controlsDrawerOpen,
    mobileControlsOpen,
    hoveredTermId,
    courseIntroOpen,
    completedChallengeIds,
    solvedProblemIds,
    lastNavDirection,
    toggleCourseIntro,
    setMobileControlsOpen,
    selectCourse,
  } = useAppStore()

  const [openRef, setOpenRef] = useState<RefPanelMode>('none')
  const [expandedStep, setExpandedStep] = useState<number | null>(0)
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const refSectionRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    setOpenRef('none')
    setExpandedStep(0)
    setMobileControlsOpen(false)
    if (scrollRef.current) scrollRef.current.scrollTop = 0
  }, [module.id, activeWorkspaceTab, setMobileControlsOpen])

  const course = HUST_K71_COURSES.find((c) => c.code === module.courseCode)
  const courseMods = getModulesForCourse(module.courseCode)
  const modIdx = Math.max(0, courseMods.findIndex((m) => m.id === module.id))
  const globalIdx = Math.max(0, ALL_MODULES.findIndex((m) => m.id === module.id))
  const prevMod = globalIdx > 0 ? ALL_MODULES[globalIdx - 1] : null
  const nextMod = globalIdx < ALL_MODULES.length - 1 ? ALL_MODULES[globalIdx + 1] : null
  const courseProgressPct = courseMods.length > 0 ? ((modIdx + 1) / courseMods.length) * 100 : 0
  const courseSolvedCount = courseMods.reduce((sum, m) => {
    const ch =
      getInteractivePack(m.id)?.challenges?.filter((c) => completedChallengeIds[c.id])
        .length ?? 0
    const pr = getProblemsForModule(m.id).filter((p) => solvedProblemIds[p.id]).length
    return sum + ch + pr
  }, 0)
  const courseSummary = course
    ? language === 'vi'
      ? (course.summaryVi ?? course.summary)
      : course.summary
    : ''
  const anatomy = module.formulaAnatomy ?? getFormulaAnatomyForModule(module.id)
  const activeTerm = anatomy?.terms.find((t) => t.id === hoveredTermId) ?? null
  const derivations = module.workedDerivations ?? []
  const hasDerivations = derivations.length > 0

  const showDerivations = hasDerivations && (openRef === 'derivation' || openRef === 'both')
  const showTheorems = openRef === 'theorems' || openRef === 'both'

  const toggleRef = (target: 'derivation' | 'theorems') => {
    setOpenRef((cur) => {
      const next: RefPanelMode = cur === target ? 'none' : target
      if (next !== 'none') {
        requestAnimationFrame(() => {
          refSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
        })
      }
      return next
    })
  }

  const { CanvasComponent, ControlsComponent } = module

  const controlsContent = (
    <ModuleErrorBoundary
      key={`${module.id}-controls`}
      scopeLabel={`${module.title} controls`}
    >
      <ControlsComponent />
    </ModuleErrorBoundary>
  )

  if (activeWorkspaceTab === 'materials') {
    return (
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-black">
        <CourseMaterialsView courseCode={module.courseCode} />
      </div>
    )
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-black">
      <div
        ref={scrollRef}
        className="flex-1 min-h-0 flex flex-col overflow-y-auto bg-black"
      >
      {/* Collapsible Course Intro bar */}
      {course &&
        (courseIntroOpen ? (
          <div className="shrink-0 border-b border-[#1a1a1a] bg-[#050505] px-3 py-1.5 space-y-0.5">
            <div className="flex items-center justify-between gap-2 min-w-0">
              <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                <span className="font-mono-num text-[10px] font-semibold px-1.5 py-0.5 rounded border border-[#242424] bg-black text-[#a3a3a3] shrink-0">
                  {course.code}
                </span>
                <span className="text-[11.5px] font-medium text-white truncate">
                  {course.name}
                </span>
                {course.subtitleVi && (
                  <span className="text-[11px] text-[#737373] hidden sm:inline truncate">
                    ({course.subtitleVi})
                  </span>
                )}
                <span className="font-mono-num text-[10px] text-[#737373] hidden md:inline shrink-0">
                  · {course.credits}
                </span>
                <span className="font-mono-num text-[10px] text-[#808080] shrink-0">
                  ·{' '}
                  {pickText(UI_TEXT.lessonOf, language)
                    .replace('{i}', String(modIdx + 1))
                    .replace('{n}', String(courseMods.length))}
                </span>
                {courseSolvedCount > 0 && (
                  <span className="inline-flex items-center gap-1 font-mono-num text-[10px] text-[#83c167] shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#83c167]" />
                    {courseSolvedCount}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={toggleCourseIntro}
                className="inline-flex items-center gap-1 text-[10.5px] text-[#737373] hover:text-white cursor-pointer shrink-0 transition-colors"
              >
                <span className="hidden sm:inline">{pickText(UI_TEXT.hideIntro, language)}</span>
                <ChevronUp className="w-3 h-3" />
              </button>
            </div>
            <p className="text-[11px] text-[#8f8f8f] leading-snug line-clamp-1">
              {courseSummary}
            </p>
          </div>
        ) : (
          <div className="shrink-0 h-7 border-b border-[#1a1a1a] bg-[#030303] px-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0 text-[10.5px] text-[#808080]">
              <span className="font-mono-num text-[#a3a3a3]">{course.code}</span>
              <span>·</span>
              <span className="truncate">{course.name}</span>
              <span className="font-mono-num shrink-0">
                · {modIdx + 1}/{courseMods.length}
              </span>
              {courseSolvedCount > 0 && (
                <span className="inline-flex items-center gap-1 font-mono-num text-[#83c167] shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#83c167]" />
                  {courseSolvedCount}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={toggleCourseIntro}
              className="inline-flex items-center gap-1 text-[10.5px] text-[#737373] hover:text-white cursor-pointer shrink-0 transition-colors"
            >
              <span>{pickText(UI_TEXT.courseIntro, language)}</span>
              <ChevronDown className="w-3 h-3" />
            </button>
          </div>
        ))}

      {/* Compact formula + symbol pills strip */}
      <FormulaAnatomyBar module={module} />

      {/* Seamless edge-to-edge hairline-divided stage filling the viewport */}
      <section
        key={module.id}
        className={`flex-1 min-h-[430px] flex flex-col lg:flex-row border-b border-[#1a1a1a] ${
          lastNavDirection === 'backward' ? 'anim-lesson-enter-back' : 'anim-lesson-enter'
        }`}
      >
        {/* Interactive canvas pane + bottom Story/Challenge dock */}
        <div
          className="relative flex-1 min-w-0 min-h-[420px] lg:min-h-0 flex flex-col overflow-hidden bg-black"
          style={{
            boxShadow: activeTerm
              ? `inset 0 2px 0 ${MANIM_HEX[activeTerm.color]}`
              : undefined,
            transition: 'box-shadow 160ms ease',
          }}
        >
          <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden">
            <ModuleErrorBoundary key={module.id} scopeLabel={module.title}>
              <CanvasComponent />
            </ModuleErrorBoundary>
          </div>
          <StoryChallengeBar module={module} />
        </div>

        {/* Slim desktop right controls rail (no nested card border) */}
        {controlsDrawerOpen && (
          <aside className="hidden lg:flex flex-col w-[264px] shrink-0 border-l border-[#1a1a1a] bg-black overflow-y-auto px-3 py-2.5">
            {controlsContent}
          </aside>
        )}
      </section>

      {/* Compact collapsed reference bar directly below stage */}
      <div ref={refSectionRef} className="shrink-0 bg-black">
        <div className="h-8.5 px-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 min-w-0">
            {hasDerivations && (
              <button
                type="button"
                onClick={() => toggleRef('derivation')}
                className="h-6 px-2 rounded flex items-center gap-1.5 text-[11px] font-medium cursor-pointer transition-colors hover:bg-[#141414]"
                style={{
                  backgroundColor: showDerivations ? '#161616' : 'transparent',
                  color: showDerivations ? '#ffffff' : '#a3a3a3',
                }}
              >
                <span>{pickText(UI_TEXT.workedDerivation, language)}</span>
                <span className="font-mono-num text-[10px] text-[#808080]">
                  {derivations.length}
                </span>
                {showDerivations ? (
                  <ChevronUp className="w-3 h-3 text-[#808080]" />
                ) : (
                  <ChevronDown className="w-3 h-3 text-[#808080]" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => toggleRef('theorems')}
              className="h-6 px-2 rounded flex items-center gap-1.5 text-[11px] font-medium cursor-pointer transition-colors hover:bg-[#141414]"
              style={{
                backgroundColor: showTheorems ? '#161616' : 'transparent',
                color: showTheorems ? '#ffffff' : '#a3a3a3',
              }}
            >
              <span>{pickText(UI_TEXT.theoremsAndConditions, language)}</span>
              <span className="font-mono-num text-[10px] text-[#808080]">
                {module.theoryLatex.length}
              </span>
              {showTheorems ? (
                <ChevronUp className="w-3 h-3 text-[#808080]" />
              ) : (
                <ChevronDown className="w-3 h-3 text-[#808080]" />
              )}
            </button>

            {hasDerivations && (
              <button
                type="button"
                onClick={() =>
                  setOpenRef((cur) => {
                    const next = cur === 'both' ? 'none' : 'both'
                    if (next === 'both') {
                      requestAnimationFrame(() => {
                        refSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
                      })
                    }
                    return next
                  })
                }
                className="hidden sm:inline-flex h-6 px-2 rounded items-center text-[11px] cursor-pointer transition-colors hover:bg-[#141414]"
                style={{
                  color: openRef === 'both' ? '#ffffff' : '#808080',
                }}
              >
                {pickText(openRef === 'both' ? UI_TEXT.collapse : UI_TEXT.showBoth, language)}
              </button>
            )}
          </div>

          {showDerivations && (
            <button
              type="button"
              onClick={() => setExpandedStep(expandedStep === -1 ? 0 : -1)}
              className="text-[11px] text-[#808080] hover:text-white cursor-pointer shrink-0"
            >
              {pickText(expandedStep === -1 ? UI_TEXT.singleStep : UI_TEXT.expandAll, language)}
            </button>
          )}
        </div>

        {/* Expanded compact 2-column reference panel */}
        {openRef !== 'none' && (
          <div
            className={`px-3 sm:px-4 py-3 border-t border-[#1a1a1a] grid gap-4 pb-8 anim-panel-reveal ${
              openRef === 'both' ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1 max-w-4xl'
            }`}
          >
            {showDerivations && (
              <div className="space-y-1 min-w-0">
                <div className="text-[11px] font-medium text-[#808080] pb-1 border-b border-[#1a1a1a]">
                  {pickText(UI_TEXT.workedDerivation, language)}
                </div>
                <div className="divide-y divide-[#161616]">
                  {derivations.map((step, idx) => {
                    const isOpen = expandedStep === -1 || expandedStep === idx
                    return (
                      <div key={step.title} style={{ borderColor: '#141414' }}>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedStep(isOpen && expandedStep !== -1 ? null : idx)
                          }
                          className="w-full py-2 flex items-center justify-between gap-2 text-left cursor-pointer hover:text-white transition-colors"
                        >
                          <div className="flex items-baseline gap-2 min-w-0">
                            <span className="font-mono-num text-[10px] text-[#808080] shrink-0">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span className="text-[12.5px] font-medium text-white truncate">
                              <MathText text={step.title} />
                            </span>
                          </div>
                          <ChevronDown
                            className={`w-3.5 h-3.5 text-[#808080] shrink-0 transition-transform ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                        {isOpen && (
                          <div className="pl-6 pb-2.5 space-y-1">
                            <div className="overflow-x-auto text-[0.94em]">
                              <KaTeXBlock math={step.latex} displayMode throttleMs={0} />
                            </div>
                            <p className="text-[12px] text-[#a3a3a3] leading-snug">
                              <MathText text={step.explanation} />
                            </p>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {showTheorems && (
              <div className="space-y-2.5 min-w-0">
                <div className="text-[11px] font-medium text-[#808080] pb-1 border-b border-[#1a1a1a]">
                  {pickText(UI_TEXT.theoremsAndConditions, language)}
                </div>
                <div className="space-y-2">
                  {module.theoryLatex.map((tex, idx) => (
                    <div
                      key={idx}
                      className="pl-3 border-l border-[#262626] overflow-x-auto py-0.5 text-[0.94em]"
                    >
                      <KaTeXBlock math={tex} displayMode throttleMs={0} />
                    </div>
                  ))}
                </div>
                {module.hypotheses.length > 0 && (
                  <ul className="space-y-1 pt-0.5">
                    {module.hypotheses.map((h, i) => (
                      <li
                        key={i}
                        className="text-[12px] text-[#a3a3a3] leading-snug flex items-start gap-2"
                      >
                        <span className="font-mono-num text-[10px] text-[#808080] mt-0.5 shrink-0">
                          {i + 1}.
                        </span>
                        <span>
                          <MathText text={h} />
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      </div>

      {/* Pinned Lesson Footer Bar (always visible) */}
      <nav
        aria-label="Lesson navigation"
        className="no-print shrink-0 border-t border-[#1a1a1a] bg-[#050505] px-2.5 sm:px-3.5 py-1.5 flex items-center justify-between gap-2"
      >
        {/* Previous Lesson */}
        <button
          type="button"
          disabled={!prevMod}
          onClick={() => {
            if (prevMod) selectCourse(prevMod.courseCode, prevMod.id, 'backward')
          }}
          className="h-8 px-2.5 rounded border border-[#242424] bg-black hover:bg-[#111111] hover:border-[#3a3a3a] disabled:opacity-35 disabled:cursor-not-allowed inline-flex items-center gap-2 min-w-0 max-w-[40%] cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-[#58C4DD] shrink-0" />
          <div className="min-w-0 text-left flex items-center gap-1.5">
            <span className="text-[11px] font-medium text-white shrink-0">
              {pickText(UI_TEXT.backLabel, language)}
            </span>
            {prevMod && (
              <>
                {prevMod.courseCode !== module.courseCode && (
                  <span className="hidden md:inline font-mono-num text-[9.5px] px-1.5 py-0.5 rounded border border-[#58C4DD44] bg-[#58C4DD12] text-[#58C4DD] shrink-0">
                    {prevMod.courseCode}
                  </span>
                )}
                <span className="hidden sm:inline text-[11px] text-[#8f8f8f] truncate">
                  <MathText text={prevMod.title} />
                </span>
              </>
            )}
          </div>
        </button>

        {/* Center Position & Course Progress */}
        <div className="flex flex-col items-center gap-1 shrink-0 px-1">
          <span className="font-mono-num text-[10px] text-[#a3a3a3]">
            {pickText(UI_TEXT.lessonOf, language)
              .replace('{i}', String(modIdx + 1))
              .replace('{n}', String(courseMods.length))}
          </span>
          <div className="w-16 sm:w-28 h-1 rounded-full bg-[#1a1a1a] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#58C4DD] transition-all duration-300"
              style={{ width: `${courseProgressPct}%` }}
            />
          </div>
        </div>

        {/* Next Lesson */}
        <button
          type="button"
          disabled={!nextMod}
          onClick={() => {
            if (nextMod) selectCourse(nextMod.courseCode, nextMod.id, 'forward')
          }}
          className="h-8 px-2.5 rounded border border-[#242424] bg-black hover:bg-[#111111] hover:border-[#3a3a3a] disabled:opacity-35 disabled:cursor-not-allowed inline-flex items-center justify-end gap-2 min-w-0 max-w-[40%] cursor-pointer transition-colors"
        >
          <div className="min-w-0 text-right flex items-center gap-1.5">
            {nextMod && (
              <>
                <span className="hidden sm:inline text-[11px] text-[#8f8f8f] truncate">
                  <MathText text={nextMod.title} />
                </span>
                {nextMod.courseCode !== module.courseCode && (
                  <span className="hidden md:inline font-mono-num text-[9.5px] px-1.5 py-0.5 rounded border border-[#83C16744] bg-[#83C16712] text-[#83C167] shrink-0">
                    {nextMod.courseCode}
                  </span>
                )}
              </>
            )}
            <span className="text-[11px] font-medium text-white shrink-0">
              {pickText(UI_TEXT.nextLabel, language)}
            </span>
          </div>
          <ArrowRight className="w-3.5 h-3.5 text-[#83C167] shrink-0" />
        </button>
      </nav>

      {/* Mobile controls bottom sheet */}
      {mobileControlsOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex items-end no-print">
          <div
            className="absolute inset-0 backdrop-blur-[2px] anim-backdrop-enter"
            style={{ backgroundColor: 'rgba(0, 0, 0, 0.82)' }}
            onClick={() => setMobileControlsOpen(false)}
          />
          <div
            className="relative z-10 w-full max-h-[75vh] rounded-t-xl border-t p-3 overflow-y-auto shadow-2xl anim-sheet-up"
            style={{ backgroundColor: '#060606', borderColor: '#2e2e2e' }}
          >
            <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-[#1a1a1a]">
              <span className="text-[12px] font-medium text-white">
                {pickText(UI_TEXT.controls, language)}
              </span>
              <button
                type="button"
                onClick={() => setMobileControlsOpen(false)}
                aria-label="Close controls"
                className="p-1 rounded hover:bg-[#1a1a1a] text-[#a3a3a3] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {controlsContent}
          </div>
        </div>
      )}

      {/* Slide-over graded practice drawer */}
      <PracticeDrawer module={module} />
    </div>
  )
}
