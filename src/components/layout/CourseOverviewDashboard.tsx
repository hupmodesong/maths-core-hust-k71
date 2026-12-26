import React, { useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  Bookmark,
  Download,
  FileText,
  Trash2,
  Upload,
} from 'lucide-react'
import { HUST_K71_COURSES } from '../../data/syllabus'
import { getMaterialsForCourse } from '../../data/materials'
import { ALL_MODULES, getModuleById, getModulesForCourse } from '../../modules/registry'
import { useAppStore } from '../../store/useAppStore'

export const CourseOverviewDashboard: React.FC = () => {
  const {
    activeCourseCode,
    activeModuleId,
    completedStepIds,
    solvedProblemIds,
    bookmarks,
    selectCourse,
    setActiveWorkspaceTab,
    removeBookmark,
    exportProgressJson,
    importProgressJson,
  } = useAppStore()

  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [backupStatus, setBackupStatus] = useState<string | null>(null)

  const currentModule = useMemo(
    () => getModuleById(activeModuleId) ?? ALL_MODULES[0],
    [activeModuleId],
  )

  const stats = useMemo(() => {
    const totalSteps = ALL_MODULES.reduce((acc, m) => acc + m.guidedSteps.length, 0)
    const doneSteps = ALL_MODULES.reduce(
      (acc, m) => acc + m.guidedSteps.filter((s) => !!completedStepIds[s.id]).length,
      0,
    )
    const solvedProblems = Object.values(solvedProblemIds).filter(Boolean).length
    const completedModules = ALL_MODULES.filter(
      (m) =>
        m.guidedSteps.length > 0 &&
        m.guidedSteps.every((s) => !!completedStepIds[s.id]),
    ).length
    return {
      totalModules: ALL_MODULES.length,
      completedModules,
      totalSteps,
      doneSteps,
      solvedProblems,
      bookmarksCount: bookmarks.length,
    }
  }, [completedStepIds, solvedProblemIds, bookmarks])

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

  const handleExport = () => {
    const json = exportProgressJson()
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `hust-k71-math-progress-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    setBackupStatus('Progress exported to JSON.')
  }

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const text = await file.text()
    const res = importProgressJson(text)
    setBackupStatus(
      res.ok ? 'Progress backup imported successfully!' : `Import failed: ${res.error}`,
    )
    e.target.value = ''
  }

  return (
    <div
      className="flex-1 overflow-y-auto"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8 pb-16">
        {/* Hero Header */}
        <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b pb-6" style={{ borderColor: 'var(--border-grid)' }}>
          <div className="space-y-1.5">
            <div
              className="font-mono-num text-[10.5px] uppercase tracking-[0.16em]"
              style={{ color: 'var(--hl-sky)' }}
            >
              HUST K71 Mathematics Studio · 19 Courses · {stats.totalModules} Modules
            </div>
            <h1
              className="text-2xl sm:text-3xl font-semibold tracking-tight"
              style={{ color: 'var(--fg-primary)' }}
            >
              Curriculum &amp; Mastery Overview
            </h1>
            <p
              className="text-[13.5px] max-w-2xl leading-relaxed"
              style={{ color: 'var(--fg-secondary)' }}
            >
              Interactive 2D/3D labs, derivations, HUST-style practice problems, and
              printable study sheets spanning Semesters 1–7.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="h-8 px-3 rounded-lg border inline-flex items-center gap-1.5 text-[12px] font-medium cursor-pointer transition-colors hover:bg-[var(--bg-hover)]"
              style={{
                borderColor: 'var(--border-grid)',
                backgroundColor: 'var(--bg-panel)',
                color: 'var(--fg-primary)',
              }}
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export JSON</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="h-8 px-3 rounded-lg border inline-flex items-center gap-1.5 text-[12px] font-medium cursor-pointer transition-colors hover:bg-[var(--bg-hover)]"
              style={{
                borderColor: 'var(--border-grid)',
                backgroundColor: 'var(--bg-panel)',
                color: 'var(--fg-primary)',
              }}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Import JSON</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportFile}
              className="hidden"
            />
          </div>
        </header>

        {backupStatus && (
          <div
            className="px-3.5 py-2 rounded-lg border text-[12px] font-mono-num"
            style={{
              borderColor: 'var(--hl-emerald)',
              backgroundColor: 'var(--hl-emerald-soft)',
              color: 'var(--fg-primary)',
            }}
          >
            {backupStatus}
          </div>
        )}

        {/* KPI Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[
            {
              label: 'Modules Completed',
              value: `${stats.completedModules}/${stats.totalModules}`,
              accent: 'var(--hl-sky)',
            },
            {
              label: 'Guided Steps Done',
              value: `${stats.doneSteps}/${stats.totalSteps}`,
              accent: 'var(--hl-emerald)',
            },
            {
              label: 'Practice Problems Solved',
              value: String(stats.solvedProblems),
              accent: 'var(--hl-amber)',
            },
            {
              label: 'Saved Bookmarks',
              value: String(stats.bookmarksCount),
              accent: 'var(--hl-purple)',
            },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-xl border p-4 space-y-1"
              style={{
                backgroundColor: 'var(--bg-panel)',
                borderColor: 'var(--border-grid)',
              }}
            >
              <div
                className="font-mono-num text-[10px] uppercase tracking-[0.12em]"
                style={{ color: 'var(--fg-muted)' }}
              >
                {kpi.label}
              </div>
              <div
                className="font-mono-num text-2xl font-semibold"
                style={{ color: kpi.accent }}
              >
                {kpi.value}
              </div>
            </div>
          ))}
        </section>

        {/* Continue + Bookmarks Row */}
        <section className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-4">
          <div
            className="rounded-xl border p-5 flex flex-col justify-between gap-4"
            style={{
              backgroundColor: 'var(--bg-panel)',
              borderColor: 'var(--border-strong)',
            }}
          >
            <div className="space-y-1.5">
              <div
                className="font-mono-num text-[10px] uppercase tracking-[0.14em]"
                style={{ color: 'var(--hl-sky)' }}
              >
                Continue Where You Left Off
              </div>
              <div className="flex items-center gap-2">
                <span
                  className="font-mono-num text-[11px] px-1.5 py-0.5 rounded border"
                  style={{
                    borderColor: 'var(--border-grid)',
                    color: 'var(--fg-secondary)',
                  }}
                >
                  {activeCourseCode}
                </span>
                <h2
                  className="text-lg font-semibold"
                  style={{ color: 'var(--fg-primary)' }}
                >
                  {currentModule.title}
                </h2>
              </div>
              <p
                className="text-[13px] leading-relaxed"
                style={{ color: 'var(--fg-secondary)' }}
              >
                {currentModule.beginnerSummary}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveWorkspaceTab('learn')
                  selectCourse(currentModule.courseCode, currentModule.id)
                }}
                className="h-9 px-4 rounded-lg inline-flex items-center gap-2 text-[12.5px] font-semibold cursor-pointer transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: 'var(--hl-sky)',
                  color: 'var(--hl-on-accent)',
                }}
              >
                <span>Resume Interactive Lab</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveWorkspaceTab('practice')
                  selectCourse(currentModule.courseCode, currentModule.id)
                }}
                className="h-9 px-3.5 rounded-lg border text-[12.5px] font-medium cursor-pointer transition-colors hover:bg-[var(--bg-hover)]"
                style={{
                  borderColor: 'var(--border-grid)',
                  color: 'var(--fg-primary)',
                }}
              >
                Jump to Practice
              </button>
            </div>
          </div>

          <div
            className="rounded-xl border p-5 space-y-3"
            style={{
              backgroundColor: 'var(--bg-panel)',
              borderColor: 'var(--border-grid)',
            }}
          >
            <div className="flex items-center justify-between">
              <div
                className="font-mono-num text-[10px] uppercase tracking-[0.14em] flex items-center gap-1.5"
                style={{ color: 'var(--fg-muted)' }}
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>Saved Bookmarks</span>
              </div>
              <span
                className="font-mono-num text-[10px]"
                style={{ color: 'var(--fg-muted)' }}
              >
                {bookmarks.length}
              </span>
            </div>

            {bookmarks.length === 0 ? (
              <p
                className="text-[12.5px] leading-relaxed py-4"
                style={{ color: 'var(--fg-muted)' }}
              >
                Bookmark any module inside its header bar to pin quick jump shortcuts
                here for exam review.
              </p>
            ) : (
              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                {bookmarks.map((bm) => (
                  <div
                    key={bm.id}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border"
                    style={{
                      borderColor: 'var(--border-grid)',
                      backgroundColor: 'var(--bg-elevated)',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => selectCourse(bm.courseCode, bm.moduleId)}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <span
                        className="font-mono-num text-[10px] mr-1.5"
                        style={{ color: 'var(--hl-sky)' }}
                      >
                        {bm.courseCode}
                      </span>
                      <span
                        className="text-[12px] truncate"
                        style={{ color: 'var(--fg-primary)' }}
                      >
                        {bm.label}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => removeBookmark(bm.id)}
                      aria-label="Remove bookmark"
                      className="p-1 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
                      style={{ color: 'var(--fg-muted)' }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Semesters Grid */}
        <section className="space-y-6">
          {semesters.map(({ sem, courses }) => (
            <div key={sem} className="space-y-3">
              <div className="flex items-center gap-3">
                <h2
                  className="font-mono-num text-[11px] uppercase tracking-[0.16em]"
                  style={{ color: 'var(--fg-muted)' }}
                >
                  Semester {sem}
                </h2>
                <div
                  className="h-px flex-1"
                  style={{ backgroundColor: 'var(--border-grid)' }}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {courses.map((course) => {
                  const mods = getModulesForCourse(course.code)
                  const pdfs = getMaterialsForCourse(course.code)
                  const totalSteps = mods.reduce(
                    (acc, m) => acc + m.guidedSteps.length,
                    0,
                  )
                  const doneSteps = mods.reduce(
                    (acc, m) =>
                      acc +
                      m.guidedSteps.filter((s) => !!completedStepIds[s.id]).length,
                    0,
                  )
                  const pct =
                    totalSteps > 0 ? Math.round((doneSteps / totalSteps) * 100) : 0

                  return (
                    <button
                      key={course.code}
                      type="button"
                      onClick={() => {
                        if (mods[0]) {
                          setActiveWorkspaceTab('learn')
                          selectCourse(course.code, mods[0].id)
                        }
                      }}
                      className="text-left rounded-xl border p-4 space-y-3 cursor-pointer transition-all hover:border-[var(--hl-sky)] hover:bg-[var(--bg-elevated)]"
                      style={{
                        backgroundColor: 'var(--bg-panel)',
                        borderColor:
                          course.code === activeCourseCode
                            ? 'var(--border-strong)'
                            : 'var(--border-grid)',
                      }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className="font-mono-num text-[10.5px] font-semibold"
                              style={{ color: 'var(--hl-sky)' }}
                            >
                              {course.code}
                            </span>
                            <span
                              className="font-mono-num text-[10px]"
                              style={{ color: 'var(--fg-muted)' }}
                            >
                              {course.credits}
                            </span>
                          </div>
                          <h3
                            className="text-[14.5px] font-semibold truncate"
                            style={{ color: 'var(--fg-primary)' }}
                          >
                            {course.name}
                          </h3>
                        </div>
                        {pdfs.length > 0 && (
                          <span
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-mono-num text-[9.5px] shrink-0"
                            style={{
                              backgroundColor: 'var(--hl-emerald-soft)',
                              color: 'var(--hl-emerald)',
                            }}
                          >
                            <FileText className="w-3 h-3" />
                            {pdfs.length}
                          </span>
                        )}
                      </div>

                      <p
                        className="text-[12px] line-clamp-2 leading-relaxed"
                        style={{ color: 'var(--fg-secondary)' }}
                      >
                        {course.summary}
                      </p>

                      <div className="space-y-1.5 pt-1">
                        <div className="flex items-center justify-between font-mono-num text-[10px]">
                          <span style={{ color: 'var(--fg-muted)' }}>
                            {mods.length} modules
                          </span>
                          <span style={{ color: 'var(--fg-secondary)' }}>
                            {pct}% guided ({doneSteps}/{totalSteps})
                          </span>
                        </div>
                        <div
                          className="h-1.5 w-full rounded-full overflow-hidden"
                          style={{ backgroundColor: 'var(--bg-canvas)' }}
                        >
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${pct}%`,
                              backgroundColor:
                                pct === 100 ? 'var(--hl-emerald)' : 'var(--hl-sky)',
                            }}
                          />
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </section>
      </div>
    </div>
  )
}
