import React, { useMemo, useState } from 'react'
import { ChevronDown, ChevronRight, Home, PanelLeftClose, Search, X } from 'lucide-react'
import { HUST_K71_COURSES } from '../../data/syllabus'
import { ALL_MODULES, getModulesForCourse } from '../../modules/registry'
import { useAppStore } from '../../store/useAppStore'

export const CurriculumSidebar: React.FC = () => {
  const {
    sidebarOpen,
    viewMode,
    activeCourseCode,
    activeModuleId,
    completedStepIds,
    toggleSidebar,
    setSidebarOpen,
    setViewMode,
    selectCourse,
  } = useAppStore()

  const [filterQuery, setFilterQuery] = useState('')
  const [expandedCourses, setExpandedCourses] = useState<Record<string, boolean>>({
    [activeCourseCode]: true,
    MI1111E: true,
    MI1141E: true,
    MI1121E: true,
    MI1131E: true,
  })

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

  const progressPct = useMemo(() => {
    const total = ALL_MODULES.reduce((acc, m) => acc + m.guidedSteps.length, 0)
    if (total === 0) return 0
    const done = ALL_MODULES.reduce(
      (acc, m) => acc + m.guidedSteps.filter((s) => !!completedStepIds[s.id]).length,
      0,
    )
    return Math.round((done / total) * 100)
  }, [completedStepIds])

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
      className="no-print w-[268px] shrink-0 border-r flex flex-col h-full overflow-hidden select-none"
      style={{
        backgroundColor: '#000000',
        borderColor: '#1f1f1f',
      }}
    >
      {/* Header */}
      <div
        className="h-11 px-3.5 border-b flex items-center justify-between shrink-0"
        style={{ borderColor: '#1f1f1f' }}
      >
        <span className="font-mono-num text-[11px] font-semibold tracking-[0.16em] uppercase text-white">
          HUST K71
        </span>
        <button
          type="button"
          onClick={toggleSidebar}
          title="Hide sidebar (⌘\)"
          aria-label="Hide sidebar"
          className="p-1 rounded hover:bg-[#141414] text-[#737373] hover:text-white cursor-pointer transition-colors"
        >
          <PanelLeftClose className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* All Courses + Inline Filter */}
      <div className="px-2.5 pt-2.5 pb-2 border-b space-y-2 shrink-0" style={{ borderColor: '#1f1f1f' }}>
        <button
          type="button"
          onClick={() => {
            setViewMode('overview')
            if (window.innerWidth < 1024) setSidebarOpen(false)
          }}
          className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-[12px] font-medium cursor-pointer transition-colors"
          style={{
            backgroundColor: viewMode === 'overview' ? '#141414' : 'transparent',
            color: viewMode === 'overview' ? '#ffffff' : '#a3a3a3',
          }}
        >
          <Home className="w-3.5 h-3.5 shrink-0" />
          <span>All Courses</span>
        </button>

        <div
          className="flex items-center gap-2 px-2.5 h-8 rounded-md border"
          style={{ borderColor: '#1f1f1f', backgroundColor: '#090909' }}
        >
          <Search className="w-3.5 h-3.5 shrink-0 text-[#555555]" />
          <input
            type="text"
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            placeholder={`Filter ${ALL_MODULES.length} topics...`}
            className="w-full bg-transparent outline-none text-[12px] text-white placeholder:text-[#555555]"
          />
          {filterQuery && (
            <button
              type="button"
              onClick={() => setFilterQuery('')}
              aria-label="Clear filter"
              className="text-[#666666] hover:text-white cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Clean Numbered Curriculum Tree */}
      <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-5">
        {semesters.length === 0 ? (
          <div className="px-3 py-6 text-center text-[12px] text-[#666666]">
            No topics match &ldquo;{filterQuery}&rdquo;.
          </div>
        ) : (
          semesters.map(({ sem, courses }) => (
            <div key={sem} className="space-y-1">
              <div className="px-2 pb-1 font-mono-num text-[9.5px] uppercase tracking-[0.16em] text-[#555555]">
                Semester {sem}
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
                      className="w-full flex items-center gap-1.5 px-2 py-1.5 rounded-md text-left cursor-pointer transition-colors hover:bg-[#111111]"
                      style={{ color: isActiveCourse ? '#ffffff' : '#a3a3a3' }}
                    >
                      {isExpanded ? (
                        <ChevronDown className="w-3 h-3 shrink-0 text-[#555555]" />
                      ) : (
                        <ChevronRight className="w-3 h-3 shrink-0 text-[#555555]" />
                      )}
                      <span className="text-[12.5px] font-medium truncate flex-1">
                        {course.name}
                      </span>
                      <span className="font-mono-num text-[9.5px] text-[#4d4d4d] shrink-0">
                        {course.code}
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
                          const allDone =
                            mod.guidedSteps.length > 0 &&
                            mod.guidedSteps.every((s) => !!completedStepIds[s.id])

                          return (
                            <button
                              key={mod.id}
                              type="button"
                              onClick={() => handleSelectModule(course.code, mod.id)}
                              className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-left cursor-pointer transition-colors hover:bg-[#111111]"
                              style={
                                isActive
                                  ? {
                                      backgroundColor: '#141414',
                                      color: '#ffffff',
                                      fontWeight: 500,
                                      boxShadow: 'inset 2px 0 0 #ffffff',
                                    }
                                  : {
                                      color: '#888888',
                                    }
                              }
                            >
                              <span className="font-mono-num text-[10px] text-[#555555] w-4 shrink-0 text-right">
                                {idx + 1}.
                              </span>
                              <span className="text-[12px] leading-snug truncate flex-1">
                                {mod.title}
                              </span>
                              {allDone && (
                                <span
                                  className="w-1.5 h-1.5 rounded-full shrink-0"
                                  style={{ backgroundColor: '#83c167' }}
                                  title="Completed"
                                />
                              )}
                            </button>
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

      {/* Minimal Monochrome Progress Footer */}
      <div
        className="px-3.5 py-2.5 border-t shrink-0 space-y-1.5"
        style={{ borderColor: '#1f1f1f' }}
      >
        <div className="flex items-center justify-between font-mono-num text-[10px] text-[#666666]">
          <span>Progress</span>
          <span>{progressPct}% complete</span>
        </div>
        <div className="h-[2px] w-full rounded-full overflow-hidden bg-[#1a1a1a]">
          <div
            className="h-full bg-white transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>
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
