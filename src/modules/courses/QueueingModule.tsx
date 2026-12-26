import React, { useMemo } from 'react'
import { create } from 'zustand'
import type { MathModuleContract, MathPreset } from '../../types/curriculum'
import { simulateMM1Queue } from '../../math/probabilityStochastic'
import { fmtNum } from '../../math/constants'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ParameterPanel } from '../../components/primitives/ParameterPanel'
import { GraphFormulaCard } from '../../components/primitives/GraphFormulaCard'
import { drawCanvasTag } from '../../components/primitives/canvasAnnotations'

interface QueueState {
  lambda: number
  mu: number
  seed: number
}

const PRESETS: MathPreset<QueueState>[] = [
  {
    id: 'q-light',
    label: 'Light Load (ρ = λ/μ = 0.50, Bounded Queue)',
    tier: 'starter',
    description: 'Server clears customers twice as fast as they arrive; average queue L = ρ/(1-ρ) = 1.0.',
    state: { lambda: 1.0, mu: 2.0, seed: 303 },
  },
  {
    id: 'q-heavy',
    label: 'Heavy Congestion (ρ = 0.90, L = 9.0)',
    tier: 'standard',
    description: 'Even with spare capacity (μ > λ), random arrival bursts build huge backlogs!',
    state: { lambda: 1.8, mu: 2.0, seed: 303 },
  },
  {
    id: 'q-blowup',
    label: 'Unstable Overload (ρ = 1.15 >= 1 — Queue Explodes!)',
    tier: 'edge',
    description: 'When arrivals exceed service rate (λ >= μ), no steady-state exists and queue grows without bound.',
    state: { lambda: 2.3, mu: 2.0, seed: 303 },
  },
]

const useQStore = create<
  QueueState & {
    activePresetId: string
    setLambda: (l: number) => void
    setMu: (m: number) => void
    applyPreset: (p: MathPreset<QueueState>) => void
  }
>((set) => ({
  ...PRESETS[1].state,
  activePresetId: PRESETS[1].id,
  setLambda: (lambda) => set({ lambda, activePresetId: '' }),
  setMu: (mu) => set({ mu, activePresetId: '' }),
  applyPreset: (p) => set({ ...p.state, activePresetId: p.id }),
}))

