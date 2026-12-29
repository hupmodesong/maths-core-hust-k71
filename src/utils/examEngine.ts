import type { PracticeProblem } from '../types/curriculum'
import { ALL_PRACTICE_PROBLEMS } from '../data/practiceProblems'
import { HUST_K71_COURSES } from '../data/syllabus'
import { getModulesForCourse } from '../modules/registry'
import { gradePracticeAnswer, type GradeResult } from '../math/practiceGrader'

export type ExamPresetKind = 'sprint' | 'midterm' | 'final'
export type ExamScope = 'sem12' | 'mistakes' | string

export const EXAM_PRESETS: Record<
  ExamPresetKind,
  { count: number; minutes: number }
> = {
  sprint: { count: 5, minutes: 12 },
  midterm: { count: 8, minutes: 25 },
  final: { count: 12, minutes: 45 },
}

export function getCourseCodeForModule(moduleId: string): string | null {
  for (const c of HUST_K71_COURSES) {
    if (getModulesForCourse(c.code).some((m) => m.id === moduleId)) {
      return c.code
    }
  }
  return null
}

export function getExamCoursesWithProblems(): Array<{
  code: string
  name: string
  subtitleVi?: string
  count: number
}> {
  return HUST_K71_COURSES.map((c) => {
    const modIds = new Set(getModulesForCourse(c.code).map((m) => m.id))
    const count = ALL_PRACTICE_PROBLEMS.filter((p) => modIds.has(p.moduleId)).length
    return { code: c.code, name: c.name, subtitleVi: c.subtitleVi, count }
  }).filter((entry) => entry.count > 0)
}

export function getProblemsForScope(
  scope: ExamScope,
  mistakeProblemIds: Record<string, boolean>,
): PracticeProblem[] {
  if (scope === 'mistakes') {
    return ALL_PRACTICE_PROBLEMS.filter((p) => mistakeProblemIds[p.id])
  }
  if (scope === 'sem12') {
    const codes = new Set(['MI1111E', 'MI1141E', 'MI1121E', 'MI1131E'])
    const modIds = new Set(
      [...codes].flatMap((code) => getModulesForCourse(code).map((m) => m.id)),
    )
    return ALL_PRACTICE_PROBLEMS.filter((p) => modIds.has(p.moduleId))
  }
  const modIds = new Set(getModulesForCourse(scope).map((m) => m.id))
  return ALL_PRACTICE_PROBLEMS.filter((p) => modIds.has(p.moduleId))
}

function seededRand(seed: number): () => number {
  let s = (seed >>> 0) || 1
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 0xffffffff
  }
}

export function buildExamSession(opts: {
  scope: ExamScope
  count: number
  mistakeProblemIds: Record<string, boolean>
  seed?: number
}): PracticeProblem[] {
  const pool = [...getProblemsForScope(opts.scope, opts.mistakeProblemIds)]
  if (pool.length <= opts.count) return pool

  const rng = opts.seed !== undefined ? seededRand(opts.seed) : Math.random

  // Shuffle within difficulty buckets, then round-robin across modules for balanced coverage
  const shuffle = <T,>(arr: T[]): T[] => {
    const copy = [...arr]
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1))
      const tmp = copy[i]
      copy[i] = copy[j]
      copy[j] = tmp
    }
    return copy
  }

  const byMod = new Map<string, PracticeProblem[]>()
  for (const p of shuffle(pool)) {
    const list = byMod.get(p.moduleId) ?? []
    list.push(p)
    byMod.set(p.moduleId, list)
  }

  const queues = shuffle([...byMod.values()])
  const picked: PracticeProblem[] = []
  let round = 0
  while (picked.length < opts.count) {
    let addedAny = false
    for (const q of queues) {
      if (picked.length >= opts.count) break
      if (round < q.length) {
        picked.push(q[round])
        addedAny = true
      }
    }
    if (!addedAny) break
    round++
  }

  return picked
}

export interface GradedExamItem {
  problem: PracticeProblem
  userAnswer: string
  grade: GradeResult
}

export interface ExamGradeSummary {
  score: number
  total: number
  percent: number
  results: GradedExamItem[]
  missedIds: string[]
  solvedIds: string[]
  byModule: Array<{ moduleId: string; correct: number; total: number }>
}

export function gradeExamSession(
  problems: PracticeProblem[],
  answers: Record<string, string>,
): ExamGradeSummary {
  const results: GradedExamItem[] = []
  const missedIds: string[] = []
  const solvedIds: string[] = []
  const modStats = new Map<string, { correct: number; total: number }>()

  let score = 0
  for (const problem of problems) {
    const userAnswer = answers[problem.id] ?? ''
    const grade = gradePracticeAnswer(problem, userAnswer)
    results.push({ problem, userAnswer, grade })
    const entry = modStats.get(problem.moduleId) ?? { correct: 0, total: 0 }
    entry.total++
    if (grade.correct) {
      score++
      entry.correct++
      solvedIds.push(problem.id)
    } else {
      missedIds.push(problem.id)
    }
    modStats.set(problem.moduleId, entry)
  }

  const total = problems.length
  const percent = total > 0 ? Math.round((score / total) * 100) : 0
  const byModule = [...modStats.entries()].map(([moduleId, st]) => ({
    moduleId,
    correct: st.correct,
    total: st.total,
  }))

  return { score, total, percent, results, missedIds, solvedIds, byModule }
}

export function formatExamTimer(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds))
  const m = Math.floor(clamped / 60)
  const s = clamped % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}
