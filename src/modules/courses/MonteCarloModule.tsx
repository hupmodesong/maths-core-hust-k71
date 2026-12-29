import React, { useMemo } from 'react'
import { create } from 'zustand'
import type { MathModuleContract, MathPreset } from '../../types/curriculum'
import { simulateMonteCarloPi } from '../../math/probabilityStochastic'
import { fmtNum } from '../../math/constants'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ParameterPanel } from '../../components/primitives/ParameterPanel'
import { GraphFormulaCard } from '../../components/primitives/GraphFormulaCard'
import { drawCanvasTag } from '../../components/primitives/canvasAnnotations'
import { drawMathCanvasText } from '../../components/primitives/canvasMathFont'

interface McState {
  samples: number
  seed: number
}

const PRESETS: MathPreset<McState>[] = [
  {
    id: 'mc-small',
    label: 'Noisy Small Sample (N = 150)',
    tier: 'starter',
    description: 'High variance at small N shows why random sampling fluctuates widely.',
    state: { samples: 150, seed: 71 },
  },
  {
    id: 'mc-large',
    label: 'Law of Large Numbers (N = 5000)',
    tier: 'standard',
    description: 'Error shrinks at O(1/√N): cutting error by 10x requires 100x more samples!',
    state: { samples: 5000, seed: 71 },
  },
]

const useMcStore = create<
  McState & {
    activePresetId: string
    setSamples: (n: number) => void
    applyPreset: (p: MathPreset<McState>) => void
  }
>((set) => ({
  ...PRESETS[1].state,
  activePresetId: PRESETS[1].id,
  setSamples: (samples) => set({ samples, activePresetId: '' }),
  applyPreset: (p) => set({ ...p.state, activePresetId: p.id }),
}))

const McCanvas: React.FC = () => {
  const st = useMcStore()
  const sim = useMemo(
    () => simulateMonteCarloPi(st.samples, st.seed),
    [st.samples, st.seed],
  )

  return (
    <PlotCanvas2D
      showGrid={false}
      initialScale={90}
      topLeftBanner={
        <GraphFormulaCard
          latex={`\\hat{\\pi}_N = 4\\cdot\\frac{\\text{Hits}}{N} = ${fmtNum(sim.estimate, 4)},\\quad \\text{RMSE} \\propto \\frac{1}{\\sqrt{N}}`}
          explanation="Fraction of green darts inside the circle estimates π/4; the right graph shows O(1/√N) convergence."
        />
      }
      hudItems={[
        { label: 'Samples N', value: `${st.samples}`, accent: 'sky' },
        { label: 'Estimate π̂', value: fmtNum(sim.estimate, 5), accent: 'emerald' },
        { label: '|π̂ - π|', value: fmtNum(Math.abs(sim.estimate - Math.PI), 5), accent: 'amber' },
      ]}
      draw={({ ctx, width, height, theme }) => {
        const boxSize = Math.min(width * 0.42, height * 0.68)
        const ox = width * 0.06
        const oy = (height - boxSize) / 2

        ctx.strokeStyle = theme.axis
        ctx.lineWidth = 1.6
        ctx.strokeRect(ox, oy, boxSize, boxSize)
        ctx.strokeStyle = theme.emerald
        ctx.beginPath()
        ctx.arc(ox + boxSize / 2, oy + boxSize / 2, boxSize / 2, 0, Math.PI * 2)
        ctx.stroke()

        sim.points.forEach((pt) => {
          const sx = ox + ((pt.x + 1) / 2) * boxSize
          const sy = oy + ((1 - pt.y) / 2) * boxSize
          ctx.fillStyle = pt.inside ? theme.emerald : theme.rose
          ctx.fillRect(sx - 1.3, sy - 1.3, 2.6, 2.6)
        })

        // Right: Convergence Trajectory vs pi
        const gx = ox + boxSize + 40
        const gw = Math.max(120, width - gx - 32)
        const gy = oy
        const gh = boxSize
        ctx.strokeStyle = theme.axis
        ctx.strokeRect(gx, gy, gw, gh)

        const mapY = (val: number) => gy + gh - ((val - 2.6) / 1.1) * gh
        const piY = mapY(Math.PI)
        ctx.save()
        ctx.strokeStyle = theme.amber
        ctx.setLineDash([4, 4])
        ctx.beginPath()
        ctx.moveTo(gx, piY)
        ctx.lineTo(gx + gw, piY)
        ctx.stroke()
        ctx.restore()

        ctx.strokeStyle = theme.sky
        ctx.lineWidth = 2.2
        ctx.beginPath()
        sim.history.forEach((h, i) => {
          const sx = gx + (h.n / st.samples) * gw
          const sy = Math.max(gy, Math.min(gy + gh, mapY(h.estimate)))
          if (i === 0) ctx.moveTo(sx, sy)
          else ctx.lineTo(sx, sy)
        })
        ctx.stroke()

        drawMathCanvasText(ctx, 'Convergence  π̂ → π  (O(1/√N))', gx, gy - 10, theme.secondary, {
          fontSize: 11.5,
        })
        drawCanvasTag(ctx, ox + 6, oy + boxSize + 14, '4 × (Green / Total) → π', theme.bg, theme.emerald)
      }}
    />
  )
}

const McControls: React.FC = () => {
  const st = useMcStore()
  return (
    <ParameterPanel
      sliders={[
        {
          id: 'mc-n',
          label: 'Monte Carlo Samples N',
          value: st.samples,
          min: 50,
          max: 10000,
          step: 50,
          precision: 0,
          onChange: st.setSamples,
        },
      ]}
      presets={PRESETS}
      activePresetId={st.activePresetId}
      onSelectPreset={st.applyPreset}
    />
  )
}

export const MonteCarloModule: MathModuleContract = {
  id: 'monte-carlo-pi',
  courseCode: 'MI4752E',
  title: 'Monte Carlo Simulation & O(1/√N) Error Convergence',
  subtitleVi: 'Mô phỏng Monte Carlo & Tốc độ hội tụ',
  beginnerSummary:
    'Throwing random darts at a square containing an inscribed circle lets us estimate π from the hit fraction. Notice how error shrinks slowly at O(1/√N) — which works in any high dimension!',
  guidedSteps: [
    {
      id: 'mc-s1',
      prompt: 'Sweep Samples N from 150 to 10,000 and watch the right convergence curve lock onto the dashed π line.',
      hint: 'Unlike grid quadrature (whose cost explodes exponentially with dimension), Monte Carlo always converges at O(1/√N).',
    },
  ],
  glossary: [
    {
      term: 'Monte Carlo Estimator',
      symbol: '\\hat{I}_N = \\frac{1}{N}\\sum f(X_i)',
      plainEnglish: 'Estimating an integral or area by averaging random samples.',
    },
  ],
  theoryLatex: [
    '\\text{Var}(\\hat{I}_N) = \\frac{\\sigma^2}{N} \\implies \\text{RMSE} = \\mathcal{O}\\!\\left(\\frac{1}{\\sqrt{N}}\\right)',
  ],
  hypotheses: [
    'Standard Monte Carlo error requires finite integrand variance σ² < ∞.',
  ],
  CanvasComponent: McCanvas,
  ControlsComponent: McControls,
}
