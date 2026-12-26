import React from 'react'
import { ArrowRight, CheckCircle2 } from 'lucide-react'
import type {
  FormulaAnatomySpec,
  GlossaryTerm,
  GuidedStep,
  MathModuleContract,
  WorkedStep,
} from '../../types/curriculum'
import { useAppStore } from '../../store/useAppStore'
import { getUpperDivSimConfig } from './upperDivisionSimEngine'
import {
  UpperDivisionSimCanvas,
  UpperDivisionSimControls,
} from './UpperDivisionSimCanvas'

export interface SyllabusChapterSpec {
  id: string
  courseCode: string
  title: string
  beginnerSummary: string
  formulaAnatomy: FormulaAnatomySpec
  workedDerivations: WorkedStep[]
  guidedSteps: GuidedStep[]
  glossary: GlossaryTerm[]
  theoryLatex: string[]
  hypotheses: string[]
  linkedVisualizerId: string
  linkedVisualizerLabel: string
  takeaways: string[]
}

export function createSyllabusChapterModule(spec: SyllabusChapterSpec): MathModuleContract {
  const hasSim = !!getUpperDivSimConfig(spec.id)

  const ChapterCanvas: React.FC = () => {
    const selectCourse = useAppStore((s) => s.selectCourse)
    const setActiveWorkspaceTab = useAppStore((s) => s.setActiveWorkspaceTab)

    if (hasSim) {
      return <UpperDivisionSimCanvas chapterId={spec.id} />
    }

    return (
      <div
        className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-4"
        style={{ backgroundColor: 'var(--bg-stage)' }}
      >
        <p
          className="text-[14px] max-w-xl leading-relaxed"
          style={{ color: 'var(--fg-secondary)' }}
        >
          {spec.beginnerSummary}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setActiveWorkspaceTab('theory')}
            className="px-3.5 py-2 rounded-lg border text-[12.5px] font-medium cursor-pointer"
            style={{
              borderColor: 'var(--border-strong)',
              color: 'var(--fg-primary)',
            }}
          >
            Read Derivations &amp; Proofs
          </button>
          <button
            type="button"
            onClick={() => selectCourse(spec.courseCode, spec.linkedVisualizerId)}
            className="px-3.5 py-2 rounded-lg text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            style={{
              backgroundColor: 'var(--hl-sky)',
              color: 'var(--hl-on-accent)',
            }}
          >
            <span>Open {spec.linkedVisualizerLabel}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    )
  }

  const ChapterControls: React.FC = () => {
    const selectCourse = useAppStore((s) => s.selectCourse)
    const setActiveWorkspaceTab = useAppStore((s) => s.setActiveWorkspaceTab)

    return (
      <div className="space-y-4">
        {hasSim && <UpperDivisionSimControls chapterId={spec.id} />}

        <div
          className="pt-3 border-t space-y-2"
          style={{ borderColor: 'var(--border-grid)' }}
        >
          <div
            className="font-mono-num text-[10px] uppercase tracking-wider"
            style={{ color: 'var(--fg-muted)' }}
          >
            Core Syllabus Takeaways
          </div>
          <ul className="space-y-2">
            {spec.takeaways.map((t, i) => (
              <li
                key={i}
                className="flex items-start gap-2 text-[12px] leading-relaxed"
                style={{ color: 'var(--fg-secondary)' }}
              >
                <CheckCircle2
                  className="w-3.5 h-3.5 shrink-0 mt-0.5"
                  style={{ color: 'var(--hl-emerald)' }}
                />
                <span>{t}</span>
              </li>
            ))}
          </ul>
        </div>

        <div
          className="pt-3 border-t space-y-2"
          style={{ borderColor: 'var(--border-grid)' }}
        >
          <div
            className="font-mono-num text-[10px] uppercase tracking-wider"
            style={{ color: 'var(--fg-muted)' }}
          >
            Next Step
          </div>
          <button
            type="button"
            onClick={() => setActiveWorkspaceTab('theory')}
            className="w-full px-3 py-2 rounded-lg border text-left text-[12px] flex items-center justify-between gap-2 cursor-pointer transition-colors hover:bg-[var(--bg-hover)]"
            style={{
              borderColor: 'var(--border-grid)',
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--fg-primary)',
            }}
          >
            <span className="truncate">Read Step-by-Step Derivations</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--hl-amber)' }} />
          </button>
          <button
            type="button"
            onClick={() => selectCourse(spec.courseCode, spec.linkedVisualizerId)}
            className="w-full px-3 py-2 rounded-lg border text-left text-[12px] flex items-center justify-between gap-2 cursor-pointer transition-colors hover:bg-[var(--bg-hover)]"
            style={{
              borderColor: 'var(--border-grid)',
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--fg-primary)',
            }}
          >
            <span className="truncate">Open {spec.linkedVisualizerLabel}</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--hl-sky)' }} />
          </button>
        </div>
      </div>
    )
  }

  return {
    id: spec.id,
    courseCode: spec.courseCode,
    title: spec.title,
    kind: 'chapter',
    beginnerSummary: spec.beginnerSummary,
    formulaAnatomy: spec.formulaAnatomy,
    workedDerivations: spec.workedDerivations,
    guidedSteps: spec.guidedSteps,
    glossary: spec.glossary,
    theoryLatex: spec.theoryLatex,
    hypotheses: spec.hypotheses,
    CanvasComponent: ChapterCanvas,
    ControlsComponent: ChapterControls,
  }
}
