import React from 'react'
import { ArrowRight, CheckCircle2 } from 'lucide-react'
import { MathText } from '../../components/common/MathText'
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

    if (hasSim) {
      return <UpperDivisionSimCanvas chapterId={spec.id} />
    }

    return (
      <div
        className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-4"
        style={{ backgroundColor: '#000000' }}
      >
        <p className="text-[14px] max-w-xl leading-relaxed text-[#a3a3a3]">
          <MathText text={spec.beginnerSummary} />
        </p>
        <button
          type="button"
          onClick={() => selectCourse(spec.courseCode, spec.linkedVisualizerId)}
          className="px-3.5 py-2 rounded-lg text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer bg-white text-black hover:opacity-90 transition-opacity"
        >
          <span>Open {spec.linkedVisualizerLabel}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    )
  }

  const ChapterControls: React.FC = () => {
    const selectCourse = useAppStore((s) => s.selectCourse)

    return (
      <div className="space-y-4">
        {hasSim && <UpperDivisionSimControls chapterId={spec.id} />}

        <div
          className="pt-3 border-t space-y-2"
          style={{ borderColor: '#1f1f1f' }}
        >
          <div className="text-[11.5px] text-[#737373]">
            Core takeaways
          </div>
          <ul className="space-y-2">
            {spec.takeaways.map((t, i) => (
              <li
                key={i}
                className="flex items-start gap-2 text-[12px] leading-relaxed text-[#a3a3a3]"
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#737373]" />
                <span><MathText text={t} /></span>
              </li>
            ))}
          </ul>
        </div>

        <div
          className="pt-3 border-t space-y-2"
          style={{ borderColor: '#1f1f1f' }}
        >
          <div className="text-[11.5px] text-[#737373]">
            Interactive lab
          </div>
          <button
            type="button"
            onClick={() => selectCourse(spec.courseCode, spec.linkedVisualizerId)}
            className="w-full px-3 py-2 rounded-lg border text-left text-[12px] flex items-center justify-between gap-2 cursor-pointer transition-colors hover:bg-[#141414] border-[#1f1f1f] bg-black text-white"
          >
            <span className="truncate">Open {spec.linkedVisualizerLabel}</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0 text-[#a3a3a3]" />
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
