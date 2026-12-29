import React, { useEffect, useMemo, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D, type PlotDragHandle } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'

export const useLagStore = create<{
  thetaDeg: number
  radius: number
  setField: (patch: Partial<{ thetaDeg: number; radius: number }>) => void
}>((set) => ({
  thetaDeg: 45,
  radius: 1.8,
  setField: (patch) => set(patch),
}))

// Maximize f(x,y) = x*y subject to g(x,y) = x^2 + y^2 - r^2 = 0
const LagrangeCanvas: React.FC = () => {
  const { thetaDeg, radius, setField } = useLagStore()
  const rad = (thetaDeg * Math.PI) / 180
  const x = radius * Math.cos(rad)
  const y = radius * Math.sin(rad)
  const fVal = x * y
  // ∇f = (y, x), ∇g = (2x, 2y)
  const gfx = y
  const gfy = x
  const ggx = 2 * x
  const ggy = 2 * y
  const cross = Math.abs(gfx * ggy - gfy * ggx)
  const isOptimal = cross < 0.18

  const dragHandles = useMemo<PlotDragHandle[]>(
    () => [
      {
        id: 'lag-pt',
        x,
        y,
        color: isOptimal ? 'emerald' : 'amber',
        label: `θ=${Math.round(thetaDeg)}°`,
        onDrag: (wx, wy) => {
          const ang = (Math.atan2(wy, wx) * 180) / Math.PI
          setField({ thetaDeg: Math.round(((ang % 360) + 360) % 360) })
        },
      },
    ],
    [x, y, thetaDeg, isOptimal, setField],
  )

  return (
    <div className="flex-1 min-h-[380px]">
      <PlotCanvas2D
        initialScale={74}
        dragHandles={dragHandles}
        hudItems={[
          { label: 'f(x,y) = xy', value: fVal.toFixed(3), accent: isOptimal ? 'emerald' : 'sky' },
          { label: '|∇f × ∇g|', value: cross.toFixed(3), accent: isOptimal ? 'emerald' : 'rose' },
          { label: 'Optimal?', value: isOptimal ? '∇f ∥ ∇g !' : 'Keep sliding', accent: isOptimal ? 'emerald' : 'amber' },
        ]}
        legendItems={[
          { label: 'Constraint x²+y²=r²', style: 'amber' },
          { label: '∇f = (y, x)', style: 'sky' },
          { label: '∇g = (2x, 2y)', style: 'amber' },
        ]}
        draw={({ ctx, toScreen }) => {
          // Hyperbola level curve xy = fVal
          ctx.save()
          ctx.strokeStyle = '#58c4dd55'
          ctx.lineWidth = 1.6
          if (Math.abs(fVal) > 0.05) {
            for (const sign of [-1, 1]) {
              ctx.beginPath()
              let on = false
              for (let i = 1; i <= 120; i++) {
                const xv = sign * (0.1 + (i / 120) * 4)
                const yv = fVal / xv
                if (Math.abs(yv) > 5) {
                  on = false
                  continue
                }
                const [sx, sy] = toScreen(xv, yv)
                if (!on) {
                  ctx.moveTo(sx, sy)
                  on = true
                } else ctx.lineTo(sx, sy)
              }
              ctx.stroke()
            }
          }
          ctx.restore()

          // Constraint circle
          const [ox, oy] = toScreen(0, 0)
          ctx.save()
          ctx.strokeStyle = '#f4d03f'
          ctx.lineWidth = 2.0
          ctx.beginPath()
          ctx.arc(ox, oy, radius * 74, 0, Math.PI * 2)
          ctx.stroke()

          // Vectors at (x,y)
          const [px, py] = toScreen(x, y)
          const [fx, fy] = toScreen(x + gfx * 0.55, y + gfy * 0.55)
          const [gx, gy] = toScreen(x + ggx * 0.25, y + ggy * 0.25)

          ctx.strokeStyle = '#58c4dd'
          ctx.lineWidth = 2.8
          ctx.beginPath()
          ctx.moveTo(px, py)
          ctx.lineTo(fx, fy)
          ctx.stroke()

          ctx.strokeStyle = '#f4d03f'
          ctx.lineWidth = 2.8
          ctx.beginPath()
          ctx.moveTo(px, py)
          ctx.lineTo(gx, gy)
          ctx.stroke()

          ctx.fillStyle = isOptimal ? '#83c167' : '#ffffff'
          ctx.beginPath()
          ctx.arc(px, py, 5, 0, Math.PI * 2)
          ctx.fill()
          ctx.restore()
        }}
      />
    </div>
  )
}

