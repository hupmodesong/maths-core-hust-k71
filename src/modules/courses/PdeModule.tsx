import React, { useMemo } from 'react'
import { create } from 'zustand'
import type { MathModuleContract, MathPreset } from '../../types/curriculum'
import { solveHeat1D, solveWave1D } from '../../math/pdeComplex'
import { fmtNum } from '../../math/constants'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ParameterPanel } from '../../components/primitives/ParameterPanel'
import { GraphFormulaCard } from '../../components/primitives/GraphFormulaCard'
import { drawArrow2D, drawCanvasTag } from '../../components/primitives/canvasAnnotations'

interface PdeState {
  pde: 'heat' | 'wave'
  boundary: 'dirichlet' | 'neumann'
  cflOrR: number
  timeStep: number
}

const PRESETS: MathPreset<PdeState>[] = [
  {
    id: 'pde-heat-ok',
    label: '1D Heat Diffusion (Stable r = 0.40 <= 0.5)',
    tier: 'starter',
    description: 'Sharp spikes smooth out exponentially while respecting boundary conditions.',
    state: { pde: 'heat', boundary: 'dirichlet', cflOrR: 0.4, timeStep: 18 },
  },
  {
    id: 'pde-wave-ok',
    label: '1D Wave Propagation (Stable CFL = 0.85 <= 1.0)',
    tier: 'standard',
    description: 'Initial pulse splits into left & right traveling waves reflecting off fixed ends.',
    state: { pde: 'wave', boundary: 'dirichlet', cflOrR: 0.85, timeStep: 25 },
  },
  {
    id: 'pde-cfl-blowup',
    label: 'CFL Stability Violation (Blow-Up!)',
    tier: 'edge',
    description: 'Exceeding r > 0.5 (Heat) or CFL > 1.0 (Wave) causes sawtooth numerical explosion!',
    state: { pde: 'heat', boundary: 'dirichlet', cflOrR: 0.58, timeStep: 20 },
  },
]

const usePdeStore = create<
  PdeState & {
    activePresetId: string
    setPde: (p: PdeState['pde']) => void
    setBoundary: (b: PdeState['boundary']) => void
    setCflOrR: (v: number) => void
    setTimeStep: (t: number) => void
    applyPreset: (p: MathPreset<PdeState>) => void
  }
>((set) => ({
  ...PRESETS[0].state,
  activePresetId: PRESETS[0].id,
  setPde: (pde) => set({ pde, activePresetId: '' }),
  setBoundary: (boundary) => set({ boundary, activePresetId: '' }),
  setCflOrR: (cflOrR) => set({ cflOrR, activePresetId: '' }),
  setTimeStep: (timeStep) => set({ timeStep }),
  applyPreset: (p) => set({ ...p.state, activePresetId: p.id }),
}))

const PdeCanvas: React.FC = () => {
  const st = usePdeStore()
  const history = useMemo(() => {
    if (st.pde === 'heat') return solveHeat1D(55, 60, st.cflOrR, st.boundary)
    return solveWave1D(60, 60, st.cflOrR)
  }, [st.pde, st.cflOrR, st.boundary])

  const u0 = history[0]
  const uCurr = history[Math.min(st.timeStep, history.length - 1)]
  const stable = st.pde === 'heat' ? st.cflOrR <= 0.5 : st.cflOrR <= 1.0

  return (
    <PlotCanvas2D
      initialScale={120}
      initialOffset={[0.5, 0.4]}
      topLeftBanner={
        <GraphFormulaCard
          latex={
            st.pde === 'heat'
              ? `\\frac{\\partial u}{\\partial t} = \\alpha\\frac{\\partial^2 u}{\\partial x^2},\\quad r = ${fmtNum(st.cflOrR, 2)} \\le 0.5`
              : `\\frac{\\partial^2 u}{\\partial t^2} = c^2\\frac{\\partial^2 u}{\\partial x^2},\\quad \\text{CFL} = ${fmtNum(st.cflOrR, 2)} \\le 1`
          }
          explanation={
            stable
              ? 'Heat smooths temperature peaks; Wave travels sideways. Exceeding the CFL limit triggers sawtooth blow-up.'
              : 'CFL stability condition violated — explicit finite differences amplify high-frequency error!'
          }
        />
      }
      hudItems={[
        { label: 'Equation', value: st.pde === 'heat' ? 'Heat (uₜ = αuₓₓ)' : 'Wave (uₜₜ = c²uₓₓ)', accent: 'sky' },
        { label: st.pde === 'heat' ? 'FTCS r' : 'CFL cΔt/Δx', value: fmtNum(st.cflOrR, 2), accent: 'amber' },
        { label: 'Stability', value: stable ? 'Stable' : 'Unstable blow-up', accent: stable ? 'emerald' : 'rose' },
      ]}
      legendItems={[
        { label: 'u(x, t) current step', style: stable ? 'sky' : 'rose' },
        { label: 'Initial u(x, 0)', style: 'dashed' },
      ]}
      draw={({ ctx, theme, toScreen }) => {
        const plotArr = (arr: number[], dashed: boolean) => {
          ctx.save()
          ctx.strokeStyle = dashed ? theme.muted : stable ? theme.sky : theme.rose
          ctx.lineWidth = dashed ? 1.4 : 2.6
          if (dashed) ctx.setLineDash([4, 4])
          ctx.beginPath()
          arr.forEach((val, i) => {
            const x = i / (arr.length - 1)
            const [sx, sy] = toScreen(x, Math.max(-2.5, Math.min(2.5, val)))
            if (i === 0) ctx.moveTo(sx, sy)
            else ctx.lineTo(sx, sy)
          })
          ctx.stroke()
          ctx.restore()
        }
        plotArr(u0, true)
        plotArr(uCurr, false)

        if (!stable) {
          const [bx, by] = toScreen(0.5, 1.2)
          drawCanvasTag(ctx, bx - 70, by, 'CFL violated -> sawtooth blow-up!', theme.bg, theme.rose, theme.rose)
        } else if (st.pde === 'heat') {
          const [px, py1] = toScreen(0.5, u0[Math.floor(u0.length / 2)])
          const [, py2] = toScreen(0.5, uCurr[Math.floor(uCurr.length / 2)])
          drawArrow2D(ctx, px, py1, px, py2, theme.amber, 2)
          drawCanvasTag(ctx, px + 8, (py1 + py2) / 2, 'Peak diffuses down', theme.bg, theme.amber)
        }
      }}
    />
  )
}

