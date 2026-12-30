import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Home,
  Keyboard,
  Link2,
  MoreHorizontal,
  PanelLeftOpen,
  Printer,
  Search,
  SlidersHorizontal,
} from 'lucide-react'
import { HUST_K71_COURSES } from '../../data/syllabus'
import { ALL_PRACTICE_PROBLEMS, getProblemsForModule } from '../../data/practiceProblems'
import { UI_TEXT } from '../../data/i18n'
import { ALL_MODULES, getModulesForCourse } from '../../modules/registry'
import { useAppStore } from '../../store/useAppStore'
import { FamiLogo } from '../common/FamiLogo'
import { MathText } from '../common/MathText'

export const TopCourseBar: React.FC = () => {
  const {
    sidebarOpen,
    viewMode,
    activeCourseCode,
    activeModuleId,
    activeWorkspaceTab,
    controlsDrawerOpen,
    practiceDrawerOpen,
    solvedProblemIds,
    bookmarks,
    toggleSidebar,
    toggleControlsDrawer,
    togglePracticeDrawer,
    setMobileControlsOpen,
    setCommandPaletteOpen,
    setShortcutsModalOpen,
    setViewMode,
    setActiveWorkspaceTab,
    selectCourse,
    goBack,
    addBookmark,
    removeBookmark,
  } = useAppStore()
  const [copiedLink, setCopiedLink] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const moreRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!moreOpen) return
    const onPointerDown = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMoreOpen(false)
    }
    window.addEventListener('mousedown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('mousedown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [moreOpen])

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopiedLink(true)
      window.setTimeout(() => setCopiedLink(false), 1800)
    } catch {
      // Ignore clipboard permission errors
    }
  }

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

  const existingBookmark = bookmarks.find((b) => b.moduleId === activeModule.id)

  const practiceStats = useMemo(() => {
    const direct = getProblemsForModule(activeModule.id)
    const pool =
      direct.length > 0
        ? direct
        : ALL_PRACTICE_PROBLEMS.filter((p) =>
            courseModules.some((m) => m.id === p.moduleId),
          )
    const solved = pool.filter((p) => solvedProblemIds[p.id]).length
    return { solved, total: pool.length }
  }, [activeModule.id, courseModules, solvedProblemIds])

  const prevModule = globalIdx > 0 ? ALL_MODULES[globalIdx - 1] : null
  const nextModule =
    globalIdx < ALL_MODULES.length - 1 ? ALL_MODULES[globalIdx + 1] : null

  const goPrev = useCallback(() => {
    if (!prevModule) return
    selectCourse(prevModule.courseCode, prevModule.id, 'backward')
  }, [prevModule, selectCourse])

  const goNext = useCallback(() => {
    if (!nextModule) return
    selectCourse(nextModule.courseCode, nextModule.id, 'forward')
  }, [nextModule, selectCourse])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === '\\') {
        e.preventDefault()
        toggleSidebar()
        return
      }
      if (viewMode !== 'module' || !e.altKey) return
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
  }, [viewMode, toggleSidebar, goPrev, goNext])

  return (
    <header
      className="no-print h-12 px-2.5 sm:px-4 border-b flex items-center justify-between gap-2 shrink-0 z-30"
      style={{
        backgroundColor: '#000000',
        borderColor: '#1a1a1a',
      }}
    >
      {/* Left: Sidebar Toggle + Icon-only Back/Home + Concise Single-Line Breadcrumb */}
      <div className="flex items-center gap-1 sm:gap-2 min-w-0">
        {!sidebarOpen && (
          <>
            <button
              type="button"
              onClick={toggleSidebar}
              title="Show sidebar (⌘\)"
              aria-label="Show sidebar"
              className="h-8 w-8 rounded flex items-center justify-center hover:bg-[#141414] text-[#a3a3a3] hover:text-white cursor-pointer transition-colors shrink-0"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('overview')}
              title={UI_TEXT.studioHome}
              aria-label="FaMI Math Studio Home"
              className="hidden sm:flex h-8 w-8 rounded items-center justify-center hover:bg-[#141414] cursor-pointer transition-colors shrink-0"
            >
              <FamiLogo variant="mark" className="w-5.5 h-5.5" />
            </button>
          </>
        )}

        {viewMode === 'overview' ? (
          <div className="flex items-center gap-2.5 min-w-0">
            <h1 className="text-[14.5px] font-semibold text-white truncate">
              {UI_TEXT.studioHome}
            </h1>
            <span className="font-mono-num text-[12px] text-[#8a8a8a] hidden sm:inline shrink-0">
              {HUST_K71_COURSES.length} · {ALL_MODULES.length} {UI_TEXT.modulesWord}
            </span>
          </div>
        ) : viewMode === 'graph' || viewMode === 'exam' || viewMode === 'sandbox' ? (
          <div className="flex items-center gap-1.5 min-w-0 text-[14px]">
            <button
              type="button"
              onClick={goBack}
              title="Go back"
              aria-label="Go back"
              className="h-8 w-8 rounded border border-[#242424] bg-[#080808] inline-flex items-center justify-center text-[#d4d4d4] hover:text-white hover:border-[#3a3a3a] hover:bg-[#141414] cursor-pointer transition-colors shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('overview')}
              title={UI_TEXT.studioHome}
              aria-label={UI_TEXT.studioHome}
              className="hidden sm:flex h-8 w-8 rounded items-center justify-center hover:bg-[#141414] text-[#8a8a8a] hover:text-white cursor-pointer transition-colors shrink-0"
            >
              <Home className="w-4 h-4" />
            </button>
            <h1 className="text-[14px] text-white font-semibold truncate">
              {viewMode === 'graph'
                ? UI_TEXT.knowledgeGraph
                : viewMode === 'exam'
                  ? 'Mock Exam Simulator'
                  : UI_TEXT.mathSandbox}
            </h1>
            {viewMode === 'exam' && (
              <span className="font-mono-num text-[11px] px-2 py-0.5 rounded border border-[#333333] bg-[#111111] text-[#d4d4d4] shrink-0">
                Unfinished
              </span>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-1.5 min-w-0 text-[14px]">
            <button
              type="button"
              onClick={goBack}
              title="Go back"
              aria-label="Go back"
              className="h-8 w-8 rounded border border-[#242424] bg-[#080808] inline-flex items-center justify-center text-[#d4d4d4] hover:text-white hover:border-[#3a3a3a] hover:bg-[#141414] cursor-pointer transition-colors shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('overview')}
              title={UI_TEXT.studioHome}
              aria-label={UI_TEXT.studioHome}
              className="hidden sm:flex h-8 w-8 rounded items-center justify-center hover:bg-[#141414] text-[#8a8a8a] hover:text-white cursor-pointer transition-colors shrink-0"
            >
              <Home className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('overview')}
              className="text-[13px] text-[#8a8a8a] hover:text-white truncate hidden md:inline cursor-pointer transition-colors shrink-0 max-w-[160px]"
              title={`${activeCourse.code} — ${activeCourse.name}`}
            >
              {activeCourse.code}
            </button>
            <span className="text-[#333333] hidden md:inline shrink-0">/</span>
            {activeModule.section && (
              <>
                <span className="text-[13px] text-[#8a8a8a] truncate hidden xl:inline shrink-0 max-w-[160px]">
                  {activeModule.section}
                </span>
                <span className="text-[#333333] hidden xl:inline shrink-0">/</span>
              </>
            )}
            <h1 className="text-[13.5px] sm:text-[14px] text-white font-semibold truncate">
              <MathText text={activeModule.title} />
            </h1>
          </div>
        )}
      </div>

      {/* Right: Streamlined Core Controls + Prev/Next (module only) + Search + More Menu */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        {viewMode === 'module' && (
          <>
            {/* Segmented Lesson | Resources */}
            <div
              className="flex items-center h-8 rounded border p-0.5"
              style={{ borderColor: '#222222', backgroundColor: '#080808' }}
            >
              <button
                type="button"
                onClick={() => setActiveWorkspaceTab('learn')}
                className="h-full px-2 sm:px-2.5 rounded-sm text-[12px] sm:text-[12.5px] font-medium cursor-pointer transition-colors"
                style={{
                  backgroundColor: activeWorkspaceTab === 'learn' ? '#ffffff' : 'transparent',
                  color: activeWorkspaceTab === 'learn' ? '#000000' : '#8a8a8a',
                }}
              >
                {UI_TEXT.lesson}
              </button>
              <button
                type="button"
                onClick={() => setActiveWorkspaceTab('materials')}
                className="h-full px-2 sm:px-2.5 rounded-sm text-[12px] sm:text-[12.5px] font-medium cursor-pointer transition-colors"
                style={{
                  backgroundColor: activeWorkspaceTab === 'materials' ? '#ffffff' : 'transparent',
                  color: activeWorkspaceTab === 'materials' ? '#000000' : '#8a8a8a',
                }}
              >
                <span className="hidden sm:inline">{UI_TEXT.resources}</span>
                <span className="sm:hidden">{UI_TEXT.docsShort}</span>
              </button>
            </div>

            {/* Practice drawer button (works from both Lesson and Resources tabs) */}
            <button
              type="button"
              onClick={togglePracticeDrawer}
              title={UI_TEXT.practiceTitle}
              aria-label={UI_TEXT.practiceTitle}
              className="h-8 px-2 sm:px-2.5 rounded border inline-flex items-center gap-1.5 text-[12.5px] font-medium cursor-pointer transition-colors hover:bg-[#141414]"
              style={{
                borderColor: practiceDrawerOpen ? '#ffffff' : '#222222',
                color: practiceDrawerOpen ? '#000000' : '#d4d4d4',
                backgroundColor: practiceDrawerOpen ? '#ffffff' : '#000000',
              }}
            >
              <ClipboardCheck className="w-4 h-4" />
              <span className="hidden xl:inline">{UI_TEXT.practice}</span>
              {practiceStats.total > 0 && (
                <span
                  className="hidden sm:inline font-mono-num text-[11px]"
                  style={{ color: practiceDrawerOpen ? '#404040' : '#a3a3a3' }}
                >
                  {practiceStats.solved}/{practiceStats.total}
                </span>
              )}
            </button>

            {activeWorkspaceTab === 'learn' && (
              <>
                <button
                  type="button"
                  onClick={toggleControlsDrawer}
                  title={controlsDrawerOpen ? 'Hide controls' : 'Show controls'}
                  aria-label={controlsDrawerOpen ? 'Hide controls' : 'Show controls'}
                  className="hidden lg:inline-flex h-8 px-2.5 rounded border items-center gap-1.5 text-[12.5px] font-medium cursor-pointer transition-colors hover:bg-[#141414]"
                  style={{
                    borderColor: controlsDrawerOpen ? '#3a3a3a' : '#222222',
                    color: controlsDrawerOpen ? '#ffffff' : '#8a8a8a',
                    backgroundColor: controlsDrawerOpen ? '#141414' : '#000000',
                  }}
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  <span className="hidden xl:inline">{UI_TEXT.controls}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMobileControlsOpen(true)}
                  title="Controls"
                  aria-label="Open controls"
                  className="lg:hidden h-8 w-8 rounded border inline-flex items-center justify-center text-white cursor-pointer"
                  style={{ borderColor: '#2e2e2e', backgroundColor: '#090909' }}
                >
                  <SlidersHorizontal className="w-4 h-4" />
                </button>
              </>
            )}

            {/* Prev | Next Lesson Stepper (desktop/tablet; mobile uses pinned bottom footer) */}
            <div
              className="hidden sm:flex items-center h-8 rounded border overflow-hidden"
              style={{ borderColor: '#262626', backgroundColor: '#060606' }}
            >
              <button
                type="button"
                onClick={goPrev}
                disabled={!prevModule}
                title={
                  prevModule
                    ? `${UI_TEXT.prevLesson}: ${prevModule.courseCode} · ${prevModule.title} (Alt+←)`
                    : UI_TEXT.prevLesson
                }
                aria-label={UI_TEXT.prevLesson}
                className="h-full px-2 md:px-2.5 inline-flex items-center gap-1 text-[12.5px] font-medium text-[#d4d4d4] hover:text-white hover:bg-[#141414] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors border-r"
                style={{ borderColor: '#262626' }}
              >
                <ChevronLeft className="w-4 h-4" />
                <span className="hidden md:inline">{UI_TEXT.prev}</span>
              </button>
              <button
                type="button"
                onClick={goNext}
                disabled={!nextModule}
                title={
                  nextModule
                    ? `${UI_TEXT.nextLesson}: ${nextModule.courseCode} · ${nextModule.title} (Alt+→)`
                    : UI_TEXT.nextLesson
                }
                aria-label={UI_TEXT.nextLesson}
                className="h-full px-2 md:px-2.5 inline-flex items-center gap-1 text-[12.5px] font-medium text-[#d4d4d4] hover:text-white hover:bg-[#141414] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                <span className="hidden md:inline">{UI_TEXT.nextLabel}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </>
        )}

        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          title="Search (⌘K)"
          aria-label="Search modules"
          className="hidden sm:flex h-8 px-2.5 rounded border items-center gap-1.5 text-[12.5px] text-[#a3a3a3] hover:text-white hover:bg-[#141414] cursor-pointer transition-colors"
          style={{ borderColor: '#222222', backgroundColor: '#000000' }}
        >
          <Search className="w-4 h-4" />
          <kbd className="font-mono-num text-[11px] text-[#8a8a8a]">⌘K</kbd>
        </button>

        {/* Consolidated More (···) Menu */}
        <div ref={moreRef} className="relative">
          <button
            type="button"
            onClick={() => setMoreOpen((open) => !open)}
            title="More options"
            aria-label="More options"
            aria-haspopup="menu"
            aria-expanded={moreOpen}
            className="h-8 w-8 rounded border flex items-center justify-center cursor-pointer transition-colors hover:bg-[#141414]"
            style={{
              borderColor: moreOpen ? '#404040' : existingBookmark && viewMode === 'module' ? '#a3a3a3' : '#222222',
              backgroundColor: moreOpen ? '#141414' : '#000000',
              color: moreOpen || (existingBookmark && viewMode === 'module') ? '#ffffff' : '#a3a3a3',
            }}
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>

          {moreOpen && (
            <div
              role="menu"
              aria-label="More actions"
              className="absolute right-0 mt-1.5 w-56 rounded-md border border-[#262626] bg-[#0a0a0a] py-1 shadow-2xl z-50 anim-panel-reveal"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setCommandPaletteOpen(true)
                  setMoreOpen(false)
                }}
                className="sm:hidden w-full px-3 py-2 text-left text-[13px] flex items-center gap-2.5 text-[#e5e5e5] hover:bg-[#171717] hover:text-white cursor-pointer transition-colors"
              >
                <Search className="w-4 h-4 shrink-0 text-[#a3a3a3]" />
                <span>Search topics &amp; views</span>
              </button>

              {viewMode === 'module' && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    if (existingBookmark) {
                      removeBookmark(existingBookmark.id)
                    } else {
                      addBookmark({
                        courseCode: activeModule.courseCode,
                        moduleId: activeModule.id,
                        label: activeModule.title,
                        payload: null,
                      })
                    }
                    setMoreOpen(false)
                  }}
                  className="w-full px-3 py-2 text-left text-[13px] flex items-center gap-2.5 text-[#e5e5e5] hover:bg-[#171717] hover:text-white cursor-pointer transition-colors"
                >
                  <Bookmark
                    className="w-4 h-4 shrink-0"
                    style={{ color: existingBookmark ? '#ffffff' : '#a3a3a3' }}
                  />
                  <span>{existingBookmark ? 'Remove bookmark' : 'Bookmark lesson'}</span>
                </button>
              )}

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  selectCourse(activeModule.courseCode, activeModule.id, 'forward', 'materials')
                  setMoreOpen(false)
                  requestAnimationFrame(() => {
                    document.getElementById('study-sheet-builder')?.scrollIntoView({ behavior: 'smooth' })
                  })
                }}
                className="w-full px-3 py-2 text-left text-[13px] flex items-center gap-2.5 text-[#e5e5e5] hover:bg-[#171717] hover:text-white cursor-pointer transition-colors"
              >
                <Printer className="w-4 h-4 shrink-0 text-[#a3a3a3]" />
                <span>Printable Study Sheet</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  void handleCopyLink()
                }}
                className="w-full px-3 py-2 text-left text-[13px] flex items-center gap-2.5 text-[#e5e5e5] hover:bg-[#171717] hover:text-white cursor-pointer transition-colors"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-4 h-4 shrink-0 text-white" />
                    <span className="text-white font-medium">Copied!</span>
                  </>
                ) : (
                  <>
                    <Link2 className="w-4 h-4 shrink-0 text-[#a3a3a3]" />
                    <span>Copy link</span>
                  </>
                )}
              </button>

              <div className="my-1 border-t border-[#1f1f1f]" />

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setShortcutsModalOpen(true)
                  setMoreOpen(false)
                }}
                className="w-full px-3 py-2 text-left text-[13px] flex items-center justify-between gap-2 text-[#e5e5e5] hover:bg-[#171717] hover:text-white cursor-pointer transition-colors"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Keyboard className="w-4 h-4 shrink-0 text-[#a3a3a3]" />
                  <span>Keyboard shortcuts</span>
                </span>
                <kbd className="font-mono-num text-[11px] px-1.5 py-0.5 rounded border border-[#2a2a2a] text-[#8a8a8a]">
                  ?
                </kbd>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
