import React, { useEffect, useMemo, useState } from 'react'
import { Download, ExternalLink, FileText, Plus, Printer, X } from 'lucide-react'
import { HUST_K71_COURSES } from '../../data/syllabus'
import { getMaterialsForCourse } from '../../data/materials'
import { getFormulaAnatomyForModule } from '../../data/formulaAnatomies'
import { ALL_MODULES, getModulesForCourse } from '../../modules/registry'
import { KaTeXBlock } from '../common/KaTeXBlock'
import { MathText } from '../common/MathText'

type SheetLayout = '2col' | '1col'
type SheetFontSize = 'sm' | 'md' | 'lg'

interface SheetSections {
  formula: boolean
  theorems: boolean
  conditions: boolean
  worked: boolean
  glossary: boolean
  notes: boolean
}

const SECTION_META: Array<{ key: keyof SheetSections; label: string }> = [
  { key: 'formula', label: 'Main Formula' },
  { key: 'theorems', label: 'Key Theorems' },
  { key: 'conditions', label: 'Conditions' },
  { key: 'worked', label: 'Worked Steps' },
  { key: 'glossary', label: 'Glossary' },
  { key: 'notes', label: 'Short Notes' },
]

function renderPersonalNotesLine(line: string, idx: number) {
  const trimmed = line.trim()
  if (!trimmed) return <div key={idx} className="h-1" />
  if (trimmed.startsWith('$$') && trimmed.endsWith('$$') && trimmed.length > 4) {
    return (
      <div key={idx} className="overflow-x-auto">
        <KaTeXBlock math={trimmed.slice(2, -2).trim()} displayMode throttleMs={0} />
      </div>
    )
  }
  const parts = trimmed.split(/(\$[^$]+\$)/g)
  return (
    <p key={idx} className="leading-relaxed">
      {parts.map((part, pi) =>
        part.startsWith('$') && part.endsWith('$') && part.length > 2 ? (
          <KaTeXBlock key={pi} math={part.slice(1, -1)} throttleMs={0} />
        ) : (
          <React.Fragment key={pi}>{part}</React.Fragment>
        ),
      )}
    </p>
  )
}

