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
import { UI_TEXT } from '../../data/i18n'

interface ConceptLayoutProps {
  module: MathModuleContract
}

type RefPanelMode = 'none' | 'derivation' | 'theorems' | 'both'

function useIsDesktopLg(): boolean {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  )
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)')
    const onChange = () => setIsDesktop(mq.matches)
    onChange()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return isDesktop
}

export const ConceptLayout: React.FC<ConceptLayoutProps> = ({ module }) => {
  const {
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

  const isDesktop = useIsDesktopLg()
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

  useEffect(() => {
    if (!mobileControlsOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileControlsOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mobileControlsOpen, setMobileControlsOpen])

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
  const courseSummary = course ? course.summary : ''
  const anatomy = module.formulaAnatomy ?? getFormulaAnatomyForModule(module.id)
  const activeTerm = anatomy?.terms.find((t) => t.id === hoveredTermId) ?? null
  const derivations = module.workedDerivations ?? []
  const hasDerivations = derivations.length > 0

  const showDerivations = hasDerivations && (openRef === 'derivation' || openRef === 'both')
  const showTheorems = openRef === 'theorems' || openRef === 'both'

  const toggleRef = (target: 'derivation' | 'theorems') => {
    setOpenRef((cur) => {
      let next: RefPanelMode
      if (cur === 'both') {
        next = target === 'derivation' ? 'theorems' : 'derivation'
      } else if (cur === target) {
        next = 'none'
      } else {
        next = target
      }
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
        <PracticeDrawer module={module} />
      </div>
    )
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-black">
      <div
        ref={scrollRef}
        className="flex-1 min-h-0 flex flex-col overflow-y-auto bg-black"
      >
        {/* Collapsible Course Intro bar (collapsed by default to maximize canvas space) */}
        {course &&
          (courseIntroOpen ? (
            <div className="shrink-0 border-b border-[#1a1a1a] bg-[#050505] px-4 py-1.5 space-y-1">
              <div className="flex items-center justify-between gap-2 min-w-0">
                <div className="flex items-center gap-2 min-w-0 flex-wrap">
                  <span className="font-mono-num text-[11.5px] font-semibold px-2 py-0.5 rounded border border-[#242424] bg-black text-[#a3a3a3] shrink-0">
                    {course.code}
                  </span>
                  <span className="text-[13.5px] font-semibold text-white truncate">
                    {course.name}
                  </span>
                  <span className="font-mono-num text-[12px] text-[#8a8a8a] hidden md:inline shrink-0">
                    · {course.credits}
                  </span>
                  <span className="font-mono-num text-[12px] text-[#8a8a8a] shrink-0">
                    ·{' '}
                    {UI_TEXT.lessonOf
                      .replace('{i}', String(modIdx + 1))
                      .replace('{n}', String(courseMods.length))}
                  </span>
                  {courseSolvedCount > 0 && (
                    <span className="inline-flex items-center gap-1 font-mono-num text-[12px] text-[#d4d4d4] shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-white" />
                      {courseSolvedCount}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={toggleCourseIntro}
                  className="inline-flex items-center gap-1 text-[12px] text-[#8a8a8a] hover:text-white cursor-pointer shrink-0 transition-colors"
                >
                  <span className="hidden sm:inline">{UI_TEXT.hideIntro}</span>
                  <ChevronUp className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-[13px] text-[#9a9a9a] leading-snug line-clamp-1">
                <MathText text={courseSummary} />
              </p>
            </div>
          ) : (
            <div className="shrink-0 h-8 border-b border-[#1a1a1a] bg-[#030303] px-3 sm:px-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0 text-[12px] text-[#8a8a8a]">
                <span className="font-mono-num text-[#a3a3a3]">{course.code}</span>
                <span>·</span>
                <span className="truncate">{course.name}</span>
                <span className="font-mono-num shrink-0">
                  · {modIdx + 1}/{courseMods.length}
                </span>
                {courseSolvedCount > 0 && (
                  <span className="inline-flex items-center gap-1 font-mono-num text-[#d4d4d4] shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-white" />
                    {courseSolvedCount}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={toggleCourseIntro}
                className="inline-flex items-center gap-1 text-[12px] text-[#8a8a8a] hover:text-white cursor-pointer shrink-0 transition-colors"
              >
                <span>{UI_TEXT.courseIntro}</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}

        {/* Compact formula + symbol pills strip */}
        <FormulaAnatomyBar module={module} />

        {/* Seamless hairline-divided stage; scrollable on mobile so stacked 2D/3D never clip */}
        <section
          key={module.id}
          className={`flex-1 flex flex-col lg:flex-row lg:min-h-[430px] border-b border-[#1a1a1a] ${
            lastNavDirection === 'backward' ? 'anim-lesson-enter-back' : 'anim-lesson-enter'
          }`}
        >
          {/* Interactive canvas pane + bottom Story/Challenge dock */}
          <div
            className="relative flex-1 min-w-0 flex flex-col bg-black lg:min-h-0 lg:overflow-hidden"
            style={{
              boxShadow: activeTerm
                ? `inset 0 2px 0 ${MANIM_HEX[activeTerm.color]}`
                : undefined,
              transition: 'box-shadow 160ms ease',
            }}
          >
            <div className="relative flex-1 min-h-[340px] lg:min-h-0 flex flex-col lg:overflow-hidden">
              <ModuleErrorBoundary key={module.id} scopeLabel={module.title}>
                <CanvasComponent />
              </ModuleErrorBoundary>
            </div>
            <StoryChallengeBar module={module} />
          </div>

          {/* Slim desktop right controls rail (mounted only on lg+) */}
          {isDesktop && controlsDrawerOpen && (
            <aside className="flex flex-col w-[264px] shrink-0 border-l border-[#1a1a1a] bg-black overflow-y-auto px-3 py-2.5">
              {controlsContent}
            </aside>
          )}
        </section>

        {/* Compact collapsed reference bar directly below stage */}
        <div ref={refSectionRef} className="shrink-0 bg-black">
          <div className="min-h-10 py-1 px-3 sm:px-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              {hasDerivations && (
                <button
                  type="button"
                  onClick={() => toggleRef('derivation')}
                  className="h-7.5 px-2.5 rounded flex items-center gap-1.5 text-[12.5px] sm:text-[13px] font-medium cursor-pointer transition-colors hover:bg-[#141414] whitespace-nowrap"
                  style={{
                    backgroundColor: showDerivations ? '#161616' : 'transparent',
                    color: showDerivations ? '#ffffff' : '#a3a3a3',
                  }}
                >
                  <span>{UI_TEXT.workedDerivation}</span>
                  <span className="font-mono-num text-[11.5px] text-[#8a8a8a]">
                    {derivations.length}
                  </span>
                  {showDerivations ? (
                    <ChevronUp className="w-3.5 h-3.5 text-[#8a8a8a]" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5 text-[#8a8a8a]" />
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => toggleRef('theorems')}
                className="h-7.5 px-2.5 rounded flex items-center gap-1.5 text-[12.5px] sm:text-[13px] font-medium cursor-pointer transition-colors hover:bg-[#141414] whitespace-nowrap"
                style={{
                  backgroundColor: showTheorems ? '#161616' : 'transparent',
                  color: showTheorems ? '#ffffff' : '#a3a3a3',
                }}
              >
                <span>{UI_TEXT.theoremsAndConditions}</span>
                <span className="font-mono-num text-[11.5px] text-[#8a8a8a]">
                  {module.theoryLatex.length}
                </span>
                {showTheorems ? (
                  <ChevronUp className="w-3.5 h-3.5 text-[#8a8a8a]" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-[#8a8a8a]" />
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
                  className="hidden sm:inline-flex h-7.5 px-2.5 rounded items-center text-[13px] cursor-pointer transition-colors hover:bg-[#141414] whitespace-nowrap"
                  style={{
                    color: openRef === 'both' ? '#ffffff' : '#8a8a8a',
                  }}
                >
                  {openRef === 'both' ? UI_TEXT.collapse : UI_TEXT.showBoth}
                </button>
              )}
            </div>

            {showDerivations && (
              <button
                type="button"
                onClick={() => setExpandedStep(expandedStep === -1 ? 0 : -1)}
                className="text-[12.5px] text-[#8a8a8a] hover:text-white cursor-pointer shrink-0 whitespace-nowrap"
              >
                {expandedStep === -1 ? UI_TEXT.singleStep : UI_TEXT.expandAll}
              </button>
            )}
          </div>

          {/* Expanded compact 2-column reference panel */}
          {openRef !== 'none' && (
            <div
              className={`px-4 sm:px-5 py-4 border-t border-[#1a1a1a] grid gap-5 pb-8 anim-panel-reveal ${
                openRef === 'both' ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1 max-w-4xl'
              }`}
            >
              {showDerivations && (
                <div className="space-y-1.5 min-w-0">
                  <div className="text-[12.5px] font-medium text-[#8a8a8a] pb-1.5 border-b border-[#1a1a1a]">
                    {UI_TEXT.workedDerivation}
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
                            className="w-full py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer hover:text-white transition-colors"
                          >
                            <div className="flex items-baseline gap-2.5 min-w-0">
                              <span className="font-mono-num text-[11.5px] text-[#8a8a8a] shrink-0">
                                {String(idx + 1).padStart(2, '0')}
                              </span>
                              <span className="text-[14.5px] font-medium text-white truncate">
                                <MathText text={step.title} />
                              </span>
                            </div>
                            <ChevronDown
                              className={`w-4 h-4 text-[#8a8a8a] shrink-0 transition-transform ${
                                isOpen ? 'rotate-180' : ''
                              }`}
                            />
                          </button>
                          {isOpen && (
                            <div className="pl-7 pb-3 space-y-1.5">
                              <div className="overflow-x-auto text-[1em]">
                                <KaTeXBlock math={step.latex} displayMode throttleMs={0} />
                              </div>
                              <p className="text-[14.5px] text-[#b3b3b3] leading-relaxed">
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
                <div className="space-y-3 min-w-0">
                  <div className="text-[12.5px] font-medium text-[#8a8a8a] pb-1.5 border-b border-[#1a1a1a]">
                    {UI_TEXT.theoremsAndConditions}
                  </div>
                  <div className="space-y-2.5">
                    {module.theoryLatex.map((tex, idx) => (
                      <div
                        key={idx}
                        className="pl-3 border-l border-[#262626] overflow-x-auto py-1 text-[1em]"
                      >
                        <KaTeXBlock math={tex} displayMode throttleMs={0} />
                      </div>
                    ))}
                  </div>
                  {module.hypotheses.length > 0 && (
                    <ul className="space-y-1.5 pt-1">
                      {module.hypotheses.map((h, i) => (
                        <li
                          key={i}
                          className="text-[14.5px] text-[#b3b3b3] leading-relaxed flex items-start gap-2.5"
                        >
                          <span className="font-mono-num text-[12px] text-[#8a8a8a] mt-0.5 shrink-0">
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

      {/* Pinned Lesson Footer Bar (strict monochrome) */}
      <nav
        aria-label="Lesson navigation"
        className="no-print shrink-0 border-t border-[#1a1a1a] bg-[#050505] px-3 sm:px-4 py-1.5 flex items-center justify-between gap-2"
      >
        <button
          type="button"
          disabled={!prevMod}
          onClick={() => {
            if (prevMod) selectCourse(prevMod.courseCode, prevMod.id, 'backward')
          }}
          className="h-8.5 px-2.5 sm:px-3 rounded border border-[#242424] bg-black hover:bg-[#111111] hover:border-[#404040] disabled:opacity-35 disabled:cursor-not-allowed inline-flex items-center gap-2 min-w-0 max-w-[40%] cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4 text-[#a3a3a3] shrink-0" />
          <div className="min-w-0 text-left flex items-center gap-2">
            <span className="text-[12.5px] sm:text-[13px] font-medium text-white shrink-0">
              {UI_TEXT.prev}
            </span>
            {prevMod && (
              <>
                {prevMod.courseCode !== module.courseCode && (
                  <span className="hidden md:inline font-mono-num text-[11px] px-1.5 py-0.5 rounded border border-[#2a2a2a] bg-[#0a0a0a] text-[#a3a3a3] shrink-0">
                    {prevMod.courseCode}
                  </span>
                )}
                <span className="hidden sm:inline text-[12.5px] text-[#a3a3a3] truncate">
                  <MathText text={prevMod.title} />
                </span>
              </>
            )}
          </div>
        </button>

        <div className="flex flex-col items-center gap-1 shrink-0 px-1">
          <span className="font-mono-num text-[11px] text-[#a3a3a3]">
            {UI_TEXT.lessonOf
              .replace('{i}', String(modIdx + 1))
              .replace('{n}', String(courseMods.length))}
          </span>
          <div className="w-20 sm:w-32 h-1 rounded-full bg-[#1a1a1a] overflow-hidden">
            <div
              className="h-full rounded-full bg-white transition-all duration-300"
              style={{ width: `${courseProgressPct}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          disabled={!nextMod}
          onClick={() => {
            if (nextMod) selectCourse(nextMod.courseCode, nextMod.id, 'forward')
          }}
          className="h-8.5 px-2.5 sm:px-3 rounded border border-[#242424] bg-black hover:bg-[#111111] hover:border-[#404040] disabled:opacity-35 disabled:cursor-not-allowed inline-flex items-center justify-end gap-2 min-w-0 max-w-[40%] cursor-pointer transition-colors"
        >
          <div className="min-w-0 text-right flex items-center gap-2">
            {nextMod && (
              <>
                <span className="hidden sm:inline text-[12.5px] text-[#a3a3a3] truncate">
                  <MathText text={nextMod.title} />
                </span>
                {nextMod.courseCode !== module.courseCode && (
                  <span className="hidden md:inline font-mono-num text-[11px] px-1.5 py-0.5 rounded border border-[#2a2a2a] bg-[#0a0a0a] text-[#d4d4d4] shrink-0">
                    {nextMod.courseCode}
                  </span>
                )}
              </>
            )}
            <span className="text-[12.5px] sm:text-[13px] font-medium text-white shrink-0">
              {UI_TEXT.nextLabel}
            </span>
          </div>
          <ArrowRight className="w-4 h-4 text-white shrink-0" />
        </button>
      </nav>

      {/* Mobile controls bottom sheet (mounted only on < lg) */}
      {!isDesktop && mobileControlsOpen && (
        <div className="fixed inset-0 z-50 flex items-end no-print" role="dialog" aria-label={UI_TEXT.controls}>
          <div
            className="absolute inset-0 backdrop-blur-[2px] anim-backdrop-enter"
            style={{ backgroundColor: 'rgba(0, 0, 0, 0.82)' }}
            onClick={() => setMobileControlsOpen(false)}
          />
          <div
            className="relative z-10 w-full max-h-[75vh] rounded-t-xl border-t p-4 overflow-y-auto shadow-2xl anim-sheet-up"
            style={{ backgroundColor: '#060606', borderColor: '#2e2e2e' }}
          >
            <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-[#1a1a1a]">
              <span className="text-[14px] font-semibold text-white">
                {UI_TEXT.controls}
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
