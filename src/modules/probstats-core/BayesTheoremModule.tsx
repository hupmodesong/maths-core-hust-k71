import React from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'

const useBayesStore = create<{
  prior: number
  sensitivity: number
  fpr: number
  setField: (patch: Partial<{ prior: number; sensitivity: number; fpr: number }>) => void
}>((set) => ({
  prior: 0.05,
  sensitivity: 0.92,
  fpr: 0.08,
  setField: (patch) => set(patch),
}))

const BayesCanvas: React.FC = () => {
  const { prior, sensitivity, fpr } = useBayesStore()
  const tp = prior * sensitivity
  const fp = (1 - prior) * fpr
  const totalPos = tp + fp
  const posterior = totalPos > 0 ? tp / totalPos : 0

  const W = 380
  const H = 260
  const priorW = Math.max(12, Math.min(W - 12, prior * W))
  const negW = W - priorW
  const tpH = sensitivity * H
  const fpH = fpr * H

  return (
    <div className="flex-1 flex flex-col justify-between p-5 space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center flex-1">
        {/* 3B1B Unit Square Area Diagram */}
        <div className="flex flex-col items-center space-y-2">
          <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#666666]">
            Unit-Square Probability Space
          </div>
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[400px] border border-[#262626] rounded">
            {/* True Positive: Disease & Positive */}
            <rect x={0} y={H - tpH} width={priorW} height={tpH} fill="#58C4DD" fillOpacity="0.65" />
            {/* False Negative */}
            <rect x={0} y={0} width={priorW} height={H - tpH} fill="#181818" />
            {/* False Positive */}
            <rect x={priorW} y={H - fpH} width={negW} height={fpH} fill="#FC6255" fillOpacity="0.55" />
            {/* True Negative */}
            <rect x={priorW} y={0} width={negW} height={H - fpH} fill="#0c0c0c" />
            {/* Divider */}
            <line x1={priorW} y1={0} x2={priorW} y2={H} stroke="#F4D03F" strokeWidth="2" />
            <text x={Math.max(4, priorW / 2)} y={H - tpH / 2} fill="#000000" fontSize="10" textAnchor="middle" fontFamily="JetBrains Mono">
              TP
            </text>
            <text x={priorW + negW / 2} y={Math.max(12, H - fpH / 2)} fill="#ffffff" fontSize="11" textAnchor="middle" fontFamily="JetBrains Mono">
              FP = {(fp * 100).toFixed(1)}%
            </text>
          </svg>
          <div className="flex items-center gap-4 font-mono-num text-[10px] text-[#a3a3a3]">
            <span><span className="text-[#58C4DD]">■</span> True Pos ({(tp * 100).toFixed(1)}%)</span>
            <span><span className="text-[#FC6255]">■</span> False Pos ({(fp * 100).toFixed(1)}%)</span>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-lg border p-4 text-center space-y-2" style={{ borderColor: '#1f1f1f' }}>
            <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#666666]">
              Posterior P(H | +)
            </div>
            <div className="text-4xl font-semibold font-mono-num text-[#83C167]">
              {(posterior * 100).toFixed(1)}%
            </div>
            <KaTeXBlock
              math={`\\frac{\\textcolor{#58C4DD}{${tp.toFixed(4)}}}{\\textcolor{#58C4DD}{${tp.toFixed(4)}} + \\textcolor{#FC6255}{${fp.toFixed(4)}}} = \\textcolor{#83C167}{${posterior.toFixed(4)}}`}
              displayMode
              throttleMs={0}
            />
          </div>
          <p className="text-[12.5px] text-[#a3a3a3] leading-relaxed">
            Even with a 92% sensitive test, when the condition is rare (5% prior), the red false-positive region still swamps a large share of positive results!
          </p>
        </div>
      </div>
    </div>
  )
}

const BayesControls: React.FC = () => {
  const { prior, sensitivity, fpr, setField } = useBayesStore()
  return (
    <div className="space-y-4">
      <ScrubbableNumberInput label="Prior P(H)" value={prior} min={0.005} max={0.9} step={0.005} onChange={(v) => setField({ prior: v })} />
      <ScrubbableNumberInput label="Sensitivity P(+|H)" value={sensitivity} min={0.1} max={0.999} step={0.01} onChange={(v) => setField({ sensitivity: v })} />
      <ScrubbableNumberInput label="False Pos P(+|¬H)" value={fpr} min={0.005} max={0.5} step={0.005} onChange={(v) => setField({ fpr: v })} />
    </div>
  )
}

export const BayesTheoremModule: MathModuleContract = {
  id: 'bayes-theorem',
  courseCode: 'MI3030E',
  title: "Bayes' Theorem & Conditional Probability",
  kind: 'visual',
  beginnerSummary:
    "Bayes' rule is simply an area ratio: restrict your universe to the positive-test evidence (blue + red) and ask what fraction belongs to the true hypothesis (blue).",
  formulaAnatomy: {
    title: "Bayes' Rule",
    fullLatex:
      '\\textcolor{#83C167}{P(H\\mid E)} = \\frac{\\textcolor{#58C4DD}{P(E\\mid H)\\,P(H)}}{\\textcolor{#58C4DD}{P(E\\mid H)\\,P(H)} + \\textcolor{#FC6255}{P(E\\mid \\neg H)\\,P(\\neg H)}}',
    terms: [
      { id: 'bt-post', latex: 'P(H\\mid E)', color: 'green', label: 'Posterior', meaning: 'Updated belief after observing the evidence E.' },
      { id: 'bt-tp', latex: 'P(E\\mid H)P(H)', color: 'blue', label: 'True Positive Area', meaning: 'Probability that H is true AND evidence E appears.' },
      { id: 'bt-fp', latex: 'P(E\\mid\\neg H)P(\\neg H)', color: 'red', label: 'False Positive Area', meaning: 'Probability of seeing E by mistake when H is false.' },
    ],
  },
  guidedSteps: [
    { id: 'bt-1', prompt: 'Drop Prior P(H) to 0.01 while keeping Sensitivity at 0.92 and False Pos at 0.08.', hint: 'Watch the posterior plunge below 11%—the classic base-rate fallacy.' },
  ],
  glossary: [
    { term: 'Prior', symbol: 'P(H)', plainEnglish: 'Initial belief before seeing new evidence.' },
    { term: 'Base-Rate Fallacy', plainEnglish: 'Ignoring a small prior P(H) when interpreting test accuracy.' },
  ],
  theoryLatex: ['P(H\\mid E) = \\frac{P(E\\mid H)P(H)}{P(E)}'],
  hypotheses: ['Requires P(E) > 0.'],
  CanvasComponent: BayesCanvas,
  ControlsComponent: BayesControls,
}
