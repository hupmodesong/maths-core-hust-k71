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
import { UI_TEXT, pickText } from '../../data/i18n'
import { ALL_MODULES, getModulesForCourse } from '../../modules/registry'
import { useAppStore } from '../../store/useAppStore'
import { FamiLogo } from '../common/FamiLogo'
import { MathText } from '../common/MathText'

export const CurriculumSidebar: React.FC = () => {
  const {
    language,
    sidebarOpen,
    viewMode,
    activeCourseCode,
    activeModuleId,
    completedChallengeIds,
    solvedProblemIds,
    masteredFormulaIds,
    mistakeProblemIds,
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

  const sidebarContent = (
    <aside
      className="no-print w-[228px] shrink-0 border-r flex flex-col h-full overflow-hidden select-none"
      style={{
        backgroundColor: '#000000',
        borderColor: '#1a1a1a',
      }}
    >
      {/* Header */}
      <div
        className="h-10 px-2.5 border-b flex items-center justify-between shrink-0"
        style={{ borderColor: '#1a1a1a' }}
      >
        <button
          type="button"
          onClick={() => {
            setViewMode('overview')
            if (window.innerWidth < 1024) setSidebarOpen(false)
          }}
          className="inline-flex items-center gap-2 text-[12px] font-semibold text-white tracking-tight hover:text-[#58C4DD] transition-colors cursor-pointer min-w-0"
        >
          <FamiLogo variant="mark" className="w-6 h-6 shrink-0" />
          <span className="truncate">{pickText(UI_TEXT.appName, language)}</span>
        </button>
        <button
          type="button"
          onClick={toggleSidebar}
          title="Hide sidebar (⌘\)"
          aria-label="Hide sidebar"
          className="h-6 w-6 rounded flex items-center justify-center hover:bg-[#141414] text-[#808080] hover:text-white cursor-pointer transition-colors"
        >
          <PanelLeftClose className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Workspace Navigation + Inline Filter */}
      <div className="px-2 py-1.5 border-b space-y-1.5 shrink-0" style={{ borderColor: '#1a1a1a' }}>
        <div className="grid grid-cols-2 gap-1">
          {(
            [
              ['overview', Home, pickText(UI_TEXT.studioHome, language), '#ffffff'],
              ['graph', GitFork, pickText(UI_TEXT.knowledgeGraph, language), '#58C4DD'],
              ['exam', ClipboardCheck, pickText(UI_TEXT.examSimulator, language), '#83C167'],
              ['sandbox', Compass, pickText(UI_TEXT.mathSandbox, language), '#9A72AC'],
            ] as const
          ).map(([mode, Icon, label, accent]) => {
            const active = viewMode === mode
            const mistakeBadge =
              mode === 'exam'
                ? Object.values(mistakeProblemIds).filter(Boolean).length
                : 0
            return (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  setViewMode(mode)
                  if (window.innerWidth < 1024) setSidebarOpen(false)
                }}
                className="flex items-center gap-1 px-1.5 py-1 rounded text-[10.5px] font-medium cursor-pointer transition-colors hover:bg-[#111111] border min-w-0"
                style={{
                  backgroundColor: active ? '#141414' : '#050505',
                  borderColor: active ? `${accent}55` : '#1a1a1a',
                  color: active ? '#ffffff' : '#a3a3a3',
                }}
              >
                <Icon className="w-3 h-3 shrink-0" style={{ color: active ? accent : '#808080' }} />
                <span className="truncate flex-1 text-left">{label}</span>
                {mistakeBadge > 0 && (
                  <span className="font-mono-num text-[9px] text-[#FC6255] shrink-0">
                    {mistakeBadge}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        <div
          className="flex items-center gap-1.5 px-2 h-7 rounded border"
          style={{ borderColor: '#1f1f1f', backgroundColor: '#080808' }}
        >
          <Search className="w-3 h-3 shrink-0 text-[#808080]" />
          <input
            type="text"
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            placeholder={pickText(UI_TEXT.filterTopics, language).replace('{n}', String(ALL_MODULES.length))}
            className="w-full bg-transparent outline-none text-[11.5px] text-white placeholder:text-[#737373]"
          />
          {filterQuery && (
            <button
              type="button"
              onClick={() => setFilterQuery('')}
              aria-label="Clear filter"
              className="text-[#808080] hover:text-white cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Compact Curriculum Tree */}
      <nav className="flex-1 overflow-y-auto px-1.5 py-2 space-y-3">
        {semesters.length === 0 ? (
          <div className="px-2 py-5 text-center text-[11.5px] text-[#808080]">
            {pickText(UI_TEXT.noMatch, language)} &ldquo;{filterQuery}&rdquo;.
          </div>
        ) : (
          semesters.map(({ sem, courses }) => (
            <div key={sem} className="space-y-0.5">
              <div className="px-1.5 pb-0.5 text-[10.5px] font-medium text-[#737373]">
                {pickText(UI_TEXT.semester, language)} {sem}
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
                      className="w-full flex items-center gap-1 px-1.5 py-1 rounded text-left cursor-pointer transition-colors hover:bg-[#111111]"
                      style={{ color: isActiveCourse ? '#ffffff' : '#a3a3a3' }}
                    >
                      {isExpanded ? (
                        <ChevronDown className="w-3 h-3 shrink-0 text-[#808080]" />
                      ) : (
                        <ChevronRight className="w-3 h-3 shrink-0 text-[#808080]" />
                      )}
                      <span className="text-[12px] font-medium truncate flex-1">
                        {course.name}
                      </span>
                      <span className="font-mono-num text-[9.5px] text-[#737373] shrink-0">
                        {mods.length}
                      </span>
                    </button>

                    {isExpanded && (
                      <div
                        className="ml-2.5 pl-1.5 border-l space-y-0.5 py-0.5"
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
                                  className={`px-1.5 pb-0.5 text-[10px] font-medium text-[#808080] ${
                                    idx > 0 ? 'pt-1.5 border-t mt-1' : 'pt-0.5'
                                  }`}
                                  style={{ borderColor: '#1a1a1a' }}
                                >
                                  {mod.section}
                                </div>
                              )}
                              <button
                                type="button"
                                onClick={() => handleSelectModule(course.code, mod.id)}
                                className="relative w-full flex items-center gap-1.5 px-1.5 py-1 rounded text-left cursor-pointer transition-colors hover:bg-[#111111]"
                                style={
                                  isActive
                                    ? {
                                        backgroundColor: '#16181c',
                                        color: '#ffffff',
                                        fontWeight: 500,
                                      }
                                    : {
                                        color: '#9a9a9a',
                                      }
                                }
                              >
                                {isActive && (
                                  <span className="absolute left-0 top-1 bottom-1 w-[2px] rounded-full bg-[#58C4DD]" />
                                )}
                                <span className="font-mono-num text-[9.5px] text-[#737373] w-4 shrink-0 text-right">
                                  {idx + 1}.
                                </span>
                                <span className="text-[11.5px] leading-tight truncate flex-1">
                                  <MathText text={mod.title} />
                                </span>
                                {hasProgress && (
                                  <span
                                    className="w-1.5 h-1.5 rounded-full shrink-0"
                                    style={{ backgroundColor: '#83c167' }}
                                    title={pickText(UI_TEXT.solved, language)}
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
  )

  return (
    <>
      <div className="hidden lg:flex h-full shrink-0">{sidebarContent}</div>
      <div className="lg:hidden fixed inset-0 z-40 flex no-print">
        <div
          className="absolute inset-0 backdrop-blur-[2px]"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.82)' }}
          onClick={() => setSidebarOpen(false)}
        />
        <div className="relative z-10 h-full shadow-2xl">{sidebarContent}</div>
      </div>
    </>
  )
}
