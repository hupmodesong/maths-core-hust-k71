import React, { useEffect, useMemo, useState } from 'react'
import {
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Compass,
  GitFork,
  Home,
  PanelLeftClose,
  Search,
  X,
} from 'lucide-react'
import { HUST_K71_COURSES } from '../../data/syllabus'
import { getInteractivePack } from '../../data/interactive'
import { getProblemsForModule } from '../../data/practiceProblems'
import { UI_TEXT } from '../../data/i18n'
import { ALL_MODULES, getModulesForCourse } from '../../modules/registry'
import { useAppStore } from '../../store/useAppStore'
import { FamiLogo } from '../common/FamiLogo'
import { MathText } from '../common/MathText'

export const CurriculumSidebar: React.FC = () => {
  const {
    sidebarOpen,
    viewMode,
    activeCourseCode,
    activeModuleId,
    completedChallengeIds,
    solvedProblemIds,
    masteredFormulaIds,
    toggleSidebar,
    setSidebarOpen,
    setViewMode,
    selectCourse,
  } = useAppStore()

  const [filterQuery, setFilterQuery] = useState('')
  const [expandedCourses, setExpandedCourses] = useState<Record<string, boolean>>({
    [activeCourseCode]: true,
  })

  useEffect(() => {
    setExpandedCourses((prev) =>
      prev[activeCourseCode] ? prev : { ...prev, [activeCourseCode]: true },
    )
  }, [activeCourseCode])

  useEffect(() => {
    if (!sidebarOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && window.innerWidth < 1024) {
        setSidebarOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [sidebarOpen, setSidebarOpen])

  const semesters = useMemo(() => {
    const tokens = filterQuery.trim().replace(/-/g, ' ').toLowerCase().split(/\s+/).filter(Boolean)
    return [1, 2, 3, 4, 5, 6, 7]
      .map((sem) => ({
        sem,
        courses: HUST_K71_COURSES.filter((c) => c.semesters.includes(sem))
          .map((course) => {
            const allMods = getModulesForCourse(course.code)
            if (tokens.length === 0) return { course, mods: allMods }
            const courseHaystack = `${course.name} ${course.code}`.replace(/-/g, ' ').toLowerCase()
            const courseMatch = tokens.every((t) => courseHaystack.includes(t))
            const matchedMods = courseMatch
              ? allMods
              : allMods.filter((m) => {
                  const hay = [
                    course.name,
                    course.code,
                    m.title,
                    m.beginnerSummary,
                    ...m.glossary.map((g) => g.term),
                    ...m.theoryLatex,
                  ]
                    .join(' ')
                    .replace(/-/g, ' ')
                    .toLowerCase()
                  return tokens.every((t) => hay.includes(t))
                })
            return { course, mods: matchedMods }
          })
          .filter((entry) => entry.mods.length > 0),
      }))
      .filter((g) => g.courses.length > 0)
  }, [filterQuery])

  if (!sidebarOpen) return null

  const toggleCourseExpand = (code: string) => {
    setExpandedCourses((prev) => ({
      ...prev,
      [code]: !(prev[code] ?? code === activeCourseCode),
    }))
  }

  const handleSelectModule = (courseCode: string, modId: string) => {
    selectCourse(courseCode, modId)
    if (window.innerWidth < 1024) setSidebarOpen(false)
  }

  const isFiltering = filterQuery.trim().length > 0

  return (
    <>
      {/* Mobile backdrop */}
      <div
        className="lg:hidden fixed inset-0 z-30 backdrop-blur-[2px] no-print"
        style={{ backgroundColor: 'rgba(0, 0, 0, 0.82)' }}
        onClick={() => setSidebarOpen(false)}
        aria-hidden="true"
      />

      {/* Single DOM instance: fixed drawer on mobile, static rail on desktop */}
      <aside
        role="navigation"
        aria-label="Curriculum sidebar"
        className="no-print fixed inset-y-0 left-0 z-40 lg:static lg:z-auto w-[260px] shrink-0 border-r flex flex-col h-full overflow-hidden select-none shadow-2xl lg:shadow-none"
        style={{
          backgroundColor: '#000000',
          borderColor: '#1a1a1a',
        }}
      >
        {/* Header */}
        <div
          className="h-12 px-3 border-b flex items-center justify-between shrink-0"
          style={{ borderColor: '#1a1a1a' }}
        >
          <button
            type="button"
            onClick={() => {
              setViewMode('overview')
              if (window.innerWidth < 1024) setSidebarOpen(false)
            }}
            className="inline-flex items-center gap-2 text-[14px] font-semibold text-white tracking-tight hover:text-[#a3a3a3] transition-colors cursor-pointer min-w-0"
          >
            <FamiLogo variant="mark" className="w-6.5 h-6.5 shrink-0" />
            <span className="truncate">{UI_TEXT.appName}</span>
          </button>
          <button
            type="button"
            onClick={toggleSidebar}
            title="Hide sidebar (⌘\)"
            aria-label="Hide sidebar"
            className="h-7.5 w-7.5 rounded flex items-center justify-center hover:bg-[#141414] text-[#8a8a8a] hover:text-white cursor-pointer transition-colors"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        </div>

        {/* Workspace Navigation + Inline Filter */}
        <div className="px-2.5 py-2 border-b space-y-2 shrink-0" style={{ borderColor: '#1a1a1a' }}>
          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                ['overview', Home, UI_TEXT.studioHome],
                ['graph', GitFork, UI_TEXT.knowledgeGraph],
                ['exam', ClipboardCheck, UI_TEXT.examSimulator],
                ['sandbox', Compass, UI_TEXT.mathSandbox],
              ] as const
            ).map(([mode, Icon, label]) => {
              const active = viewMode === mode
              const isExam = mode === 'exam'
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setViewMode(mode)
                    if (window.innerWidth < 1024) setSidebarOpen(false)
                  }}
                  className="flex flex-col items-start gap-0.5 px-2 py-1.5 rounded text-[12.5px] font-medium cursor-pointer transition-colors hover:bg-[#141414] border min-w-0"
                  style={{
                    backgroundColor: active ? '#ffffff' : '#050505',
                    borderColor: active ? '#ffffff' : '#1f1f1f',
                    color: active ? '#000000' : '#a3a3a3',
                  }}
                >
                  <span className="flex items-center gap-1.5 w-full min-w-0">
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate flex-1 text-left">{label}</span>
                  </span>
                  {isExam && (
                    <span
                      className="font-mono-num text-[10px] leading-none pl-5"
                      style={{ color: active ? '#404040' : '#8a8a8a' }}
                    >
                      Unfinished
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          <div
            className="flex items-center gap-2 px-2.5 h-8 rounded border"
            style={{ borderColor: '#1f1f1f', backgroundColor: '#080808' }}
          >
            <Search className="w-3.5 h-3.5 shrink-0 text-[#8a8a8a]" />
            <input
              type="text"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder={UI_TEXT.filterTopics.replace('{n}', String(ALL_MODULES.length))}
              className="w-full bg-transparent outline-none text-[13px] text-white placeholder:text-[#737373]"
            />
            {filterQuery && (
              <button
                type="button"
                onClick={() => setFilterQuery('')}
                aria-label="Clear filter"
                className="text-[#8a8a8a] hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Compact Curriculum Tree */}
        <nav className="flex-1 overflow-y-auto px-2 py-2.5 space-y-3.5">
          {semesters.length === 0 ? (
            <div className="px-2 py-5 text-center text-[13px] text-[#8a8a8a]">
              {UI_TEXT.noMatch} &ldquo;{filterQuery}&rdquo;.
            </div>
          ) : (
            semesters.map(({ sem, courses }) => (
              <div key={sem} className="space-y-0.5">
                <div className="px-1.5 pb-1 text-[11.5px] font-medium text-[#8a8a8a]">
                  {UI_TEXT.semester} {sem}
                </div>

                {courses.map(({ course, mods }) => {
                  const isActiveCourse = course.code === activeCourseCode
                  const isExpanded =
                    isFiltering || (expandedCourses[course.code] ?? isActiveCourse)

                  return (
                    <div key={`${sem}-${course.code}`} className="space-y-0.5">
                      <button
                        type="button"
                        onClick={() => toggleCourseExpand(course.code)}
                        className="w-full flex items-center gap-1.5 px-1.5 py-1.5 rounded text-left cursor-pointer transition-colors hover:bg-[#111111]"
                        style={{ color: isActiveCourse ? '#ffffff' : '#b3b3b3' }}
                      >
                        {isExpanded ? (
                          <ChevronDown className="w-3.5 h-3.5 shrink-0 text-[#8a8a8a]" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 shrink-0 text-[#8a8a8a]" />
                        )}
                        <span className="text-[13.5px] font-medium truncate flex-1">
                          {course.name}
                        </span>
                        <span className="font-mono-num text-[11px] text-[#8a8a8a] shrink-0">
                          {mods.length}
                        </span>
                      </button>

                      {isExpanded && (
                        <div
                          className="ml-3 pl-2 border-l space-y-0.5 py-0.5"
                          style={{ borderColor: '#1f1f1f' }}
                        >
                          {mods.map((mod, idx) => {
                            const isActive =
                              viewMode === 'module' && mod.id === activeModuleId
                            const prevSection = idx > 0 ? mods[idx - 1].section : undefined
                            const showSectionHeader =
                              Boolean(mod.section) && mod.section !== prevSection
                            const pack = getInteractivePack(mod.id)
                            const hasSolvedChallenge =
                              pack?.challenges?.some((c) => completedChallengeIds[c.id]) ?? false
                            const hasSolvedProblem = getProblemsForModule(mod.id).some(
                              (p) => solvedProblemIds[p.id],
                            )
                            const isMastered = Boolean(masteredFormulaIds[mod.id])
                            const hasProgress = hasSolvedChallenge || hasSolvedProblem || isMastered

                            return (
                              <React.Fragment key={mod.id}>
                                {showSectionHeader && (
                                  <div
                                    className={`px-1.5 pb-0.5 text-[11px] font-medium text-[#8a8a8a] ${
                                      idx > 0 ? 'pt-2 border-t mt-1.5' : 'pt-0.5'
                                    }`}
                                    style={{ borderColor: '#1a1a1a' }}
                                  >
                                    {mod.section}
                                  </div>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleSelectModule(course.code, mod.id)}
                                  className="relative w-full flex items-center gap-1.5 px-1.5 py-1.5 rounded text-left cursor-pointer transition-colors hover:bg-[#111111]"
                                  style={
                                    isActive
                                      ? {
                                          backgroundColor: '#141414',
                                          color: '#ffffff',
                                          fontWeight: 500,
                                        }
                                      : {
                                          color: '#a3a3a3',
                                        }
                                  }
                                >
                                  {isActive && (
                                    <span className="absolute left-0 top-1 bottom-1 w-[2px] rounded-full bg-white" />
                                  )}
                                  <span className="font-mono-num text-[11px] text-[#8a8a8a] w-4.5 shrink-0 text-right">
                                    {idx + 1}.
                                  </span>
                                  <span className="text-[13px] leading-snug truncate flex-1">
                                    <MathText text={mod.title} />
                                  </span>
                                  {hasProgress && (
                                    <span
                                      className="w-1.5 h-1.5 rounded-full shrink-0 bg-[#a3a3a3]"
                                      title={UI_TEXT.solved}
                                    />
                                  )}
                                </button>
                              </React.Fragment>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            ))
          )}
        </nav>
      </aside>
    </>
  )
}
