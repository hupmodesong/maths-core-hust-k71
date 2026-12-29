import React, { useEffect, useMemo, useState } from 'react'
import { Check, Lightbulb, X } from 'lucide-react'
import type { MathModuleContract, PracticeDifficulty } from '../../types/curriculum'
import { ALL_PRACTICE_PROBLEMS, getProblemsForModule } from '../../data/practiceProblems'
import { getModulesForCourse } from '../../modules/registry'
import { gradePracticeAnswer } from '../../math/practiceGrader'
import { UI_TEXT, pickText } from '../../data/i18n'
import { useAppStore } from '../../store/useAppStore'
import { KaTeXBlock } from '../common/KaTeXBlock'
import { MathText } from '../common/MathText'

interface PracticeDrawerProps {
  module: MathModuleContract
}

const INPUT_CHIPS = [
  { id: 'pi', latex: '\\pi', value: 'pi' },
  { id: 'sqrt', latex: '\\sqrt{\\;\\;}', value: 'sqrt()' },
  { id: 'exp', latex: 'e^x', value: 'exp(x)' },
  { id: 'ln', latex: '\\ln', value: 'log()' },
  { id: 'sin', latex: '\\sin x', value: 'sin(x)' },
  { id: 'half', latex: '\\tfrac{1}{2}', value: '1/2' },
]

