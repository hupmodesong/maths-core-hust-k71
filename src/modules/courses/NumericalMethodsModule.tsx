import React, { useMemo } from 'react'
import { compile, type EvalFunction } from 'mathjs'
import { create } from 'zustand'
import type { MathModuleContract, MathPreset } from '../../types/curriculum'
import { exprToLatex } from '../../math/calculus'
import { solveScalarOde } from '../../math/seriesOde'
import { fmtNum } from '../../math/constants'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ParameterPanel } from '../../components/primitives/ParameterPanel'
import { FormulaInputBox } from '../../components/primitives/FormulaInputBox'
import { GraphFormulaCard } from '../../components/primitives/GraphFormulaCard'
import { drawCanvasTag } from '../../components/primitives/canvasAnnotations'

interface NmState {
  expr: string
  lambda: number
  stepSizeH: number
  y0: number
  tEnd: number
  isLinearLam: boolean
}

function compileOdeRhs(expr: string, lam: number): { fn: ((t: number, y: number) => number) | null; error: string | null } {
  try {
    const c: EvalFunction = compile(expr.trim())
    const probe = c.evaluate({ t: 0, y: 1, lam, pi: Math.PI, e: Math.E })
    if (typeof probe !== 'number') return { fn: null, error: 'Must return number' }
    return {
      fn: (t, y) => {
        try {
          const v = c.evaluate({ t, y, lam, pi: Math.PI, e: Math.E })
          return typeof v === 'number' && Number.isFinite(v) ? v : 0
        } catch {
          return 0
        }
      },
      error: null,
    }
  } catch (err) {
    return { fn: null, error: err instanceof Error ? err.message : 'Syntax error' }
  }
}

const PRESETS: MathPreset<NmState>[] = [
  {
    id: 'nm-accurate',
    label: 'Smooth Decay: y\' = lam·y (h = 0.25)',
    tier: 'starter',
    description: 'Small step h=0.25 keeps Euler stable with slight drift, while RK4 hugs exact e^(λt).',
    state: { expr: 'lam * y', lambda: -1, stepSizeH: 0.25, y0: 1.5, tEnd: 5, isLinearLam: true },
  },
  {
    id: 'nm-stiff',
    label: 'Stiff Instability: |1 + hλ| > 1 Blow-Up!',
    tier: 'edge',
    description: 'With λ = -4 and h = 0.6, |1 + hλ| = 1.4 > 1 so Forward Euler oscillates and explodes!',
    state: { expr: 'lam * y', lambda: -4, stepSizeH: 0.6, y0: 1.0, tEnd: 5, isLinearLam: true },
  },
  {
    id: 'nm-logistic',
    label: 'Nonlinear Logistic Growth: y * (2 - y)',
    tier: 'standard',
    description: 'Custom nonlinear ODE converging smoothly toward carrying capacity y = 2.',
    state: { expr: 'y * (2 - y)', lambda: -1, stepSizeH: 0.3, y0: 0.2, tEnd: 5, isLinearLam: false },
  },
]

const useNmStore = create<
  NmState & {
    activePresetId: string
    rhsFn: (t: number, y: number) => number
    syntaxError: string | null
    setExpr: (s: string) => void
    setLambda: (l: number) => void
    setH: (h: number) => void
    setY0: (y: number) => void
    applyPreset: (p: MathPreset<NmState>) => void
  }
>((set, get) => ({
  ...PRESETS[1].state,
  activePresetId: PRESETS[1].id,
  rhsFn: compileOdeRhs(PRESETS[1].state.expr, PRESETS[1].state.lambda).fn!,
  syntaxError: null,
  setExpr: (expr) => {
    const st = get()
    const res = compileOdeRhs(expr, st.lambda)
    if (res.fn) set({ expr, rhsFn: res.fn, syntaxError: null, isLinearLam: expr.trim() === 'lam * y', activePresetId: '' })
    else set({ expr, syntaxError: res.error })
  },
  setLambda: (lambda) => {
    const st = get()
    const res = compileOdeRhs(st.expr, lambda)
    set({ lambda, rhsFn: res.fn ?? st.rhsFn, activePresetId: '' })
  },
  setH: (stepSizeH) => set({ stepSizeH, activePresetId: '' }),
  setY0: (y0) => set({ y0, activePresetId: '' }),
  applyPreset: (pr) => {
    const res = compileOdeRhs(pr.state.expr, pr.state.lambda)
    set({ ...pr.state, rhsFn: res.fn ?? ((_t, y) => -y), syntaxError: res.error, activePresetId: pr.id })
  },
}))

