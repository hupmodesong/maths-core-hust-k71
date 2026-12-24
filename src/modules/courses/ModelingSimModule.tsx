import React, { useMemo } from 'react'
import { create } from 'zustand'
import type { MathModuleContract, MathPreset } from '../../types/curriculum'
import { simulateLotkaVolterra, simulateSirModel } from '../../math/seriesOde'
import { fmtNum } from '../../math/constants'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ParameterPanel } from '../../components/primitives/ParameterPanel'
import { GraphFormulaCard } from '../../components/primitives/GraphFormulaCard'
import { drawArrow2D, drawCanvasTag } from '../../components/primitives/canvasAnnotations'

interface ModState {
  model: 'lotka' | 'sir'
  paramA: number // Lotka alpha or SIR beta
  paramB: number // Lotka gamma or SIR gamma
  x0: number
  y0: number
}

const PRESETS: MathPreset<ModState>[] = [
  {
    id: 'ms-lotka-cycle',
    label: 'Lotka-Volterra Predator-Prey Orbit',
    tier: 'starter',
    description: 'Prey boom feeds predators, which crash prey, creating closed periodic loops in phase space.',
    state: { model: 'lotka', paramA: 1.0, paramB: 0.8, x0: 2.0, y0: 1.0 },
  },
  {
    id: 'ms-sir-epidemic',
    label: 'SIR Epidemic Outbreak (R₀ = β/γ > 1)',
    tier: 'standard',
    description: 'When infection rate β > recovery γ, infected curve I(t) spikes before herd immunity bends it down.',
    state: { model: 'sir', paramA: 0.65, paramB: 0.18, x0: 0.96, y0: 0.04 },
  },
  {
    id: 'ms-sir-dieout',
    label: 'Sub-Threshold Containment (R₀ < 1)',
    tier: 'edge',
    description: 'When β < γ, R₀ < 1 so infections monotonically decay without an outbreak wave.',
    state: { model: 'sir', paramA: 0.15, paramB: 0.25, x0: 0.92, y0: 0.08 },
  },
]

const useMsStore = create<
  ModState & {
    activePresetId: string
    setModel: (m: ModState['model']) => void
    setParamA: (v: number) => void
    setParamB: (v: number) => void
    applyPreset: (p: MathPreset<ModState>) => void
  }
>((set) => ({
  ...PRESETS[0].state,
  activePresetId: PRESETS[0].id,
  setModel: (model) => set({ model, activePresetId: '' }),
  setParamA: (paramA) => set({ paramA, activePresetId: '' }),
  setParamB: (paramB) => set({ paramB, activePresetId: '' }),
  applyPreset: (p) => set({ ...p.state, activePresetId: p.id }),
}))

const MsCanvas: React.FC = () => {
  const st = useMsStore()

  const pts = useMemo(() => {
    if (st.model === 'lotka') {
      return simulateLotkaVolterra(st.paramA, 0.5, 0.4, st.paramB, st.x0, st.y0, 28, 0.05)
    }
    return simulateSirModel(st.paramA, st.paramB, st.x0, st.y0, 60, 0.25)
  }, [st.model, st.paramA, st.paramB, st.x0, st.y0])

  const r0 = st.paramA / Math.max(0.01, st.paramB)

  return (
    <PlotCanvas2D
      initialScale={st.model === 'lotka' ? 68 : 110}
      initialOffset={st.model === 'lotka' ? [1.8, 1.5] : [2.5, 0.5]}
      topLeftBanner={
        <GraphFormulaCard
          latex={
            st.model === 'lotka'
              ? `\\dot{x} = ${fmtNum(st.paramA, 2)}x - 0.5xy,\\quad \\dot{y} = 0.4xy - ${fmtNum(st.paramB, 2)}y`
              : `\\dot{I} = (${fmtNum(st.paramA, 2)}S - ${fmtNum(st.paramB, 2)})I,\\quad R_0 = ${fmtNum(r0, 2)}`
          }
          explanation={
            st.model === 'lotka'
              ? 'Prey and predator populations cycle endlessly around the amber equilibrium point.'
              : 'Crossing reproduction number R₀ = β/γ > 1 flips infection I(t) from decay into an epidemic wave.'
          }
        />
      }
      hudItems={
        st.model === 'lotka'
          ? [
              { label: 'SYSTEM', value: 'LOTKA-VOLTERRA', accent: 'sky' },
              { label: 'PLOT', value: 'PHASE (PREY, PRED)' },
              { label: 'EQUIL', value: `(${fmtNum(st.paramB / 0.4, 2)}, ${fmtNum(st.paramA / 0.5, 2)})`, accent: 'amber' },
            ]
          : [
              { label: 'SYSTEM', value: 'SIR EPIDEMIC', accent: 'sky' },
              { label: 'R₀ = β/γ', value: fmtNum(r0, 2), accent: r0 > 1 ? 'rose' : 'emerald' },
              { label: 'REGIME', value: r0 > 1 ? 'OUTBREAK' : 'CONTAINED (R₀<1)', accent: r0 > 1 ? 'rose' : 'emerald' },
            ]
      }
      legendItems={
        st.model === 'lotka'
          ? [{ label: 'Phase Orbit (Prey, Predator)', style: 'sky' }]
          : [
              { label: 'Infected I(t)', style: 'rose' },
              { label: 'Susceptible S(t)', style: 'sky' },
            ]
      }
      draw={({ ctx, theme, toScreen }) => {
        if (st.model === 'lotka') {
          ctx.strokeStyle = theme.sky
          ctx.lineWidth = 2.4
          ctx.beginPath()
          pts.forEach((p, i) => {
            const [sx, sy] = toScreen(p.x, p.y)
            if (i === 0) ctx.moveTo(sx, sy)
            else ctx.lineTo(sx, sy)
          })
          ctx.stroke()

          // Equilibrium dot + phase direction arrow
          const [ex, ey] = toScreen(st.paramB / 0.4, st.paramA / 0.5)
          ctx.fillStyle = theme.amber
          ctx.beginPath()
          ctx.arc(ex, ey, 5, 0, Math.PI * 2)
          ctx.fill()
          drawCanvasTag(ctx, ex + 8, ey - 10, 'Equilibrium', theme.bg, theme.amber)
          if (pts.length > 25) {
            const [ax1, ay1] = toScreen(pts[20].x, pts[20].y)
            const [ax2, ay2] = toScreen(pts[24].x, pts[24].y)
            drawArrow2D(ctx, ax1, ay1, ax2, ay2, theme.sky, 2.4)
          }
          return
        }

        ctx.strokeStyle = theme.rose
        ctx.lineWidth = 2.6
        ctx.beginPath()
        pts.forEach((p, i) => {
          const [sx, sy] = toScreen(p.t / 10, p.y * 2)
          if (i === 0) ctx.moveTo(sx, sy)
          else ctx.lineTo(sx, sy)
        })
        ctx.stroke()

        ctx.strokeStyle = theme.sky
        ctx.lineWidth = 2
        ctx.beginPath()
        pts.forEach((p, i) => {
          const [sx, sy] = toScreen(p.t / 10, p.x * 2)
          if (i === 0) ctx.moveTo(sx, sy)
          else ctx.lineTo(sx, sy)
        })
        ctx.stroke()
      }}
    />
  )
}

