import React, { useEffect, useMemo, useState } from 'react'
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
  PanelLeftOpen,
  Printer,
  Search,
  SlidersHorizontal,
} from 'lucide-react'
import { HUST_K71_COURSES } from '../../data/syllabus'
import { ALL_PRACTICE_PROBLEMS, getProblemsForModule } from '../../data/practiceProblems'
import { UI_TEXT, pickText } from '../../data/i18n'
import { ALL_MODULES, getModulesForCourse } from '../../modules/registry'
import { useAppStore } from '../../store/useAppStore'
import { FamiLogo } from '../common/FamiLogo'
import { MathText } from '../common/MathText'

export const TopCourseBar: React.FC = () => {
  const {
    language,
    setLanguage,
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

  const goPrev = () => {
    if (!prevModule) return
    selectCourse(prevModule.courseCode, prevModule.id, 'backward')
  }

  const goNext = () => {
    if (!nextModule) return
    selectCourse(nextModule.courseCode, nextModule.id, 'forward')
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
      className="no-print h-10 px-2 sm:px-3 border-b flex items-center justify-between gap-1.5 sm:gap-2 shrink-0 z-30"
      style={{
        backgroundColor: '#000000',
        borderColor: '#1a1a1a',
      }}
    >
      {/* Left: Sidebar Toggle + Concise Single-Line Breadcrumb */}
      <div className="flex items-center gap-1.5 min-w-0">
        {!sidebarOpen && (
          <>
            <button
              type="button"
              onClick={toggleSidebar}
              title="Show sidebar (⌘\)"
              aria-label="Show sidebar"
              className="h-6.5 w-6.5 rounded flex items-center justify-center hover:bg-[#141414] text-[#a3a3a3] hover:text-white cursor-pointer transition-colors shrink-0"
            >
              <PanelLeftOpen className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('overview')}
              title={pickText(UI_TEXT.studioHome, language)}
              aria-label="FaMI Math Studio Home"
              className="h-6.5 w-6.5 rounded flex items-center justify-center hover:bg-[#141414] cursor-pointer transition-colors shrink-0"
            >
              <FamiLogo variant="mark" className="w-5 h-5" />
            </button>
          </>
        )}

        {viewMode === 'overview' ? (
          <div className="flex items-center gap-2 min-w-0">
            <h1 className="text-[12.5px] font-semibold text-white truncate">
              {pickText(UI_TEXT.studioHome, language)}
            </h1>
            <span className="font-mono-num text-[10.5px] text-[#808080] hidden sm:inline shrink-0">
              {HUST_K71_COURSES.length} · {ALL_MODULES.length} {pickText(UI_TEXT.modulesWord, language)}
            </span>
          </div>
        ) : viewMode === 'graph' || viewMode === 'exam' || viewMode === 'sandbox' ? (
          <div className="flex items-center gap-1.5 min-w-0 text-[12px]">
            <button
              type="button"
              onClick={goBack}
              title={pickText(UI_TEXT.backLabel, language)}
              aria-label={pickText(UI_TEXT.backLabel, language)}
              className="h-6.5 px-2 rounded border border-[#242424] bg-[#080808] inline-flex items-center gap-1 text-[11px] font-medium text-[#d4d4d4] hover:text-white hover:border-[#3a3a3a] hover:bg-[#141414] cursor-pointer transition-colors shrink-0"
            >
              <ArrowLeft className="w-3 h-3" />
              <span>{pickText(UI_TEXT.backLabel, language)}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('overview')}
              title={pickText(UI_TEXT.studioHome, language)}
              aria-label={pickText(UI_TEXT.studioHome, language)}
              className="h-6.5 w-6.5 rounded flex items-center justify-center hover:bg-[#141414] text-[#808080] hover:text-white cursor-pointer transition-colors shrink-0"
            >
              <Home className="w-3.5 h-3.5" />
            </button>
            <h1 className="text-[12.5px] text-white font-semibold truncate">
              {pickText(
                viewMode === 'graph'
                  ? UI_TEXT.knowledgeGraph
                  : viewMode === 'exam'
                    ? UI_TEXT.examSimulator
                    : UI_TEXT.mathSandbox,
                language,
              )}
            </h1>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 min-w-0 text-[12px]">
            <button
              type="button"
              onClick={goBack}
              title={pickText(UI_TEXT.backLabel, language)}
              aria-label={pickText(UI_TEXT.backLabel, language)}
              className="h-6.5 px-2 rounded border border-[#242424] bg-[#080808] inline-flex items-center gap-1 text-[11px] font-medium text-[#d4d4d4] hover:text-white hover:border-[#3a3a3a] hover:bg-[#141414] cursor-pointer transition-colors shrink-0"
            >
              <ArrowLeft className="w-3 h-3" />
              <span className="hidden sm:inline">{pickText(UI_TEXT.backLabel, language)}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('overview')}
              title={pickText(UI_TEXT.studioHome, language)}
              aria-label={pickText(UI_TEXT.studioHome, language)}
              className="h-6.5 w-6.5 rounded flex items-center justify-center hover:bg-[#141414] text-[#808080] hover:text-white cursor-pointer transition-colors shrink-0"
            >
              <Home className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('overview')}
              className="text-[#808080] hover:text-white truncate hidden md:inline cursor-pointer transition-colors shrink-0 max-w-[160px]"
              title={`${activeCourse.code} — ${activeCourse.name}`}
            >
              {activeCourse.code}
            </button>
            <span className="text-[#333333] hidden md:inline shrink-0">/</span>
            {activeModule.section && (
              <>
                <span className="text-[#808080] truncate hidden xl:inline shrink-0 max-w-[150px]">
                  {activeModule.section}
                </span>
                <span className="text-[#333333] hidden xl:inline shrink-0">/</span>
              </>
            )}
            <h1 className="text-[12.5px] text-white font-semibold truncate">
              <MathText text={activeModule.title} />
            </h1>
          </div>
        )}
      </div>

      {/* Right: Unified Controls (Tab Switch, Controls Rail, Bookmark, Sheet, Prev/Next, Search) */}
      <div className="flex items-center gap-1 shrink-0">
        {viewMode === 'module' && (
          <>
            {/* Segmented Lesson | Resources */}
            <div
              className="flex items-center h-6.5 rounded border p-0.5 mr-0.5"
              style={{ borderColor: '#1f1f1f', backgroundColor: '#080808' }}
            >
              <button
                type="button"
                onClick={() => setActiveWorkspaceTab('learn')}
                className="h-full px-1.5 sm:px-2 rounded-sm text-[11px] font-medium cursor-pointer transition-colors"
                style={{
                  backgroundColor: activeWorkspaceTab === 'learn' ? '#1f1f1f' : 'transparent',
                  color: activeWorkspaceTab === 'learn' ? '#ffffff' : '#808080',
                }}
              >
                {pickText(UI_TEXT.lesson, language)}
              </button>
              <button
                type="button"
                onClick={() => setActiveWorkspaceTab('materials')}
                className="h-full px-1.5 sm:px-2 rounded-sm text-[11px] font-medium cursor-pointer transition-colors"
                style={{
                  backgroundColor: activeWorkspaceTab === 'materials' ? '#1f1f1f' : 'transparent',
                  color: activeWorkspaceTab === 'materials' ? '#ffffff' : '#808080',
                }}
              >
                <span className="hidden sm:inline">{pickText(UI_TEXT.resources, language)}</span>
                <span className="sm:hidden">{pickText(UI_TEXT.docsShort, language)}</span>
              </button>
            </div>

            {/* Practice drawer button */}
            <button
              type="button"
              onClick={togglePracticeDrawer}
              title={pickText(UI_TEXT.practiceTitle, language)}
              className="h-6.5 px-1.5 sm:px-2 rounded border inline-flex items-center gap-1 text-[11px] cursor-pointer transition-colors hover:bg-[#141414]"
              style={{
                borderColor: practiceDrawerOpen ? '#83c16766' : '#1f1f1f',
                color: practiceDrawerOpen ? '#83c167' : '#d4d4d4',
                backgroundColor: practiceDrawerOpen ? '#83c16714' : '#000000',
              }}
            >
              <ClipboardCheck className="w-3 h-3" />
              <span className="hidden xl:inline">{pickText(UI_TEXT.practice, language)}</span>
              {practiceStats.total > 0 && (
                <span className="font-mono-num text-[9.5px] text-[#83c167]">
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
                  className="hidden lg:inline-flex h-6.5 px-2 rounded border items-center gap-1 text-[11px] cursor-pointer transition-colors hover:bg-[#141414]"
                  style={{
                    borderColor: controlsDrawerOpen ? '#303030' : '#1f1f1f',
                    color: controlsDrawerOpen ? '#ffffff' : '#808080',
                    backgroundColor: controlsDrawerOpen ? '#111111' : '#000000',
                  }}
                >
                  <SlidersHorizontal className="w-3 h-3" />
                  <span className="hidden xl:inline">{pickText(UI_TEXT.controls, language)}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMobileControlsOpen(true)}
                  title="Controls"
                  aria-label="Open controls"
                  className="lg:hidden h-6.5 px-1.5 rounded border inline-flex items-center gap-1 text-[11px] text-white cursor-pointer"
                  style={{ borderColor: '#2e2e2e', backgroundColor: '#090909' }}
                >
                  <SlidersHorizontal className="w-3 h-3" />
                </button>
              </>
            )}

            <button
              type="button"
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
              }}
              title={existingBookmark ? 'Remove bookmark' : 'Bookmark lesson'}
              aria-label={existingBookmark ? 'Remove bookmark' : 'Bookmark lesson'}
              className="h-6.5 w-6.5 rounded border flex items-center justify-center cursor-pointer transition-colors hover:bg-[#141414]"
              style={{
                borderColor: existingBookmark ? '#F4D03F66' : '#1f1f1f',
                color: existingBookmark ? '#F4D03F' : '#808080',
                backgroundColor: '#000000',
              }}
            >
              <Bookmark className="w-3 h-3" />
            </button>
          </>
        )}

        {/* EN | VI compact language toggle */}
        <div
          className="flex items-center h-6.5 rounded border p-0.5 font-mono-num"
          style={{ borderColor: '#1f1f1f', backgroundColor: '#080808' }}
        >
          {(['en', 'vi'] as const).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => setLanguage(lang)}
              className="h-full px-1.5 rounded-sm text-[10px] font-medium cursor-pointer transition-colors"
              style={{
                backgroundColor: language === lang ? '#ffffff' : 'transparent',
                color: language === lang ? '#000000' : '#808080',
              }}
            >
              {lang === 'en' ? 'EN' : 'VI'}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            setViewMode('module')
            setActiveWorkspaceTab('materials')
            requestAnimationFrame(() => {
              document.getElementById('study-sheet-builder')?.scrollIntoView({ behavior: 'smooth' })
            })
          }}
          title="Customizable Study Sheet"
          aria-label="Open printable study sheet"
          className="hidden sm:flex h-6.5 px-2 rounded border items-center gap-1 text-[11px] text-[#a3a3a3] hover:text-white hover:bg-[#141414] cursor-pointer transition-colors"
          style={{ borderColor: '#1f1f1f', backgroundColor: '#000000' }}
        >
          <Printer className="w-3 h-3" />
          <span>{pickText(UI_TEXT.sheet, language)}</span>
        </button>

        <div
          className="flex items-center h-6.5 rounded border overflow-hidden"
          style={{ borderColor: '#242424', backgroundColor: '#060606' }}
        >
          <button
            type="button"
            onClick={goPrev}
            disabled={!prevModule}
            title={
              prevModule
                ? `${pickText(UI_TEXT.prevLesson, language)}: ${prevModule.courseCode} · ${prevModule.title} (Alt+←)`
                : pickText(UI_TEXT.prevLesson, language)
            }
            aria-label={pickText(UI_TEXT.prevLesson, language)}
            className="h-full px-1.5 md:px-2 inline-flex items-center gap-1 text-[11px] font-medium text-[#d4d4d4] hover:text-white hover:bg-[#141414] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors border-r"
            style={{ borderColor: '#242424' }}
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{pickText(UI_TEXT.backLabel, language)}</span>
          </button>
          <button
            type="button"
            onClick={goNext}
            disabled={!nextModule}
            title={
              nextModule
                ? `${pickText(UI_TEXT.nextLesson, language)}: ${nextModule.courseCode} · ${nextModule.title} (Alt+→)`
                : pickText(UI_TEXT.nextLesson, language)
            }
            aria-label={pickText(UI_TEXT.nextLesson, language)}
            className="h-full px-1.5 md:px-2 inline-flex items-center gap-1 text-[11px] font-medium text-[#d4d4d4] hover:text-white hover:bg-[#141414] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
          >
            <span className="hidden md:inline">{pickText(UI_TEXT.nextLabel, language)}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleCopyLink}
          title={pickText(copiedLink ? UI_TEXT.copiedLink : UI_TEXT.copyLink, language)}
          aria-label={pickText(UI_TEXT.copyLink, language)}
          className="hidden sm:flex h-6.5 w-6.5 rounded border items-center justify-center cursor-pointer transition-colors hover:bg-[#141414]"
          style={{
            borderColor: copiedLink ? '#83C16766' : '#1f1f1f',
            color: copiedLink ? '#83C167' : '#a3a3a3',
            backgroundColor: '#000000',
          }}
        >
          {copiedLink ? <Check className="w-3 h-3" /> : <Link2 className="w-3 h-3" />}
        </button>

        <button
          type="button"
          onClick={() => setShortcutsModalOpen(true)}
          title={`${pickText(UI_TEXT.shortcutsTitle, language)} (?)`}
          aria-label={pickText(UI_TEXT.shortcutsTitle, language)}
          className="hidden sm:flex h-6.5 w-6.5 rounded border items-center justify-center text-[#a3a3a3] hover:text-white hover:bg-[#141414] cursor-pointer transition-colors"
          style={{ borderColor: '#1f1f1f', backgroundColor: '#000000' }}
        >
          <Keyboard className="w-3 h-3" />
        </button>

        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          title="Search (⌘K)"
          aria-label="Search modules"
          className="h-6.5 px-1.5 sm:px-2 rounded border flex items-center gap-1.5 text-[11px] text-[#a3a3a3] hover:text-white hover:bg-[#141414] cursor-pointer transition-colors"
          style={{ borderColor: '#1f1f1f', backgroundColor: '#000000' }}
        >
          <Search className="w-3 h-3" />
          <kbd className="font-mono-num text-[9.5px] text-[#808080] hidden sm:inline">
            ⌘K
          </kbd>
        </button>
      </div>
    </header>
  )
}
