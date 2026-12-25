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
}

export function getMaterialsForCourse(courseCode: string): CourseMaterial[] {
  return COURSE_MATERIALS[courseCode] ?? []
}
