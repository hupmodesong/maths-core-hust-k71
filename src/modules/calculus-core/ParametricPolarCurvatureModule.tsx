import React, { useEffect, useMemo, useState } from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import {
  evalParametricCurve,
  type ParametricPresetId,
} from '../../math/multivarOde'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { PresetIcons, VisualPresetButton } from '../../components/primitives/VisualPresetButton'

export const useParamStore = create<{
  preset: ParametricPresetId
  t: number
  k: number
  setField: (patch: Partial<{ preset: ParametricPresetId; t: number; k: number }>) => void
}>((set) => ({
  preset: 'rose',
  t: 0.7,
  k: 3,
  setField: (patch) => set(patch),
}))

const ParametricCanvas: React.FC = () => {
  const { preset, t, k, setField } = useParamStore()
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  useEffect(() => {
    if (!playing) return
    let raf = 0
    let last = performance.now()
    const step = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      const cur = useParamStore.getState().t
      const maxT = useParamStore.getState().preset === 'cycloid' ? Math.PI * 2.2 : Math.PI * 2
      const next = cur + dt * 1.1 * speed
      setField({ t: next > maxT ? 0 : next })
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [playing, speed, setField])
  const sample = useMemo(() => evalParametricCurve(preset, t, k), [preset, t, k])
  const oscRadius = sample.curvature > 1e-3 ? Math.min(8, 1 / sample.curvature) : 0

  return (
    <div className="flex-1 min-h-[380px]">
      <PlotCanvas2D
        initialScale={72}
        enableHoverProbe
        animation={{
          playing,
          onToggle: () => setPlaying((p) => !p),
          speed,
          onCycleSpeed: () => setSpeed((s) => (s === 0.5 ? 1 : s === 1 ? 2 : 0.5)),
          label: 't',
        }}
        hudItems={[
          { label: 'Speed ||r′||', value: sample.speed.toFixed(3), accent: 'sky' },
          { label: 'Curvature κ', value: sample.curvature.toFixed(3), accent: 'emerald' },
          { label: 'Radius R = 1/κ', value: oscRadius > 0 ? oscRadius.toFixed(3) : '∞', accent: 'amber' },
        ]}
        legendItems={[
          { label: 'Curve r(t)', style: 'solid' },
          { label: 'Velocity r′(t)', style: 'sky' },
          { label: 'Osculating circle', style: 'emerald' },
        ]}
        draw={({ ctx, toScreen }) => {
          // Full curve
          ctx.save()
          ctx.strokeStyle = '#ffffff'
          ctx.lineWidth = 2.0
          ctx.beginPath()
          const tMax = preset === 'cycloid' ? Math.PI * 2.2 : Math.PI * 2
          for (let i = 0; i <= 320; i++) {
            const u = (i / 320) * tMax
            const pt = evalParametricCurve(preset, u, k)
            const [sx, sy] = toScreen(pt.x, pt.y)
            if (i === 0) ctx.moveTo(sx, sy)
            else ctx.lineTo(sx, sy)
          }
          ctx.stroke()

          // Osculating circle centered along normal
          const crossSign = sample.dx * sample.ddy - sample.dy * sample.ddx >= 0 ? 1 : -1
          if (oscRadius > 0 && sample.speed > 1e-4) {
            const nx = (-crossSign * sample.dy) / sample.speed
            const ny = (crossSign * sample.dx) / sample.speed
            const cx = sample.x + nx * oscRadius
            const cy = sample.y + ny * oscRadius
            const [scx, scy] = toScreen(cx, cy)
            ctx.strokeStyle = '#83C16788'
            ctx.setLineDash([4, 4])
            ctx.lineWidth = 1.6
            ctx.beginPath()
            ctx.arc(scx, scy, oscRadius * 72, 0, Math.PI * 2)
            ctx.stroke()
            ctx.setLineDash([])
          }

          // Velocity vector r'(t)
          const [px, py] = toScreen(sample.x, sample.y)
          const [vx, vy] = toScreen(sample.x + sample.dx * 0.35, sample.y + sample.dy * 0.35)
          ctx.strokeStyle = '#58C4DD'
          ctx.lineWidth = 2.8
          ctx.beginPath()
          ctx.moveTo(px, py)
          ctx.lineTo(vx, vy)
          ctx.stroke()

          ctx.fillStyle = '#F4D03F'
          ctx.beginPath()
          ctx.arc(px, py, 5, 0, Math.PI * 2)
          ctx.fill()
          ctx.restore()
        }}
      />
    </div>
  )
}

const ParametricControls: React.FC = () => {
  const { preset, t, k, setField } = useParamStore()
  const presets: { id: ParametricPresetId; latex: string; icon: React.ReactNode }[] = [
    { id: 'rose', latex: 'r=2.2\\cos(k\\theta)', icon: PresetIcons.polar('#5CD0B3') },
    { id: 'cardioid', latex: 'r=1.2(1+\\cos\\theta)', icon: PresetIcons.polar('#F4D03F') },
    { id: 'lissajous', latex: '(\\sin kt,\\sin t)', icon: PresetIcons.spiral('#58C4DD') },
    { id: 'cycloid', latex: 't-\\sin t,\\,1-\\cos t', icon: PresetIcons.wave('#83C167') },
    { id: 'circle', latex: 'x^2+y^2=k^2', icon: PresetIcons.circle('#58C4DD') },
  ]
  return (
    <div className="space-y-2.5">
      <div className="space-y-1.5">
        {presets.map((p) => (
          <VisualPresetButton
            key={p.id}
            compact
            active={preset === p.id}
            onClick={() => setField({ preset: p.id })}
            latex={p.latex}
            thumbnail={p.icon}
          />
        ))}
      </div>
      <ScrubbableNumberInput label="Parameter t" value={t} min={0} max={6.28} step={0.05} onChange={(v) => setField({ t: v })} />
      {(preset === 'rose' || preset === 'lissajous' || preset === 'circle') && (
        <ScrubbableNumberInput label="Parameter k" value={k} min={1} max={5} step={preset === 'circle' ? 0.2 : 1} onChange={(v) => setField({ k: v })} />
      )}
    </div>
  )
}

export const ParametricPolarCurvatureModule: MathModuleContract = {
  id: 'parametric-polar-curvature',
  courseCode: 'MI1111E',
  title: 'Parametric Curves, Polar & Curvature',
  kind: 'visual',
  beginnerSummary:
    'Parametric curves describe motion (x(t), y(t)). Curvature κ measures how tightly the curve bends by fitting the best-kissing green osculating circle of radius R = 1/κ.',
  formulaAnatomy: {
    title: 'Curvature Formula',
    fullLatex:
      '\\textcolor{#83C167}{\\kappa(t)} = \\frac{|\\textcolor{#58C4DD}{x\'y\'\' - y\'x\'\'}|}{\\left(\\textcolor{#F4D03F}{x\'^2 + y\'^2}\\right)^{3/2}},\\qquad A_{\\text{polar}} = \\frac{1}{2}\\int_\\alpha^\\beta r(\\theta)^2\\,d\\theta',
    terms: [
      { id: 'pc-k', latex: '\\kappa(t)', color: 'green', label: 'Curvature', meaning: 'Inverse radius of the best-fit osculating circle.' },
      { id: 'pc-cr', latex: "x'y''-y'x''", color: 'blue', label: '2D Cross Term', meaning: 'Measures perpendicular acceleration bending the trajectory.' },
      { id: 'pc-sp', latex: "x'^2+y'^2", color: 'yellow', label: 'Speed Squared', meaning: 'Faster motion produces wider turning arcs for the same acceleration.' },
    ],
  },
  guidedSteps: [
    { id: 'pc-1', prompt: 'Select Circle with k = 2 and confirm κ = 0.500 and R = 2.000 everywhere.', hint: 'A circle of radius R has constant curvature κ = 1/R.' },
    { id: 'pc-2', prompt: 'Switch to Polar Rose and drag t toward a sharp petal tip.', hint: 'Notice the green osculating circle shrinks dramatically where bending peaks.' },
  ],
  glossary: [
    { term: 'Osculating Circle', plainEnglish: 'Best-fitting circle sharing position, tangent, and curvature with a curve.' },
    { term: 'Polar Area Element', symbol: '\\frac{1}{2}r^2 d\\theta', plainEnglish: 'Area of a thin circular wedge sweeping angle dθ.' },
  ],
  theoryLatex: [
    'L = \\int_a^b \\sqrt{x\'(t)^2 + y\'(t)^2}\\,dt',
    '\\kappa = \\frac{|\\mathbf{r}\'\\times\\mathbf{r}\'\'|}{\\|\\mathbf{r}\'\\|^3}',
  ],
  hypotheses: ['Curve must be regular (speed ||r′(t)|| > 0) for κ(t) to be well-defined.'],
  CanvasComponent: ParametricCanvas,
  ControlsComponent: ParametricControls,
}
