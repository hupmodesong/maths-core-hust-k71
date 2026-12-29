import React, { useEffect, useMemo, useState } from 'react'
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Pause,
  Play,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react'
import type { PracticeProblem } from '../../types/curriculum'
import { UI_TEXT, pickText } from '../../data/i18n'
import { getModuleById } from '../../modules/registry'
import { useAppStore } from '../../store/useAppStore'
import { KaTeXBlock } from '../common/KaTeXBlock'
import { MathText } from '../common/MathText'
import {
  EXAM_PRESETS,
  buildExamSession,
  formatExamTimer,
  getExamCoursesWithProblems,
  getProblemsForScope,
  gradeExamSession,
  type ExamGradeSummary,
  type ExamPresetKind,
  type ExamScope,
} from '../../utils/examEngine'

type Stage = 'setup' | 'active' | 'results'

const INPUT_CHIPS = [
  { id: 'pi', latex: '\\pi', value: 'pi' },
  { id: 'sqrt', latex: '\\sqrt{\\;\\;}', value: 'sqrt()' },
  { id: 'exp', latex: 'e^x', value: 'exp(x)' },
  { id: 'ln', latex: '\\ln', value: 'log()' },
  { id: 'sin', latex: '\\sin x', value: 'sin(x)' },
  { id: 'half', latex: '\\tfrac{1}{2}', value: '1/2' },
]

