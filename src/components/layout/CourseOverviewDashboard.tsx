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
import { UI_TEXT } from '../../data/i18n'
import { ALL_MODULES, getModuleById, getModulesForCourse } from '../../modules/registry'
import { useAppStore } from '../../store/useAppStore'
import { FamiLogo } from '../common/FamiLogo'
import { MathText } from '../common/MathText'
import { HeroMiniLab } from './HeroMiniLab'

const GITHUB_URL = 'https://github.com/hupmodesong/maths-core-hust-k71'

export const CourseOverviewDashboard: React.FC = () => {
  const {
    activeCourseCode,
    activeModuleId,
    completedChallengeIds,
    solvedProblemIds,
    bookmarks,
    selectCourse,
    setViewMode,
    setCommandPaletteOpen,
    setShortcutsModalOpen,
    removeBookmark,
    exportProgressJson,
    importProgressJson,
  } = useAppStore()
  const [backupStatus, setBackupStatus] = useState<string | null>(null)
  const [selectedSem, setSelectedSem] = useState<number | 'all'>('all')
  const [showAllBookmarks, setShowAllBookmarks] = useState(false)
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
    setBackupStatus(UI_TEXT.exportedMsg)
    window.setTimeout(() => setBackupStatus(null), 2500)
  }

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const text = await file.text()
    const res = importProgressJson(text)
    setBackupStatus(res.ok ? UI_TEXT.importedMsg : (res.error ?? 'Error'))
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
      title: UI_TEXT.howDragTitle,
      desc: UI_TEXT.howDragDesc,
    },
    {
      icon: Sparkles,
      title: UI_TEXT.howStoryTitle,
      desc: UI_TEXT.howStoryDesc,
    },
    {
      icon: Target,
      title: UI_TEXT.howChallengeTitle,
      desc: UI_TEXT.howChallengeDesc,
    },
    {
      icon: ClipboardCheck,
      title: UI_TEXT.howPracticeTitle,
      desc: UI_TEXT.howPracticeDesc,
    },
  ]

  const featuredPaths = [
    {
      courseCode: 'MI1111E',
      moduleId: 'limits-epsilon-delta',
      title: UI_TEXT.pathCalc1Title,
      desc: UI_TEXT.pathCalc1Desc,
    },
    {
      courseCode: 'MI1141E',
      moduleId: 'lin-transform',
      title: UI_TEXT.pathLinAlgTitle,
      desc: UI_TEXT.pathLinAlgDesc,
    },
    {
      courseCode: 'MI1111E',
      moduleId: 'lagrange-multipliers',
      title: UI_TEXT.pathCalc2Title,
      desc: UI_TEXT.pathCalc2Desc,
    },
    {
      courseCode: 'MI1131E',
      moduleId: 'first-order-ode',
      title: UI_TEXT.pathCalc3Title,
      desc: UI_TEXT.pathCalc3Desc,
    },
  ]

  const visibleBookmarks = showAllBookmarks ? bookmarks : bookmarks.slice(0, 6)

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-black">
      {/* Main scrollable Studio Home body (Resume strip inside so it doesn't eat mobile viewport) */}
      <div className="flex-1 overflow-y-auto">
      {/* Slim 1-line Resume + Bookmarks + Backup strip */}
      <div className="px-4 sm:px-5 py-2 border-b border-[#1a1a1a] flex flex-wrap items-center justify-between gap-2 bg-black">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="text-[12.5px] text-[#8a8a8a]">
            {UI_TEXT.continueLabel}
          </span>
          <span className="font-mono-num text-[11.5px] px-1.5 py-0.5 rounded border border-[#1f1f1f] text-[#a3a3a3]">
            {activeCourseCode}
          </span>
          <span className="text-[13.5px] font-medium text-white truncate max-w-[260px] sm:max-w-[380px]">
            <MathText text={currentModule.title} />
          </span>
          <button
            type="button"
            onClick={() => selectCourse(currentModule.courseCode, currentModule.id)}
            className="h-7 px-3 rounded inline-flex items-center gap-1 text-[12.5px] font-semibold cursor-pointer transition-opacity hover:opacity-90 bg-white text-black shrink-0"
          >
            <span>{UI_TEXT.resume}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          {backupStatus && (
            <span className="font-mono-num text-[11.5px] text-white mr-1">
              {backupStatus}
            </span>
          )}
          <button
            type="button"
            onClick={handleExport}
            className="h-7 px-2.5 rounded border border-[#242424] bg-[#080808] inline-flex items-center gap-1.5 text-[12px] text-[#a3a3a3] hover:text-white cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{UI_TEXT.exportJson}</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="h-7 px-2.5 rounded border border-[#242424] bg-[#080808] inline-flex items-center gap-1.5 text-[12px] text-[#a3a3a3] hover:text-white cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{UI_TEXT.importJson}</span>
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
            <Bookmark className="w-3.5 h-3.5 text-[#8a8a8a] shrink-0" />
            {visibleBookmarks.map((bm) => (
              <span
                key={bm.id}
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-[#242424] bg-[#080808] text-[12px] max-w-[230px]"
              >
                <button
                  type="button"
                  onClick={() => selectCourse(bm.courseCode, bm.moduleId)}
                  className="truncate text-[#d4d4d4] hover:text-white cursor-pointer"
                >
                  <span className="font-mono-num text-[11px] text-[#8a8a8a] mr-1">
                    {bm.courseCode}
                  </span>
                  <MathText text={bm.label} />
                </button>
                <button
                  type="button"
                  onClick={() => removeBookmark(bm.id)}
                  aria-label="Remove bookmark"
                  className="text-[#8a8a8a] hover:text-white cursor-pointer shrink-0"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
            {bookmarks.length > 6 && (
              <button
                type="button"
                onClick={() => setShowAllBookmarks((v) => !v)}
                className="px-2 py-0.5 rounded-full border border-[#2a2a2a] text-[11.5px] text-[#a3a3a3] hover:text-white cursor-pointer"
              >
                {showAllBookmarks ? 'Show less' : `Show all ${bookmarks.length}`}
              </button>
            )}
          </div>
        )}
      </div>

      <div className="px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="max-w-[1440px] mx-auto space-y-10 pb-8">
          {/* Editorial Academic Hero */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#1f1f1f] bg-[#070707] text-[12px] text-[#a3a3a3]">
                <FamiLogo variant="mark" className="w-4 h-4 shrink-0" />
                <span>FaMI 1956 · {UI_TEXT.programBadge}</span>
              </div>

              <div className="space-y-3">
                <h2 className="font-editorial text-3xl sm:text-[2.75rem] font-medium tracking-[-0.02em] text-white leading-[1.08]">
                  {UI_TEXT.heroTitle}
                </h2>
                <p className="text-[15px] sm:text-[16px] text-[#a3a3a3] leading-relaxed max-w-[62ch]">
                  {UI_TEXT.heroSubtitle}
                </p>
              </div>

              {/* Metrics Row */}
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 py-3 border-y border-[#1a1a1a] font-mono-num">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-[16.5px] font-semibold text-white">
                    {HUST_K71_COURSES.length}
                  </span>
                  <span className="text-[12.5px] text-[#8a8a8a] font-sans">
                    {UI_TEXT.coursesWord}
                  </span>
                </div>
                <span className="h-4 w-px bg-[#1f1f1f] hidden sm:inline-block" />
                <div className="flex items-baseline gap-1.5">
                  <span className="text-[16.5px] font-semibold text-white">
                    {ALL_MODULES.length}
                  </span>
                  <span className="text-[12.5px] text-[#8a8a8a] font-sans">
                    {UI_TEXT.labsWord}
                  </span>
                </div>
                <span className="h-4 w-px bg-[#1f1f1f] hidden sm:inline-block" />
                <div className="flex items-baseline gap-1.5">
                  <span className="text-[16.5px] font-semibold text-white">
                    {ALL_PRACTICE_PROBLEMS.length}
                  </span>
                  <span className="text-[12.5px] text-[#8a8a8a] font-sans">
                    {UI_TEXT.problemsWord}
                  </span>
                </div>
                <span className="h-4 w-px bg-[#1f1f1f] hidden sm:inline-block" />
                <div className="flex items-baseline gap-1.5">
                  {totalSolved > 0 ? (
                    <>
                      <span className="text-[16.5px] font-semibold text-white">
                        {totalSolved}
                      </span>
                      <span className="text-[12.5px] text-[#8a8a8a] font-sans">
                        {UI_TEXT.solved.toLowerCase()}
                      </span>
                    </>
                  ) : (
                    <span className="text-[13px] text-[#a3a3a3]">
                      {UI_TEXT.semestersRange}
                    </span>
                  )}
                </div>
              </div>

              {/* Hero CTAs */}
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    if (hasUserProgress) {
                      selectCourse(currentModule.courseCode, currentModule.id)
                    } else {
                      selectCourse('MI1111E', 'limits-epsilon-delta')
                    }
                  }}
                  className="h-10 px-4.5 rounded-md bg-white text-black text-[13.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 transition-opacity"
                >
                  <span>
                    {hasUserProgress ? UI_TEXT.resume : UI_TEXT.startExploring}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    roadmapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  }
                  className="h-10 px-4 rounded-md border border-[#2a2a2a] bg-[#080808] text-[#e5e5e5] hover:text-white hover:border-[#444444] text-[13.5px] font-medium cursor-pointer transition-colors"
                >
                  {UI_TEXT.browseCurriculum}
                </button>

                <button
                  type="button"
                  onClick={() => setCommandPaletteOpen(true)}
                  className="h-10 px-3.5 rounded-md border border-[#1f1f1f] bg-black text-[#a3a3a3] hover:text-white hover:border-[#333333] text-[13px] inline-flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <Search className="w-4 h-4" />
                  <span>{UI_TEXT.quickSearch}</span>
                  <kbd className="font-mono-num text-[11px] px-1.5 py-0.5 rounded border border-[#242424] text-[#8a8a8a]">
                    ⌘K
                  </kbd>
                </button>
              </div>
            </div>

            <div className="lg:col-span-5">
              <HeroMiniLab />
            </div>
          </section>

          {/* Interactive Tools Quick-Launch Strip (monochrome chrome) */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {[
              {
                mode: 'graph' as const,
                icon: GitFork,
                title: UI_TEXT.knowledgeGraph,
                desc: UI_TEXT.knowledgeGraphDesc,
                badge: '19 → 7',
              },
              {
                mode: 'exam' as const,
                icon: ClipboardCheck,
                title: UI_TEXT.examSimulator,
                desc: 'Unfinished — being rebuilt to match real HUST exam difficulty and pacing.',
                badge: 'Unfinished',
              },
              {
                mode: 'sandbox' as const,
                icon: Compass,
                title: UI_TEXT.mathSandbox,
                desc: UI_TEXT.mathSandboxDesc,
                badge: '5 modes',
              },
            ].map(({ mode, icon: Icon, title, desc, badge }) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                className="group text-left rounded-lg border border-[#1f1f1f] bg-[#050505] hover:bg-[#0b0b0b] hover:border-[#404040] p-4 space-y-2 cursor-pointer transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="w-8 h-8 rounded-md border border-[#2a2a2a] bg-[#0d0d0d] text-[#d4d4d4] flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="font-mono-num text-[11.5px] px-2 py-0.5 rounded border border-[#2a2a2a] bg-[#0d0d0d] text-[#a3a3a3]">
                    {badge}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[15px] font-semibold text-white">{title}</span>
                  <ArrowRight className="w-4 h-4 text-[#8a8a8a] group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                </div>
                <p className="text-[13px] text-[#a3a3a3] leading-relaxed">{desc}</p>
              </button>
            ))}
          </section>

          {/* How the Studio Works */}
          <section className="space-y-3">
            <div className="flex items-center gap-3">
              <h3 className="text-[15px] font-semibold text-[#d4d4d4] shrink-0">
                {UI_TEXT.howItWorksTitle}
              </h3>
              <div className="h-px flex-1 bg-[#161616]" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {howItWorks.map(({ icon: Icon, title, desc }) => (
                <div
                  key={title}
                  className="rounded-lg border border-[#1a1a1a] bg-[#050505] p-4 space-y-2"
                >
                  <div className="w-8 h-8 rounded-md flex items-center justify-center border border-[#2a2a2a] bg-[#0d0d0d] text-[#d4d4d4]">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="text-[14px] font-semibold text-white">{title}</div>
                  <p className="text-[13px] text-[#9a9a9a] leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Curated Start Here Featured Paths */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex items-center gap-3 flex-1 min-w-[200px]">
                <h3 className="text-[15px] font-semibold text-[#d4d4d4] shrink-0">
                  {UI_TEXT.startHereTitle}
                </h3>
                <div className="h-px flex-1 bg-[#161616]" />
              </div>
              <span className="text-[12.5px] text-[#8a8a8a]">
                {UI_TEXT.startHereSubtitle}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
              {featuredPaths.map((path) => (
                <button
                  key={path.moduleId}
                  type="button"
                  onClick={() => selectCourse(path.courseCode, path.moduleId)}
                  className="group text-left rounded-lg border border-[#1f1f1f] border-t-2 border-t-[#525252] bg-[#050505] hover:bg-[#0b0b0b] hover:border-[#404040] hover:border-t-white p-4 flex flex-col gap-2 cursor-pointer transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-num text-[11.5px] font-semibold text-[#a3a3a3]">
                      {path.courseCode}
                    </span>
                    <ArrowRight className="w-4 h-4 text-[#8a8a8a] group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                  </div>
                  <div className="text-[14.5px] font-semibold text-white">{path.title}</div>
                  <p className="text-[13px] text-[#9a9a9a] leading-relaxed">{path.desc}</p>
                </button>
              ))}
            </div>
          </section>

          {/* 7-Semester Curriculum Roadmap */}
          <section ref={roadmapRef} id="curriculum-roadmap" className="space-y-4 scroll-mt-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-[200px]">
                <h3 className="text-[18px] font-semibold text-white shrink-0">
                  {UI_TEXT.curriculumTitle}
                </h3>
                <span className="font-mono-num text-[12px] text-[#8a8a8a]">
                  {HUST_K71_COURSES.length} · {ALL_MODULES.length} {UI_TEXT.modulesWord}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedSem('all')}
                  className="h-7.5 px-3 rounded border text-[12.5px] font-medium cursor-pointer transition-colors"
                  style={{
                    backgroundColor: selectedSem === 'all' ? '#ffffff' : '#050505',
                    borderColor: selectedSem === 'all' ? '#ffffff' : '#1f1f1f',
                    color: selectedSem === 'all' ? '#000000' : '#a3a3a3',
                  }}
                >
                  {UI_TEXT.allSemesters}
                </button>
                {semesters.map(({ sem }) => {
                  const active = selectedSem === sem
                  return (
                    <button
                      key={`sem-filter-${sem}`}
                      type="button"
                      onClick={() => setSelectedSem(sem)}
                      className="h-7.5 px-2.5 rounded border font-mono-num text-[12px] cursor-pointer transition-colors"
                      style={{
                        backgroundColor: active ? '#ffffff' : '#050505',
                        borderColor: active ? '#ffffff' : '#1f1f1f',
                        color: active ? '#000000' : '#8a8a8a',
                      }}
                    >
                      {sem}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="space-y-6">
              {visibleSemesters.map(({ sem, courses }) => (
                <div key={sem} className="space-y-2.5">
                  <div className="flex items-center gap-2.5">
                    <h4 className="text-[12.5px] font-medium text-[#8a8a8a] shrink-0">
                      {UI_TEXT.semester} {sem}
                    </h4>
                    <div className="h-px flex-1 bg-[#161616]" />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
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

                      return (
                        <button
                          key={course.code}
                          type="button"
                          onClick={() => {
                            if (mods[0]) {
                              selectCourse(course.code, mods[0].id)
                            }
                          }}
                          className="text-left rounded-md border px-3.5 py-3 space-y-2 cursor-pointer transition-colors hover:border-[#555555] hover:bg-[#0a0a0a] flex flex-col"
                          style={{
                            backgroundColor: isActive ? '#0a0a0a' : '#030303',
                            borderColor: isActive ? '#404040' : '#1f1f1f',
                          }}
                        >
                          <div className="flex items-center justify-between gap-2 w-full">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-mono-num text-[11.5px] font-semibold text-[#b3b3b3]">
                                {course.code}
                              </span>
                              <span className="font-mono-num text-[11px] text-[#8a8a8a]">
                                {course.credits}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0 font-mono-num text-[11px] text-[#8a8a8a]">
                              {solvedCount > 0 && (
                                <span
                                  className="inline-flex items-center gap-1 text-[#d4d4d4]"
                                  title={UI_TEXT.solved}
                                >
                                  <span className="w-1.5 h-1.5 rounded-full bg-white" />
                                  {solvedCount}
                                </span>
                              )}
                              <span>{mods.length}</span>
                              {pdfs.length > 0 && (
                                <span className="inline-flex items-center gap-0.5 text-[#a3a3a3]">
                                  <FileText className="w-3 h-3" />
                                  {pdfs.length}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="text-[14.5px] font-semibold truncate text-white w-full">
                            {course.name}
                          </div>

                          <p className="text-[13px] text-[#9a9a9a] leading-snug line-clamp-2">
                            <MathText text={course.summary} />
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
          <footer className="pt-6 border-t border-[#1a1a1a] flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-[12.5px] text-[#8a8a8a]">
            <div className="flex items-center gap-3">
              <FamiLogo variant="lockup" className="w-12 h-auto shrink-0" />
              <div className="space-y-0.5">
                <div className="text-[#d4d4d4] font-medium">
                  {UI_TEXT.footerAttribution}
                </div>
                <div>{UI_TEXT.footerSubnote}</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setShortcutsModalOpen(true)}
                className="flex items-center gap-1.5 hover:text-white cursor-pointer transition-colors"
              >
                <span>{UI_TEXT.shortcutsLabel}:</span>
                <kbd className="font-mono-num text-[11px] px-1.5 py-0.5 rounded border border-[#222222] bg-[#080808] text-[#a3a3a3]">
                  ⌘K
                </kbd>
                <kbd className="font-mono-num text-[11px] px-1.5 py-0.5 rounded border border-[#222222] bg-[#080808] text-[#a3a3a3]">
                  ?
                </kbd>
              </button>
              <a
                href={GITHUB_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[#a3a3a3] hover:text-white transition-colors"
              >
                <span>{UI_TEXT.githubRepo}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </footer>
        </div>
      </div>
      </div>
    </div>
  )
}
