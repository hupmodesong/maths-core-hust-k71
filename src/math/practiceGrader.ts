import { compile, evaluate } from 'mathjs'
import type { PracticeProblem } from '../types/curriculum'

export interface GradeResult {
  correct: boolean
  feedback: string
  normalizedInput?: string
}

const PROBE_POINTS = [0.37, 0.73, 1.19, 1.61, 2.09, -0.43, -1.17]

function normalizeUserExpr(raw: string): string {
  return raw
    .trim()
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/π/g, 'pi')
    .replace(/√/g, 'sqrt')
    .replace(/\bln\(/g, 'log(')
}

export function gradePracticeAnswer(
  problem: PracticeProblem,
  rawAnswer: string,
): GradeResult {
  const input = rawAnswer.trim()
  if (!input) {
    return { correct: false, feedback: 'Please enter or select an answer first.' }
  }

  if (problem.kind === 'mcq') {
    const ok = input === problem.expectedAnswer
    return {
      correct: ok,
      feedback: ok
        ? 'Correct! Great reasoning.'
        : 'Not quite — try a hint or check the worked solution.',
    }
  }

  const normalized = normalizeUserExpr(input)
  const expectedNorm = normalizeUserExpr(problem.expectedAnswer)
  const tol = problem.tolerance ?? 1e-3

  if (problem.kind === 'numeric') {
    try {
      const userVal = Number(evaluate(normalized))
      const expectedVal = Number(evaluate(expectedNorm))
      if (!Number.isFinite(userVal)) {
        return {
          correct: false,
          feedback: 'Your expression did not evaluate to a finite real number.',
          normalizedInput: normalized,
        }
      }
      const err = Math.abs(userVal - expectedVal)
      const ok = err <= Math.max(tol, Math.abs(expectedVal) * tol)
      return {
        correct: ok,
        feedback: ok
          ? `Correct! (${userVal.toPrecision(4)})`
          : `Evaluated to ${userVal.toPrecision(4)}, which does not match the expected value.`,
        normalizedInput: normalized,
      }
    } catch {
      return {
        correct: false,
        feedback: 'Could not parse number or expression. Examples: 1/2, pi/4, sqrt(2), -3.5',
      }
    }
  }

  // Symbolic equivalence check across deterministic probe points
  try {
    const vars = problem.variables && problem.variables.length > 0 ? problem.variables : ['x']
    const userFn = compile(normalized)
    const expFn = compile(expectedNorm)
    let validSamples = 0
    let matchedSamples = 0

    for (let i = 0; i < PROBE_POINTS.length; i++) {
      const scope: Record<string, number> = {}
      vars.forEach((v, idx) => {
        scope[v] = PROBE_POINTS[(i + idx * 2) % PROBE_POINTS.length]
      })
      try {
        const uv = Number(userFn.evaluate(scope))
        const ev = Number(expFn.evaluate(scope))
        if (!Number.isFinite(uv) || !Number.isFinite(ev)) continue
        validSamples++
        if (Math.abs(uv - ev) <= Math.max(tol, Math.abs(ev) * tol)) {
          matchedSamples++
        }
      } catch {
        continue
      }
    }

    if (validSamples < 2) {
      return {
        correct: false,
        feedback: `Could not evaluate reliably in variable(s): ${vars.join(', ')}.`,
      }
    }

    const ok = matchedSamples === validSamples
    return {
      correct: ok,
      feedback: ok
        ? 'Correct! Symbolically equivalent to the target expression.'
        : 'Expressions differ at test points. Double-check signs, factors, or coefficients.',
      normalizedInput: normalized,
    }
  } catch {
    return {
      correct: false,
      feedback: 'Syntax error in expression. Use standard notation like x^2, sin(x), exp(x), 1/2.',
    }
  }
}