const LagrangeControls: React.FC = () => {
  const { thetaDeg, radius, setField } = useLagStore()
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    if (!playing) return
    let rafId = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const cur = useLagStore.getState().thetaDeg
      useLagStore.getState().setField({ thetaDeg: (cur + dt * 42) % 360 })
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
        <span>{playing ? 'Pause orbit θ' : 'Animate orbit θ'}</span>
      </button>
      <div className="text-[12px] text-[#a3a3a3]">
        Maximize <strong className="text-white">f(x,y) = xy</strong> on the circle{' '}
        <strong className="text-white">x² + y² = r²</strong>.
      </div>
      <ScrubbableNumberInput label="Angle θ (deg)" value={thetaDeg} min={0} max={360} step={1} onChange={(v) => { setPlaying(false); setField({ thetaDeg: v }) }} />
      <ScrubbableNumberInput label="Circle radius r" value={radius} min={0.8} max={2.6} step={0.1} onChange={(v) => { setPlaying(false); setField({ radius: v }) }} />
    </div>
  )
}

export const LagrangeMultipliersModule: MathModuleContract = {
  id: 'lagrange-multipliers',
  courseCode: 'MI1111E',
  section: 'Multivariable & Partial Calculus',
  title: 'Lagrange Multipliers & Constrained Extrema',
  kind: 'visual',
  beginnerSummary:
    'A constrained optimum occurs precisely where the level curve of f kisses the constraint curve g = 0—meaning their gradients ∇f and ∇g become parallel!',
  formulaAnatomy: {
    title: 'Lagrange Multiplier Condition',
    fullLatex:
      '\\textcolor{#58C4DD}{\\nabla f(x,y)} = \\textcolor{#83C167}{\\lambda}\\,\\textcolor{#F4D03F}{\\nabla g(x,y)},\\qquad g(x,y) = 0',
    terms: [
      { id: 'lm-f', latex: '\\nabla f', color: 'blue', label: 'Objective Gradient', meaning: 'Direction of steepest increase of the function being optimized.' },
      { id: 'lm-g', latex: '\\nabla g', color: 'yellow', label: 'Constraint Normal', meaning: 'Perpendicular to the allowed curve g(x, y) = 0.' },
      { id: 'lm-lam', latex: '\\lambda', color: 'green', label: 'Lagrange Multiplier', meaning: 'Shadow price measuring how much the optimal value changes if the constraint relaxes.' },
    ],
  },
  guidedSteps: [
    { id: 'lm-1', prompt: 'Slide θ to 45°, 135°, 225°, and 315° and check |∇f × ∇g|.', hint: 'At all four corners, ∇f and ∇g point along the exact same line (parallel or anti-parallel).' },
  ],
  glossary: [
    { term: 'Lagrangian', symbol: '\\mathcal{L} = f - \\lambda g', plainEnglish: 'Auxiliary function whose unconstrained stationary points solve the constrained problem.' },
    { term: 'Shadow Price', symbol: '\\lambda', plainEnglish: 'Marginal rate of change of f* with respect to the constraint bound.' },
  ],
  theoryLatex: ['\\nabla \\mathcal{L}(x,y,\\lambda) = 0 \\iff \\nabla f = \\lambda \\nabla g,\\; g(x,y)=0'],
  hypotheses: ['Requires the constraint qualification ∇g ≠ 0 at the candidate point.'],
  CanvasComponent: LagrangeCanvas,
  ControlsComponent: LagrangeControls,
}
