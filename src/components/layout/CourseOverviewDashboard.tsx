import React, { useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  Bookmark,
  ClipboardCheck,
  Compass,
  Download,
  ExternalLink,
  FileText,
  GitFork,
  MousePointerClick,
  Search,
  Sparkles,
  Target,
  Upload,
  X,
} from 'lucide-react'
import { HUST_K71_COURSES } from '../../data/syllabus'
import { getMaterialsForCourse } from '../../data/materials'
import { getInteractivePack } from '../../data/interactive'
import { ALL_PRACTICE_PROBLEMS, getProblemsForModule } from '../../data/practiceProblems'
import { UI_TEXT, pickText } from '../../data/i18n'
import { ALL_MODULES, getModuleById, getModulesForCourse } from '../../modules/registry'
import { useAppStore } from '../../store/useAppStore'
import { FamiLogo } from '../common/FamiLogo'
import { MathText } from '../common/MathText'
import { HeroMiniLab } from './HeroMiniLab'

const GITHUB_URL = 'https://github.com/hupmodesong/maths-core-hust-k71'

export const CourseOverviewDashboard: React.FC = () => {
  const {
    language,
    activeCourseCode,
    activeModuleId,
    completedChallengeIds,
    solvedProblemIds,
    mistakeProblemIds,
    bookmarks,
    selectCourse,
    setViewMode,
    setActiveWorkspaceTab,
    setCommandPaletteOpen,
    setShortcutsModalOpen,
    removeBookmark,
    exportProgressJson,
    importProgressJson,
  } = useAppStore()
  const [backupStatus, setBackupStatus] = useState<string | null>(null)
  const [selectedSem, setSelectedSem] = useState<number | 'all'>('all')
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const roadmapRef = useRef<HTMLDivElement | null>(null)

  const handleExport = () => {
    const json = exportProgressJson()
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `hust-math-studio-progress-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    setBackupStatus(pickText(UI_TEXT.exportedMsg, language))
    window.setTimeout(() => setBackupStatus(null), 2500)
  }

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const text = await file.text()
    const res = importProgressJson(text)
    setBackupStatus(res.ok ? pickText(UI_TEXT.importedMsg, language) : (res.error ?? 'Error'))
    window.setTimeout(() => setBackupStatus(null), 3000)
  }

  const currentModule = useMemo(
    () => getModuleById(activeModuleId) ?? ALL_MODULES[0],
    [activeModuleId],
  )

  const totalSolved = useMemo(() => {
    const challenges = Object.values(completedChallengeIds).filter(Boolean).length
    const problems = Object.values(solvedProblemIds).filter(Boolean).length
    return challenges + problems
  }, [completedChallengeIds, solvedProblemIds])
  const mistakeCount = useMemo(
    () => Object.values(mistakeProblemIds).filter(Boolean).length,
    [mistakeProblemIds],
  )

  const hasUserProgress =
    totalSolved > 0 || activeModuleId !== 'limits-epsilon-delta' || bookmarks.length > 0

  const semesters = useMemo(
    () =>
      [1, 2, 3, 4, 5, 6, 7]
        .map((sem) => ({
          sem,
          courses: HUST_K71_COURSES.filter((c) => c.semesters.includes(sem)),
        }))
        .filter((g) => g.courses.length > 0),
    [],
  )

  const visibleSemesters = useMemo(
    () =>
      selectedSem === 'all'
        ? semesters
        : semesters.filter((s) => s.sem === selectedSem),
    [selectedSem, semesters],
  )

  const howItWorks = [
    {
      icon: MousePointerClick,
      color: '#58C4DD',
      title: pickText(UI_TEXT.howDragTitle, language),
      desc: pickText(UI_TEXT.howDragDesc, language),
    },
    {
      icon: Sparkles,
      color: '#F4D03F',
      title: pickText(UI_TEXT.howStoryTitle, language),
      desc: pickText(UI_TEXT.howStoryDesc, language),
    },
    {
      icon: Target,
      color: '#83C167',
      title: pickText(UI_TEXT.howChallengeTitle, language),
      desc: pickText(UI_TEXT.howChallengeDesc, language),
    },
    {
      icon: ClipboardCheck,
      color: '#9A72AC',
      title: pickText(UI_TEXT.howPracticeTitle, language),
      desc: pickText(UI_TEXT.howPracticeDesc, language),
    },
  ]

  const featuredPaths = [
    {
      courseCode: 'MI1111E',
      moduleId: 'limits-epsilon-delta',
      color: '#58C4DD',
      title: pickText(UI_TEXT.pathCalc1Title, language),
      desc: pickText(UI_TEXT.pathCalc1Desc, language),
    },
    {
      courseCode: 'MI1141E',
      moduleId: 'lin-transform',
      color: '#83C167',
      title: pickText(UI_TEXT.pathLinAlgTitle, language),
      desc: pickText(UI_TEXT.pathLinAlgDesc, language),
    },
    {
      courseCode: 'MI1121E',
      moduleId: 'lagrange-multipliers',
      color: '#F4D03F',
      title: pickText(UI_TEXT.pathCalc2Title, language),
      desc: pickText(UI_TEXT.pathCalc2Desc, language),
    },
    {
      courseCode: 'MI1131E',
      moduleId: 'first-order-ode',
      color: '#9A72AC',
      title: pickText(UI_TEXT.pathCalc3Title, language),
      desc: pickText(UI_TEXT.pathCalc3Desc, language),
    },
  ]

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-black">
      {/* Slim 1-line Resume + Bookmarks + Backup strip */}
      <div className="px-3 sm:px-4 py-1.5 border-b border-[#1a1a1a] flex flex-wrap items-center justify-between gap-2 shrink-0 bg-black">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="text-[11px] text-[#808080]">
            {pickText(UI_TEXT.continueLabel, language)}
          </span>
          <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded border border-[#1f1f1f] text-[#a3a3a3]">
            {activeCourseCode}
          </span>
          <span className="text-[12px] font-medium text-white truncate max-w-[240px] sm:max-w-[360px]">
            <MathText text={currentModule.title} />
          </span>
          <button
            type="button"
            onClick={() => {
              setActiveWorkspaceTab('learn')
              selectCourse(currentModule.courseCode, currentModule.id)
            }}
            className="h-6 px-2.5 rounded inline-flex items-center gap-1 text-[11px] font-semibold cursor-pointer transition-opacity hover:opacity-90 bg-white text-black shrink-0"
          >
            <span>{pickText(UI_TEXT.resume, language)}</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          {backupStatus && (
            <span className="font-mono-num text-[10px] text-[#83c167] mr-1">
              {backupStatus}
            </span>
          )}
          <button
            type="button"
            onClick={handleExport}
            className="h-6 px-2 rounded border border-[#242424] bg-[#080808] inline-flex items-center gap-1 text-[10.5px] text-[#a3a3a3] hover:text-white cursor-pointer"
          >
            <Download className="w-3 h-3" />
            <span>{pickText(UI_TEXT.exportJson, language)}</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="h-6 px-2 rounded border border-[#242424] bg-[#080808] inline-flex items-center gap-1 text-[10.5px] text-[#a3a3a3] hover:text-white cursor-pointer"
          >
            <Upload className="w-3 h-3" />
            <span>{pickText(UI_TEXT.importJson, language)}</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={handleImportFile}
          />
        </div>

        {bookmarks.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 min-w-0 w-full pt-0.5">
            <Bookmark className="w-3 h-3 text-[#808080] shrink-0" />
            {bookmarks.slice(0, 6).map((bm) => (
              <span
                key={bm.id}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-[#242424] bg-[#080808] text-[11px] max-w-[200px]"
              >
                <button
                  type="button"
                  onClick={() => selectCourse(bm.courseCode, bm.moduleId)}
                  className="truncate text-[#d4d4d4] hover:text-white cursor-pointer"
                >
                  <span className="font-mono-num text-[9.5px] text-[#808080] mr-1">
                    {bm.courseCode}
                  </span>
                  {bm.label}
                </button>
                <button
                  type="button"
                  onClick={() => removeBookmark(bm.id)}
                  aria-label="Remove bookmark"
                  className="text-[#808080] hover:text-white cursor-pointer shrink-0"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Main scrollable Studio Home body */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="max-w-[1440px] mx-auto space-y-10 pb-8">
          {/* Editorial Academic Hero */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full border border-[#1f1f1f] bg-[#070707] text-[11px] text-[#a3a3a3]">
                <FamiLogo variant="mark" className="w-4 h-4 shrink-0" />
                <span>FaMI 1956 · {pickText(UI_TEXT.programBadge, language)}</span>
              </div>

              <div className="space-y-3">
                <h2 className="font-editorial text-3xl sm:text-[2.65rem] font-medium tracking-[-0.02em] text-white leading-[1.08]">
                  {pickText(UI_TEXT.heroTitle, language)}
                </h2>
                <p className="text-[13.5px] sm:text-[14.5px] text-[#a3a3a3] leading-relaxed max-w-[62ch]">
                  {pickText(UI_TEXT.heroSubtitle, language)}
                </p>
              </div>

              {/* Metrics Row */}
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 py-2.5 border-y border-[#1a1a1a] font-mono-num">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-[15px] font-semibold text-white">
                    {HUST_K71_COURSES.length}
                  </span>
                  <span className="text-[11px] text-[#808080] font-sans">
                    {pickText(UI_TEXT.coursesWord, language)}
                  </span>
                </div>
                <span className="h-3.5 w-px bg-[#1f1f1f] hidden sm:inline-block" />
                <div className="flex items-baseline gap-1.5">
                  <span className="text-[15px] font-semibold text-white">
                    {ALL_MODULES.length}
                  </span>
                  <span className="text-[11px] text-[#808080] font-sans">
                    {pickText(UI_TEXT.labsWord, language)}
                  </span>
                </div>
                <span className="h-3.5 w-px bg-[#1f1f1f] hidden sm:inline-block" />
                <div className="flex items-baseline gap-1.5">
                  <span className="text-[15px] font-semibold text-white">
                    {ALL_PRACTICE_PROBLEMS.length}
                  </span>
                  <span className="text-[11px] text-[#808080] font-sans">
                    {pickText(UI_TEXT.problemsWord, language)}
                  </span>
                </div>
                <span className="h-3.5 w-px bg-[#1f1f1f] hidden sm:inline-block" />
                <div className="flex items-baseline gap-1.5">
                  {totalSolved > 0 ? (
                    <>
                      <span className="text-[15px] font-semibold text-[#83c167]">
                        {totalSolved}
                      </span>
                      <span className="text-[11px] text-[#808080] font-sans">
                        {pickText(UI_TEXT.solved, language).toLowerCase()}
                      </span>
                    </>
                  ) : (
                    <span className="text-[12px] text-[#a3a3a3]">
                      {pickText(UI_TEXT.semestersRange, language)}
                    </span>
                  )}
                </div>
              </div>

              {/* Hero CTAs */}
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setActiveWorkspaceTab('learn')
                    if (hasUserProgress) {
                      selectCourse(currentModule.courseCode, currentModule.id)
                    } else {
                      selectCourse('MI1111E', 'limits-epsilon-delta')
                    }
                  }}
                  className="h-9 px-4 rounded-md bg-white text-black text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 transition-opacity"
                >
                  <span>
                    {hasUserProgress
                      ? pickText(UI_TEXT.resume, language)
                      : pickText(UI_TEXT.startExploring, language)}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    roadmapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  }
                  className="h-9 px-3.5 rounded-md border border-[#2a2a2a] bg-[#080808] text-[#e5e5e5] hover:text-white hover:border-[#444444] text-[12.5px] font-medium cursor-pointer transition-colors"
                >
                  {pickText(UI_TEXT.browseCurriculum, language)}
                </button>

                <button
                  type="button"
                  onClick={() => setCommandPaletteOpen(true)}
                  className="h-9 px-3 rounded-md border border-[#1f1f1f] bg-black text-[#808080] hover:text-white hover:border-[#333333] text-[12px] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>{pickText(UI_TEXT.quickSearch, language)}</span>
                  <kbd className="font-mono-num text-[10px] px-1 py-0.5 rounded border border-[#242424] text-[#737373]">
                    ⌘K
                  </kbd>
                </button>
              </div>
            </div>

            <div className="lg:col-span-5">
              <HeroMiniLab />
            </div>
          </section>

          {/* Interactive Tools Quick-Launch Strip */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {[
              {
                mode: 'graph' as const,
                icon: GitFork,
                color: '#58C4DD',
                title: pickText(UI_TEXT.knowledgeGraph, language),
                desc: pickText(UI_TEXT.knowledgeGraphDesc, language),
                badge: '19 → 7',
              },
              {
                mode: 'exam' as const,
                icon: ClipboardCheck,
                color: '#83C167',
                title: pickText(UI_TEXT.examSimulator, language),
                desc: pickText(UI_TEXT.examSimulatorDesc, language),
                badge:
                  mistakeCount > 0
                    ? `${mistakeCount} review`
                    : `${ALL_PRACTICE_PROBLEMS.length} Qs`,
              },
              {
                mode: 'sandbox' as const,
                icon: Compass,
                color: '#9A72AC',
                title: pickText(UI_TEXT.mathSandbox, language),
                desc: pickText(UI_TEXT.mathSandboxDesc, language),
                badge: '4 modes',
              },
            ].map(({ mode, icon: Icon, color, title, desc, badge }) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                className="group text-left rounded-lg border border-[#1f1f1f] bg-[#050505] hover:bg-[#0b0b0b] hover:border-[#3a3a3a] p-3.5 space-y-1.5 cursor-pointer transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <div
                    className="w-7 h-7 rounded-md border flex items-center justify-center"
                    style={{
                      borderColor: `${color}44`,
                      backgroundColor: `${color}14`,
                      color,
                    }}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <span
                    className="font-mono-num text-[10px] px-1.5 py-0.5 rounded border"
                    style={{
                      borderColor: `${color}44`,
                      color,
                      backgroundColor: `${color}10`,
                    }}
                  >
                    {badge}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold text-white">{title}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#737373] group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                </div>
                <p className="text-[11.5px] text-[#8f8f8f] leading-relaxed">{desc}</p>
              </button>
            ))}
          </section>

          {/* How the Studio Works */}
          <section className="space-y-3">
            <div className="flex items-center gap-3">
              <h3 className="text-[12px] font-medium text-[#a3a3a3] shrink-0">
                {pickText(UI_TEXT.howItWorksTitle, language)}
              </h3>
              <div className="h-px flex-1 bg-[#161616]" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {howItWorks.map(({ icon: Icon, color, title, desc }) => (
                <div
                  key={title}
                  className="rounded-lg border border-[#1a1a1a] bg-[#050505] p-3.5 space-y-2"
                >
                  <div
                    className="w-7 h-7 rounded-md flex items-center justify-center border"
                    style={{
                      backgroundColor: `${color}12`,
                      borderColor: `${color}33`,
                      color,
                    }}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-[12.5px] font-semibold text-white">{title}</div>
                  <p className="text-[11.5px] text-[#8f8f8f] leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Curated Start Here Featured Paths */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex items-center gap-3 flex-1 min-w-[200px]">
                <h3 className="text-[12px] font-medium text-[#a3a3a3] shrink-0">
                  {pickText(UI_TEXT.startHereTitle, language)}
                </h3>
                <div className="h-px flex-1 bg-[#161616]" />
              </div>
              <span className="text-[11px] text-[#737373]">
                {pickText(UI_TEXT.startHereSubtitle, language)}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
              {featuredPaths.map((path) => (
                <button
                  key={path.moduleId}
                  type="button"
                  onClick={() => {
                    setActiveWorkspaceTab('learn')
                    selectCourse(path.courseCode, path.moduleId)
                  }}
                  className="group text-left rounded-lg border border-[#1f1f1f] bg-[#050505] hover:bg-[#0b0b0b] hover:border-[#3a3a3a] p-3.5 flex flex-col gap-2 cursor-pointer transition-colors"
                  style={{ borderTopColor: path.color, borderTopWidth: '2px' }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-num text-[10px] font-semibold text-[#a3a3a3]">
                      {path.courseCode}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#737373] group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                  </div>
                  <div className="text-[13px] font-semibold text-white">{path.title}</div>
                  <p className="text-[11.5px] text-[#8f8f8f] leading-relaxed">{path.desc}</p>
                </button>
              ))}
            </div>
          </section>

          {/* 7-Semester Curriculum Roadmap */}
          <section ref={roadmapRef} id="curriculum-roadmap" className="space-y-4 scroll-mt-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-[200px]">
                <h3 className="text-[13px] font-semibold text-white shrink-0">
                  {pickText(UI_TEXT.curriculumTitle, language)}
                </h3>
                <span className="font-mono-num text-[10.5px] text-[#737373]">
                  {HUST_K71_COURSES.length} · {ALL_MODULES.length} {pickText(UI_TEXT.modulesWord, language)}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => setSelectedSem('all')}
                  className="h-6.5 px-2.5 rounded border text-[11px] font-medium cursor-pointer transition-colors"
                  style={{
                    backgroundColor: selectedSem === 'all' ? '#ffffff' : '#050505',
                    borderColor: selectedSem === 'all' ? '#ffffff' : '#1f1f1f',
                    color: selectedSem === 'all' ? '#000000' : '#a3a3a3',
                  }}
                >
                  {pickText(UI_TEXT.allSemesters, language)}
                </button>
                {semesters.map(({ sem }) => {
                  const active = selectedSem === sem
                  return (
                    <button
                      key={`sem-filter-${sem}`}
                      type="button"
                      onClick={() => setSelectedSem(sem)}
                      className="h-6.5 px-2 rounded border font-mono-num text-[11px] cursor-pointer transition-colors"
                      style={{
                        backgroundColor: active ? '#1f1f1f' : '#050505',
                        borderColor: active ? '#58C4DD66' : '#1f1f1f',
                        color: active ? '#ffffff' : '#808080',
                      }}
                    >
                      {sem}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="space-y-5">
              {visibleSemesters.map(({ sem, courses }) => (
                <div key={sem} className="space-y-2">
                  <div className="flex items-center gap-2.5">
                    <h4 className="text-[11px] font-medium text-[#808080] shrink-0">
                      {pickText(UI_TEXT.semester, language)} {sem}
                    </h4>
                    <div className="h-px flex-1 bg-[#161616]" />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5">
                    {courses.map((course) => {
                      const mods = getModulesForCourse(course.code)
                      const pdfs = getMaterialsForCourse(course.code)
                      const isActive = course.code === activeCourseCode
                      const solvedCount = mods.reduce((sum, m) => {
                        const ch =
                          getInteractivePack(m.id)?.challenges?.filter(
                            (c) => completedChallengeIds[c.id],
                          ).length ?? 0
                        const pr = getProblemsForModule(m.id).filter(
                          (p) => solvedProblemIds[p.id],
                        ).length
                        return sum + ch + pr
                      }, 0)
                      const localizedSummary =
                        language === 'vi'
                          ? (course.summaryVi ?? course.summary)
                          : course.summary
                      const primaryTitle =
                        language === 'vi' && course.subtitleVi ? course.subtitleVi : course.name
                      const secondaryTitle =
                        language === 'vi' && course.subtitleVi ? course.name : course.subtitleVi

                      return (
                        <button
                          key={course.code}
                          type="button"
                          onClick={() => {
                            if (mods[0]) {
                              setActiveWorkspaceTab('learn')
                              selectCourse(course.code, mods[0].id)
                            }
                          }}
                          className="text-left rounded-md border px-3 py-2.5 space-y-1.5 cursor-pointer transition-colors hover:border-[#555555] hover:bg-[#0a0a0a] flex flex-col"
                          style={{
                            backgroundColor: isActive ? '#0a0a0a' : '#030303',
                            borderColor: isActive ? '#3a3a3a' : '#1f1f1f',
                          }}
                        >
                          <div className="flex items-center justify-between gap-2 w-full">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="font-mono-num text-[10px] font-semibold text-[#a3a3a3]">
                                {course.code}
                              </span>
                              <span className="font-mono-num text-[9.5px] text-[#737373]">
                                {course.credits}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0 font-mono-num text-[9.5px] text-[#808080]">
                              {solvedCount > 0 && (
                                <span
                                  className="inline-flex items-center gap-1 text-[#83c167]"
                                  title={pickText(UI_TEXT.solved, language)}
                                >
                                  <span className="w-1.5 h-1.5 rounded-full bg-[#83c167]" />
                                  {solvedCount}
                                </span>
                              )}
                              <span>{mods.length}</span>
                              {pdfs.length > 0 && (
                                <span className="inline-flex items-center gap-0.5 text-[#a3a3a3]">
                                  <FileText className="w-2.5 h-2.5" />
                                  {pdfs.length}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="space-y-0.5 w-full min-w-0">
                            <div className="text-[12.5px] font-medium truncate text-white">
                              {primaryTitle}
                            </div>
                            {secondaryTitle && (
                              <div className="text-[10.5px] truncate text-[#737373]">
                                {secondaryTitle}
                              </div>
                            )}
                          </div>

                          <p className="text-[11px] text-[#8a8a8a] leading-snug line-clamp-2 pt-0.5">
                            {localizedSummary}
                          </p>
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Clean Academic Footer */}
          <footer className="pt-6 border-t border-[#1a1a1a] flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-[11px] text-[#737373]">
            <div className="flex items-center gap-3">
              <FamiLogo variant="lockup" className="w-11 h-auto shrink-0" />
              <div className="space-y-0.5">
                <div className="text-[#a3a3a3] font-medium">
                  {pickText(UI_TEXT.footerAttribution, language)}
                </div>
                <div>{pickText(UI_TEXT.footerSubnote, language)}</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setShortcutsModalOpen(true)}
                className="flex items-center gap-1.5 hover:text-white cursor-pointer transition-colors"
              >
                <span>{pickText(UI_TEXT.shortcutsLabel, language)}:</span>
                <kbd className="font-mono-num text-[10px] px-1.5 py-0.5 rounded border border-[#222222] bg-[#080808] text-[#a3a3a3]">
                  ⌘K
                </kbd>
                <kbd className="font-mono-num text-[10px] px-1.5 py-0.5 rounded border border-[#222222] bg-[#080808] text-[#a3a3a3]">
                  ?
                </kbd>
              </button>
              <a
                href={GITHUB_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[#a3a3a3] hover:text-white transition-colors"
              >
                <span>{pickText(UI_TEXT.githubRepo, language)}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </footer>
        </div>
      </div>
    </div>
  )
}
