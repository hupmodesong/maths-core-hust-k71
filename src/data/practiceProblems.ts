import type { PracticeProblem } from '../types/curriculum'
import { CALCULUS1_PROBLEMS } from './practice/calculus1'
import { LINEAR_ALGEBRA_PROBLEMS } from './practice/linearAlgebra'
import { CALCULUS23_PROBLEMS } from './practice/calculus23'
import { DISCRETE_PROB_PROBLEMS } from './practice/discreteProb'
import { UPPER_DIVISION_PROBLEMS } from './practice/upperDivision'

export const ALL_PRACTICE_PROBLEMS: PracticeProblem[] = [
  ...CALCULUS1_PROBLEMS,
  ...LINEAR_ALGEBRA_PROBLEMS,
  ...CALCULUS23_PROBLEMS,
  ...DISCRETE_PROB_PROBLEMS,
  ...UPPER_DIVISION_PROBLEMS,
]

export function getProblemsForModule(moduleId: string): PracticeProblem[] {
  return ALL_PRACTICE_PROBLEMS.filter((p) => p.moduleId === moduleId)
}
