import React, { useEffect, useState } from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'

export const useOde2Store = create<{
  zeta: number
  omega0: number
  setField: (patch: Partial<{ zeta: number; omega0: number }>) => void
}>((set) => ({
  zeta: 0.25,
  omega0: 2.0,
  setField: (patch) => set(patch),
}))

const SecondOrderOdeCanvas: React.FC = () => {
  const { zeta, omega0, setField } = useOde2Store()
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  useEffect(() => {
    if (!playing) return
    let raf = 0
    let last = performance.now()
    const step = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      const cur = useOde2Store.getState().zeta
      const next = cur + dt * 0.45 * speed
      setField({ zeta: next > 2.0 ? 0.05 : next })
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [playing, speed, setField])
  const regime =
    zeta < 0.999 ? 'Underdamped (Oscillates)' : zeta > 1.001 ? 'Overdamped' : 'Critically Damped'

  const evalY = (t: number) => {
    if (zeta < 0.999) {
      const wd = omega0 * Math.sqrt(1 - zeta * zeta)
      return Math.exp(-zeta * omega0 * t) * (Math.cos(wd * t) + ((zeta * omega0) / wd) * Math.sin(wd * t))
    }
    if (zeta > 1.001) {
      const s = Math.sqrt(zeta * zeta - 1)
      const r1 = omega0 * (-zeta + s)
      const r2 = omega0 * (-zeta - s)
      const c1 = -r2 / (r1 - r2)
      const c2 = r1 / (r1 - r2)
      return c1 * Math.exp(r1 * t) + c2 * Math.exp(r2 * t)
    }
    return Math.exp(-omega0 * t) * (1 + omega0 * t)
  }

  return (
    <div className="flex-1 min-h-[380px]">
      <PlotCanvas2D
        initialScale={56}
        initialOffset={[4, 0]}
        enableHoverProbe
        animation={{
          playing,
          onToggle: () => setPlaying((p) => !p),
          speed,
          onCycleSpeed: () => setSpeed((s) => (s === 0.5 ? 1 : s === 1 ? 2 : 0.5)),
          label: 'ζ',
        }}
        hudItems={[
          { label: 'Regime', value: regime, accent: zeta < 1 ? 'sky' : zeta > 1 ? 'amber' : 'emerald' },
          { label: 'Damping ζ', value: zeta.toFixed(2), accent: 'amber' },
        ]}
        draw={({ ctx, toScreen }) => {
          // Envelope for underdamped
          if (zeta < 1) {
            ctx.save()
            ctx.setLineDash([4, 4])
            ctx.strokeStyle = '#f4d03f66'
            ctx.lineWidth = 1.2
            for (const sign of [-1, 1]) {
              ctx.beginPath()
              for (let i = 0; i <= 200; i++) {
                const t = (i / 200) * 12
                const [sx, sy] = toScreen(t, sign * Math.exp(-zeta * omega0 * t))
                if (i === 0) ctx.moveTo(sx, sy)
                else ctx.lineTo(sx, sy)
              }
              ctx.stroke()
            }
            ctx.restore()
          }

          ctx.save()
          ctx.strokeStyle = '#58c4dd'
          ctx.lineWidth = 2.6
          ctx.beginPath()
          for (let i = 0; i <= 320; i++) {
            const t = (i / 320) * 12
            const [sx, sy] = toScreen(t, evalY(t))
            if (i === 0) ctx.moveTo(sx, sy)
            else ctx.lineTo(sx, sy)
          }
          ctx.stroke()
          ctx.restore()
        }}
      />
    </div>
  )
}

const SecondOrderOdeControls: React.FC = () => {
  const { zeta, omega0, setField } = useOde2Store()
  return (
    <div className="space-y-2.5">
      <ScrubbableNumberInput label="Damping ratio ζ" value={zeta} min={0} max={2.0} step={0.05} onChange={(v) => setField({ zeta: v })} />
      <ScrubbableNumberInput label="Natural freq ω₀" value={omega0} min={0.5} max={4.0} step={0.1} onChange={(v) => setField({ omega0: v })} />
    </div>
  )
}

export const SecondOrderOdeModule: MathModuleContract = {
  id: 'second-order-ode',
  courseCode: 'MI1131E',
  title: 'Second-Order Linear ODEs & Damping',
  kind: 'visual',
  beginnerSummary:
    'The characteristic quadratic r² + 2ζω₀r + ω₀² = 0 completely dictates whether a system oscillates (complex roots), snaps cleanly back (critical), or creeps slowly (overdamped).',
  formulaAnatomy: {
    title: 'Damped Harmonic Oscillator',
    fullLatex:
      'y\'\' + 2\\textcolor{#F4D03F}{\\zeta}\\textcolor{#58C4DD}{\\omega_0} y\' + \\textcolor{#58C4DD}{\\omega_0^2} y = 0',
    terms: [
      { id: 'o2-z', latex: '\\zeta', color: 'yellow', label: 'Damping Ratio', meaning: 'ζ < 1 underdamped, ζ = 1 critical, ζ > 1 overdamped.' },
      { id: 'o2-w', latex: '\\omega_0', color: 'blue', label: 'Natural Frequency', meaning: 'Oscillation speed when damping is zero.' },
    ],
  },
  guidedSteps: [
    { id: 'o2-1', prompt: 'Slide ζ from 0.2 through 1.0 to 1.8 and watch the oscillations disappear.', hint: 'At ζ = 1.0 the repeated real root gives the fastest non-oscillating return to equilibrium.' },
  ],
  glossary: [
    { term: 'Characteristic Equation', symbol: 'ar^2+br+c=0', plainEnglish: 'Algebraic equation obtained by trying y = e^(rt).' },
    { term: 'Critical Damping', symbol: '\\zeta = 1', plainEnglish: 'Borderline case with a single repeated real root.' },
  ],
  theoryLatex: ['r = -\\zeta\\omega_0 \\pm \\omega_0\\sqrt{\\zeta^2 - 1}'],
  hypotheses: ['Assumes constant coefficients and homogeneous initial-value motion y(0)=1, y′(0)=0.'],
  CanvasComponent: SecondOrderOdeCanvas,
  ControlsComponent: SecondOrderOdeControls,
}
