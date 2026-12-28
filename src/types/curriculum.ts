import type { ComponentType } from 'react'

export type CourseCategory =
  | 'Mathematics & Basic Sciences'
  | 'Core & Foundational'
  | 'Module 1: AI Engineering'
  | 'Module 2: Computational Data Science'
  | 'Module 3: Computational Science'

export type ManimColorKey = 'blue' | 'yellow' | 'green' | 'red' | 'purple' | 'teal'

export const MANIM_HEX: Record<ManimColorKey, string> = {
  blue: '#58C4DD',
  yellow: '#F4D03F',
  green: '#83C167',
  red: '#FC6255',
  purple: '#9A72AC',
  teal: '#5CD0B3',
}

export interface FormulaTermToken {
  id: string
  latex: string
  color: ManimColorKey
  label: string
  meaning: string
  visualHint?: string
}

export interface FormulaAnatomySpec {
  title: string
  fullLatex: string
  terms: FormulaTermToken[]
}

export interface WorkedStep {
  title: string
  latex: string
  explanation: string
}

export type ModuleKind = 'visual' | 'algebraic-lab' | 'chapter'

export interface CourseMaterial {
  id: string
  title: string
  kind: 'syllabus' | 'exercises' | 'solutions' | 'study-pack'
  url: string
  detail: string
}

export type PracticeDifficulty = 'core' | 'exam' | 'challenge'
export type PracticeKind = 'mcq' | 'numeric' | 'symbolic'

export interface PracticeOption {
  id: string
  label: string
  latex?: string
}

export interface PracticeProblem {
  id: string
  moduleId: string
  difficulty: PracticeDifficulty
  kind: PracticeKind
  promptText: string
  promptLatex: string
  options?: PracticeOption[]
  expectedAnswer: string
  variables?: string[]
  tolerance?: number
  hints: string[]
  solutionLatex: string
  solutionText: string
}

export interface CourseDefinition {
  no: number
  code: string
  name: string
  subtitleVi?: string
  credits: string
  semesters: number[]
  categories: CourseCategory[]
  summary: string
  summaryVi?: string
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

export type AppLanguage = 'en' | 'vi'

export interface BilingualText {
  en: string
  vi: string
}

export interface StoryStepSpec {
  id: string
  title: BilingualText
  body: BilingualText
  highlightTermId?: string
  applyState?: () => void
}

export interface VisualChallengeCheck {
  passed: boolean
  progress?: number
  status: BilingualText
}

export interface VisualChallengeSpec {
  id: string
  title: BilingualText
  goal: BilingualText
  hint: BilingualText
  setup?: () => void
  check: () => VisualChallengeCheck
  solve?: () => void
}

export interface ModuleInteractivePack {
  intuition?: BilingualText
  storySteps?: StoryStepSpec[]
  liveNarration?: () => BilingualText | null
  challenges?: VisualChallengeSpec[]
  subscribe?: (listener: () => void) => () => void
}

export interface MathModuleContract {
  id: string
  courseCode: string
  section?: string
  title: string
  subtitleVi?: string
  kind?: ModuleKind
  beginnerSummary: string
  formulaAnatomy?: FormulaAnatomySpec
  workedDerivations?: WorkedStep[]
  guidedSteps: GuidedStep[]
  glossary: GlossaryTerm[]
  theoryLatex: string[]
  hypotheses: string[]
  CanvasComponent: ComponentType
  ControlsComponent: ComponentType
}
