import React from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'

export const useMleStore = create<{
  n: number
  k: number
  setField: (patch: Partial<{ n: number; k: number }>) => void
}>((set) => ({
  n: 20,
  k: 13,
  setField: (patch) => set(patch),
}))

const MleCanvas: React.FC = () => {
  const { n, k } = useMleStore()
  const safeK = Math.min(n, Math.max(0, k))
  const pHat = safeK / n
  const se = Math.sqrt((pHat * (1 - pHat)) / n)
  const ciLo = Math.max(0, pHat - 1.96 * se)
  const ciHi = Math.min(1, pHat + 1.96 * se)

  const logLik = (p: number) => {
    if (p <= 0.002 || p >= 0.998) return -100
    return safeK * Math.log(p) + (n - safeK) * Math.log(1 - p)
  }
  const maxLL = logLik(Math.max(0.01, Math.min(0.99, pHat)))

  return (
    <div className="flex-1 min-h-[380px]">
      <PlotCanvas2D
        initialScale={280}
        initialOffset={[0.5, -0.4]}
        hudItems={[
          { label: 'MLE p̂ = k/n', value: pHat.toFixed(3), accent: 'sky' },
          { label: '95% Wald CI', value: `[${ciLo.toFixed(2)}, ${ciHi.toFixed(2)}]`, accent: 'emerald' },
          { label: 'Std Error', value: se.toFixed(3), accent: 'amber' },
        ]}
        draw={({ ctx, toScreen }) => {
          // Plot normalized log-likelihood curve ℓ(p) - ℓ(p̂) scaled nicely
          ctx.save()
          ctx.strokeStyle = '#58c4dd'
          ctx.lineWidth = 2.5
          ctx.beginPath()
          for (let i = 1; i < 199; i++) {
            const p = i / 200
            const y = Math.max(-2.5, (logLik(p) - maxLL) * 0.14)
            const [sx, sy] = toScreen(p, y)
            if (i === 1) ctx.moveTo(sx, sy)
            else ctx.lineTo(sx, sy)
          }
          ctx.stroke()

          // 95% CI horizontal bar on y = -0.27 (Wilks likelihood drop ≈ -1.92)
          const [cx0, cy] = toScreen(ciLo, -0.27)
          const [cx1] = toScreen(ciHi, -0.27)
          ctx.strokeStyle = '#83c167'
          ctx.lineWidth = 3
          ctx.beginPath()
          ctx.moveTo(cx0, cy)
          ctx.lineTo(cx1, cy)
          ctx.stroke()

          // MLE peak dot
          const [px, py] = toScreen(pHat, 0)
          ctx.fillStyle = '#f4d03f'
          ctx.beginPath()
          ctx.arc(px, py, 5.5, 0, Math.PI * 2)
          ctx.fill()
          ctx.restore()
        }}
      />
    </div>
  )
}

const MleControls: React.FC = () => {
  const { n, k, setField } = useMleStore()
  return (
    <div className="space-y-2.5">
      <ScrubbableNumberInput label="Trials n" value={n} min={4} max={100} step={1} onChange={(v) => setField({ n: Math.round(v), k: Math.min(k, Math.round(v)) })} />
      <ScrubbableNumberInput label="Successes k" value={Math.min(n, k)} min={0} max={n} step={1} onChange={(v) => setField({ k: Math.round(v) })} />
    </div>
  )
}

export const MleConfidenceModule: MathModuleContract = {
  id: 'mle-confidence',
  courseCode: 'MI3030E',
  title: 'Maximum Likelihood (MLE) & Confidence Intervals',
  kind: 'visual',
  beginnerSummary:
    'Find the parameter p that makes the observed data most probable by maximizing the log-likelihood curve ℓ(p). More trials n sharpen the peak and shrink the green 95% confidence interval.',
  formulaAnatomy: {
    title: 'Binomial Log-Likelihood',
    fullLatex:
      '\\ell(\\textcolor{#F4D03F}{p}) = \\textcolor{#58C4DD}{k}\\ln\\textcolor{#F4D03F}{p} + (n-\\textcolor{#58C4DD}{k})\\ln(1-\\textcolor{#F4D03F}{p})',
    terms: [
      { id: 'mle-p', latex: 'p', color: 'yellow', label: 'Parameter', meaning: 'Unknown success probability varied along the horizontal axis.' },
      { id: 'mle-k', latex: 'k', color: 'blue', label: 'Observed Count', meaning: 'Number of successes seen in n independent Bernoulli trials.' },
    ],
  },
  guidedSteps: [
    { id: 'mle-1', prompt: 'Keep p̂ ≈ 0.50 and increase n from 10 to 80.', hint: 'Standard error shrinks proportional to 1/√n, so the curve becomes dramatically narrower.' },
  ],
  glossary: [
    { term: 'MLE', symbol: '\\hat\\theta = \\arg\\max \\ell(\\theta)', plainEnglish: 'Parameter value that maximizes the likelihood of the observed sample.' },
    { term: 'Confidence Interval', plainEnglish: 'Interval procedure that traps the true parameter in 95% of repeated samples.' },
  ],
  theoryLatex: ['\\hat{p} = \\frac{k}{n},\\qquad \\text{CI}_{95\\%} = \\hat{p} \\pm 1.96\\sqrt{\\frac{\\hat{p}(1-\\hat{p})}{n}}'],
  hypotheses: ['Normal-approximation Wald CI requires np̂ ≥ 5 and n(1−p̂) ≥ 5.'],
  CanvasComponent: MleCanvas,
  ControlsComponent: MleControls,
}
