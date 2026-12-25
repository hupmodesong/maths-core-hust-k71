import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Search, Sun, Moon, ChevronDown, FileText, ExternalLink } from 'lucide-react'
import { HUST_K71_COURSES } from '../../data/syllabus'
import { getMaterialsForCourse } from '../../data/materials'
import { getModulesForCourse } from '../../modules/registry'
import { useAppStore } from '../../store/useAppStore'

export const TopCourseBar: React.FC = () => {
  const {
    theme,
    activeCourseCode,
    activeModuleId,
    completedStepIds,
    masteredFormulaIds,
    toggleTheme,
    setCommandPaletteOpen,
    selectCourse,
    selectModule,
  } = useAppStore()

  const [pickerOpen, setPickerOpen] = useState(false)
  const [materialsOpen, setMaterialsOpen] = useState(false)
  const [focusedCourseCode, setFocusedCourseCode] = useState(activeCourseCode)
  const navRef = useRef<HTMLDivElement | null>(null)
  const materialsRef = useRef<HTMLDivElement | null>(null)

  const courseMaterials = useMemo(
    () => getMaterialsForCourse(activeCourseCode),
    [activeCourseCode],
  )

  const semesters = useMemo(() => {
    return [1, 2, 3, 4, 5, 6, 7]
      .map((sem) => ({
        sem,
        courses: HUST_K71_COURSES.filter((c) => c.semesters.includes(sem)),
      }))
      .filter((g) => g.courses.length > 0)
  }, [])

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

  const modIndex = Math.max(
    0,
    courseModules.findIndex((m) => m.id === activeModuleId),
  )
  const activeModule = courseModules[modIndex] ?? courseModules[0]

  const focusedCourse = useMemo(
    () =>
      HUST_K71_COURSES.find((c) => c.code === focusedCourseCode) ??
      activeCourse,
    [focusedCourseCode, activeCourse],
  )

  const focusedModules = useMemo(
    () => getModulesForCourse(focusedCourseCode),
    [focusedCourseCode],
  )

  useEffect(() => {
    if (pickerOpen) {
      setFocusedCourseCode(activeCourseCode)
    }
  }, [pickerOpen, activeCourseCode])

  useEffect(() => {
    if (!materialsOpen) return
    const onPointerDown = (e: MouseEvent) => {
      if (materialsRef.current && !materialsRef.current.contains(e.target as Node)) {
        setMaterialsOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMaterialsOpen(false)
    }
    window.addEventListener('mousedown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('mousedown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [materialsOpen])

  useEffect(() => {
    if (!pickerOpen) return
    const onPointerDown = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setPickerOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPickerOpen(false)
    }
    window.addEventListener('mousedown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('mousedown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [pickerOpen])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey || courseModules.length <= 1) return
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        const prev = (modIndex - 1 + courseModules.length) % courseModules.length
        selectModule(courseModules[prev].id)
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        const next = (modIndex + 1) % courseModules.length
        selectModule(courseModules[next].id)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [courseModules, modIndex, selectModule])

  return (
    <header
      className="h-12 px-4 border-b flex items-center justify-between gap-3 shrink-0 relative z-30"
      style={{
        backgroundColor: 'var(--bg-panel)',
        borderColor: 'var(--border-grid)',
      }}
    >
      {/* Left: Subtle Brand + Unified Breadcrumb Selector */}
      <div ref={navRef} className="flex items-center gap-3 min-w-0 relative">
        <span
          className="font-mono-num text-[11px] font-semibold tracking-wider uppercase shrink-0 hidden sm:inline"
          style={{ color: 'var(--fg-muted)' }}
        >
          HUST K71
        </span>

        <button
          type="button"
          aria-label="Choose course and chapter"
          aria-expanded={pickerOpen}
          onClick={() => setPickerOpen((v) => !v)}
          className="px-2.5 py-1.5 rounded-lg flex items-center gap-2 text-xs sm:text-[13px] cursor-pointer min-w-0 max-w-[72vw] sm:max-w-[540px] transition-colors hover:bg-[var(--bg-hover)]"
          style={{
            backgroundColor: pickerOpen ? 'var(--bg-hover)' : 'transparent',
            color: 'var(--fg-primary)',
          }}
        >
          <span className="font-medium shrink-0 truncate max-w-[140px] sm:max-w-[200px]">
            {activeCourse.name}
          </span>
          {activeModule && (
            <>
              <span style={{ color: 'var(--fg-muted)' }}>/</span>
              <span
                className="truncate font-semibold"
                style={{ color: 'var(--hl-sky)' }}
              >
                {activeModule.title}
              </span>
            </>
          )}
          <ChevronDown
            className="w-3.5 h-3.5 shrink-0 transition-transform"
            style={{
              color: 'var(--fg-muted)',
              transform: pickerOpen ? 'rotate(180deg)' : 'rotate(0deg)',
            }}
          />
        </button>

        {pickerOpen && (
          <div
            className="absolute left-0 top-full mt-1.5 w-[min(94vw,640px)] rounded-xl border shadow-2xl overflow-hidden flex flex-col sm:flex-row max-h-[75vh] z-50"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-grid)',
            }}
          >
            {/* Left Column: Courses grouped by Semester */}
            <div
              className="sm:w-[54%] overflow-y-auto p-2 space-y-2.5 border-b sm:border-b-0 sm:border-r max-h-[38vh] sm:max-h-[70vh]"
              style={{ borderColor: 'var(--border-grid)' }}
            >
              {semesters.map((g) => (
                <div key={g.sem} className="space-y-0.5">
                  <div
                    className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider sticky top-0 rounded"
                    style={{
                      backgroundColor: 'var(--bg-panel)',
                      color: 'var(--fg-muted)',
                    }}
                  >
                    Semester {g.sem}
                  </div>
                  {g.courses.map((c) => {
                    const isFocused = c.code === focusedCourseCode
                    const isCurrent = c.code === activeCourseCode
                    const mods = getModulesForCourse(c.code)
                    return (
                      <button
                        key={c.code}
                        type="button"
                        onMouseEnter={() => setFocusedCourseCode(c.code)}
                        onClick={() => {
                          setFocusedCourseCode(c.code)
                          if (mods.length === 1) {
                            selectCourse(c.code, mods[0].id)
                            setPickerOpen(false)
                          }
                        }}
                        className="w-full text-left px-2.5 py-2 rounded-lg flex items-center justify-between gap-2 cursor-pointer transition-colors hover:bg-[var(--bg-hover)]"
                        style={
                          isFocused
                            ? { backgroundColor: 'var(--hl-sky-soft)' }
                            : undefined
                        }
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span
                              className="font-mono-num text-[11px] font-semibold shrink-0"
                              style={{
                                color: isCurrent || isFocused
                                  ? 'var(--hl-sky)'
                                  : 'var(--fg-muted)',
                              }}
                            >
                              {c.code}
                            </span>
                            <span className="text-xs font-medium truncate">
                              {c.name}
                            </span>
                          </div>
                          <div
                            className="text-[11px] truncate mt-0.5"
                            style={{ color: 'var(--fg-secondary)' }}
                          >
                            {c.subtitleVi}
                          </div>
                        </div>
                        {mods.length > 1 && (
                          <span
                            className="font-mono-num text-[10px] shrink-0"
                            style={{ color: 'var(--fg-muted)' }}
                          >
                            {mods.length}
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              ))}
            </div>

            {/* Right Column: Chapters of Focused Course */}
            <div className="sm:w-[46%] overflow-y-auto p-2.5 space-y-1.5 max-h-[36vh] sm:max-h-[70vh]">
              <div className="px-1.5 pb-1">
                <div className="text-xs font-semibold truncate">
                  {focusedCourse.name}
                </div>
                <div
                  className="text-[11px] truncate"
                  style={{ color: 'var(--fg-secondary)' }}
                >
                  {focusedCourse.code} · {focusedCourse.subtitleVi}
                </div>
              </div>

              <div className="space-y-1">
                {focusedModules.map((m, idx) => {
                  const isActive = m.id === activeModuleId
                  const totalSteps = m.guidedSteps.length
                  const doneSteps = m.guidedSteps.filter(
                    (s) => !!completedStepIds[s.id],
                  ).length
                  const isDone =
                    !!masteredFormulaIds[m.id] ||
                    (totalSteps > 0 && doneSteps === totalSteps)

                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        selectCourse(focusedCourse.code, m.id)
                        setPickerOpen(false)
                      }}
                      className="w-full text-left px-2.5 py-2 rounded-lg flex items-start justify-between gap-2 cursor-pointer transition-colors hover:bg-[var(--bg-hover)]"
                      style={
                        isActive
                          ? { backgroundColor: 'var(--hl-sky-soft)' }
                          : undefined
                      }
                    >
                      <div className="min-w-0 flex-1">
                        <div
                          className="text-xs font-medium leading-snug"
                          style={{
                            color: isActive
                              ? 'var(--hl-sky)'
                              : 'var(--fg-primary)',
                          }}
                        >
                          {idx + 1}. {m.title}
                        </div>
                        <div
                          className="text-[11px] truncate mt-0.5"
                          style={{ color: 'var(--fg-secondary)' }}
                        >
                          {m.subtitleVi}
                        </div>
                      </div>
                      {isDone && (
                        <span
                          title="Mastered"
                          className="w-2 h-2 rounded-full shrink-0 mt-1.5"
                          style={{ backgroundColor: 'var(--hl-emerald)' }}
                        />
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Right: Course Materials + Minimal Icon-Only Search & Theme Toggle */}
      <div className="flex items-center gap-1 shrink-0">
        {courseMaterials.length > 0 && (
          <div ref={materialsRef} className="relative">
            <button
              type="button"
              onClick={() => setMaterialsOpen((v) => !v)}
              title="Course PDFs (Syllabus, Exercises & Solutions)"
              aria-label="Course Materials"
              className="px-2.5 py-1.5 rounded-lg cursor-pointer hover:bg-[var(--bg-hover)] transition-colors flex items-center gap-1.5 text-xs font-medium border"
              style={{
                color: 'var(--fg-primary)',
                borderColor: 'var(--border-grid)',
                backgroundColor: materialsOpen ? 'var(--bg-hover)' : 'transparent',
              }}
            >
              <FileText className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">PDFs</span>
            </button>

            {materialsOpen && (
              <div
                className="absolute right-0 top-full mt-2 w-72 rounded-xl border shadow-xl p-2 z-50 space-y-1"
                style={{
                  backgroundColor: 'var(--bg-panel)',
                  borderColor: 'var(--border-grid)',
                }}
              >
                <div
                  className="px-2.5 py-1 text-[10px] font-mono-num uppercase tracking-wider"
                  style={{ color: 'var(--fg-muted)' }}
                >
                  {activeCourse.code} Materials
                </div>
                {courseMaterials.map((mat) => (
                  <a
                    key={mat.id}
                    href={mat.url}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => setMaterialsOpen(false)}
                    className="flex items-start justify-between gap-2 px-2.5 py-2 rounded-lg hover:bg-[var(--bg-hover)] transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium leading-snug" style={{ color: 'var(--fg-primary)' }}>
                        {mat.title}
                      </div>
                      <div className="text-[11px] mt-0.5" style={{ color: 'var(--fg-secondary)' }}>
                        {mat.detail}
                      </div>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: 'var(--fg-muted)' }} />
                  </a>
                ))}
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          title="Search (⌘K)"
          aria-label="Search modules (⌘K)"
          className="p-2 rounded-lg cursor-pointer hover:bg-[var(--bg-hover)] transition-colors"
          style={{ color: 'var(--fg-secondary)' }}
        >
          <Search className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          title="Toggle Dark / Light Theme"
          aria-label="Toggle Dark / Light Theme"
          className="p-2 rounded-lg cursor-pointer hover:bg-[var(--bg-hover)] transition-colors"
          style={{ color: 'var(--fg-secondary)' }}
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4" style={{ color: 'var(--hl-amber)' }} />
          ) : (
            <Moon className="w-4 h-4" />
          )}
        </button>
      </div>
    </header>
  )
}