export const CourseMaterialsView: React.FC<{ courseCode: string }> = ({
  courseCode,
}) => {
  const course = useMemo(
    () =>
      HUST_K71_COURSES.find((c) => c.code === courseCode) ?? HUST_K71_COURSES[0],
    [courseCode],
  )
  const pdfs = useMemo(() => getMaterialsForCourse(courseCode), [courseCode])
  const courseModules = useMemo(() => getModulesForCourse(courseCode), [courseCode])

  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    courseModules.map((m) => m.id),
  )
  const [extraCourseCode, setExtraCourseCode] = useState<string>('')
  const [extraModuleId, setExtraModuleId] = useState<string>('')

  const [sections, setSections] = useState<SheetSections>({
    formula: true,
    theorems: true,
    conditions: false,
    worked: false,
    glossary: false,
    notes: false,
  })
  const [layout, setLayout] = useState<SheetLayout>('2col')
  const [fontSize, setFontSize] = useState<SheetFontSize>('sm')
  const [customTitle, setCustomTitle] = useState<string>(
    `${course.code} — ${course.name}`,
  )
  const [personalNotes, setPersonalNotes] = useState<string>('')

  useEffect(() => {
    setSelectedIds(courseModules.map((m) => m.id))
    setCustomTitle(`${course.code} — ${course.name}`)
    setExtraCourseCode('')
    setExtraModuleId('')
  }, [course.code, course.name, courseModules])

  const otherCourses = useMemo(
    () => HUST_K71_COURSES.filter((c) => c.code !== course.code),
    [course.code],
  )
  const extraCourseModules = useMemo(
    () => (extraCourseCode ? getModulesForCourse(extraCourseCode) : []),
    [extraCourseCode],
  )

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds])
  const selectedModules = useMemo(
    () =>
      selectedIds
        .map((id) => ALL_MODULES.find((m) => m.id === id))
        .filter((m): m is NonNullable<typeof m> => Boolean(m)),
    [selectedIds],
  )
  const extraModules = useMemo(
    () => selectedModules.filter((m) => m.courseCode !== course.code),
    [selectedModules, course.code],
  )

  const toggleModule = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    )
  }

  const selectAllCourse = () => {
    setSelectedIds((prev) => {
      const otherIds = prev.filter((id) => {
        const m = ALL_MODULES.find((mod) => mod.id === id)
        return m && m.courseCode !== course.code
      })
      return [...courseModules.map((m) => m.id), ...otherIds]
    })
  }

  const clearAll = () => setSelectedIds([])

  const addExtraModule = () => {
    if (!extraModuleId) return
    setSelectedIds((prev) =>
      prev.includes(extraModuleId) ? prev : [...prev, extraModuleId],
    )
    setExtraModuleId('')
  }

  const addEntireExtraCourse = () => {
    if (!extraCourseCode) return
    const ids = getModulesForCourse(extraCourseCode).map((m) => m.id)
    setSelectedIds((prev) => {
      const seen = new Set(prev)
      const next = [...prev]
      for (const id of ids) {
        if (!seen.has(id)) {
          next.push(id)
          seen.add(id)
        }
      }
      return next
    })
  }

  const fontClass =
    fontSize === 'sm'
      ? 'print-font-sm text-[11px]'
      : fontSize === 'md'
        ? 'print-font-md text-[12px]'
        : 'print-font-lg text-[13.5px]'

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-black">
      {/* Slim Course PDFs strip */}
      <div className="no-print px-3 sm:px-4 py-1.5 border-b border-[#1a1a1a] flex flex-wrap items-center gap-2 shrink-0 bg-black">
        <div className="flex items-center gap-1.5 shrink-0">
          <FileText className="w-3.5 h-3.5 text-[#808080]" />
          <span className="text-[11.5px] font-medium text-[#d4d4d4]">
            PDFs · {course.code}
          </span>
        </div>

        {pdfs.length === 0 ? (
          <span className="text-[11px] text-[#737373]">
            None bundled — customize the study sheet below.
          </span>
        ) : (
          <div className="flex flex-wrap items-center gap-1.5">
            {pdfs.map((doc) => (
              <div
                key={doc.id}
                className="inline-flex items-center gap-1.5 pl-2 pr-1 py-0.5 rounded border border-[#1f1f1f] bg-[#080808] text-[11px]"
              >
                <span className="text-white truncate max-w-[180px]" title={doc.detail}>
                  {doc.title}
                </span>
                <a
                  href={doc.url}
                  target="_blank"
                  rel="noreferrer"
                  title="Open PDF"
                  aria-label={`Open ${doc.title}`}
                  className="p-0.5 rounded text-[#808080] hover:text-white hover:bg-[#1a1a1a]"
                >
                  <ExternalLink className="w-3 h-3" />
                </a>
                <a
                  href={doc.url}
                  download
                  title="Download PDF"
                  aria-label={`Download ${doc.title}`}
                  className="p-0.5 rounded text-[#a3a3a3] hover:text-white hover:bg-[#1a1a1a]"
                >
                  <Download className="w-3 h-3" />
                </a>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Desktop 2-pane Study Sheet workbench */}
      <div
        id="study-sheet-builder"
        className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden"
      >
        {/* Left Config Rail */}
        <aside className="no-print w-full lg:w-[300px] xl:w-[320px] shrink-0 border-b lg:border-b-0 lg:border-r border-[#1a1a1a] lg:overflow-y-auto px-3 py-2.5 space-y-3 bg-black">
          {/* Header + Print button */}
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#1a1a1a]">
            <div>
              <h2 className="text-[12.5px] font-semibold text-white">
                Study Sheet
              </h2>
              <div className="font-mono-num text-[11.5px] text-[#8a8a8a]">
                {selectedModules.length} selected · {layout === '2col' ? '2-col' : '1-col'} · {fontSize.toUpperCase()}
              </div>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="h-7 px-2.5 rounded inline-flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer transition-opacity hover:opacity-90 bg-white text-black shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / PDF</span>
            </button>
          </div>

          {/* Layout & Font Size on 1 compact row */}
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex rounded border border-[#242424] overflow-hidden">
              <button
                type="button"
                onClick={() => setLayout('2col')}
                className="px-2 py-1 text-[11px] cursor-pointer"
                style={{
                  backgroundColor: layout === '2col' ? '#ffffff' : '#000000',
                  color: layout === '2col' ? '#000000' : '#a3a3a3',
                }}
              >
                2-Col
              </button>
              <button
                type="button"
                onClick={() => setLayout('1col')}
                className="px-2 py-1 text-[11px] cursor-pointer border-l border-[#242424]"
                style={{
                  backgroundColor: layout === '1col' ? '#ffffff' : '#000000',
                  color: layout === '1col' ? '#000000' : '#a3a3a3',
                }}
              >
                1-Col
              </button>
            </div>

            <div className="inline-flex rounded border border-[#242424] overflow-hidden">
              {(['sm', 'md', 'lg'] as SheetFontSize[]).map((sz, i) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setFontSize(sz)}
                  className={`px-2 py-1 text-[11px] font-mono-num cursor-pointer ${i > 0 ? 'border-l border-[#242424]' : ''}`}
                  style={{
                    backgroundColor: fontSize === sz ? '#ffffff' : '#000000',
                    color: fontSize === sz ? '#000000' : '#a3a3a3',
                  }}
                >
                  {sz === 'sm' ? 'S' : sz === 'md' ? 'M' : 'L'}
                </button>
              ))}
            </div>
          </div>

          {/* Section toggles */}
          <div className="space-y-1">
            <div className="text-[12px] text-[#8a8a8a]">Include</div>
            <div className="flex flex-wrap gap-1">
              {SECTION_META.map((sec) => {
                const on = sections[sec.key]
                return (
                  <button
                    key={sec.key}
                    type="button"
                    onClick={() =>
                      setSections((prev) => ({ ...prev, [sec.key]: !prev[sec.key] }))
                    }
                    className="px-2.5 py-0.5 rounded-full border text-[12px] cursor-pointer transition-colors"
                    style={{
                      borderColor: on ? '#d4d4d4' : '#242424',
                      backgroundColor: on ? '#1a1a1a' : '#000000',
                      color: on ? '#ffffff' : '#808080',
                    }}
                  >
                    {sec.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Sheet Title */}
          <label className="space-y-1 block">
            <span className="text-[12px] text-[#8a8a8a]">Header title</span>
            <input
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder={`${course.code} — ${course.name}`}
              className="w-full h-7 px-2 rounded border bg-black text-[11.5px] text-white outline-none focus:border-white"
              style={{ borderColor: '#242424' }}
            />
          </label>

          {/* Lesson Checklist */}
          <div className="space-y-1.5 pt-2 border-t border-[#1a1a1a]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] text-[#8a8a8a]">
                Lessons ({course.code})
              </span>
              <div className="flex items-center gap-1.5 text-[12px]">
                <button
                  type="button"
                  onClick={selectAllCourse}
                  className="text-[#a3a3a3] hover:text-white cursor-pointer"
                >
                  All
                </button>
                <span className="text-[#333333]">·</span>
                <button
                  type="button"
                  onClick={clearAll}
                  className="text-[#a3a3a3] hover:text-white cursor-pointer"
                >
                  None
                </button>
              </div>
            </div>

            <div className="space-y-0.5 max-h-[210px] overflow-y-auto pr-0.5">
              {courseModules.map((mod) => {
                const checked = selectedSet.has(mod.id)
                return (
                  <label
                    key={mod.id}
                    className="flex items-center gap-2 px-1.5 py-1 rounded text-[11px] cursor-pointer transition-colors hover:bg-[#111111]"
                    style={{
                      color: checked ? '#ffffff' : '#808080',
                      backgroundColor: checked ? '#0e0e0e' : 'transparent',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleModule(mod.id)}
                      className="accent-white shrink-0"
                    />
                    <span className="truncate">{mod.title}</span>
                  </label>
                )
              })}
            </div>

            {/* Cross-course adder */}
            <div className="space-y-1.5 pt-1.5">
              <select
                value={extraCourseCode}
                onChange={(e) => {
                  setExtraCourseCode(e.target.value)
                  setExtraModuleId('')
                }}
                className="w-full h-7 px-2 rounded border bg-black text-[11px] text-white outline-none"
                style={{ borderColor: '#242424' }}
              >
                <option value="">+ Add from another course...</option>
                {otherCourses.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </select>

              {extraCourseCode && (
                <div className="flex flex-col gap-1">
                  <select
                    value={extraModuleId}
                    onChange={(e) => setExtraModuleId(e.target.value)}
                    className="w-full h-7 px-2 rounded border bg-black text-[11px] text-white outline-none"
                    style={{ borderColor: '#242424' }}
                  >
                    <option value="">Select lesson...</option>
                    {extraCourseModules.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.title}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={addExtraModule}
                      disabled={!extraModuleId}
                      className="flex-1 h-7.5 px-2.5 rounded border border-[#303030] text-[12px] inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40 text-white hover:bg-[#141414]"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add</span>
                    </button>
                    <button
                      type="button"
                      onClick={addEntireExtraCourse}
                      className="h-7.5 px-2.5 rounded border border-[#242424] text-[12px] cursor-pointer text-[#a3a3a3] hover:text-white hover:bg-[#141414]"
                    >
                      All {extraCourseCode}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {extraModules.length > 0 && (
              <div className="flex flex-wrap gap-1 pt-1">
                {extraModules.map((m) => (
                  <span
                    key={m.id}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#2e2e2e] bg-[#0c0c0c] text-[12px] text-[#d4d4d4]"
                  >
                    <span className="font-mono-num text-[11px] text-[#8a8a8a]">
                      {m.courseCode}
                    </span>
                    <span className="truncate max-w-[140px]"><MathText text={m.title} /></span>
                    <button
                      type="button"
                      onClick={() => toggleModule(m.id)}
                      aria-label={`Remove ${m.title}`}
                      className="text-[#808080] hover:text-white cursor-pointer"
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Personal Notes */}
          <label className="space-y-1 block pt-2 border-t border-[#1a1a1a]">
            <span className="text-[12px] text-[#8a8a8a]">
              Notes / LaTeX ($...$, $$...$$)
            </span>
            <textarea
              rows={2}
              value={personalNotes}
              onChange={(e) => setPersonalNotes(e.target.value)}
              placeholder="$$\int_0^\infty e^{-x^2}dx = \frac{\sqrt{\pi}}{2}$$"
              className="w-full px-2 py-1 rounded border bg-black text-[11px] font-mono-num text-white outline-none focus:border-white resize-y"
              style={{ borderColor: '#242424' }}
            />
          </label>
        </aside>

        {/* Right Live Monochrome Printable Preview */}
        <div className="flex-1 min-h-0 lg:overflow-y-auto px-3 sm:px-4 py-3 bg-black">
          <div
            className={`print-only-sheet rounded-lg border p-4 space-y-3 ${fontClass}`}
            style={{
              backgroundColor: '#000000',
              borderColor: '#1f1f1f',
            }}
          >
            <header className="border-b border-[#2a2a2a] pb-2 flex flex-wrap items-baseline justify-between gap-2">
              <h1 className="text-[1.2em] font-semibold tracking-tight text-white">
                {customTitle.trim() || `${course.code} — ${course.name}`}
              </h1>
              <span className="font-mono-num text-[0.78em] text-[#808080]">
                {selectedModules.length} lessons
              </span>
            </header>

            {personalNotes.trim() && (
              <div className="print-break-inside-avoid rounded border border-[#1f1f1f] bg-[#060606] px-2.5 py-1.5 space-y-0.5">
                <div className="text-[0.78em] text-[#808080]">Notes</div>
                {personalNotes.split('\n').map(renderPersonalNotesLine)}
              </div>
            )}

            {selectedModules.length === 0 ? (
              <div className="py-10 text-center text-[#808080]">
                Select at least one lesson to build your study sheet.
              </div>
            ) : (
              <div className={layout === '2col' ? 'print-sheet-2col' : 'space-y-2.5'}>
                {selectedModules.map((mod, idx) => {
                  const anatomy = mod.formulaAnatomy ?? getFormulaAnatomyForModule(mod.id)
                  return (
                    <article
                      key={mod.id}
                      className={`print-break-inside-avoid space-y-1 border rounded p-2.5 ${
                        layout === '2col' ? 'mb-2.5' : ''
                      }`}
                      style={{ borderColor: '#1f1f1f' }}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <div className="flex items-baseline gap-1.5 min-w-0">
                          <span className="font-mono-num text-[0.78em] text-[#808080] shrink-0">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <h3 className="text-[1.02em] font-semibold leading-snug text-white">
                            <MathText text={mod.title} />
                          </h3>
                        </div>
                        {mod.courseCode !== course.code && (
                          <span className="font-mono-num text-[0.74em] text-[#808080] shrink-0">
                            {mod.courseCode}
                          </span>
                        )}
                      </div>

                      {sections.notes && (
                        <p className="text-[0.9em] leading-snug text-[#a3a3a3]">
                          <MathText text={mod.beginnerSummary} />
                        </p>
                      )}

                      {sections.formula && anatomy && (
                        <div className="rounded border border-[#1a1a1a] bg-[#070707] px-2 py-0.5 overflow-x-auto">
                          <KaTeXBlock math={anatomy.fullLatex} displayMode throttleMs={0} />
                        </div>
                      )}

                      {sections.theorems && mod.theoryLatex.length > 0 && (
                        <div className="space-y-0.5">
                          {mod.theoryLatex.map((tex, ti) => (
                            <div key={ti} className="px-0.5 overflow-x-auto">
                              <KaTeXBlock math={tex} displayMode throttleMs={0} />
                            </div>
                          ))}
                        </div>
                      )}

                      {sections.worked && mod.workedDerivations && mod.workedDerivations.length > 0 && (
                        <div className="space-y-1 pt-1 border-t border-[#1a1a1a]">
                          {mod.workedDerivations.map((w, wi) => (
                            <div key={wi} className="overflow-x-auto">
                              <div className="text-[0.82em] text-[#808080]">
                                <MathText text={w.title} />
                              </div>
                              <KaTeXBlock math={w.latex} displayMode throttleMs={0} />
                            </div>
                          ))}
                        </div>
                      )}

                      {sections.conditions && mod.hypotheses.length > 0 && (
                        <ul className="list-disc list-inside text-[0.86em] space-y-0.5 pt-0.5 text-[#a3a3a3]">
                          {mod.hypotheses.map((h, hi) => (
                            <li key={hi}>
                              <MathText text={h} />
                            </li>
                          ))}
                        </ul>
                      )}

                      {sections.glossary && mod.glossary.length > 0 && (
                        <div className="flex flex-wrap gap-x-2.5 gap-y-0.5 pt-0.5 text-[0.84em] text-[#a3a3a3]">
                          {mod.glossary.map((g) => (
                            <span key={g.term}>
                              <strong className="text-white">
                                <MathText text={g.term} />:
                              </strong>{' '}
                              <MathText text={g.plainEnglish} />
                            </span>
                          ))}
                        </div>
                      )}
                    </article>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
