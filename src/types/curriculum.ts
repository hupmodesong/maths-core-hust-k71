import type { ComponentType } from 'react'

export type CourseCategory =
  | 'Mathematics & Basic Sciences'
  | 'Core & Foundational'
  | 'Module 1: AI Engineering'
  | 'Module 2: Computational Data Science'
  | 'Module 3: Computational Science'

export interface CourseMaterial {
  id: string
  title: string
  kind: 'syllabus' | 'exercises' | 'solutions'
  url: string
  detail: string
}

export interface CourseDefinition {
  no: number
  code: string
  name: string
  subtitleVi: string
  credits: string
  semesters: number[]
  categories: CourseCategory[]
  summary: string
}

export interface GuidedStep {
  id: string
  prompt: string
  hint: string
}

export interface GlossaryTerm {
  term: string
  symbol?: string
  plainEnglish: string
}

export type PresetTier = 'starter' | 'standard' | 'edge'

export interface MathPreset<TState = unknown> {
  id: string
  label: string
  tier: PresetTier
  description: string
  state: TState
}

export interface FormulaSlotOption {
  id: string
  latex: string
  correct: boolean
  feedback: string
}

export interface FormulaSlot {
  id: string
  label: string
  prompt: string
  hint: string
  beforeLatex?: string
  afterLatex?: string
  options: FormulaSlotOption[]
}

export interface FormulaBuilderSpec {
  title: string
  subtitle: string
  prefixLatex?: string
  suffixLatex?: string
  slots: FormulaSlot[]
  completedNote: string
}

export interface MathModuleContract {
  id: string
  courseCode: string
  title: string
  subtitleVi: string
  beginnerSummary: string
  guidedSteps: GuidedStep[]
  glossary: GlossaryTerm[]
  theoryLatex: string[]
  hypotheses: string[]
  CanvasComponent: ComponentType
  ControlsComponent: ComponentType
}