const NmCanvas: React.FC = () => {
  const st = useNmStore()

  const data = useMemo(() => {
    const euler = solveScalarOde(st.rhsFn, 0, st.y0, st.stepSizeH, st.tEnd, 'euler')
    const rk4 = solveScalarOde(st.rhsFn, 0, st.y0, st.stepSizeH, st.tEnd, 'rk4')
    return { euler, rk4 }
  }, [st.rhsFn, st.y0, st.stepSizeH, st.tEnd])

  const stabilityFactor = Math.abs(1 + st.stepSizeH * st.lambda)

  return (
    <PlotCanvas2D
      initialScale={70}
      initialOffset={[2.3, 0.8]}
      topLeftBanner={
        <GraphFormulaCard
          latex={`y'(t) = ${exprToLatex(st.expr)},\\quad y_{n+1} = y_n + h\\,f(t_n, y_n)`}
          explanation="Compares 4th-order RK4 (blue) vs Forward Euler (amber/rose); when |1+hλ| > 1, Euler overshoots and blows up."
        />
      }
      hudItems={[
        ...(st.isLinearLam
          ? [
              { label: '|1 + hλ| (EULER)', value: fmtNum(stabilityFactor, 2), accent: stabilityFactor <= 1 ? ('emerald' as const) : ('rose' as const) },
            ]
          : []),
        { label: 'RK4 END y', value: fmtNum(data.rk4[data.rk4.length - 1]?.y ?? 0, 4), accent: 'sky' },
        { label: 'EULER END y', value: fmtNum(data.euler[data.euler.length - 1]?.y ?? 0, 4), accent: 'amber' },
      ]}
      legendItems={[
        { label: 'RK4 Solver', style: 'sky' },
        ...(st.isLinearLam ? [{ label: 'Exact y₀ e^(λt)', style: 'emerald' as const }] : []),
        { label: 'Forward Euler', style: st.isLinearLam && stabilityFactor > 1 ? 'rose' : 'amber' },
      ]}
      draw={({ ctx, theme, toScreen }) => {
        if (st.isLinearLam) {
          ctx.strokeStyle = theme.emerald
          ctx.lineWidth = 1.8
          ctx.beginPath()
          for (let i = 0; i <= 150; i++) {
            const t = (i / 150) * st.tEnd
            const [sx, sy] = toScreen(t, st.y0 * Math.exp(st.lambda * t))
            if (i === 0) ctx.moveTo(sx, sy)
            else ctx.lineTo(sx, sy)
          }
          ctx.stroke()
        }

        ctx.strokeStyle = theme.sky
        ctx.lineWidth = 2.6
        ctx.beginPath()
        data.rk4.forEach((p, i) => {
          const [sx, sy] = toScreen(p.t, Math.max(-6, Math.min(6, p.y)))
          if (i === 0) ctx.moveTo(sx, sy)
          else ctx.lineTo(sx, sy)
        })
        ctx.stroke()

        ctx.save()
        ctx.strokeStyle = st.isLinearLam && stabilityFactor > 1 ? theme.rose : theme.amber
        ctx.setLineDash([5, 4])
        ctx.lineWidth = 2.2
        ctx.beginPath()
        data.euler.forEach((p, i) => {
          const [sx, sy] = toScreen(p.t, Math.max(-6, Math.min(6, p.y)))
          if (i === 0) ctx.moveTo(sx, sy)
          else ctx.lineTo(sx, sy)
        })
        ctx.stroke()
        ctx.restore()

        const [tx, ty] = toScreen(2.2, 2.2)
        drawCanvasTag(
          ctx,
          tx,
          ty,
          st.isLinearLam && stabilityFactor > 1 ? 'Euler |1+hλ|>1 oscillates!' : 'RK4 tracks true slope ✓',
          theme.bg,
          st.isLinearLam && stabilityFactor > 1 ? theme.rose : theme.emerald,
          st.isLinearLam && stabilityFactor > 1 ? theme.rose : theme.emerald,
        )
      }}
    />
  )
}

const NmControls: React.FC = () => {
  const st = useNmStore()
  return (
    <div className="space-y-2.5">
      <FormulaInputBox
        label="Custom ODE y' = f(t, y)"
        latexPrefix="y'"
        value={st.expr}
        onChange={st.setExpr}
        error={st.syntaxError}
        hint="vars: t, y, lam"
      />
      <ParameterPanel
        sliders={[
          { id: 'nm-h', label: 'Step Size h', value: st.stepSizeH, min: 0.05, max: 1.0, step: 0.02, accent: 'amber', onChange: st.setH },
          { id: 'nm-y0', label: 'Initial y₀', value: st.y0, min: -2, max: 3, step: 0.1, accent: 'sky', onChange: st.setY0 },
          { id: 'nm-lam', label: 'Parameter lam', value: st.lambda, min: -6, max: 0.5, step: 0.25, onChange: st.setLambda },
        ]}
        presets={PRESETS}
        activePresetId={st.activePresetId}
        onSelectPreset={st.applyPreset}
      />
    </div>
  )
}

export const NumericalMethodsModule: MathModuleContract = {
  id: 'numerical-ode',
  courseCode: 'MI3042E',
  title: 'ODE Integrators (Euler vs. RK4) & Stiffness',
  subtitleVi: 'Phương pháp tính: Giải PTVP & Tính cứng',
  beginnerSummary:
    'Type any custom differential equation y\' = f(t, y) and watch Forward Euler vs RK4 march step-by-step! When step size h exceeds the stability bound |1 + hλ| <= 1, Forward Euler flips sign and explodes.',
  guidedSteps: [
    {
      id: 'nm-s1',
      prompt: 'Try typing "cos(t) - y" or load "Stiff Instability" and slide h below 0.50.',
      hint: 'Crossing h = 2/|λ| = 0.50 immediately switches Forward Euler from wild growing oscillations to decaying stability.',
    },
  ],
  glossary: [{ term: 'Stiff ODE', plainEnglish: 'An equation with rapid decay requiring tiny explicit step sizes h just to stay stable.' }],
  theoryLatex: ['y_{n+1} = y_n + h\\lambda y_n = (1 + h\\lambda)^n y_0 \\implies \\text{Stable iff } |1 + h\\lambda| \\le 1'],
  hypotheses: ['Explicit methods have bounded stability regions; stiff equations require implicit solvers or |1 + hλ| <= 1.'],
  CanvasComponent: NmCanvas,
  ControlsComponent: NmControls,
}
