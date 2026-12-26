import React, { useMemo } from 'react'
import { create } from 'zustand'
import type { MathModuleContract, MathPreset } from '../../types/curriculum'
import { centralDerivative, compileSafeExpr, exprToLatex, type ScalarFn } from '../../math/calculus'
import { evalLagrangePoly, findRootTrace } from '../../math/discreteAlgebra'
import { fmtNum } from '../../math/constants'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ParameterPanel } from '../../components/primitives/ParameterPanel'
import { FormulaInputBox } from '../../components/primitives/FormulaInputBox'
import { GraphFormulaCard } from '../../components/primitives/GraphFormulaCard'
import { drawArrow2D, drawCanvasTag } from '../../components/primitives/canvasAnnotations'

interface NumAnaState {
  mode: 'roots' | 'runge'
  rootMethod: 'bisection' | 'newton' | 'secant'
  expr: string
  x0: number
  polyN: number
  chebyshev: boolean
}

const PRESETS: MathPreset<NumAnaState>[] = [
  {
    id: 'na-newton',
    label: 'Newton Quadratic Convergence: x³ - x - 2',
    tier: 'starter',
    description: 'Tangent lines double accurate decimal digits every step.',
    state: { mode: 'roots', rootMethod: 'newton', expr: 'x^3 - x - 2', x0: 2.2, polyN: 9, chebyshev: false },
  },
  {
    id: 'na-newton-trap',
    label: 'Newton Overshoot: x / (1 + x²)',
    tier: 'edge',
    description: 'Starting at x₀ = 0.85 sends tangent lines flying outward instead of toward root x=0!',
    state: { mode: 'roots', rootMethod: 'newton', expr: 'x / (1 + x^2)', x0: 0.85, polyN: 9, chebyshev: false },
  },
  {
    id: 'na-runge',
    label: 'Runge Phenomenon: 1 / (1 + 25x²)',
    tier: 'edge',
    description: 'Uniformly spacing N=11 points causes wild edge oscillation; toggle Chebyshev to tame it!',
    state: { mode: 'runge', rootMethod: 'newton', expr: '1 / (1 + 25*x^2)', x0: 1.5, polyN: 11, chebyshev: false },
  },
]

export const useNaStore = create<
  NumAnaState & {
    activePresetId: string
    compiledFn: ScalarFn
    syntaxError: string | null
    setMode: (m: NumAnaState['mode']) => void
    setRootMethod: (m: NumAnaState['rootMethod']) => void
    setExpr: (s: string) => void
    setX0: (x: number) => void
    setPolyN: (n: number) => void
    setChebyshev: (c: boolean) => void
    applyPreset: (p: MathPreset<NumAnaState>) => void
  }
>((set) => ({
  ...PRESETS[2].state,
  activePresetId: PRESETS[2].id,
  compiledFn: compileSafeExpr(PRESETS[2].state.expr, 'x').fn!,
  syntaxError: null,
  setMode: (mode) => set({ mode, activePresetId: '' }),
  setRootMethod: (rootMethod) => set({ rootMethod, activePresetId: '' }),
  setExpr: (expr) => {
    const res = compileSafeExpr(expr, 'x')
    if (res.fn) set({ expr, compiledFn: res.fn, syntaxError: null, activePresetId: '' })
    else set({ expr, syntaxError: res.error })
  },
  setX0: (x0) => set({ x0, activePresetId: '' }),
  setPolyN: (polyN) => set({ polyN, activePresetId: '' }),
  setChebyshev: (chebyshev) => set({ chebyshev, activePresetId: '' }),
  applyPreset: (pr) => {
    const res = compileSafeExpr(pr.state.expr, 'x')
    set({
      ...pr.state,
      compiledFn: res.fn ?? ((x) => x),
      syntaxError: res.error,
      activePresetId: pr.id,
    })
  },
}))

