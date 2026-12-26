import { describe, expect, it } from 'vitest'
import katex from 'katex'
import { ALL_MODULES } from '../../modules/registry'
import {
  ALL_PRACTICE_PROBLEMS,
  getProblemsForModule,
} from '../../data/practiceProblems'
import { gradePracticeAnswer } from '../practiceGrader'

describe('Active learning practice engine', () => {
  it('covers all 78 modules with >= 3 curated problems each and unique IDs', () => {
    const ids = ALL_PRACTICE_PROBLEMS.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ALL_PRACTICE_PROBLEMS.length).toBeGreaterThanOrEqual(ALL_MODULES.length * 3)

    for (const m of ALL_MODULES) {
      const probs = getProblemsForModule(m.id)
      expect(probs.length, `Module ${m.id} needs >= 3 practice problems`).toBeGreaterThanOrEqual(3)
    }
  })

  it('validates every KaTeX prompt and solution string with throwOnError: true', () => {
    for (const p of ALL_PRACTICE_PROBLEMS) {
      expect(
        () => katex.renderToString(p.promptLatex, { displayMode: true, throwOnError: true, strict: false }),
        `Bad promptLatex in ${p.id}: ${p.promptLatex}`,
      ).not.toThrow()
      expect(
        () => katex.renderToString(p.solutionLatex, { displayMode: true, throwOnError: true, strict: false }),
        `Bad solutionLatex in ${p.id}: ${p.solutionLatex}`,
      ).not.toThrow()
    }
  })

  it('grades numeric, fraction, constant, symbolic, and MCQ answers accurately', () => {
    const numProb = getProblemsForModule('lhopital-rule').find((p) => p.id === 'lh-p2')!
    expect(gradePracticeAnswer(numProb, '0.5').correct).toBe(true)
    expect(gradePracticeAnswer(numProb, '1/2').correct).toBe(true)
    expect(gradePracticeAnswer(numProb, '2').correct).toBe(false)

    const piProb = getProblemsForModule('trig-substitution').find((p) => p.id === 'tsub-p3')!
    expect(gradePracticeAnswer(piProb, 'pi/4').correct).toBe(true)
    expect(gradePracticeAnswer(piProb, '0.7854').correct).toBe(true)

    const symProb = getProblemsForModule('derivative-geometry').find((p) => p.id === 'der-p1')!
    expect(gradePracticeAnswer(symProb, '3x^2 - 4').correct).toBe(true)
    expect(gradePracticeAnswer(symProb, '-4 + 3*x*x').correct).toBe(true)
    expect(gradePracticeAnswer(symProb, '3*x^2').correct).toBe(false)

    const mcqProb = getProblemsForModule('limits-epsilon-delta').find((p) => p.id === 'lim-p3')!
    expect(gradePracticeAnswer(mcqProb, 'b').correct).toBe(true)
    expect(gradePracticeAnswer(mcqProb, 'a').correct).toBe(false)
  })
})
