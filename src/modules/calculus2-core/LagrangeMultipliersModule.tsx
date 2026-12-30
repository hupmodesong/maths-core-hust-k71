import React, { useEffect, useMemo } from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D, type PlotDragHandle } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import { prefersReducedMotion } from '../../utils/tween'

interface LagState {
  thetaDeg: number
  radius: number
  playing: boolean
  speed: number
  setField: (patch: Partial<LagState>) => void
  cycleSpeed: () => void
  togglePlaying: () => void
}

export const useLagStore = create<LagState>((set) => ({
  thetaDeg: 45,
  radius: 1.8,
  playing: false,
  speed: 1,
  setField: (patch) => set(patch),
  cycleSpeed: () => set((s) => ({ speed: s.speed === 0.5 ? 1 : s.speed === 1 ? 2 : 0.5 })),
  togglePlaying: () =>
    set((s) => {
      if (!s.playing && prefersReducedMotion()) return { playing: false }
      return { playing: !s.playing }
    }),
}))

// Maximize f(x,y) = x*y subject to g(x,y) = x^2 + y^2 - r^2 = 0
const LagrangeCanvas: React.FC = () => {
  const { thetaDeg, radius, playing, speed, setField, cycleSpeed, togglePlaying } = useLagStore()

  useEffect(() => {
    if (!playing || prefersReducedMotion()) return
    let rafId = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const st = useLagStore.getState()
      st.setField({ thetaDeg: (st.thetaDeg + dt * 42 * st.speed) % 360 })
      rafId = window.requestAnimationFrame(tick)
    }
    rafId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(rafId)
  }, [playing])

  const rad = (thetaDeg * Math.PI) / 180
  const x = radius * Math.cos(rad)
  const y = radius * Math.sin(rad)
  const fVal = x * y
  // First partial derivatives: f_x = y, f_y = x; g_x = 2x, g_y = 2y
  const fx = y
  const fy = x
  const gx = 2 * x
  const gy = 2 * y
  const tangencyDet = Math.abs(fx * gy - fy * gx)
  const isExactTangent = tangencyDet < 0.08
  const isOptimal = tangencyDet < 0.18
  const lambdaEst = Math.abs(gx) + Math.abs(gy) > 1e-4 ? (fx * gx + fy * gy) / (gx * gx + gy * gy) : 0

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
          setField({ playing: false, thetaDeg: Math.round(((ang % 360) + 360) % 360) })
        },
      },
    ],
    [x, y, thetaDeg, isOptimal, setField],
  )

  return (
    <div className="flex-1 min-h-[380px] flex flex-col">
      <PlotCanvas2D
        initialScale={74}
        dragHandles={dragHandles}
        animation={{ playing, onToggle: togglePlaying, speed, onCycleSpeed: cycleSpeed, label: 'Orbit θ' }}
        hudItems={[
          { label: 'f(x,y) = xy', value: fVal.toFixed(3), accent: isOptimal ? 'emerald' : 'sky' },
          { label: '|f_x g_y − f_y g_x|', value: tangencyDet.toFixed(3), accent: isOptimal ? 'emerald' : 'rose' },
          { label: 'Status', value: isOptimal ? 'Tangent (λ = ' + lambdaEst.toFixed(2) + ')' : 'Crossing', accent: isOptimal ? 'emerald' : 'amber' },
        ]}
        legendItems={[
          { label: 'Constraint g = 0', style: 'amber' },
          { label: 'Level curve f = c', style: 'sky' },
          { label: 'Shared tangent', style: 'emerald' },
        ]}
        draw={({ ctx, cam, toScreen }) => {
          ctx.save()
          // Neighboring faint hyperbola level curves f(x,y) = c
          const baseC = (radius * radius) / 2
          for (const c of [-baseC, -baseC * 0.5, baseC * 0.5, baseC]) {
            ctx.strokeStyle = '#242424'
            ctx.lineWidth = 1.0
            for (const sign of [-1, 1]) {
              ctx.beginPath()
              let on = false
              for (let i = 1; i <= 100; i++) {
                const xv = sign * (0.1 + (i / 100) * 4)
                const yv = c / xv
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

          // Active hyperbola level curve xy = fVal
          ctx.strokeStyle = isOptimal ? '#83c167' : '#58c4dd'
          ctx.lineWidth = isOptimal ? 2.4 : 1.9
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

          // Constraint circle — properly scales with zoom via cam.scale
          const [ox, oy] = toScreen(0, 0)
          ctx.strokeStyle = '#f4d03f'
          ctx.lineWidth = 2.0
          ctx.beginPath()
          ctx.arc(ox, oy, radius * cam.scale, 0, Math.PI * 2)
          ctx.stroke()

          // Tangent line to constraint circle g = 0 at (x, y)
          const gNorm = Math.hypot(gx, gy) || 1
          const gtx = -gy / gNorm
          const gty = gx / gNorm
          const [c1x, c1y] = toScreen(x - gtx * 1.4, y - gty * 1.4)
          const [c2x, c2y] = toScreen(x + gtx * 1.4, y + gty * 1.4)
          ctx.setLineDash([5, 4])
          ctx.strokeStyle = isOptimal ? '#83c167' : '#f4d03f88'
          ctx.lineWidth = isOptimal ? 2.6 : 1.6
          ctx.beginPath()
          ctx.moveTo(c1x, c1y)
          ctx.lineTo(c2x, c2y)
          ctx.stroke()
          ctx.setLineDash([])

          // Tangent line to level curve f = c at (x, y)
          const fNorm = Math.hypot(fx, fy) || 1
          const ftx = -fy / fNorm
          const fty = fx / fNorm
          const [f1x, f1y] = toScreen(x - ftx * 1.4, y - fty * 1.4)
          const [f2x, f2y] = toScreen(x + ftx * 1.4, y + fty * 1.4)
          ctx.strokeStyle = isOptimal ? '#83c167' : '#58c4dd'
          ctx.lineWidth = isOptimal ? 2.4 : 1.8
          ctx.beginPath()
          ctx.moveTo(f1x, f1y)
          ctx.lineTo(f2x, f2y)
          ctx.stroke()

          // Probe point with crisp tangency halo when |f_x g_y - f_y g_x| < 0.08
          const [px, py] = toScreen(x, y)
          if (isExactTangent) {
            ctx.fillStyle = '#83c16744'
            ctx.beginPath()
            ctx.arc(px, py, 16, 0, Math.PI * 2)
            ctx.fill()
            ctx.strokeStyle = '#83c167'
            ctx.lineWidth = 2.0
            ctx.beginPath()
            ctx.arc(px, py, 12, 0, Math.PI * 2)
            ctx.stroke()
          }
          ctx.fillStyle = isOptimal ? '#83c167' : '#ffffff'
          ctx.beginPath()
          ctx.arc(px, py, 5.5, 0, Math.PI * 2)
          ctx.fill()
          ctx.restore()
        }}
      />
    </div>
  )
}

const LagrangeControls: React.FC = () => {
  const { thetaDeg, radius, setField } = useLagStore()

  return (
    <div className="space-y-2.5">
      <div className="text-[12px] text-[#a3a3a3] space-y-1">
        <div>Maximize <KaTeXBlock math={'f(x,y) = xy'} throttleMs={0} /></div>
        <div>on <KaTeXBlock math={'x^2 + y^2 = r^2'} throttleMs={0} /></div>
      </div>
      <ScrubbableNumberInput label="Angle θ (deg)" value={thetaDeg} min={0} max={360} step={1} onChange={(v) => setField({ playing: false, thetaDeg: v })} />
      <ScrubbableNumberInput label="Circle radius r" value={radius} min={0.8} max={2.6} step={0.1} onChange={(v) => setField({ playing: false, radius: v })} />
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
    'A constrained optimum occurs where the level curve f(x, y) = c becomes tangent to the constraint curve g(x, y) = 0, forcing f_x g_y − f_y g_x = 0 and solving the Lagrangian system L_x = L_y = g = 0.',
  formulaAnatomy: {
    title: 'Lagrange Multiplier System',
    fullLatex:
      '\\mathcal{L}(x,y,\\lambda) = \\textcolor{#58C4DD}{f(x,y)} + \\textcolor{#83C167}{\\lambda}\\,\\textcolor{#F4D03F}{g(x,y)},\\quad \\mathcal{L}_x = \\mathcal{L}_y = g = 0',
    terms: [
      { id: 'lm-f', latex: 'f_x,\\, f_y', color: 'blue', label: 'Objective Partials', meaning: 'First partial derivatives of the function being optimized.' },
      { id: 'lm-g', latex: 'g_x,\\, g_y', color: 'yellow', label: 'Constraint Partials', meaning: 'First partial derivatives of the constraint g(x, y) = 0.' },
      { id: 'lm-lam', latex: '\\lambda', color: 'green', label: 'Lagrange Multiplier', meaning: 'Scalar tying f_x = −λ g_x and f_y = −λ g_y at tangency.' },
    ],
  },
  guidedSteps: [
    { id: 'lm-1', prompt: 'Slide θ to 45°, 135°, 225°, and 315° and check |f_x g_y − f_y g_x|.', hint: 'At all four corners, the hyperbola tangent and circle tangent coincide so f_x g_y − f_y g_x = 0.' },
  ],
  glossary: [
    { term: 'Lagrangian', symbol: '\\mathcal{L} = f + \\lambda g', plainEnglish: 'Auxiliary function whose partial-derivative zeros solve the constrained problem.' },
    { term: 'Tangency Condition', symbol: 'f_x g_y - f_y g_x = 0', plainEnglish: 'Both implicit slopes −f_x/f_y and −g_x/g_y match at the optimum.' },
  ],
  theoryLatex: [
    '\\mathcal{L}_x = f_x + \\lambda g_x = 0,\\quad \\mathcal{L}_y = f_y + \\lambda g_y = 0,\\quad g(x,y) = 0',
    'f_x g_y - f_y g_x = 0 \\quad (\\text{shared tangent line})',
  ],
  hypotheses: ['Requires (g_x, g_y) ≠ (0, 0) at the candidate point so the constraint curve is smooth.'],
  CanvasComponent: LagrangeCanvas,
  ControlsComponent: LagrangeControls,
}
