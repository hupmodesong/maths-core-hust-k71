import React, { useMemo, useState } from 'react'
import { CheckCircle2, ChevronDown, HelpCircle, XCircle } from 'lucide-react'
import type { PracticeDifficulty, PracticeProblem } from '../../types/curriculum'
import { getProblemsForModule } from '../../data/practiceProblems'
import { gradePracticeAnswer, type GradeResult } from '../../math/practiceGrader'
import { exprToLatex } from '../../math/calculus'
import { useAppStore } from '../../store/useAppStore'
import { KaTeXBlock } from '../common/KaTeXBlock'

const DIFF_META: Record<PracticeDifficulty, { label: string; color: string; bg: string }> = {
  core: { label: 'Core', color: 'var(--hl-emerald)', bg: 'var(--hl-emerald-soft)' },
  exam: { label: 'Exam', color: 'var(--hl-amber)', bg: 'var(--hl-amber-soft)' },
  challenge: { label: 'Challenge', color: 'var(--hl-rose)', bg: 'var(--hl-rose-soft)' },
}

const ProblemCard: React.FC<{ problem: PracticeProblem; index: number }> = ({
  problem,
  index,
}) => {
  const solvedProblemIds = useAppStore((s) => s.solvedProblemIds)
  const markProblemSolved = useAppStore((s) => s.markProblemSolved)

  const [answer, setAnswer] = useState('')
  const [result, setResult] = useState<GradeResult | null>(null)
  const [revealedHints, setRevealedHints] = useState(0)
  const [showSolution, setShowSolution] = useState(false)

  const isSolved = !!solvedProblemIds[problem.id]
  const diff = DIFF_META[problem.difficulty]

  const previewLatex = useMemo(() => {
    if (problem.kind === 'mcq' || !answer.trim()) return ''
    try {
      return exprToLatex(answer.trim())
    } catch {
      return ''
    }
  }, [answer, problem.kind])

  const handleCheck = () => {
    const res = gradePracticeAnswer(problem, answer)
    setResult(res)
    if (res.correct) {
      markProblemSolved(problem.id, true)
    }
  }

  return (
    <article
      className="rounded-xl border p-4 sm:p-5 space-y-3.5 transition-colors"
      style={{
        backgroundColor: 'var(--bg-panel)',
        borderColor: isSolved ? 'var(--hl-emerald)' : 'var(--border-grid)',
      }}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className="font-mono-num text-[10.5px] font-semibold"
            style={{ color: 'var(--fg-muted)' }}
          >
            P{String(index + 1).padStart(2, '0')}
          </span>
          <span
            className="px-2 py-0.5 rounded font-mono-num text-[10px] uppercase tracking-wider font-medium"
            style={{ backgroundColor: diff.bg, color: diff.color }}
          >
            {diff.label}
          </span>
          <span
            className="font-mono-num text-[10px] uppercase"
            style={{ color: 'var(--fg-muted)' }}
          >
            {problem.kind}
          </span>
        </div>

        {isSolved && (
          <span
            className="inline-flex items-center gap-1 font-mono-num text-[10.5px] font-medium"
            style={{ color: 'var(--hl-emerald)' }}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Solved
          </span>
        )}
      </div>

      {/* Prompt */}
      <div className="space-y-2">
        <p
          className="text-[13.5px] leading-relaxed"
          style={{ color: 'var(--fg-primary)' }}
        >
          {problem.promptText}
        </p>
        <div
          className="rounded-lg border px-4 py-2.5 overflow-x-auto"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-grid)',
          }}
        >
          <KaTeXBlock math={problem.promptLatex} displayMode throttleMs={0} />
        </div>
      </div>

      {/* Answer Input */}
      {problem.kind === 'mcq' && problem.options ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {problem.options.map((opt) => {
            const selected = answer === opt.id
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setAnswer(opt.id)
                  setResult(null)
                }}
                className="text-left px-3 py-2 rounded-lg border text-[12.5px] cursor-pointer transition-colors hover:bg-[var(--bg-hover)] flex items-start gap-2"
                style={{
                  borderColor: selected ? 'var(--hl-sky)' : 'var(--border-grid)',
                  backgroundColor: selected ? 'var(--hl-sky-soft)' : 'var(--bg-elevated)',
                  color: 'var(--fg-primary)',
                }}
              >
                <span
                  className="font-mono-num text-[11px] font-semibold uppercase shrink-0"
                  style={{ color: selected ? 'var(--hl-sky)' : 'var(--fg-muted)' }}
                >
                  {opt.id}.
                </span>
                <span>{opt.label}</span>
              </button>
            )
          })}
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={answer}
              onChange={(e) => {
                setAnswer(e.target.value)
                setResult(null)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCheck()
              }}
              placeholder={
                problem.kind === 'numeric'
                  ? 'Enter number, fraction (e.g. 5/2), or pi/4, sqrt(2)...'
                  : `Enter expression in ${problem.variables?.join(', ') ?? 'x'}...`
              }
              className="flex-1 min-w-0 px-3 py-2 rounded-lg border font-mono-num text-[12.5px] outline-none focus:border-[var(--hl-sky)]"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-strong)',
                color: 'var(--fg-primary)',
              }}
            />
            <button
              type="button"
              onClick={handleCheck}
              className="px-4 py-2 rounded-lg text-[12.5px] font-semibold cursor-pointer transition-opacity hover:opacity-90 shrink-0"
              style={{
                backgroundColor: 'var(--hl-sky)',
                color: 'var(--hl-on-accent)',
              }}
            >
              Check Answer
            </button>
          </div>
          {previewLatex && (
            <div
              className="px-3 py-1 rounded-md text-[12px] flex items-center gap-2"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--fg-secondary)',
              }}
            >
              <span className="font-mono-num text-[10px] uppercase">Preview:</span>
              <KaTeXBlock math={previewLatex} throttleMs={0} />
            </div>
          )}
        </div>
      )}

      {problem.kind === 'mcq' && (
        <div>
          <button
            type="button"
            onClick={handleCheck}
            className="px-4 py-1.5 rounded-lg text-[12.5px] font-semibold cursor-pointer transition-opacity hover:opacity-90"
            style={{
              backgroundColor: 'var(--hl-sky)',
              color: 'var(--hl-on-accent)',
            }}
          >
            Check Answer
          </button>
        </div>
      )}

      {/* Feedback Banner */}
      {result && (
        <div
          className="px-3 py-2 rounded-lg border flex items-center gap-2 text-[12.5px]"
          style={{
            borderColor: result.correct ? 'var(--hl-emerald)' : 'var(--hl-rose)',
            backgroundColor: result.correct
              ? 'var(--hl-emerald-soft)'
              : 'var(--hl-rose-soft)',
            color: 'var(--fg-primary)',
          }}
        >
          {result.correct ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: 'var(--hl-emerald)' }} />
          ) : (
            <XCircle className="w-4 h-4 shrink-0" style={{ color: 'var(--hl-rose)' }} />
          )}
          <span>{result.feedback}</span>
        </div>
      )}

      {/* Hints & Solution */}
      <div className="flex flex-wrap items-center gap-3 pt-1">
        {revealedHints < problem.hints.length && (
          <button
            type="button"
            onClick={() => setRevealedHints((n) => n + 1)}
            className="inline-flex items-center gap-1 font-mono-num text-[11px] cursor-pointer hover:underline"
            style={{ color: 'var(--hl-amber)' }}
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Reveal Hint {revealedHints + 1}</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => setShowSolution((v) => !v)}
          className="inline-flex items-center gap-1 font-mono-num text-[11px] cursor-pointer hover:underline"
          style={{ color: 'var(--fg-secondary)' }}
        >
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform ${showSolution ? 'rotate-180' : ''}`}
          />
          <span>{showSolution ? 'Hide Solution' : 'Show Worked Solution'}</span>
        </button>
      </div>

      {revealedHints > 0 && (
        <ul className="space-y-1 pl-3 border-l-2" style={{ borderColor: 'var(--hl-amber)' }}>
          {problem.hints.slice(0, revealedHints).map((h, i) => (
            <li key={i} className="text-[12.5px]" style={{ color: 'var(--fg-secondary)' }}>
              <strong style={{ color: 'var(--hl-amber)' }}>Hint {i + 1}:</strong> {h}
            </li>
          ))}
        </ul>
      )}

      {showSolution && (
        <div
          className="rounded-lg border p-3.5 space-y-2"
          style={{
            borderColor: 'var(--border-grid)',
            backgroundColor: 'var(--bg-elevated)',
          }}
        >
          <div className="overflow-x-auto">
            <KaTeXBlock math={problem.solutionLatex} displayMode throttleMs={0} />
          </div>
          <p className="text-[12.5px] leading-relaxed" style={{ color: 'var(--fg-secondary)' }}>
            {problem.solutionText}
          </p>
        </div>
      )}
    </article>
  )
}

export const PracticeDeck: React.FC<{ moduleId: string }> = ({ moduleId }) => {
  const solvedProblemIds = useAppStore((s) => s.solvedProblemIds)
  const [filter, setFilter] = useState<'all' | PracticeDifficulty>('all')

  const problems = useMemo(() => getProblemsForModule(moduleId), [moduleId])
  const filtered = useMemo(
    () => (filter === 'all' ? problems : problems.filter((p) => p.difficulty === filter)),
    [problems, filter],
  )
  const solvedCount = useMemo(
    () => problems.filter((p) => !!solvedProblemIds[p.id]).length,
    [problems, solvedProblemIds],
  )
  const pct = problems.length > 0 ? Math.round((solvedCount / problems.length) * 100) : 0

  return (
    <section className="space-y-4">
      <div
        className="pb-3 border-b flex flex-wrap items-center justify-between gap-3"
        style={{ borderColor: 'var(--border-grid)' }}
      >
        <div className="space-y-1">
          <h2
            className="font-mono-num text-[11px] uppercase tracking-[0.16em]"
            style={{ color: 'var(--fg-secondary)' }}
          >
            HUST-Style Practice Problems ({solvedCount}/{problems.length} solved · {pct}%)
          </h2>
          <div
            className="h-1.5 w-48 rounded-full overflow-hidden"
            style={{ backgroundColor: 'var(--bg-elevated)' }}
          >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${pct}%`, backgroundColor: 'var(--hl-emerald)' }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'core', 'exam', 'challenge'] as const).map((tier) => {
            const active = filter === tier
            return (
              <button
                key={tier}
                type="button"
                onClick={() => setFilter(tier)}
                className="px-2.5 py-1 rounded-md border font-mono-num text-[10.5px] uppercase cursor-pointer transition-colors"
                style={{
                  borderColor: active ? 'var(--hl-sky)' : 'var(--border-grid)',
                  backgroundColor: active ? 'var(--hl-sky-soft)' : 'var(--bg-panel)',
                  color: active ? 'var(--hl-sky)' : 'var(--fg-secondary)',
                }}
              >
                {tier}
              </button>
            )
          })}
        </div>
      </div>

      <div className="space-y-3">
        {filtered.map((problem, idx) => (
          <ProblemCard key={problem.id} problem={problem} index={idx} />
        ))}
      </div>
    </section>
  )
}
