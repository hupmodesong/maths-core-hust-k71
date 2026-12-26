import React, { useMemo } from 'react'
import { create } from 'zustand'
import type { MathModuleContract, MathPreset } from '../../types/curriculum'
import { simulateDoubleIntegratorControl } from '../../math/seriesOde'
import { fmtNum } from '../../math/constants'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ParameterPanel } from '../../components/primitives/ParameterPanel'
import { GraphFormulaCard } from '../../components/primitives/GraphFormulaCard'
import { drawArrow2D, drawCanvasTag } from '../../components/primitives/canvasAnnotations'

interface OcState {
  mode: 'bang-bang' | 'lqr'
  x0: number
  v0: number
  uMax: number
}

const PRESETS: MathPreset<OcState>[] = [
  {
    id: 'oc-bang',
    label: 'Bang-Bang Time-Optimal (Pontryagin Switching)',
    tier: 'starter',
    description: 'Slams full thrust +u_max then full brake -u_max right on the parabolic switching curve!',
    state: { mode: 'bang-bang', x0: -2.0, v0: 0.6, uMax: 1.2 },
  },
  {
    id: 'oc-lqr',
    label: 'Clamped LQR Smooth Feedback',
    tier: 'standard',
    description: 'Proportional-derivative feedback smoothly coasts to (0, 0), clipped when |u| > u_max.',
    state: { mode: 'lqr', x0: -2.0, v0: 0.6, uMax: 1.2 },
  },
  {
    id: 'oc-low-thrust',
    label: 'Input Saturation Limit (Weak Actuator u_max=0.35)',
    tier: 'edge',
    description: 'When max braking force u_max is weak, stopping distance grows dramatically before reaching origin.',
    state: { mode: 'bang-bang', x0: -1.5, v0: 1.6, uMax: 0.35 },
  },
]

const useOcStore = create<
  OcState & {
    activePresetId: string
    setMode: (m: OcState['mode']) => void
    setX0: (x: number) => void
    setV0: (v: number) => void
    setUMax: (u: number) => void
    applyPreset: (p: MathPreset<OcState>) => void
  }
>((set) => ({
  ...PRESETS[0].state,
  activePresetId: PRESETS[0].id,
  setMode: (mode) => set({ mode, activePresetId: '' }),
  setX0: (x0) => set({ x0, activePresetId: '' }),
  setV0: (v0) => set({ v0, activePresetId: '' }),
  setUMax: (uMax) => set({ uMax, activePresetId: '' }),
  applyPreset: (p) => set({ ...p.state, activePresetId: p.id }),
}))

const OcCanvas: React.FC = () => {
  const st = useOcStore()
  const traj = useMemo(
    () => simulateDoubleIntegratorControl(st.x0, st.v0, st.uMax, st.mode),
    [st.x0, st.v0, st.uMax, st.mode],
  )
  const last = traj[traj.length - 1]

  return (
    <PlotCanvas2D
      initialScale={82}
      topLeftBanner={
        <GraphFormulaCard
          latex={`\\ddot{x} = u,\\; |u| \\le ${fmtNum(st.uMax, 2)},\\quad u^* = -u_{\\max}\\,\\text{sgn}\\!\\left(x + \\frac{v|v|}{2u_{\\max}}\\right)`}
          explanation="Drives state (x, v) to the origin under bounded thrust; Bang-Bang switches right on the dashed parabola."
        />
      }
      onWorldClick={(wx, wy) => {
        st.setX0(Number(wx.toFixed(2)))
        st.setV0(Number(wy.toFixed(2)))
      }}
      hudItems={[
        { label: 'Controller', value: st.mode === 'bang-bang' ? 'Bang-Bang' : 'LQR', accent: 'sky' },
        { label: '|u| ≤ uₘₐₓ', value: fmtNum(st.uMax, 2), accent: 'amber' },
        { label: 'Final (x, v)', value: `(${fmtNum(last.pos, 2)}, ${fmtNum(last.vel, 2)})`, accent: 'emerald' },
      ]}
      legendItems={[
        { label: 'Phase Trajectory (x, v)', style: 'sky' },
        { label: 'Bang-Bang Switching Curve', style: 'amber' },
      ]}
      draw={({ ctx, theme, toScreen }) => {
        // Switching curve x = -v|v| / (2 uMax)
        ctx.save()
        ctx.strokeStyle = theme.amber
        ctx.setLineDash([5, 4])
        ctx.lineWidth = 1.8
        ctx.beginPath()
        for (let i = 0; i <= 120; i++) {
          const v = -3 + (i / 120) * 6
          const x = -(v * Math.abs(v)) / (2 * Math.max(0.1, st.uMax))
          const [sx, sy] = toScreen(x, v)
          if (i === 0) ctx.moveTo(sx, sy)
          else ctx.lineTo(sx, sy)
        }
        ctx.stroke()
        ctx.restore()

        // Trajectory
        ctx.strokeStyle = theme.sky
        ctx.lineWidth = 2.8
        ctx.beginPath()
        traj.forEach((p, i) => {
          const [sx, sy] = toScreen(p.pos, p.vel)
          if (i === 0) ctx.moveTo(sx, sy)
          else ctx.lineTo(sx, sy)
        })
        ctx.stroke()

        const [sx0, sy0] = toScreen(st.x0, st.v0)
        ctx.fillStyle = theme.emerald
        ctx.beginPath()
        ctx.arc(sx0, sy0, 5.5, 0, Math.PI * 2)
        ctx.fill()

        const midIdx = Math.floor(traj.length * 0.35)
        if (midIdx > 2 && midIdx + 2 < traj.length) {
          const [mx1, my1] = toScreen(traj[midIdx].pos, traj[midIdx].vel)
          const [mx2, my2] = toScreen(traj[midIdx + 2].pos, traj[midIdx + 2].vel)
          drawArrow2D(ctx, mx1, my1, mx2, my2, theme.sky, 2.5)
        }
        const [ox, oy] = toScreen(0, 0)
        drawCanvasTag(ctx, ox + 8, oy + 14, 'Target (0,0)', theme.bg, theme.emerald)
        const [swx, swy] = toScreen(-0.8, 1.4)
        drawCanvasTag(ctx, swx, swy, 'u = +u_max', theme.bg, theme.sky)
        const [swx2, swy2] = toScreen(0.8, -1.4)
        drawCanvasTag(ctx, swx2, swy2, 'u = -u_max', theme.bg, theme.amber)
      }}
    />
  )
}

