import React from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'

export const useHypStore = create<{
  zStat: number
  alpha: number
  setField: (patch: Partial<{ zStat: number; alpha: number }>) => void
}>((set) => ({
  zStat: 2.1,
  alpha: 0.05,
  setField: (patch) => set(patch),
}))

function stdNormalPdf(x: number): number {
  return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI)
}

function erfApprox(x: number): number {
  const s = x < 0 ? -1 : 1
  const ax = Math.abs(x)
  const t = 1 / (1 + 0.3275911 * ax)
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t) * Math.exp(-ax * ax)
  return s * y
}

const HypothesisCanvas: React.FC = () => {
  const { zStat, alpha } = useHypStore()
  const pVal = 1 - erfApprox(Math.abs(zStat) / Math.SQRT2)
  const reject = pVal < alpha

  return (
    <div className="flex-1 min-h-[380px]">
      <PlotCanvas2D
        initialScale={85}
        initialOffset={[0, 0.16]}
        hudItems={[
          { label: '|Z| statistic', value: Math.abs(zStat).toFixed(2), accent: 'sky' },
          { label: 'Two-sided p-value', value: pVal.toFixed(4), accent: reject ? 'rose' : 'emerald' },
          { label: 'Decision', value: reject ? 'Reject H₀' : 'Fail to reject', accent: reject ? 'rose' : 'emerald' },
        ]}
        draw={({ ctx, toScreen }) => {
          // Two-sided tail shade
          ctx.save()
          ctx.fillStyle = reject ? 'rgba(252,98,85,0.28)' : 'rgba(88,196,221,0.22)'
          for (const side of [-1, 1]) {
            const start = side > 0 ? Math.abs(zStat) : -4
            const end = side > 0 ? 4 : -Math.abs(zStat)
            ctx.beginPath()
            const [sx0, sy0] = toScreen(start, 0)
            ctx.moveTo(sx0, sy0)
            for (let i = 0; i <= 60; i++) {
              const x = start + (i / 60) * (end - start)
              const [sx, sy] = toScreen(x, stdNormalPdf(x) * 4.5)
              ctx.lineTo(sx, sy)
            }
            const [sx1, sy1] = toScreen(end, 0)
            ctx.lineTo(sx1, sy1)
            ctx.closePath()
            ctx.fill()
          }

          // Bell curve
          ctx.strokeStyle = '#ffffff'
          ctx.lineWidth = 2.2
          ctx.beginPath()
          for (let i = 0; i <= 240; i++) {
            const x = -4 + (i / 240) * 8
            const [sx, sy] = toScreen(x, stdNormalPdf(x) * 4.5)
            if (i === 0) ctx.moveTo(sx, sy)
            else ctx.lineTo(sx, sy)
          }
          ctx.stroke()

          // Vertical markers
          ctx.strokeStyle = '#58c4dd'
          ctx.lineWidth = 1.8
          for (const side of [-1, 1]) {
            const [zx, zy0] = toScreen(side * Math.abs(zStat), 0)
            const [, zy1] = toScreen(side * Math.abs(zStat), stdNormalPdf(zStat) * 4.5)
            ctx.beginPath()
            ctx.moveTo(zx, zy0)
            ctx.lineTo(zx, zy1)
            ctx.stroke()
          }
          ctx.restore()
        }}
      />
    </div>
  )
}

const HypothesisControls: React.FC = () => {
  const { zStat, alpha, setField } = useHypStore()
  return (
    <div className="space-y-2.5">
      <ScrubbableNumberInput label="Test statistic Z" value={zStat} min={-3.5} max={3.5} step={0.05} onChange={(v) => setField({ zStat: v })} />
      <ScrubbableNumberInput label="Significance α" value={alpha} min={0.01} max={0.2} step={0.01} onChange={(v) => setField({ alpha: v })} />
    </div>
  )
}

export const HypothesisRegressionModule: MathModuleContract = {
  id: 'hypothesis-regression',
  courseCode: 'MI3030E',
  title: 'Hypothesis Testing (Z, t, χ²) & p-Values',
  kind: 'visual',
  beginnerSummary:
    'The p-value is the shaded tail area under the null distribution beyond your observed test statistic. Cross the critical threshold (|Z| = 1.96 at α = 0.05) to reject H₀.',
  formulaAnatomy: {
    title: 'Two-Sided Z-Test Statistic',
    fullLatex:
      'Z = \\frac{\\textcolor{#58C4DD}{\\bar{x}} - \\textcolor{#F4D03F}{\\mu_0}}{\\sigma / \\sqrt{\\textcolor{#83C167}{n}}}',
    terms: [
      { id: 'ht-xbar', latex: '\\bar{x}', color: 'blue', label: 'Sample Mean', meaning: 'Observed average from your dataset.' },
      { id: 'ht-mu0', latex: '\\mu_0', color: 'yellow', label: 'Null Hypothesis Mean', meaning: 'Baseline claim assumed true unless evidence rejects it.' },
      { id: 'ht-n', latex: 'n', color: 'green', label: 'Sample Size', meaning: 'Larger n magnifies real differences in Z units.' },
    ],
  },
  guidedSteps: [
    { id: 'ht-1', prompt: 'Slide Z carefully across 1.96 with α = 0.05.', hint: 'At |Z| = 1.96, the combined shaded area of both tails equals exactly 0.05.' },
  ],
  glossary: [
    { term: 'Type I Error (α)', plainEnglish: 'Rejecting a true null hypothesis (false positive rate).' },
    { term: 'p-Value', plainEnglish: 'Probability of seeing a result at least this extreme assuming H₀ is true.' },
  ],
  theoryLatex: ['p = 2\\left(1 - \\Phi(|Z|)\\right)', '\\hat{\\beta}_1 = \\frac{\\sum (x_i-\\bar{x})(y_i-\\bar{y})}{\\sum (x_i-\\bar{x})^2}'],
  hypotheses: ['A small p-value measures incompatibility with H₀, not the probability that H₀ is true.'],
  CanvasComponent: HypothesisCanvas,
  ControlsComponent: HypothesisControls,
}
