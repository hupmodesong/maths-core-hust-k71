import type { CourseMaterial } from '../types/curriculum'

export const COURSE_MATERIALS: Record<string, CourseMaterial[]> = {
  MI1111E: [
    {
      id: 'cal1-syllabus',
      title: 'Calculus I Complete Syllabus',
      kind: 'syllabus',
      url: '/materials/Calculus_I_Syllabus.pdf',
      detail: 'Chapters 1–3 · Theory, Proofs & TikZ Diagrams',
    },
    {
      id: 'cal1-exercises',
      title: 'Calculus I Exercises',
      kind: 'exercises',
      url: '/materials/Calculus_I_Exercises.pdf',
      detail: '84 Original MI1111 Problems',
    },
    {
      id: 'cal1-solutions',
      title: 'Calculus I Solutions',
      kind: 'solutions',
      url: '/materials/Calculus_I_Solutions.pdf',
      detail: 'Step-by-Step Answer Key',
    },
  ],
  MI1141E: [
    {
      id: 'la-syllabus',
      title: 'Linear Algebra Complete Syllabus',
      kind: 'syllabus',
      url: '/materials/Linear_Algebra_Syllabus.pdf',
      detail: 'Chapters 1–5 · Proofs, Eigenvalues, Quadratic Forms & SVD',
    },
    {
      id: 'la-exercises',
      title: 'Linear Algebra Exercises',
      kind: 'exercises',
      url: '/materials/Linear_Algebra_Exercises.pdf',
      detail: '120 Original MI1141 Problems · Chapters 1–5',
    },
    {
      id: 'la-solutions',
      title: 'Linear Algebra Solutions',
      kind: 'solutions',
      url: '/materials/Linear_Algebra_Solutions.pdf',
      detail: 'Step-by-Step Answer Key',
    },
  ],
  MI1121E: [
    {
      id: 'cal2-study-pack',
      title: 'Calculus II Complete Study Pack',
      kind: 'study-pack',
      url: '/materials/Calculus_II_Study_Pack.pdf',
      detail: 'Gradients, Lagrange, Multiple Integrals, Green/Stokes/Gauss & Worked Problems',
    },
  ],
  MI1131E: [
    {
      id: 'cal3-study-pack',
      title: 'Calculus III Complete Study Pack',
      kind: 'study-pack',
      url: '/materials/Calculus_III_Study_Pack.pdf',
      detail: 'Series, Fourier, 1st/2nd Order ODEs, Laplace Transforms & Worked Problems',
    },
  ],
  MI3010E: [
    {
      id: 'dm-study-pack',
      title: 'Discrete Mathematics Study Pack',
      kind: 'study-pack',
      url: '/materials/Discrete_Math_Study_Pack.pdf',
      detail: 'Logic, Combinatorics, Recurrences, Number Theory, Graphs & Worked Problems',
    },
  ],
  MI3030E: [
    {
      id: 'ps-study-pack',
      title: 'Probability & Statistics Study Pack',
      kind: 'study-pack',
      url: '/materials/Prob_Stats_Study_Pack.pdf',
      detail: 'Bayes, Distributions, CLT, MLE, Hypothesis Tests, OLS & Worked Problems',
    },
  ],
}

export function getMaterialsForCourse(courseCode: string): CourseMaterial[] {
  return COURSE_MATERIALS[courseCode] ?? []
}
