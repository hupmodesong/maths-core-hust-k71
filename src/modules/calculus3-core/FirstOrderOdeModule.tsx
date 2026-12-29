import React, { useEffect, useMemo, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D, type PlotDragHandle } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'

export const useOde1Store = create<{
  y0: number
  k: number
  setField: (patch: Partial<{ y0: number; k: number }>) => void
}>((set) => ({
  y0: 0.4,
  k: 1.0,
  setField: (patch) => set(patch),
}))

// y' = -k*y + sin(x)
const FirstOrderOdeCanvas: React.FC = () => {
  const { y0, k, setField } = useOde1Store()
  const slope = (x: number, y: number) => -k * y + Math.sin(x)

  const dragHandles = useMemo<PlotDragHandle[]>(
    () => [
      {
        id: 'ode1-y0',
        x: 0,
        y: y0,
        color: 'emerald',
        label: `y(0)=${y0.toFixed(2)}`,
        axisLock: 'y',
        onDrag: (_wx, wy) =>
          setField({ y0: Number(Math.max(-2.5, Math.min(2.5, wy)).toFixed(2)) }),
      },
    ],
    [y0, setField],
  )

  return (
    <div className="flex-1 min-h-[380px]">
      <PlotCanvas2D
        initialScale={58}
        initialOffset={[2, 0]}
        dragHandles={dragHandles}
        probeReadout={(wx, wy) => [
          { label: "y'(x,y)", value: slope(wx, wy).toFixed(2), accent: 'sky' },
        ]}
        hudItems={[
          { label: 'ODE', value: `y' + ${k.toFixed(1)}y = sin(x)`, accent: 'sky' },
          { label: 'μ(x) = e^{∫P dx}', value: `e^{${k.toFixed(1)}x}`, accent: 'amber' },
        ]}
        draw={({ ctx, toScreen }) => {
          // Slope field
          ctx.save()
          ctx.strokeStyle = '#3a3a3a'
          ctx.lineWidth = 1.1
          for (let gx = -3; gx <= 7; gx += 0.5) {
            for (let gy = -2.5; gy <= 2.5; gy += 0.5) {
              const m = slope(gx, gy)
              const len = 0.18
              const norm = Math.hypot(1, m)
              const dx = len / norm
              const dy = (m * len) / norm
              const [sx1, sy1] = toScreen(gx - dx, gy - dy)
              const [sx2, sy2] = toScreen(gx + dx, gy + dy)
              ctx.beginPath()
              ctx.moveTo(sx1, sy1)
              ctx.lineTo(sx2, sy2)
              ctx.stroke()
            }
          }

          // RK4 solution curve forward from (0, y0)
          ctx.strokeStyle = '#58c4dd'
          ctx.lineWidth = 2.6
          const h = 0.04
          let x = 0
          let y = y0
          ctx.beginPath()
          const [sx0, sy0] = toScreen(x, y)
          ctx.moveTo(sx0, sy0)
          for (let i = 0; i < 180; i++) {
            const k1 = slope(x, y)
            const k2 = slope(x + h / 2, y + (h / 2) * k1)
            const k3 = slope(x + h / 2, y + (h / 2) * k2)
            const k4 = slope(x + h, y + h * k3)
            y += (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4)
            x += h
            const [sx, sy] = toScreen(x, y)
            ctx.lineTo(sx, sy)
          }
          ctx.stroke()

          ctx.fillStyle = '#83c167'
          ctx.beginPath()
          ctx.arc(sx0, sy0, 5, 0, Math.PI * 2)
          ctx.fill()
          ctx.restore()
        }}
      />
    </div>
  )
}

const FirstOrderOdeControls: React.FC = () => {
  const { y0, k, setField } = useOde1Store()
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    if (!playing) return
    let rafId = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = (now - start) / 1000
      useOde1Store.getState().setField({ y0: Number((2.1 * Math.sin(t * 0.85)).toFixed(2)) })
      rafId = window.requestAnimationFrame(tick)
    }
    rafId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(rafId)
  }, [playing])

  return (
    <div className="space-y-2.5">
      <button
        type="button"
        onClick={() => setPlaying((p) => !p)}
        className="w-full h-7 px-2.5 rounded border inline-flex items-center justify-center gap-1.5 text-[11px] font-medium cursor-pointer transition-colors"
        style={{
          borderColor: playing ? '#58C4DD66' : '#262626',
          backgroundColor: playing ? '#58C4DD14' : '#0a0a0a',
          color: playing ? '#58C4DD' : '#d4d4d4',
        }}
      >
        {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
        <span>{playing ? 'Pause y(0) sweep' : 'Animate y(0) sweep'}</span>
      </button>
      <ScrubbableNumberInput label="Initial y(0)" value={y0} min={-2.2} max={2.2} step={0.1} onChange={(v) => { setPlaying(false); setField({ y0: v }) }} />
      <ScrubbableNumberInput label="Damping k" value={k} min={0.1} max={3.0} step={0.1} onChange={(v) => { setPlaying(false); setField({ k: v }) }} />
    </div>
  )
}

export const FirstOrderOdeModule: MathModuleContract = {
  id: 'first-order-ode',
  courseCode: 'MI1131E',
  title: 'First-Order ODEs & Integrating Factors',
  kind: 'visual',
  beginnerSummary:
    'A slope field draws the exact tangent direction of every solution curve. Multiplying a linear ODE by the integrating factor μ(x) turns the left-hand side into a single product-rule derivative.',
  formulaAnatomy: {
    title: 'Integrating Factor Method',
    fullLatex:
      'y\' + \\textcolor{#F4D03F}{P(x)}y = \\textcolor{#58C4DD}{Q(x)} \\implies \\frac{d}{dx}\\!\\left[\\textcolor{#83C167}{\\mu(x)} y\\right] = \\textcolor{#83C167}{\\mu(x)}\\,\\textcolor{#58C4DD}{Q(x)}',
    terms: [
      { id: 'ode1-p', latex: 'P(x)', color: 'yellow', label: 'Linear Coefficient', meaning: 'Drives the exponential decay/growth rate inside μ(x).' },
      { id: 'ode1-q', latex: 'Q(x)', color: 'blue', label: 'Forcing Term', meaning: 'External input driving the solution curve.' },
      { id: 'ode1-mu', latex: '\\mu(x)=e^{\\int P(x)dx}', color: 'green', label: 'Integrating Factor', meaning: 'Chosen specifically so μ′ = μP, collapsing the LHS into (μy)′.' },
    ],
  },
  guidedSteps: [
    { id: 'ode1-1', prompt: 'Change y(0) from −2 to +2 and observe all trajectories converge onto the same steady sine wave.', hint: 'The homogeneous transient C e^(−kx) decays to zero as x → ∞.' },
  ],
  glossary: [
    { term: 'Slope Field', plainEnglish: 'Grid of short segments indicating dy/dx at every point (x, y).' },
    { term: 'Transient Solution', plainEnglish: 'Homogeneous term that vanishes over time when k > 0.' },
  ],
  theoryLatex: ['\\mu(x) = e^{\\int P(x)\\,dx},\\qquad y(x) = \\frac{1}{\\mu(x)}\\left(\\int \\mu(x)Q(x)\\,dx + C\\right)'],
  hypotheses: ['Standard form requires the leading coefficient of y′ to be exactly 1.'],
  CanvasComponent: FirstOrderOdeCanvas,
  ControlsComponent: FirstOrderOdeControls,
}