export const PracticeDrawer: React.FC<PracticeDrawerProps> = ({ module }) => {
  const practiceDrawerOpen = useAppStore((s) => s.practiceDrawerOpen)
  const setPracticeDrawerOpen = useAppStore((s) => s.setPracticeDrawerOpen)
  const language = useAppStore((s) => s.language)
  const solvedProblemIds = useAppStore((s) => s.solvedProblemIds)
  const markProblemSolved = useAppStore((s) => s.markProblemSolved)

  const { problems, isCourseFallback } = useMemo(() => {
    const direct = getProblemsForModule(module.id)
    if (direct.length > 0) return { problems: direct, isCourseFallback: false }
    const courseModIds = new Set(getModulesForCourse(module.courseCode).map((m) => m.id))
    const fallback = ALL_PRACTICE_PROBLEMS.filter((p) => courseModIds.has(p.moduleId))
    return { problems: fallback, isCourseFallback: true }
  }, [module.id, module.courseCode])

  const [diffFilter, setDiffFilter] = useState<'all' | PracticeDifficulty>('all')
  const [problemIdx, setProblemIdx] = useState(0)
  const [answer, setAnswer] = useState('')
  const [feedback, setFeedback] = useState<{ correct: boolean; text: string } | null>(null)
  const [hintLevel, setHintLevel] = useState(0)
  const [showSolution, setShowSolution] = useState(false)

  useEffect(() => {
    setDiffFilter('all')
    setProblemIdx(0)
    setAnswer('')
    setFeedback(null)
    setHintLevel(0)
    setShowSolution(false)
  }, [module.id])

  const filtered = useMemo(() => {
    if (diffFilter === 'all') return problems
    return problems.filter((p) => p.difficulty === diffFilter)
  }, [problems, diffFilter])

  const activeProblem = filtered[problemIdx] ?? filtered[0] ?? null

  useEffect(() => {
    setAnswer('')
    setFeedback(null)
    setHintLevel(0)
    setShowSolution(false)
  }, [activeProblem?.id])

  if (!practiceDrawerOpen) return null

  const solvedInSet = problems.filter((p) => solvedProblemIds[p.id]).length

  const handleCheck = () => {
    if (!activeProblem) return
    const res = gradePracticeAnswer(activeProblem, answer)
    setFeedback({ correct: res.correct, text: res.feedback })
    if (res.correct) {
      markProblemSolved(activeProblem.id, true)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end no-print">
      <div
        className="absolute inset-0 backdrop-blur-[2px] anim-backdrop-enter"
        style={{ backgroundColor: 'rgba(0, 0, 0, 0.72)' }}
        onClick={() => setPracticeDrawerOpen(false)}
      />

      <aside className="relative z-10 w-full max-w-[440px] h-full border-l border-[#242424] bg-[#040404] flex flex-col shadow-2xl anim-drawer-right">
        {/* Header */}
        <div className="px-4 py-2.5 border-b border-[#1a1a1a] flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-[13px] font-semibold text-white truncate">
                {pickText(UI_TEXT.practiceTitle, language)}
              </h2>
              <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded border border-[#242424] text-[#83c167]">
                {solvedInSet}/{problems.length}
              </span>
            </div>
            <div className="text-[10.5px] text-[#808080] truncate">{module.title}</div>
          </div>

          <button
            type="button"
            onClick={() => setPracticeDrawerOpen(false)}
            aria-label="Close practice drawer"
            className="h-7 w-7 rounded flex items-center justify-center text-[#a3a3a3] hover:text-white hover:bg-[#141414] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Language & Difficulty Controls */}
        <div className="px-4 py-2 border-b border-[#1a1a1a] space-y-1.5 shrink-0">
          {(language === 'vi' || isCourseFallback) && (
            <div className="text-[10.5px] text-[#a3a3a3]">
              {isCourseFallback
                ? pickText(UI_TEXT.courseFallbackNote, language)
                : pickText(UI_TEXT.viExamNote, language)}
            </div>
          )}

          {problems.length > 0 && (
            <div className="flex flex-wrap items-center gap-1">
              {(['all', 'core', 'exam', 'challenge'] as const).map((d) => {
                const label =
                  d === 'all'
                    ? UI_TEXT.allDiff
                    : d === 'core'
                      ? UI_TEXT.coreDiff
                      : d === 'exam'
                        ? UI_TEXT.examDiff
                        : UI_TEXT.challengeDiff
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      setDiffFilter(d)
                      setProblemIdx(0)
                    }}
                    className="h-5.5 px-2 rounded border text-[10.5px] cursor-pointer transition-colors"
                    style={{
                      backgroundColor: diffFilter === d ? '#ffffff' : '#0a0a0a',
                      color: diffFilter === d ? '#000000' : '#a3a3a3',
                      borderColor: diffFilter === d ? '#ffffff' : '#242424',
                    }}
                  >
                    {pickText(label, language)}
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
          {!activeProblem ? (
            <div className="py-10 text-center text-[12px] text-[#808080]">
              {pickText(UI_TEXT.noPracticeYet, language)}
            </div>
          ) : (
            <>
              {/* Problem Switcher Pills */}
              <div className="flex flex-wrap gap-1">
                {filtered.map((p, idx) => {
                  const isSolved = Boolean(solvedProblemIds[p.id])
                  const isActive = p.id === activeProblem.id
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setProblemIdx(idx)}
                      className="h-6 min-w-[26px] px-1.5 rounded border font-mono-num text-[10px] inline-flex items-center justify-center gap-0.5 cursor-pointer"
                      style={{
                        backgroundColor: isActive ? '#1b1b1b' : '#080808',
                        borderColor: isSolved
                          ? '#83c16766'
                          : isActive
                            ? '#58c4dd88'
                            : '#222222',
                        color: isSolved ? '#83c167' : isActive ? '#ffffff' : '#808080',
                      }}
                    >
                      {isSolved ? <Check className="w-2.5 h-2.5" /> : idx + 1}
                    </button>
                  )
                })}
              </div>

              {/* Prompt Card */}
              <div className="rounded-md border border-[#1f1f1f] bg-[#080808] p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-num text-[10px] text-[#a3a3a3]">
                    #{problemIdx + 1} · {activeProblem.difficulty} · {activeProblem.kind}
                  </span>
                  {solvedProblemIds[activeProblem.id] && (
                    <span className="font-mono-num text-[10px] text-[#83c167] inline-flex items-center gap-1">
                      <Check className="w-3 h-3" />
                      {pickText(UI_TEXT.solved, language)}
                    </span>
                  )}
                </div>
                <p className="text-[12.5px] leading-relaxed text-[#e5e5e5]">
                  <MathText text={activeProblem.promptText} />
                </p>
                {activeProblem.promptLatex && (
                  <div className="overflow-x-auto py-1 text-[0.95em]">
                    <KaTeXBlock math={activeProblem.promptLatex} displayMode throttleMs={0} />
                  </div>
                )}
              </div>

              {/* Answer Input */}
              {activeProblem.kind === 'mcq' && activeProblem.options ? (
                <div className="space-y-1.5">
                  {activeProblem.options.map((opt) => {
                    const selected = answer === opt.id
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setAnswer(opt.id)}
                        className="w-full text-left rounded border px-3 py-2 flex items-center gap-2.5 cursor-pointer transition-colors hover:bg-[#121212]"
                        style={{
                          borderColor: selected ? '#58c4dd' : '#222222',
                          backgroundColor: selected ? '#58c4dd14' : '#050505',
                        }}
                      >
                        <span className="font-mono-num text-[10.5px] w-5 h-5 rounded-full border border-[#333333] flex items-center justify-center shrink-0 text-white">
                          {opt.id}
                        </span>
                        <div className="text-[12px] text-[#e5e5e5] min-w-0 overflow-x-auto">
                          {opt.latex ? (
                            <KaTeXBlock math={opt.latex} throttleMs={0} />
                          ) : (
                            <MathText text={opt.label} />
                          )}
                        </div>
                      </button>
                    )
                  })}
                </div>
              ) : (
                <div className="space-y-1.5">
                  <input
                    type="text"
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleCheck()
                    }}
                    placeholder={pickText(UI_TEXT.answerPlaceholder, language)}
                    spellCheck={false}
                    className="w-full px-3 py-2 rounded border border-[#2a2a2a] bg-black font-mono-num text-[12px] text-white outline-none focus:border-[#58c4dd]"
                  />
                  <div className="flex flex-wrap gap-1">
                    {INPUT_CHIPS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setAnswer((a) => `${a}${c.value}`)}
                        className="px-2 py-0.5 rounded border border-[#222222] bg-[#0a0a0a] text-[10.5px] text-[#d4d4d4] hover:text-white hover:border-[#444444] cursor-pointer transition-colors"
                      >
                        <KaTeXBlock math={c.latex} throttleMs={0} />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCheck}
                  className="h-7 px-3 rounded bg-white text-black text-[11.5px] font-semibold cursor-pointer hover:opacity-90"
                >
                  {pickText(UI_TEXT.checkAnswer, language)}
                </button>
                {activeProblem.hints.length > 0 && hintLevel < activeProblem.hints.length && (
                  <button
                    type="button"
                    onClick={() => setHintLevel((h) => h + 1)}
                    className="h-7 px-2.5 rounded border border-[#2a2a2a] text-[11px] text-[#f4d03f] inline-flex items-center gap-1 cursor-pointer hover:bg-[#141414]"
                  >
                    <Lightbulb className="w-3 h-3" />
                    <span>
                      {pickText(UI_TEXT.hint, language)} ({hintLevel}/{activeProblem.hints.length})
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowSolution((s) => !s)}
                  className="h-7 px-2.5 rounded border border-[#2a2a2a] text-[11px] text-[#a3a3a3] hover:text-white cursor-pointer hover:bg-[#141414]"
                >
                  {pickText(showSolution ? UI_TEXT.hideSolution : UI_TEXT.showSolution, language)}
                </button>
              </div>

              {/* Feedback */}
              {feedback && (
                <div
                  className={`rounded border px-3 py-2 text-[11.5px] leading-snug anim-panel-reveal ${
                    feedback.correct ? 'anim-solve-pulse' : ''
                  }`}
                  style={{
                    borderColor: feedback.correct ? '#83c16766' : '#fc625566',
                    backgroundColor: feedback.correct ? '#83c16714' : '#fc625514',
                    color: feedback.correct ? '#83c167' : '#fc6255',
                  }}
                >
                  <strong className="mr-1.5">
                    {pickText(feedback.correct ? UI_TEXT.correctBadge : UI_TEXT.tryAgainBadge, language)}:
                  </strong>
                  <span>{feedback.text}</span>
                </div>
              )}

              {/* Hints */}
              {hintLevel > 0 && (
                <div className="space-y-1.5">
                  {activeProblem.hints.slice(0, hintLevel).map((h, i) => (
                    <div
                      key={i}
                      className="rounded border border-[#f4d03f33] bg-[#f4d03f0d] px-3 py-1.5 text-[11.5px] text-[#e5e5e5]"
                    >
                      <span className="font-mono-num text-[10px] text-[#f4d03f] mr-1.5">
                        {pickText(UI_TEXT.hint, language)} {i + 1}:
                      </span>
                      <MathText text={h} />
                    </div>
                  ))}
                </div>
              )}

              {/* Worked Solution */}
              {showSolution && (
                <div className="rounded border border-[#242424] bg-[#080808] p-3 space-y-2">
                  <div className="text-[11px] font-medium text-[#58c4dd]">
                    {pickText(UI_TEXT.workedDerivation, language)}
                  </div>
                  <div className="overflow-x-auto text-[0.92em]">
                    <KaTeXBlock math={activeProblem.solutionLatex} displayMode throttleMs={0} />
                  </div>
                  <p className="text-[11.5px] text-[#c4c4c4] leading-relaxed">
                    <MathText text={activeProblem.solutionText} />
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </aside>
    </div>
  )
}