const PdeControls: React.FC = () => {
  const st = usePdeStore()
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 border" style={{ borderColor: 'var(--border-grid)' }}>
        {(['heat', 'wave'] as const).map((p) => (
          <button
            key={p}
            onClick={() => st.setPde(p)}
            className="py-1 font-mono-num text-[11px] cursor-pointer"
            style={
              st.pde === p
                ? { backgroundColor: 'var(--inv-bg)', color: 'var(--inv-fg)' }
                : { color: 'var(--fg-secondary)' }
            }
          >
            {p === 'heat' ? 'Heat PDE' : 'Wave PDE'}
          </button>
        ))}
      </div>

      {st.pde === 'heat' && (
        <div className="grid grid-cols-2 border" style={{ borderColor: 'var(--border-grid)' }}>
          {(['dirichlet', 'neumann'] as const).map((b) => (
            <button
              key={b}
              onClick={() => st.setBoundary(b)}
              className="py-1 font-mono-num text-[10px] cursor-pointer"
              style={
                st.boundary === b
                  ? { backgroundColor: 'var(--inv-bg)', color: 'var(--inv-fg)' }
                  : { color: 'var(--fg-secondary)' }
              }
            >
              {b === 'dirichlet' ? 'Fixed ends (u = 0)' : 'Insulated (uₓ = 0)'}
            </button>
          ))}
        </div>
      )}

      <ParameterPanel
        sliders={[
          {
            id: 'pde-t',
            label: 'Time Step n',
            value: st.timeStep,
            min: 0,
            max: 59,
            step: 1,
            precision: 0,
            onChange: st.setTimeStep,
          },
          {
            id: 'pde-cfl',
            label: st.pde === 'heat' ? 'Diffusion r (stable ≤ 0.5)' : 'CFL Number (stable ≤ 1.0)',
            value: st.cflOrR,
            min: 0.1,
            max: 1.3,
            step: 0.02,
            onChange: st.setCflOrR,
          },
        ]}
        presets={PRESETS}
        activePresetId={st.activePresetId}
        onSelectPreset={st.applyPreset}
      />
    </div>
  )
}

export const PdeModule: MathModuleContract = {
  id: 'pde-heat-wave',
  courseCode: 'MI3070E',
  title: '1D Heat Diffusion, Wave Equation & CFL Stability',
  subtitleVi: 'Phương trình đạo hàm riêng & Điều kiện ổn định CFL',
  beginnerSummary:
    'Heat equations average out temperature spikes until flat; Wave equations preserve pulses as bouncing waves. When the time step tries to leap faster than grid information can travel (violating the CFL condition), tiny rounding errors explode into zig-zag spikes!',
  guidedSteps: [
    {
      id: 'pde-s1',
      prompt: 'Load "CFL Stability Violation" and watch the alternating sawtooth spikes grow.',
      hint: 'For explicit Heat FTCS, r = αΔt/Δx² must be <= 0.5; for Wave, CFL = cΔt/Δx must be <= 1.0.',
    },
  ],
  glossary: [
    {
      term: 'CFL Condition',
      plainEnglish: 'Numerical rule saying a simulation time step cannot outrun physical wave/diffusion speed.',
    },
  ],
  theoryLatex: [
    '\\frac{\\partial u}{\\partial t} = \\alpha \\frac{\\partial^2 u}{\\partial x^2} \\quad (r \\le \\tfrac{1}{2}), \\qquad \\frac{\\partial^2 u}{\\partial t^2} = c^2 \\frac{\\partial^2 u}{\\partial x^2} \\quad (\\text{CFL} \\le 1)',
  ],
  hypotheses: [
    'Explicit finite-difference PDE solvers fail catastrophically whenever stability bounds (r <= 0.5 or CFL <= 1) are violated.',
  ],
  CanvasComponent: PdeCanvas,
  ControlsComponent: PdeControls,
}
