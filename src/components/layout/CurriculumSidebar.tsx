import React, { useMemo, useState } from 'react'
import { ChevronDown, ChevronRight, Home, PanelLeftClose } from 'lucide-react'
import { HUST_K71_COURSES } from '../../data/syllabus'
import { getMaterialsForCourse } from '../../data/materials'
import { ALL_MODULES, getModulesForCourse } from '../../modules/registry'
import { useAppStore } from '../../store/useAppStore'
import type { CourseCategory, ModuleKind } from '../../types/curriculum'

function badgeLabel(kind?: ModuleKind): string {
  if (kind === 'algebraic-lab') return 'LAB'
  if (kind === 'chapter') return 'SIM'
  return 'VIS'
}

const CATEGORIES: CourseCategory[] = [
  'Mathematics & Basic Sciences',
  'Core & Foundational',
  'Module 1: AI Engineering',
  'Module 2: Computational Data Science',
  'Module 3: Computational Science',
]

export const CurriculumSidebar: React.FC = () => {
  const {
    sidebarOpen,
    sidebarGrouping,
    viewMode,
    activeCourseCode,
    activeModuleId,
    completedStepIds,
    solvedProblemIds,
    toggleSidebar,
    setSidebarOpen,
    setSidebarGrouping,
    setViewMode,
    selectCourse,
  } = useAppStore()

  const [expandedCourses, setExpandedCourses] = useState<Record<string, boolean>>({
    [activeCourseCode]: true,
    MI1111E: true,
    MI1141E: true,
  })

  const groups = useMemo(() => {
    if (sidebarGrouping === 'category') {
      return CATEGORIES.map((cat) => ({
        key: cat,
        label: cat,
        courses: HUST_K71_COURSES.filter((c) => c.categories.includes(cat)),
      })).filter((g) => g.courses.length > 0)
    }
    return [1, 2, 3, 4, 5, 6, 7]
      .map((sem) => ({
        key: `sem-${sem}`,
        label: `Semester ${sem}`,
        courses: HUST_K71_COURSES.filter((c) => c.semesters.includes(sem)),
      }))
      .filter((g) => g.courses.length > 0)
  }, [sidebarGrouping])

  const totalSteps = useMemo(
    () => ALL_MODULES.reduce((acc, m) => acc + m.guidedSteps.length, 0),
    [],
  )
  const doneSteps = useMemo(
    () =>
      ALL_MODULES.reduce(
        (acc, m) => acc + m.guidedSteps.filter((s) => !!completedStepIds[s.id]).length,
        0,
      ),
    [completedStepIds],
  )
  const solvedCount = useMemo(
    () => Object.values(solvedProblemIds).filter(Boolean).length,
    [solvedProblemIds],
  )

  if (!sidebarOpen) return null

  const toggleCourseExpand = (code: string) => {
    setExpandedCourses((prev) => ({
      ...prev,
      [code]: !(prev[code] ?? code === activeCourseCode),
    }))
  }

  const handleSelectModule = (courseCode: string, modId: string) => {
    selectCourse(courseCode, modId)
    if (window.innerWidth < 1024) {
      setSidebarOpen(false)
    }
  }

  const sidebarContent = (
    <aside
      className="no-print w-[276px] shrink-0 border-r flex flex-col h-full overflow-hidden select-none transition-colors"
      style={{
        backgroundColor: 'var(--bg-panel)',
        borderColor: 'var(--border-grid)',
      }}
    >
      {/* Header */}
      <div
        className="h-12 px-3.5 border-b flex items-center justify-between shrink-0"
        style={{ borderColor: 'var(--border-grid)' }}
      >
        <div className="flex items-center gap-2">
          <span
            className="font-mono-num text-[11px] font-semibold tracking-[0.14em] uppercase"
            style={{ color: 'var(--fg-primary)' }}
          >
            HUST K71
          </span>
          <span
            className="font-mono-num text-[10px] px-1.5 py-0.5 rounded"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--fg-muted)',
            }}
          >
            {ALL_MODULES.length}
          </span>
        </div>
        <button
          type="button"
          onClick={toggleSidebar}
          title="Hide sidebar (⌘\)"
          aria-label="Hide sidebar"
          className="p-1 rounded hover:bg-[var(--bg-hover)] cursor-pointer transition-colors"
          style={{ color: 'var(--fg-muted)' }}
        >
          <PanelLeftClose className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Overview Shortcut & Grouping Toggle */}
      <div
        className="px-2.5 py-2 border-b space-y-2 shrink-0"
        style={{ borderColor: 'var(--border-grid)' }}
      >
        <button
          type="button"
          onClick={() => {
            setViewMode('overview')
            if (window.innerWidth < 1024) setSidebarOpen(false)
          }}
          className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[12px] font-medium cursor-pointer transition-colors"
          style={{
            backgroundColor:
              viewMode === 'overview' ? 'var(--hl-sky-soft)' : 'var(--bg-elevated)',
            color: viewMode === 'overview' ? 'var(--hl-sky)' : 'var(--fg-primary)',
          }}
        >
          <Home className="w-3.5 h-3.5" />
          <span>Course Overview &amp; Mastery</span>
        </button>

        <div
          className="grid grid-cols-2 p-0.5 rounded-lg border text-[10.5px] font-mono-num"
          style={{
            borderColor: 'var(--border-grid)',
            backgroundColor: 'var(--bg-canvas)',
          }}
        >
          <button
            type="button"
            onClick={() => setSidebarGrouping('semester')}
            className="py-1 rounded-md cursor-pointer transition-colors"
            style={{
              backgroundColor:
                sidebarGrouping === 'semester' ? 'var(--bg-elevated)' : 'transparent',
              color:
                sidebarGrouping === 'semester'
                  ? 'var(--fg-primary)'
                  : 'var(--fg-muted)',
            }}
          >
            Semester
          </button>
          <button
            type="button"
            onClick={() => setSidebarGrouping('category')}
            className="py-1 rounded-md cursor-pointer transition-colors"
            style={{
              backgroundColor:
                sidebarGrouping === 'category' ? 'var(--bg-elevated)' : 'transparent',
              color:
                sidebarGrouping === 'category'
                  ? 'var(--fg-primary)'
                  : 'var(--fg-muted)',
            }}
          >
            Track
          </button>
        </div>
      </div>

      {/* Tree */}
      <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-4">
        {groups.map((group) => (
          <div key={group.key} className="space-y-1">
            <div
              className="px-2 pb-1 font-mono-num text-[9.5px] uppercase tracking-[0.14em]"
              style={{ color: 'var(--fg-muted)' }}
            >
              {group.label}
            </div>
            {group.courses.map((course) => {
              const mods = getModulesForCourse(course.code)
              const pdfCount = getMaterialsForCourse(course.code).length
              const isActiveCourse = course.code === activeCourseCode
              const isExpanded = expandedCourses[course.code] ?? isActiveCourse
              const courseTotalSteps = mods.reduce(
                (acc, m) => acc + m.guidedSteps.length,
                0,
              )
              const courseDoneSteps = mods.reduce(
                (acc, m) =>
                  acc + m.guidedSteps.filter((s) => !!completedStepIds[s.id]).length,
                0,
              )

              return (
                <div key={`${group.key}-${course.code}`} className="space-y-0.5">
                  <button
                    type="button"
                    onClick={() => toggleCourseExpand(course.code)}
                    className="w-full flex items-center gap-1.5 px-2 py-1.5 rounded-md text-left cursor-pointer transition-colors hover:bg-[var(--bg-hover)]"
                    style={{
                      color: isActiveCourse
                        ? 'var(--fg-primary)'
                        : 'var(--fg-secondary)',
                    }}
                  >
                    {isExpanded ? (
                      <ChevronDown
                        className="w-3 h-3 shrink-0"
                        style={{ color: 'var(--fg-muted)' }}
                      />
                    ) : (
                      <ChevronRight
                        className="w-3 h-3 shrink-0"
                        style={{ color: 'var(--fg-muted)' }}
                      />
                    )}
                    <span
                      className="font-mono-num text-[10px] shrink-0"
                      style={{ color: 'var(--fg-muted)' }}
                    >
                      {course.code}
                    </span>
                    <span className="text-[12px] font-medium truncate flex-1">
                      {course.name}
                    </span>
                    {pdfCount > 0 && (
                      <span
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: 'var(--hl-emerald)' }}
                        title={`${pdfCount} downloadable PDFs`}
                      />
                    )}
                    <span
                      className="font-mono-num text-[9.5px] shrink-0"
                      style={{ color: 'var(--fg-muted)' }}
                    >
                      {courseDoneSteps}/{courseTotalSteps}
                    </span>
                  </button>

                  {isExpanded && (
                    <div
                      className="ml-3.5 pl-2.5 border-l space-y-0.5 py-0.5"
                      style={{ borderColor: 'var(--border-grid)' }}
                    >
                      {mods.map((mod) => {
                        const isActive =
                          viewMode === 'module' && mod.id === activeModuleId
                        const modDone = mod.guidedSteps.filter(
                          (s) => !!completedStepIds[s.id],
                        ).length
                        const allDone =
                          mod.guidedSteps.length > 0 &&
                          modDone === mod.guidedSteps.length

                        return (
                          <button
                            key={mod.id}
                            type="button"
                            onClick={() => handleSelectModule(course.code, mod.id)}
                            className="w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-md text-left cursor-pointer transition-colors hover:bg-[var(--bg-hover)]"
                            style={
                              isActive
                                ? {
                                    backgroundColor: 'var(--bg-elevated)',
                                    color: 'var(--fg-primary)',
                                    fontWeight: 500,
                                    boxShadow: 'inset 2px 0 0 var(--hl-sky)',
                                  }
                                : {
                                    color: 'var(--fg-secondary)',
                                  }
                            }
                          >
                            <span className="text-[11.5px] leading-snug truncate flex-1">
                              {mod.title}
                            </span>
                            <span className="flex items-center gap-1 shrink-0">
                              {allDone && (
                                <span
                                  className="w-1.5 h-1.5 rounded-full"
                                  style={{ backgroundColor: 'var(--hl-emerald)' }}
                                  title="Guided steps completed"
                                />
                              )}
                              <span
                                className="font-mono-num text-[8.5px] px-1 py-0.2 rounded border"
                                style={{
                                  borderColor: isActive
                                    ? 'var(--border-strong)'
                                    : 'var(--border-grid)',
                                  color: isActive
                                    ? 'var(--hl-sky)'
                                    : 'var(--fg-muted)',
                                }}
                              >
                                {badgeLabel(mod.kind)}
                              </span>
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        ))}
      </nav>

      {/* Progress Footer */}
      <div
        className="px-3.5 py-2.5 border-t shrink-0 space-y-1.5"
        style={{ borderColor: 'var(--border-grid)' }}
      >
        <div className="flex items-center justify-between font-mono-num text-[10px]">
          <span
            className="uppercase tracking-wider"
            style={{ color: 'var(--fg-muted)' }}
          >
            Mastery
          </span>
          <span style={{ color: 'var(--fg-secondary)' }}>
            {doneSteps}/{totalSteps} steps · {solvedCount} solved
          </span>
        </div>
        <div
          className="h-1.5 w-full rounded-full overflow-hidden"
          style={{ backgroundColor: 'var(--bg-elevated)' }}
        >
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              backgroundColor: 'var(--hl-sky)',
              width:
                totalSteps > 0
                  ? `${Math.round((doneSteps / totalSteps) * 100)}%`
                  : '0%',
            }}
          />
        </div>
      </div>
    </aside>
  )

  return (
    <>
      {/* Desktop docked */}
      <div className="hidden lg:flex h-full shrink-0">{sidebarContent}</div>
      {/* Mobile / Tablet slide-over */}
      <div className="lg:hidden fixed inset-0 z-40 flex no-print">
        <div
          className="absolute inset-0 backdrop-blur-[2px]"
          style={{ backgroundColor: 'var(--bg-overlay)' }}
          onClick={() => setSidebarOpen(false)}
        />
        <div className="relative z-10 h-full shadow-2xl">{sidebarContent}</div>
      </div>
    </>
  )
}
