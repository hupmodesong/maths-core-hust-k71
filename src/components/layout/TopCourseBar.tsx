import React, { useEffect, useMemo } from 'react'
import { ChevronLeft, ChevronRight, PanelLeftOpen, Search } from 'lucide-react'
import { HUST_K71_COURSES } from '../../data/syllabus'
import { ALL_MODULES, getModulesForCourse } from '../../modules/registry'
import { useAppStore } from '../../store/useAppStore'

export const TopCourseBar: React.FC = () => {
  const {
    sidebarOpen,
    viewMode,
    activeCourseCode,
    activeModuleId,
    toggleSidebar,
    setCommandPaletteOpen,
    selectCourse,
  } = useAppStore()

  const activeCourse = useMemo(
    () =>
      HUST_K71_COURSES.find((c) => c.code === activeCourseCode) ??
      HUST_K71_COURSES[0],
    [activeCourseCode],
  )

  const courseModules = useMemo(
    () => getModulesForCourse(activeCourseCode),
    [activeCourseCode],
  )

  const activeModule = useMemo(
    () =>
      courseModules.find((m) => m.id === activeModuleId) ??
      ALL_MODULES.find((m) => m.id === activeModuleId) ??
      ALL_MODULES[0],
    [courseModules, activeModuleId],
  )

  const globalIdx = useMemo(
    () => Math.max(0, ALL_MODULES.findIndex((m) => m.id === activeModule.id)),
    [activeModule],
  )

  const goPrev = () => {
    const prev = ALL_MODULES[(globalIdx - 1 + ALL_MODULES.length) % ALL_MODULES.length]
    selectCourse(prev.courseCode, prev.id)
  }

  const goNext = () => {
    const next = ALL_MODULES[(globalIdx + 1) % ALL_MODULES.length]
    selectCourse(next.courseCode, next.id)
  }

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === '\\') {
        e.preventDefault()
        toggleSidebar()
        return
      }
      if (!e.altKey) return
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        goPrev()
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        goNext()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  return (
    <header
      className="no-print h-11 px-3 sm:px-4 border-b flex items-center justify-between gap-3 shrink-0 z-30"
      style={{
        backgroundColor: '#000000',
        borderColor: '#1f1f1f',
      }}
    >
      {/* Left: Sidebar Toggle (when collapsed) + Clean Breadcrumb */}
      <div className="flex items-center gap-2 min-w-0">
        {!sidebarOpen && (
          <button
            type="button"
            onClick={toggleSidebar}
            title="Show sidebar (⌘\)"
            aria-label="Show sidebar"
            className="p-1.5 rounded hover:bg-[#141414] text-[#a3a3a3] hover:text-white cursor-pointer transition-colors"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        )}

        {viewMode === 'overview' ? (
          <span className="text-[13px] font-medium text-white truncate">
            All Courses
          </span>
        ) : (
          <div className="flex items-center gap-2 min-w-0 text-[12.5px]">
            <span className="text-[#737373] truncate hidden sm:inline">
              {activeCourse.name}
            </span>
            <span className="text-[#303030] hidden sm:inline">/</span>
            <span className="text-white font-medium truncate">
              {activeModule.title}
            </span>
          </div>
        )}
      </div>

      {/* Right: Minimal Prev/Next + Search */}
      <div className="flex items-center gap-1.5 shrink-0">
        <div
          className="flex items-center rounded-md border overflow-hidden"
          style={{ borderColor: '#1f1f1f', backgroundColor: '#000000' }}
        >
          <button
            type="button"
            onClick={goPrev}
            title="Previous lesson (Alt+←)"
            aria-label="Previous lesson"
            className="px-2 py-1 text-[#a3a3a3] hover:text-white hover:bg-[#141414] cursor-pointer transition-colors border-r"
            style={{ borderColor: '#1f1f1f' }}
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={goNext}
            title="Next lesson (Alt+→)"
            aria-label="Next lesson"
            className="px-2 py-1 text-[#a3a3a3] hover:text-white hover:bg-[#141414] cursor-pointer transition-colors"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          className="h-7 px-2.5 rounded-md border flex items-center gap-2 text-[11.5px] text-[#a3a3a3] hover:text-white hover:bg-[#141414] cursor-pointer transition-colors"
          style={{ borderColor: '#1f1f1f', backgroundColor: '#000000' }}
        >
          <Search className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Search</span>
          <kbd className="font-mono-num text-[9.5px] text-[#666666] hidden sm:inline">
            ⌘K
          </kbd>
        </button>
      </div>
    </header>
  )
}