const OcControls: React.FC = () => {
  const st = useOcStore()
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 border" style={{ borderColor: 'var(--border-grid)' }}>
        {(['bang-bang', 'lqr'] as const).map((m) => (
          <button
            key={m}
            onClick={() => st.setMode(m)}
            className="py-1 font-mono-num text-[10px] cursor-pointer"
            style={
              st.mode === m
                ? { backgroundColor: 'var(--inv-bg)', color: 'var(--inv-fg)' }
                : { color: 'var(--fg-secondary)' }
            }
          >
            {m === 'bang-bang' ? 'Bang-Bang' : 'LQR'}
          </button>
        ))}
      </div>

      <ParameterPanel
        sliders={[
          {
            id: 'oc-u',
            label: 'Control Bound u_max',
            value: st.uMax,
            min: 0.25,
            max: 2.5,
            step: 0.05,
            onChange: st.setUMax,
          },
          {
            id: 'oc-x0',
            label: 'Initial Position x₀',
            value: st.x0,
            min: -3,
            max: 3,
            step: 0.1,
            onChange: st.setX0,
          },
          {
            id: 'oc-v0',
            label: 'Initial Velocity v₀',
            value: st.v0,
            min: -2.5,
            max: 2.5,
            step: 0.1,
            onChange: st.setV0,
          },
        ]}
        presets={PRESETS}
        activePresetId={st.activePresetId}
        onSelectPreset={st.applyPreset}
      />
    </div>
  )
}

export const OptimalControlModule: MathModuleContract = {
  id: 'optimal-control',
  courseCode: 'MI3552E',
  title: 'Optimal Control: Bang-Bang Switching vs. LQR',
  subtitleVi: 'Điều khiển tối ưu & Nguyên lý cực đại Pontryagin',
  beginnerSummary:
    'To park a frictionless rocket at (position=0, velocity=0) as fast as possible with bounded thrusters |u| <= u_max, Pontryagin’s principle proves you should fire full forward until hitting the dashed braking parabola, then slam full reverse!',
  guidedSteps: [
    {
      id: 'oc-s1',
      prompt: 'Click different (x, v) starting points on the phase plane and toggle Bang-Bang vs LQR.',
      hint: 'Bang-Bang rides full thrust straight onto the dashed switching parabola; LQR curves smoothly inward.',
    },
  ],
  glossary: [
    {
      term: 'Switching Curve',
      plainEnglish: 'The boundary in (x, v) phase space where optimal control flips from +u_max to -u_max.',
    },
  ],
  theoryLatex: [
    '\\dot{x} = v,\\quad \\dot{v} = u,\\quad |u(t)| \\le u_{\\max} \\implies u^*(t) = -u_{\\max}\\,\\text{sgn}\\!\\left(x + \\frac{v|v|}{2u_{\\max}}\\right)',
  ],
  hypotheses: [
    'Time-optimal bang-bang control switches at most once for a double integrator without singular arcs.',
  ],
  CanvasComponent: OcCanvas,
  ControlsComponent: OcControls,
}