const MsControls: React.FC = () => {
  const st = useMsStore()
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 border" style={{ borderColor: 'var(--border-grid)' }}>
        {(['lotka', 'sir'] as const).map((m) => (
          <button
            key={m}
            onClick={() => st.setModel(m)}
            className="py-1 font-mono-num text-[10px] uppercase cursor-pointer"
            style={
              st.model === m
                ? { backgroundColor: 'var(--inv-bg)', color: 'var(--inv-fg)' }
                : { color: 'var(--fg-secondary)' }
            }
          >
            {m === 'lotka' ? 'Lotka-Volterra' : 'SIR Epidemic'}
          </button>
        ))}
      </div>

      <ParameterPanel
        sliders={[
          {
            id: 'ms-a',
            label: st.model === 'lotka' ? 'Prey Birth Rate α' : 'Infection Rate β',
            value: st.paramA,
            min: 0.05,
            max: 1.5,
            step: 0.05,
            onChange: st.setParamA,
          },
          {
            id: 'ms-b',
            label: st.model === 'lotka' ? 'Predator Death γ' : 'Recovery Rate γ',
            value: st.paramB,
            min: 0.05,
            max: 1.5,
            step: 0.05,
            onChange: st.setParamB,
          },
        ]}
        presets={PRESETS}
        activePresetId={st.activePresetId}
        onSelectPreset={st.applyPreset}
      />
    </div>
  )
}

export const ModelingSimModule: MathModuleContract = {
  id: 'modeling-dynamics',
  courseCode: 'MI3562E',
  title: 'Nonlinear Dynamical Simulation (Lotka-Volterra & SIR)',
  subtitleVi: 'Mô hình hóa & Hệ động lực phi tuyến',
  beginnerSummary:
    'Coupled differential equations describe populations pushing and pulling on each other. Watch closed predator-prey orbits in Lotka-Volterra, or see how crossing R₀ = β/γ = 1 flips an epidemic from collapse to outbreak!',
  guidedSteps: [
    {
      id: 'ms-s1',
      prompt: 'Switch to SIR Epidemic and slide β until R₀ = β/γ crosses 1.0.',
      hint: 'Below R₀ = 1 each infected person spreads to < 1 person, so I(t) drops immediately; above 1 it surges.',
    },
  ],
  glossary: [
    {
      term: 'Basic Reproduction Number',
      symbol: 'R_0 = \\beta/\\gamma',
      plainEnglish: 'Average secondary infections caused by one case in a fully susceptible population.',
    },
  ],
  theoryLatex: [
    '\\dot{x} = \\alpha x - \\beta xy, \\quad \\dot{y} = \\delta xy - \\gamma y \\qquad \\text{and} \\qquad \\dot{I} = (\\beta S - \\gamma)I',
  ],
  hypotheses: [
    'Closed Lotka-Volterra orbits require no carrying-capacity damping; logistic limits turn orbits into spirals.',
  ],
  CanvasComponent: MsCanvas,
  ControlsComponent: MsControls,
}
