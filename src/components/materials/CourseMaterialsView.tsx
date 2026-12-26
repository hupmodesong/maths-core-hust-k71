import React, { useMemo } from 'react'
import { Download, ExternalLink, FileText, Printer } from 'lucide-react'
import { HUST_K71_COURSES } from '../../data/syllabus'
import { getMaterialsForCourse } from '../../data/materials'
import { getFormulaAnatomyForModule } from '../../data/formulaAnatomies'
import { getModulesForCourse } from '../../modules/registry'
import { KaTeXBlock } from '../common/KaTeXBlock'

function kindBadgeLabel(kind: 'syllabus' | 'exercises' | 'solutions' | 'study-pack') {
  if (kind === 'syllabus') return 'Syllabus PDF'
  if (kind === 'exercises') return 'Exercises PDF'
  if (kind === 'solutions') return 'Solutions PDF'
  return 'Study Pack PDF'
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
  const modules = useMemo(() => getModulesForCourse(courseCode), [courseCode])

  return (
    <div className="space-y-8">
      {/* Downloadable PDFs */}
      <section className="no-print space-y-3">
        <div
          className="pb-2 border-b flex items-center justify-between gap-2"
          style={{ borderColor: 'var(--border-grid)' }}
        >
          <h2
            className="font-mono-num text-[11px] uppercase tracking-[0.16em]"
            style={{ color: 'var(--fg-secondary)' }}
          >
            Official Course PDFs — {course.code}
          </h2>
          <span
            className="font-mono-num text-[10.5px]"
            style={{ color: 'var(--fg-muted)' }}
          >
            {pdfs.length} file{pdfs.length === 1 ? '' : 's'}
          </span>
        </div>

        {pdfs.length === 0 ? (
          <div
            className="rounded-xl border p-5 text-[13px] leading-relaxed"
            style={{
              backgroundColor: 'var(--bg-panel)',
              borderColor: 'var(--border-grid)',
              color: 'var(--fg-secondary)',
            }}
          >
            Use the printable Study Sheet &amp; Formula Reference below to export a
            clean monochrome PDF for <strong>{course.name}</strong> ({course.code}).
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {pdfs.map((doc) => (
              <div
                key={doc.id}
                className="rounded-xl border p-4 flex flex-col justify-between gap-3"
                style={{
                  backgroundColor: 'var(--bg-panel)',
                  borderColor: 'var(--border-grid)',
                }}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <FileText
                      className="w-4 h-4 shrink-0"
                      style={{ color: 'var(--hl-emerald)' }}
                    />
                    <span
                      className="font-mono-num text-[9.5px] uppercase tracking-wider px-1.5 py-0.5 rounded"
                      style={{
                        backgroundColor: 'var(--hl-emerald-soft)',
                        color: 'var(--hl-emerald)',
                      }}
                    >
                      {kindBadgeLabel(doc.kind)}
                    </span>
                  </div>
                  <h3
                    className="text-[14px] font-semibold"
                    style={{ color: 'var(--fg-primary)' }}
                  >
                    {doc.title}
                  </h3>
                  <p
                    className="text-[12px] leading-relaxed"
                    style={{ color: 'var(--fg-secondary)' }}
                  >
                    {doc.detail}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <a
                    href={doc.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[12px] font-medium transition-colors hover:bg-[var(--bg-hover)]"
                    style={{
                      borderColor: 'var(--border-grid)',
                      color: 'var(--fg-primary)',
                    }}
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open PDF</span>
                  </a>
                  <a
                    href={doc.url}
                    download
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-opacity hover:opacity-90"
                    style={{
                      backgroundColor: 'var(--hl-sky)',
                      color: 'var(--hl-on-accent)',
                    }}
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* In-App Printable Study Sheet & Formula Reference (All 19 Courses) */}
      <section className="space-y-4">
        <div
          className="no-print pb-2 border-b flex flex-wrap items-center justify-between gap-3"
          style={{ borderColor: 'var(--border-grid)' }}
        >
          <div>
            <h2
              className="font-mono-num text-[11px] uppercase tracking-[0.16em]"
              style={{ color: 'var(--fg-secondary)' }}
            >
              Printable Study Sheet &amp; Formula Reference
            </h2>
            <p className="text-[12px] mt-0.5" style={{ color: 'var(--fg-muted)' }}>
              Auto-compiled from all {modules.length} modules in {course.code} — prints
              cleanly in monochrome A4 format.
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[12.5px] font-semibold cursor-pointer transition-opacity hover:opacity-90"
            style={{
              backgroundColor: 'var(--inv-bg)',
              color: 'var(--inv-fg)',
            }}
          >
            <Printer className="w-4 h-4" />
            <span>Print / Save as PDF</span>
          </button>
        </div>

        <div
          className="print-only-sheet rounded-xl border p-6 sm:p-8 space-y-6"
          style={{
            backgroundColor: 'var(--bg-panel)',
            borderColor: 'var(--border-grid)',
          }}
        >
          <header
            className="border-b pb-4 space-y-1"
            style={{ borderColor: 'var(--border-strong)' }}
          >
            <div
              className="font-mono-num text-[10px] uppercase tracking-[0.18em]"
              style={{ color: 'var(--fg-muted)' }}
            >
              HUST K71 Mathematics Studio · Study Sheet
            </div>
            <h1
              className="text-xl font-semibold tracking-tight"
              style={{ color: 'var(--fg-primary)' }}
            >
              {course.code} — {course.name}
            </h1>
            <p className="text-[12.5px]" style={{ color: 'var(--fg-secondary)' }}>
              {course.summary}
            </p>
          </header>

          <div className="space-y-6">
            {modules.map((mod, idx) => {
              const anatomy = mod.formulaAnatomy ?? getFormulaAnatomyForModule(mod.id)
              return (
                <article
                  key={mod.id}
                  className="print-break-inside-avoid space-y-2.5 pb-5 border-b last:border-b-0 last:pb-0"
                  style={{ borderColor: 'var(--border-grid)' }}
                >
                  <div className="flex items-baseline gap-2.5">
                    <span
                      className="font-mono-num text-[11px] font-semibold"
                      style={{ color: 'var(--fg-muted)' }}
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <h3
                      className="text-[15px] font-semibold"
                      style={{ color: 'var(--fg-primary)' }}
                    >
                      {mod.title}
                    </h3>
                  </div>

                  <p
                    className="text-[12.5px] leading-relaxed"
                    style={{ color: 'var(--fg-secondary)' }}
                  >
                    {mod.beginnerSummary}
                  </p>

                  {anatomy && (
                    <div
                      className="rounded-lg border px-4 py-2 overflow-x-auto"
                      style={{
                        borderColor: 'var(--border-grid)',
                        backgroundColor: 'var(--bg-elevated)',
                      }}
                    >
                      <KaTeXBlock math={anatomy.fullLatex} displayMode throttleMs={0} />
                    </div>
                  )}

                  {mod.theoryLatex.length > 0 && (
                    <div className="space-y-1.5">
                      {mod.theoryLatex.map((tex, ti) => (
                        <div
                          key={ti}
                          className="px-3 py-1 overflow-x-auto"
                        >
                          <KaTeXBlock math={tex} displayMode throttleMs={0} />
                        </div>
                      ))}
                    </div>
                  )}

                  {mod.hypotheses.length > 0 && (
                    <ul className="list-disc list-inside text-[12px] space-y-0.5" style={{ color: 'var(--fg-secondary)' }}>
                      {mod.hypotheses.map((h, hi) => (
                        <li key={hi}>{h}</li>
                      ))}
                    </ul>
                  )}

                  {mod.glossary.length > 0 && (
                    <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-[11.5px]" style={{ color: 'var(--fg-secondary)' }}>
                      {mod.glossary.map((g) => (
                        <span key={g.term}>
                          <strong style={{ color: 'var(--fg-primary)' }}>{g.term}:</strong>{' '}
                          {g.plainEnglish}
                        </span>
                      ))}
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        </div>
      </section>
    </div>
  )
}