const QueueCanvas: React.FC = () => {
  const st = useQStore()
  const sim = useMemo(
    () => simulateMM1Queue(st.lambda, st.mu, 60, st.seed),
    [st.lambda, st.mu, st.seed],
  )

  return (
    <PlotCanvas2D
      showGrid={false}
      initialScale={50}
      topLeftBanner={
        <GraphFormulaCard
          latex={`\\rho = \\frac{\\lambda}{\\mu} = ${fmtNum(sim.rho, 2)},\\quad L = \\frac{\\rho}{1 - \\rho}`}
          explanation="As arrival rate λ approaches service rate μ (ρ → 1), random bursts make queue length N(t) blow up."
        />
      }
      hudItems={[
        { label: 'Util ρ = λ/μ', value: fmtNum(sim.rho, 2), accent: sim.rho < 1 ? 'sky' : 'rose' },
        { label: 'Sim avg L', value: fmtNum(sim.empiricalAvgL, 2), accent: 'amber' },
        {
          label: 'Theory ρ/(1−ρ)',
          value: sim.theoreticalL !== null ? fmtNum(sim.theoreticalL, 2) : '∞ (unstable)',
          accent: sim.theoreticalL !== null ? 'emerald' : 'rose',
        },
      ]}
      legendItems={[
        { label: 'Queue Length N(t)', style: sim.rho < 1 ? 'sky' : 'rose' },
        { label: 'Empirical Avg L', style: 'amber' },
      ]}
      draw={({ ctx, width, height, theme }) => {
        const pad = 42
        const maxN = Math.max(6, ...sim.timeline.map((s) => s.inSystem))
        const plotW = width - 2 * pad
        const plotH = height - 2 * pad

        ctx.strokeStyle = theme.axis
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.moveTo(pad, pad)
        ctx.lineTo(pad, height - pad)
        ctx.lineTo(width - pad, height - pad)
        ctx.stroke()

        // Step function N(t)
        ctx.strokeStyle = sim.rho < 1 ? theme.sky : theme.rose
        ctx.lineWidth = 2.2
        ctx.beginPath()
        sim.timeline.forEach((pt, idx) => {
          const sx = pad + (pt.time / 60) * plotW
          const sy = height - pad - (pt.inSystem / maxN) * plotH
          if (idx === 0) {
            ctx.moveTo(sx, sy)
          } else {
            const prevY = height - pad - (sim.timeline[idx - 1].inSystem / maxN) * plotH
            ctx.lineTo(sx, prevY)
            ctx.lineTo(sx, sy)
          }
        })
        ctx.stroke()

        // Empirical average line
        const avgY = height - pad - (sim.empiricalAvgL / maxN) * plotH
        ctx.save()
        ctx.strokeStyle = theme.amber
        ctx.setLineDash([5, 4])
        ctx.lineWidth = 1.8
        ctx.beginPath()
        ctx.moveTo(pad, avgY)
        ctx.lineTo(width - pad, avgY)
        ctx.stroke()
        ctx.restore()

        drawCanvasTag(
          ctx,
          pad + 10,
          pad + 14,
          sim.rho < 1 ? `Stable ρ=${fmtNum(sim.rho, 2)} (Avg L=${fmtNum(sim.empiricalAvgL, 1)})` : `Overloaded ρ=${fmtNum(sim.rho, 2)} ≥ 1 → backlog grows!`,
          theme.bg,
          sim.rho < 1 ? theme.emerald : theme.rose,
          sim.rho < 1 ? theme.emerald : theme.rose,
        )
      }}
    />
  )
}

const QueueControls: React.FC = () => {
  const st = useQStore()
  return (
    <ParameterPanel
      sliders={[
        {
          id: 'q-lam',
          label: 'Arrival Rate λ',
          value: st.lambda,
          min: 0.2,
          max: 3.0,
          step: 0.1,
          onChange: st.setLambda,
        },
        {
          id: 'q-mu',
          label: 'Service Rate μ',
          value: st.mu,
          min: 0.5,
          max: 3.5,
          step: 0.1,
          onChange: st.setMu,
        },
      ]}
      presets={PRESETS}
      activePresetId={st.activePresetId}
      onSelectPreset={st.applyPreset}
    />
  )
}

export const QueueingModule: MathModuleContract = {
  id: 'queueing-mm1',
  courseCode: 'MI4721E',
  title: 'M/M/1 Queue Simulator & Congestion Threshold',
  subtitleVi: 'Hệ thống hàng đợi M/M/1 & Ngưỡng nghẽn mạch',
  beginnerSummary:
    'Even if a server handles customers faster on average than they arrive (λ < μ), random arrival clusters cause waiting lines. As utilization ρ = λ/μ approaches 1, wait times explode like 1/(1-ρ)!',
  guidedSteps: [
    {
      id: 'q-s1',
      prompt: 'Compare ρ = 0.50 (L = 1) vs ρ = 0.90 (L = 9), then push λ >= μ.',
      hint: 'Going from 50% busy to 90% busy multiplies average queue length by 9x; at ρ >= 1 the queue diverges linearly.',
    },
  ],
  glossary: [
    {
      term: 'Utilization',
      symbol: '\\rho = \\lambda / \\mu',
      plainEnglish: 'Fraction of server capacity consumed by incoming arrivals.',
    },
  ],
  theoryLatex: [
    'L = \\frac{\\rho}{1 - \\rho}, \\qquad W = \\frac{L}{\\lambda} = \\frac{1}{\\mu - \\lambda} \\quad (\\text{for } \\rho < 1)',
  ],
  hypotheses: [
    'Steady-state equilibrium requires strict stability ρ = λ/μ < 1.',
  ],
  CanvasComponent: QueueCanvas,
  ControlsComponent: QueueControls,
}