const NaCanvas: React.FC = () => {
  const st = useNaStore()

  const rootTrace = useMemo(() => {
    const f = st.compiledFn
    const df = (x: number) => centralDerivative(f, x)
    return { f, steps: findRootTrace(f, df, st.rootMethod, -2.5, 2.5, st.x0, 10) }
  }, [st.compiledFn, st.rootMethod, st.x0])

  const rungeData = useMemo(() => {
    const f = st.compiledFn
    const nodesX: number[] = []
    for (let i = 0; i < st.polyN; i++) {
      if (st.chebyshev) nodesX.push(Math.cos(((2 * i + 1) * Math.PI) / (2 * st.polyN)))
      else nodesX.push(-1 + (2 * i) / (st.polyN - 1))
    }
    const nodesY = nodesX.map(f)
    return { f, nodesX, nodesY }
  }, [st.compiledFn, st.polyN, st.chebyshev])

  const lastStep = rootTrace.steps[rootTrace.steps.length - 1]

  return (
    <PlotCanvas2D
      initialScale={st.mode === 'runge' ? 140 : 70}
      topLeftBanner={
        <GraphFormulaCard
          latex={
            st.mode === 'roots'
              ? `f(x) = ${exprToLatex(st.expr)},\\quad x_{k+1} = x_k - \\frac{f(x_k)}{f'(x_k)}`
              : `f(x) = ${exprToLatex(st.expr)},\\quad P_{${st.polyN - 1}}(x)`
          }
          explanation={
            st.mode === 'roots'
              ? 'Amber arrows follow each iteration toward the root; flat slopes can fling Newton guesses away.'
              : 'Fits a degree N-1 polynomial through N nodes; Chebyshev clustering prevents edge oscillation.'
          }
        />
      }
      hudItems={
        st.mode === 'roots'
          ? [
              { label: 'Method', value: st.rootMethod === 'bisection' ? 'Bisection' : st.rootMethod === 'newton' ? 'Newton' : 'Secant', accent: 'sky' },
              { label: 'Iters', value: `${rootTrace.steps.length}` },
              { label: 'Last x', value: fmtNum(lastStep?.x ?? 0, 4), accent: 'emerald' },
              { label: '|f(x)|', value: fmtNum(Math.abs(lastStep?.fx ?? 0), 5), accent: 'amber' },
            ]
          : [
              { label: 'Nodes', value: st.chebyshev ? 'Chebyshev' : 'Uniform', accent: st.chebyshev ? 'emerald' : 'rose' },
              { label: 'Degree', value: `${st.polyN - 1}`, accent: 'sky' },
            ]
      }
      legendItems={
        st.mode === 'roots'
          ? [
              { label: 'f(x)', style: 'sky' },
              { label: 'Iterate Points', style: 'amber' },
            ]
          : [
              { label: 'Interpolating P(x)', style: st.chebyshev ? 'sky' : 'rose' },
              { label: 'Target f(x)', style: 'emerald' },
            ]
      }
      draw={({ ctx, width, theme, toScreen, toWorld }) => {
        if (st.mode === 'roots') {
          const [xMin] = toWorld(0, 0)
          const [xMax] = toWorld(width, 0)
          ctx.strokeStyle = theme.sky
          ctx.lineWidth = 2.4
          ctx.beginPath()
          for (let i = 0; i <= 200; i++) {
            const x = xMin + (i / 200) * (xMax - xMin)
            const [sx, sy] = toScreen(x, rootTrace.f(x))
            if (i === 0) ctx.moveTo(sx, sy)
            else ctx.lineTo(sx, sy)
          }
          ctx.stroke()

          rootTrace.steps.forEach((step, idx) => {
            const [sx, sy] = toScreen(step.x, step.fx)
            const [sx0, sy0] = toScreen(step.x, 0)
            ctx.save()
            ctx.strokeStyle = theme.amber
            ctx.setLineDash([3, 3])
            ctx.beginPath()
            ctx.moveTo(sx0, sy0)
            ctx.lineTo(sx, sy)
            ctx.stroke()
            ctx.restore()

            if (idx + 1 < rootTrace.steps.length) {
              const nextStep = rootTrace.steps[idx + 1]
              const [nx0, ny0] = toScreen(nextStep.x, 0)
              drawArrow2D(ctx, sx, sy, nx0, ny0, theme.amber, 1.5, false, 6)
            }

            ctx.fillStyle = idx === rootTrace.steps.length - 1 ? theme.emerald : theme.amber
            ctx.beginPath()
            ctx.arc(sx0, sy0, idx === rootTrace.steps.length - 1 ? 5.5 : 3.2, 0, Math.PI * 2)
            ctx.fill()
          })
          return
        }

        ctx.save()
        ctx.strokeStyle = theme.emerald
        ctx.setLineDash([5, 4])
        ctx.lineWidth = 1.8
        ctx.beginPath()
        for (let i = 0; i <= 200; i++) {
          const x = -1.05 + (i / 200) * 2.1
          const [sx, sy] = toScreen(x, rungeData.f(x))
          if (i === 0) ctx.moveTo(sx, sy)
          else ctx.lineTo(sx, sy)
        }
        ctx.stroke()
        ctx.restore()

        ctx.strokeStyle = st.chebyshev ? theme.sky : theme.rose
        ctx.lineWidth = 2.4
        ctx.beginPath()
        for (let i = 0; i <= 240; i++) {
          const x = -1.05 + (i / 240) * 2.1
          const y = evalLagrangePoly(rungeData.nodesX, rungeData.nodesY, x)
          const [sx, sy] = toScreen(x, Math.max(-2.5, Math.min(2.5, y)))
          if (i === 0) ctx.moveTo(sx, sy)
          else ctx.lineTo(sx, sy)
        }
        ctx.stroke()

        rungeData.nodesX.forEach((nx, i) => {
          const [sx, sy] = toScreen(nx, rungeData.nodesY[i])
          ctx.fillStyle = theme.amber
          ctx.beginPath()
          ctx.arc(sx, sy, 3.8, 0, Math.PI * 2)
          ctx.fill()
        })

        const [tagX, tagY] = toScreen(0.55, 1.25)
        drawCanvasTag(
          ctx,
          tagX,
          tagY,
          st.chebyshev ? 'Chebyshev nodes: bounded error ✓' : 'Uniform nodes: edge oscillation!',
          theme.bg,
          st.chebyshev ? theme.emerald : theme.rose,
          st.chebyshev ? theme.emerald : theme.rose,
        )
      }}
    />
  )
}

