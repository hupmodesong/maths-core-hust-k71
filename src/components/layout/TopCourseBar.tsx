import React, { useEffect, useMemo } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  FileText,
  Home,
  Moon,
  PanelLeftOpen,
  Search,
  Sun,
} from 'lucide-react'
import { HUST_K71_COURSES } from '../../data/syllabus'
import { getMaterialsForCourse } from '../../data/materials'
import { ALL_MODULES, getModulesForCourse } from '../../modules/registry'
import { useAppStore } from '../../store/useAppStore'

export const TopCourseBar: React.FC = () => {
  const {
    theme,
    sidebarOpen,
    viewMode,
    activeCourseCode,
    activeModuleId,
    toggleTheme,
    toggleSidebar,
    setCommandPaletteOpen,
    setViewMode,
    setActiveWorkspaceTab,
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

  const courseMaterials = useMemo(
    () => getMaterialsForCourse(activeCourseCode),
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
      className="no-print h-12 px-3 sm:px-4 border-b flex items-center justify-between gap-2.5 shrink-0 z-30 transition-colors"
      style={{
        backgroundColor: 'var(--bg-panel)',
        borderColor: 'var(--border-grid)',
      }}
    >
      {/* Left: Sidebar Toggle + Home + Breadcrumb */}
      <div className="flex items-center gap-2 min-w-0">
        {!sidebarOpen && (
          <button
            type="button"
            onClick={toggleSidebar}
            title="Open curriculum sidebar (⌘\)"
            aria-label="Open curriculum sidebar"
            className="p-1.5 rounded-md hover:bg-[var(--bg-hover)] cursor-pointer transition-colors"
            style={{ color: 'var(--fg-secondary)' }}
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        )}

        <button
          type="button"
          onClick={() => setViewMode(viewMode === 'overview' ? 'module' : 'overview')}
          title="Course & Progress Overview"
          className="inline-flex items-center gap-1.5 h-7 px-2 rounded-md border text-[11.5px] font-medium cursor-pointer transition-colors hover:bg-[var(--bg-hover)] shrink-0"
          style={{
            borderColor:
              viewMode === 'overview' ? 'var(--hl-sky)' : 'var(--border-grid)',
            backgroundColor:
              viewMode === 'overview' ? 'var(--hl-sky-soft)' : 'var(--bg-elevated)',
            color: viewMode === 'overview' ? 'var(--hl-sky)' : 'var(--fg-primary)',
          }}
        >
          <Home className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Overview</span>
        </button>

        <span style={{ color: 'var(--border-strong)' }} className="hidden sm:inline">
          /
        </span>

        {viewMode === 'overview' ? (
          <span
            className="text-[12.5px] font-medium truncate"
            style={{ color: 'var(--fg-primary)' }}
          >
            HUST K71 Curriculum Dashboard
          </span>
        ) : (
          <div className="flex items-center gap-1.5 min-w-0 text-[12.5px]">
            <span
              className="font-mono-num text-[11px] shrink-0 hidden sm:inline"
              style={{ color: 'var(--fg-muted)' }}
            >
              {activeCourse.code}
            </span>
            <span
              className="font-medium truncate hidden lg:inline"
              style={{ color: 'var(--fg-secondary)' }}
            >
              {activeCourse.name}
            </span>
            <span style={{ color: 'var(--border-strong)' }} className="hidden lg:inline">
              /
            </span>
            <span
              className="font-medium truncate"
              style={{ color: 'var(--fg-primary)' }}
            >
              {activeModule.title}
            </span>
          </div>
        )}
      </div>

      {/* Right: PDF Badge + Prev/Next + Theme + Search */}
      <div className="flex items-center gap-1.5 shrink-0">
        {viewMode === 'module' && courseMaterials.length > 0 && (
          <button
            type="button"
            onClick={() => setActiveWorkspaceTab('materials')}
            title={`Open ${courseMaterials.length} PDF(s) for ${activeCourse.code}`}
            className="h-7 px-2 rounded-md border hidden md:inline-flex items-center gap-1.5 text-[11px] font-mono-num cursor-pointer transition-colors hover:bg-[var(--bg-hover)]"
            style={{
              borderColor: 'var(--border-grid)',
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--hl-emerald)',
            }}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{courseMaterials.length} PDF</span>
          </button>
        )}

        <div
          className="flex items-center rounded-md border overflow-hidden"
          style={{
            borderColor: 'var(--border-grid)',
            backgroundColor: 'var(--bg-elevated)',
          }}
        >
          <button
            type="button"
            onClick={goPrev}
            title="Previous module (Alt+←)"
            aria-label="Previous module"
            className="px-2 py-1 hover:bg-[var(--bg-hover)] cursor-pointer transition-colors border-r"
            style={{
              color: 'var(--fg-secondary)',
              borderColor: 'var(--border-grid)',
            }}
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <span
            className="px-2 font-mono-num text-[10px] hidden sm:inline"
            style={{ color: 'var(--fg-muted)' }}
          >
            {globalIdx + 1}/{ALL_MODULES.length}
          </span>
          <button
            type="button"
            onClick={goNext}
            title="Next module (Alt+→)"
            aria-label="Next module"
            className="px-2 py-1 hover:bg-[var(--bg-hover)] cursor-pointer transition-colors border-l"
            style={{
              color: 'var(--fg-secondary)',
              borderColor: 'var(--border-grid)',
            }}
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Switch to Light / Textbook mode' : 'Switch to Dark Studio mode'}
          aria-label="Toggle color theme"
          className="h-7 w-7 rounded-md border flex items-center justify-center cursor-pointer transition-colors hover:bg-[var(--bg-hover)]"
          style={{
            borderColor: 'var(--border-grid)',
            backgroundColor: 'var(--bg-elevated)',
            color: theme === 'dark' ? 'var(--hl-amber)' : 'var(--hl-sky)',
          }}
        >
          {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
        </button>

        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          className="h-7 px-2.5 rounded-md border flex items-center gap-2 text-[11.5px] cursor-pointer transition-colors hover:bg-[var(--bg-hover)]"
          style={{
            borderColor: 'var(--border-grid)',
            backgroundColor: 'var(--bg-elevated)',
            color: 'var(--fg-secondary)',
          }}
        >
          <Search className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Search</span>
          <kbd
            className="font-mono-num text-[9.5px] hidden sm:inline"
            style={{ color: 'var(--fg-muted)' }}
          >
            ⌘K
          </kbd>
        </button>
      </div>
    </header>
  )
}
