import React, { useMemo } from 'react'
import { ArrowRight, Bookmark, FileText, Trash2 } from 'lucide-react'
import { HUST_K71_COURSES } from '../../data/syllabus'
import { getMaterialsForCourse } from '../../data/materials'
import { ALL_MODULES, getModuleById, getModulesForCourse } from '../../modules/registry'
import { useAppStore } from '../../store/useAppStore'

export const CourseOverviewDashboard: React.FC = () => {
  const {
    activeCourseCode,
    activeModuleId,
    bookmarks,
    selectCourse,
    setActiveWorkspaceTab,
    removeBookmark,
  } = useAppStore()

  const currentModule = useMemo(
    () => getModuleById(activeModuleId) ?? ALL_MODULES[0],
    [activeModuleId],
  )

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

  return (
    <div
      className="flex-1 overflow-y-auto"
      style={{ backgroundColor: '#000000' }}
    >
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9 space-y-8 pb-20">
        {/* Header */}
        <header
          className="border-b pb-5 space-y-1"
          style={{ borderColor: '#1f1f1f' }}
        >
          <div className="text-[12px] text-[#737373]">
            19 courses · {ALL_MODULES.length} modules
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
            Curriculum
          </h1>
        </header>

        {/* Continue + optional Bookmarks */}
        <section
          className={`grid gap-4 ${
            bookmarks.length > 0
              ? 'grid-cols-1 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]'
              : 'grid-cols-1'
          }`}
        >
          <div
            className="rounded-xl border p-5 flex flex-col justify-between gap-4"
            style={{ backgroundColor: '#000000', borderColor: '#262626' }}
          >
            <div className="space-y-1.5">
              <div className="text-[11.5px] text-[#737373]">Continue</div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="font-mono-num text-[11px] px-1.5 py-0.5 rounded border text-[#a3a3a3]"
                  style={{ borderColor: '#1f1f1f' }}
                >
                  {activeCourseCode}
                </span>
                <h2 className="text-lg font-semibold text-white">
                  {currentModule.title}
                </h2>
              </div>
              <p className="text-[13px] leading-relaxed text-[#a3a3a3] max-w-2xl">
                {currentModule.beginnerSummary}
              </p>
            </div>
            <div>
              <button
                type="button"
                onClick={() => {
                  setActiveWorkspaceTab('learn')
                  selectCourse(currentModule.courseCode, currentModule.id)
                }}
                className="h-9 px-4 rounded-lg inline-flex items-center gap-2 text-[12.5px] font-semibold cursor-pointer transition-opacity hover:opacity-90 bg-white text-black"
              >
                <span>Resume lesson</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {bookmarks.length > 0 && (
            <div
              className="rounded-xl border p-5 space-y-3"
              style={{ backgroundColor: '#000000', borderColor: '#1f1f1f' }}
            >
              <div className="flex items-center justify-between">
                <div className="text-[12px] text-[#737373] flex items-center gap-1.5">
                  <Bookmark className="w-3.5 h-3.5" />
                  <span>Saved bookmarks</span>
                </div>
                <span className="font-mono-num text-[10.5px] text-[#666666]">
                  {bookmarks.length}
                </span>
              </div>
              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                {bookmarks.map((bm) => (
                  <div
                    key={bm.id}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border"
                    style={{ borderColor: '#1f1f1f', backgroundColor: '#050505' }}
                  >
                    <button
                      type="button"
                      onClick={() => selectCourse(bm.courseCode, bm.moduleId)}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <span className="font-mono-num text-[10px] mr-1.5 text-[#a3a3a3]">
                        {bm.courseCode}
                      </span>
                      <span className="text-[12px] truncate text-white">
                        {bm.label}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => removeBookmark(bm.id)}
                      aria-label="Remove bookmark"
                      className="p-1 rounded hover:bg-[#141414] cursor-pointer text-[#666666] hover:text-white"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Semesters Grid */}
        <section className="space-y-7">
          {semesters.map(({ sem, courses }) => (
            <div key={sem} className="space-y-3">
              <div className="flex items-center gap-3">
                <h2 className="text-[12.5px] font-medium text-[#737373]">
                  Semester {sem}
                </h2>
                <div className="h-px flex-1 bg-[#1a1a1a]" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {courses.map((course) => {
                  const mods = getModulesForCourse(course.code)
                  const pdfs = getMaterialsForCourse(course.code)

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
                      className="text-left rounded-xl border p-4 space-y-2.5 cursor-pointer transition-all hover:border-white hover:bg-[#0a0a0a]"
                      style={{
                        backgroundColor: '#000000',
                        borderColor:
                          course.code === activeCourseCode ? '#404040' : '#1f1f1f',
                      }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono-num text-[10.5px] font-semibold text-[#a3a3a3]">
                              {course.code}
                            </span>
                            <span className="font-mono-num text-[10px] text-[#555555]">
                              {course.credits}
                            </span>
                          </div>
                          <h3 className="text-[14.5px] font-semibold truncate text-white">
                            {course.name}
                          </h3>
                        </div>
                        {pdfs.length > 0 && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-mono-num text-[9.5px] shrink-0 border border-[#1f1f1f] text-[#a3a3a3]">
                            <FileText className="w-3 h-3" />
                            {pdfs.length}
                          </span>
                        )}
                      </div>

                      <p className="text-[12px] line-clamp-2 leading-relaxed text-[#737373]">
                        {course.summary}
                      </p>

                      <div className="font-mono-num text-[10.5px] text-[#555555] pt-0.5">
                        {mods.length} modules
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