const NaControls: React.FC = () => {
  const st = useNaStore()
  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 rounded border p-0.5" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-grid)' }}>
        {(['roots', 'runge'] as const).map((m) => (
          <button
            key={m}
            onClick={() => st.setMode(m)}
            className="py-1 rounded font-mono-num text-[11px] cursor-pointer"
            style={
              st.mode === m
                ? { backgroundColor: 'var(--hl-sky)', color: 'var(--hl-on-accent)', fontWeight: 600 }
                : { color: 'var(--fg-secondary)' }
            }
          >
            {m === 'roots' ? 'Root Finding' : 'Interpolation'}
          </button>
        ))}
      </div>

      <FormulaInputBox
        label="Function f(x)"
        latexPrefix="f(x)"
        value={st.expr}
        onChange={st.setExpr}
        error={st.syntaxError}
        hint="var: x"
      />

      {st.mode === 'roots' ? (
        <div className="grid grid-cols-3 rounded border p-0.5" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-grid)' }}>
          {(['bisection', 'newton', 'secant'] as const).map((rm) => (
            <button
              key={rm}
              onClick={() => st.setRootMethod(rm)}
              className="py-1 rounded font-mono-num text-[10px] cursor-pointer"
              style={
                st.rootMethod === rm
                  ? { backgroundColor: 'var(--hl-amber)', color: 'var(--hl-on-accent)', fontWeight: 600 }
                  : { color: 'var(--fg-secondary)' }
              }
            >
              {rm === 'bisection' ? 'Bisection' : rm === 'newton' ? 'Newton' : 'Secant'}
            </button>
          ))}
        </div>
      ) : (
        <button
          onClick={() => st.setChebyshev(!st.chebyshev)}
          className="w-full py-1.5 rounded border font-mono-num text-[11px] cursor-pointer"
          style={
            st.chebyshev
              ? { backgroundColor: 'var(--hl-emerald)', color: 'var(--hl-on-accent)', fontWeight: 600, borderColor: 'var(--hl-emerald)' }
              : { backgroundColor: 'var(--bg-canvas)', color: 'var(--hl-rose)', borderColor: 'var(--hl-rose)' }
          }
        >
          {st.chebyshev ? 'Nodes: Chebyshev (stable)' : 'Nodes: Uniform (Runge wiggle)'}
        </button>
      )}

      <ParameterPanel
        sliders={
          st.mode === 'roots'
            ? [{ id: 'na-x0', label: 'Initial Guess x₀', value: st.x0, min: -2, max: 2.5, step: 0.05, accent: 'amber', onChange: st.setX0 }]
            : [{ id: 'na-pn', label: 'Interpolation Nodes N', value: st.polyN, min: 3, max: 15, step: 2, precision: 0, accent: 'sky', onChange: st.setPolyN }]
        }
        presets={PRESETS}
        activePresetId={st.activePresetId}
        onSelectPreset={st.applyPreset}
      />
    </div>
  )
}

export const NumericalAnalysisModule: MathModuleContract = {
  id: 'numerical-analysis',
  courseCode: 'MI3041E',
  title: 'Root-Finding & Polynomial Interpolation (Runge)',
  subtitleVi: 'Giải phương trình & Nội suy đa thức',
  beginnerSummary:
    'Root-finding algorithms trade guaranteed bracketing (Bisection) for quadratic local speed (Newton–Raphson), while Chebyshev nodes suppress the edge oscillation (Runge Phenomenon) of high-degree polynomial interpolation.',
  guidedSteps: [
    {
      id: 'na-s1',
      prompt: 'With Runge Phenomenon loaded, increase Nodes N to 15, then click NODES: CHEBYSHEV.',
      hint: 'Uniform spacing amplifies edge error exponentially with N; Chebyshev cos((2k+1)π/2N) nodes eliminate the wiggle.',
    },
  ],
  glossary: [{ term: 'Runge Phenomenon', plainEnglish: 'Wild edge oscillation when fitting high-degree polynomials at evenly spaced points.' }],
  theoryLatex: ['x_{k+1} = x_k - \\frac{f(x_k)}{f\'(x_k)}, \\qquad x_k^{\\text{Cheb}} = \\cos\\!\\left(\\frac{(2k+1)\\pi}{2N}\\right)'],
  hypotheses: ['Newton convergence requires f\'(x*) ≠ 0 and x₀ close enough to the root.'],
  CanvasComponent: NaCanvas,
  ControlsComponent: NaControls,
}