export const ExamSimulatorView: React.FC = () => {
  const {
    language,
    mistakeProblemIds,
    markProblemSolved,
    markProblemMistake,
    clearMistakes,
    selectCourse,
  } = useAppStore()

  const courses = useMemo(() => getExamCoursesWithProblems(), [])
  const mistakeCount = useMemo(
    () => Object.values(mistakeProblemIds).filter(Boolean).length,
    [mistakeProblemIds],
  )

  const [stage, setStage] = useState<Stage>('setup')
  const [scope, setScope] = useState<ExamScope>('MI1111E')
  const [preset, setPreset] = useState<ExamPresetKind>('midterm')
  const [problems, setProblems] = useState<PracticeProblem[]>([])
  const [idx, setIdx] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [flagged, setFlagged] = useState<Record<string, boolean>>({})
  const [secondsLeft, setSecondsLeft] = useState(0)
  const [paused, setPaused] = useState(false)
  const [timedOut, setTimedOut] = useState(false)
  const [summary, setSummary] = useState<ExamGradeSummary | null>(null)
  const [openSolId, setOpenSolId] = useState<string | null>(null)

  const poolSize = useMemo(
    () => getProblemsForScope(scope, mistakeProblemIds).length,
    [scope, mistakeProblemIds],
  )

  const finishExam = (fromTimeout = false) => {
    const res = gradeExamSession(problems, answers)
    res.solvedIds.forEach((id) => markProblemSolved(id, true))
    res.missedIds.forEach((id) => markProblemMistake(id, true))
    setSummary(res)
    setTimedOut(fromTimeout)
    setOpenSolId(res.missedIds[0] ?? null)
    setStage('results')
  }

  useEffect(() => {
    if (stage !== 'active' || paused) return
    if (secondsLeft <= 0) {
      finishExam(true)
      return
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [stage, paused, secondsLeft])

  const startExamWith = (customProblems?: PracticeProblem[], customMinutes?: number) => {
    const cfg = EXAM_PRESETS[preset]
    const list =
      customProblems ??
      buildExamSession({
        scope,
        count: cfg.count,
        mistakeProblemIds,
      })
    if (list.length === 0) return
    const mins = customMinutes ?? Math.max(5, Math.round((cfg.minutes * list.length) / cfg.count))
    setProblems(list)
    setIdx(0)
    setAnswers({})
    setFlagged({})
    setSummary(null)
    setTimedOut(false)
    setPaused(false)
    setSecondsLeft(mins * 60)
    setStage('active')
  }

  if (stage === 'setup') {
    return (
      <div className="flex-1 overflow-y-auto bg-black px-4 sm:px-6 py-6">
        <div className="max-w-[920px] mx-auto space-y-6">
          <div className="space-y-1.5 border-b border-[#1a1a1a] pb-4">
            <h2 className="text-xl font-semibold text-white">
              {pickText(UI_TEXT.examSimulator, language)}
            </h2>
            <p className="text-[13px] text-[#8f8f8f] max-w-[65ch]">
              {pickText(UI_TEXT.examSimulatorDesc, language)}
            </p>
            <p className="text-[11px] text-[#737373]">
              {pickText(UI_TEXT.viExamNote, language)}
            </p>
          </div>

          {/* Scope selector */}
          <div className="space-y-2.5">
            <div className="text-[11.5px] font-medium text-[#a3a3a3]">1. Scope</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setScope('sem12')}
                className="text-left p-3 rounded-md border cursor-pointer transition-colors"
                style={{
                  borderColor: scope === 'sem12' ? '#58C4DD' : '#1f1f1f',
                  backgroundColor: scope === 'sem12' ? '#58C4DD12' : '#050505',
                }}
              >
                <div className="font-mono-num text-[10px] text-[#58C4DD]">HK 1–2</div>
                <div className="text-[12.5px] font-medium text-white">
                  {pickText(UI_TEXT.sem12Mixed, language)}
                </div>
                <div className="font-mono-num text-[10px] text-[#737373] mt-0.5">
                  {getProblemsForScope('sem12', mistakeProblemIds).length} Qs
                </div>
              </button>

              <button
                type="button"
                onClick={() => setScope('mistakes')}
                className="text-left p-3 rounded-md border cursor-pointer transition-colors"
                style={{
                  borderColor: scope === 'mistakes' ? '#FC6255' : '#1f1f1f',
                  backgroundColor: scope === 'mistakes' ? '#FC625512' : '#050505',
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-num text-[10px] text-[#FC6255]">Review</span>
                  {mistakeCount > 0 && (
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        e.stopPropagation()
                        clearMistakes()
                      }}
                      className="text-[#737373] hover:text-white"
                      title={pickText(UI_TEXT.clearMistakes, language)}
                    >
                      <Trash2 className="w-3 h-3" />
                    </span>
                  )}
                </div>
                <div className="text-[12.5px] font-medium text-white">
                  {pickText(UI_TEXT.mistakeQueue, language)}
                </div>
                <div className="font-mono-num text-[10px] text-[#737373] mt-0.5">
                  {mistakeCount} Qs
                </div>
              </button>

              {courses.map((c) => {
                const active = scope === c.code
                return (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => setScope(c.code)}
                    className="text-left p-3 rounded-md border cursor-pointer transition-colors"
                    style={{
                      borderColor: active ? '#83C167' : '#1f1f1f',
                      backgroundColor: active ? '#83C16712' : '#050505',
                    }}
                  >
                    <div className="font-mono-num text-[10px] text-[#83C167]">{c.code}</div>
                    <div className="text-[12.5px] font-medium text-white truncate">
                      {language === 'vi' && c.subtitleVi ? c.subtitleVi : c.name}
                    </div>
                    <div className="font-mono-num text-[10px] text-[#737373] mt-0.5">
                      {c.count} Qs
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Preset selector */}
          <div className="space-y-2.5">
            <div className="text-[11.5px] font-medium text-[#a3a3a3]">2. Format</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(
                [
                  ['sprint', pickText(UI_TEXT.sprintLabel, language)],
                  ['midterm', pickText(UI_TEXT.midtermLabel, language)],
                  ['final', pickText(UI_TEXT.finalLabel, language)],
                ] as const
              ).map(([key, label]) => {
                const cfg = EXAM_PRESETS[key]
                const active = preset === key
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPreset(key)}
                    className="text-left p-3 rounded-md border cursor-pointer transition-colors"
                    style={{
                      borderColor: active ? '#F4D03F' : '#1f1f1f',
                      backgroundColor: active ? '#F4D03F12' : '#050505',
                    }}
                  >
                    <div className="text-[13px] font-semibold text-white">{label}</div>
                    <div className="font-mono-num text-[11px] text-[#a3a3a3] mt-0.5">
                      {cfg.count} Qs · {cfg.minutes} min
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              disabled={poolSize === 0}
              onClick={() => startExamWith()}
              className="h-9 px-5 rounded-md bg-white text-black text-[12.5px] font-semibold cursor-pointer hover:opacity-90 disabled:opacity-35 disabled:cursor-not-allowed inline-flex items-center gap-1.5"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{pickText(UI_TEXT.startExam, language)}</span>
            </button>
            <span className="font-mono-num text-[11px] text-[#737373]">
              Pool: {poolSize} Qs
            </span>
          </div>
        </div>
      </div>
    )
  }

  if (stage === 'active') {
    const activeProb = problems[idx]
    const currentAns = activeProb ? (answers[activeProb.id] ?? '') : ''
    const answeredCount = problems.filter((p) => (answers[p.id] ?? '').trim().length > 0).length
    const mod = activeProb ? getModuleById(activeProb.moduleId) : null

    return (
      <div className="flex-1 min-h-0 flex flex-col bg-black overflow-hidden">
        {/* Sticky Exam Header */}
        <div className="px-4 py-2 border-b border-[#1a1a1a] bg-[#050505] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-3">
            <span
              className="font-mono-num text-[13px] font-semibold inline-flex items-center gap-1.5 px-2.5 py-1 rounded border"
              style={{
                borderColor: secondsLeft < 120 ? '#FC625566' : '#242424',
                color: secondsLeft < 120 ? '#FC6255' : '#F4D03F',
                backgroundColor: '#000000',
              }}
            >
              <Clock className="w-3.5 h-3.5" />
              {formatExamTimer(secondsLeft)}
            </span>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="h-7 w-7 rounded border border-[#242424] bg-black flex items-center justify-center text-[#a3a3a3] hover:text-white cursor-pointer"
              aria-label={paused ? pickText(UI_TEXT.play, language) : pickText(UI_TEXT.pause, language)}
            >
              {paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
            </button>
            <span className="font-mono-num text-[11px] text-[#808080]">
              {answeredCount}/{problems.length}
            </span>
          </div>

          <button
            type="button"
            onClick={() => finishExam(false)}
            className="h-7 px-3 rounded bg-white text-black text-[11.5px] font-semibold cursor-pointer hover:opacity-90"
          >
            {pickText(UI_TEXT.submitExam, language)}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5">
          <div className="max-w-[780px] mx-auto space-y-5">
            {/* Question pills */}
            <div className="flex flex-wrap gap-1.5">
              {problems.map((p, i) => {
                const isCur = i === idx
                const hasAns = (answers[p.id] ?? '').trim().length > 0
                const isFlag = !!flagged[p.id]
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setIdx(i)}
                    className="h-7 w-7 rounded border font-mono-num text-[11px] cursor-pointer relative transition-colors"
                    style={{
                      borderColor: isCur ? '#ffffff' : isFlag ? '#F4D03F66' : hasAns ? '#58C4DD66' : '#1f1f1f',
                      backgroundColor: isCur ? '#1e1e1e' : hasAns ? '#58C4DD18' : '#050505',
                      color: isCur ? '#ffffff' : hasAns ? '#58C4DD' : '#808080',
                    }}
                  >
                    {i + 1}
                    {isFlag && (
                      <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-[#F4D03F]" />
                    )}
                  </button>
                )
              })}
            </div>

            {activeProb && (
              <div className="rounded-lg border border-[#1f1f1f] bg-[#050505] p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[11px] text-[#808080]">
                    <span className="font-mono-num text-white font-semibold">Q{idx + 1}</span>
                    {mod && <span>· {mod.title}</span>}
                    <span className="px-1.5 py-0.5 rounded border border-[#242424] font-mono-num text-[10px]">
                      {activeProb.difficulty}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setFlagged((f) => ({ ...f, [activeProb.id]: !f[activeProb.id] }))
                    }
                    className="h-6 px-2 rounded border inline-flex items-center gap-1 text-[10.5px] cursor-pointer"
                    style={{
                      borderColor: flagged[activeProb.id] ? '#F4D03F66' : '#242424',
                      color: flagged[activeProb.id] ? '#F4D03F' : '#808080',
                    }}
                  >
                    <Flag className="w-3 h-3" />
                    {flagged[activeProb.id]
                      ? pickText(UI_TEXT.flaggedLabel, language)
                      : pickText(UI_TEXT.flagLabel, language)}
                  </button>
                </div>

                <p className="text-[14px] text-[#e5e5e5] leading-relaxed">
                  <MathText text={activeProb.promptText} />
                </p>

                {activeProb.promptLatex && (
                  <div className="p-3 rounded border border-[#1a1a1a] bg-black overflow-x-auto">
                    <KaTeXBlock math={activeProb.promptLatex} displayMode />
                  </div>
                )}

                {activeProb.kind === 'mcq' && activeProb.options ? (
                  <div className="space-y-2">
                    {activeProb.options.map((opt) => {
                      const picked = currentAns === opt.id
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setAnswers((a) => ({ ...a, [activeProb.id]: opt.id }))
                          }
                          className="w-full text-left px-3.5 py-2.5 rounded-md border flex items-center gap-3 cursor-pointer transition-colors"
                          style={{
                            borderColor: picked ? '#58C4DD' : '#242424',
                            backgroundColor: picked ? '#58C4DD16' : '#000000',
                          }}
                        >
                          <span
                            className="w-5 h-5 rounded-full border font-mono-num text-[10px] flex items-center justify-center shrink-0"
                            style={{
                              borderColor: picked ? '#58C4DD' : '#3a3a3a',
                              color: picked ? '#58C4DD' : '#808080',
                            }}
                          >
                            {opt.id}
                          </span>
                          <span className="text-[13px] text-white flex-1">
                            {opt.latex ? <KaTeXBlock math={opt.latex} /> : <MathText text={opt.label} />}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={currentAns}
                      onChange={(e) =>
                        setAnswers((a) => ({ ...a, [activeProb.id]: e.target.value }))
                      }
                      placeholder={pickText(UI_TEXT.answerPlaceholder, language)}
                      className="w-full h-9 px-3 rounded-md border border-[#2a2a2a] bg-black text-[13px] text-white font-mono-num outline-none focus:border-[#58C4DD]"
                    />
                    <div className="flex flex-wrap gap-1">
                      {INPUT_CHIPS.map((ch) => (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() =>
                            setAnswers((a) => ({
                              ...a,
                              [activeProb.id]: (a[activeProb.id] ?? '') + ch.value,
                            }))
                          }
                          className="h-6.5 px-2 rounded border border-[#242424] bg-[#0a0a0a] text-[11px] text-[#d4d4d4] hover:text-white hover:border-[#444444] cursor-pointer transition-colors"
                        >
                          <KaTeXBlock math={ch.latex} throttleMs={0} />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-[#1a1a1a]">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => setIdx((i) => Math.max(0, i - 1))}
                    className="h-8 px-3 rounded border border-[#242424] text-[11.5px] text-[#d4d4d4] hover:text-white disabled:opacity-30 cursor-pointer inline-flex items-center gap-1"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    {pickText(UI_TEXT.prev, language)}
                  </button>
                  <button
                    type="button"
                    disabled={idx >= problems.length - 1}
                    onClick={() => setIdx((i) => Math.min(problems.length - 1, i + 1))}
                    className="h-8 px-3 rounded border border-[#242424] text-[11.5px] text-[#d4d4d4] hover:text-white disabled:opacity-30 cursor-pointer inline-flex items-center gap-1"
                  >
                    {pickText(UI_TEXT.next, language)}
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  // Results & Review stage
  const missedProblems = summary
    ? summary.results.filter((r) => !r.grade.correct).map((r) => r.problem)
    : []

  return (
    <div className="flex-1 overflow-y-auto bg-black px-4 sm:px-6 py-6">
      <div className="max-w-[900px] mx-auto space-y-6">
        {timedOut && (
          <div className="px-3 py-2 rounded border border-[#F4D03F55] bg-[#F4D03F12] text-[12px] text-[#F4D03F]">
            {pickText(UI_TEXT.timeUpMsg, language)}
          </div>
        )}

        {summary && (
          <>
            <div className="rounded-lg border border-[#1f1f1f] bg-[#050505] p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-[11.5px] text-[#808080]">
                  {pickText(UI_TEXT.scoreSummary, language)}
                </div>
                <div className="flex items-baseline gap-3 font-mono-num">
                  <span
                    className="text-3xl font-semibold"
                    style={{
                      color:
                        summary.percent >= 80
                          ? '#83C167'
                          : summary.percent >= 50
                            ? '#F4D03F'
                            : '#FC6255',
                    }}
                  >
                    {summary.percent}%
                  </span>
                  <span className="text-[14px] text-[#a3a3a3]">
                    {summary.score}/{summary.total}
                  </span>
                </div>
                {missedProblems.length > 0 && (
                  <p className="text-[11px] text-[#808080]">
                    {pickText(UI_TEXT.addedToMistakes, language)}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {missedProblems.length > 0 && (
                  <button
                    type="button"
                    onClick={() => startExamWith(missedProblems, Math.max(5, missedProblems.length * 3))}
                    className="h-8.5 px-3.5 rounded-md border border-[#FC625566] bg-[#FC625514] text-[#FC6255] text-[12px] font-medium cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {pickText(UI_TEXT.retryMissed, language)} ({missedProblems.length})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setStage('setup')}
                  className="h-8.5 px-3.5 rounded-md bg-white text-black text-[12px] font-semibold cursor-pointer hover:opacity-90"
                >
                  {pickText(UI_TEXT.newExam, language)}
                </button>
              </div>
            </div>

            {/* Per-module breakdown */}
            <div className="space-y-2">
              <div className="text-[11.5px] font-medium text-[#a3a3a3]">
                {pickText(UI_TEXT.topicBreakdown, language)}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {summary.byModule.map((entry) => {
                  const mod = getModuleById(entry.moduleId)
                  const pct = Math.round((entry.correct / entry.total) * 100)
                  return (
                    <div
                      key={entry.moduleId}
                      className="p-2.5 rounded border border-[#1a1a1a] bg-[#050505] space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11.5px]">
                        <button
                          type="button"
                          onClick={() => {
                            if (mod) selectCourse(mod.courseCode, mod.id)
                          }}
                          className="text-white hover:text-[#58C4DD] truncate cursor-pointer"
                        >
                          {mod?.title ?? entry.moduleId}
                        </button>
                        <span className="font-mono-num text-[#a3a3a3] shrink-0">
                          {entry.correct}/{entry.total}
                        </span>
                      </div>
                      <div className="h-1 rounded-full bg-[#1a1a1a] overflow-hidden">
                        <div
                          className="h-full"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: pct === 100 ? '#83C167' : pct >= 50 ? '#F4D03F' : '#FC6255',
                          }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Detailed Question Review */}
            <div className="space-y-2">
              {summary.results.map((item, i) => {
                const open = openSolId === item.problem.id
                return (
                  <div
                    key={item.problem.id}
                    className="rounded-md border border-[#1f1f1f] bg-[#050505] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenSolId(open ? null : item.problem.id)}
                      className="w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-2 cursor-pointer hover:bg-[#0b0b0b]"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-5 h-5 rounded-full flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: item.grade.correct ? '#83C16722' : '#FC625522',
                            color: item.grade.correct ? '#83C167' : '#FC6255',
                          }}
                        >
                          {item.grade.correct ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                        </span>
                        <span className="font-mono-num text-[11px] text-[#808080] shrink-0">
                          Q{i + 1}
                        </span>
                        <span className="text-[12.5px] text-white truncate">
                          <MathText text={item.problem.promptText} />
                        </span>
                      </div>
                      <span className="font-mono-num text-[10.5px] text-[#737373] shrink-0">
                        {open ? pickText(UI_TEXT.hideSolution, language) : pickText(UI_TEXT.showSolution, language)}
                      </span>
                    </button>

                    {open && (
                      <div className="px-4 py-3 border-t border-[#1a1a1a] bg-black space-y-2.5 text-[12px]">
                        <KaTeXBlock math={item.problem.promptLatex} displayMode />
                        <div className="flex flex-wrap gap-4 text-[11.5px]">
                          <span className="text-[#a3a3a3]">
                            Yours:{' '}
                            <strong className="text-white">
                              {item.userAnswer ? <MathText text={item.userAnswer} /> : '—'}
                            </strong>
                          </span>
                          <span className="text-[#83C167]">
                            Answer:{' '}
                            <strong>
                              <MathText text={item.problem.expectedAnswer} />
                            </strong>
                          </span>
                        </div>
                        <p className="text-[#a3a3a3] leading-relaxed">
                          <MathText text={item.problem.solutionText} />
                        </p>
                        <div className="p-2.5 rounded border border-[#1a1a1a] bg-[#060606] overflow-x-auto">
                          <KaTeXBlock math={item.problem.solutionLatex} displayMode />
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
