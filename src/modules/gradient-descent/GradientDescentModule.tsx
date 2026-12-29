import React, { useCallback, useEffect, useMemo } from 'react'
import { Line } from '@react-three/drei'
import { create } from 'zustand'
import type { MathModuleContract, MathPreset } from '../../types/curriculum'
import { exprToLatex } from '../../math/calculus'
import { compileSafe2DExpr, numericalGradient2D, runGradientDescent } from '../../math/optimization'
import { fmtNum } from '../../math/constants'
import {
  InteractiveSpace3D,
  MonochromeSurfaceMesh,
} from '../../components/primitives/InteractiveSpace3D'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ParameterPanel } from '../../components/primitives/ParameterPanel'
import { FormulaInputBox } from '../../components/primitives/FormulaInputBox'
import { GraphFormulaCard } from '../../components/primitives/GraphFormulaCard'
import { drawArrow2D, drawCanvasTag } from '../../components/primitives/canvasAnnotations'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'

interface GdState {
  expr: string
  p: number
  q: number
  x0: number
  y0: number
  alpha: number
  momentum: number
  visibleSteps: number
  viewMode: 'split' | '3d' | '2d'
  liveLatex: (p: string, q: string) => string
}

const GD_PRESETS: MathPreset<GdState>[] = [
  {
    id: 'gd-bowl',
    label: 'Convex Bowl: p·x² + q·y²',
    tier: 'starter',
    description: 'Adjust p and q to stretch the bowl into a narrow canyon and watch GD react.',
    state: {
      expr: 'p*x^2 + q*y^2',
      p: 0.4,
      q: 0.4,
      x0: 2.2,
      y0: 1.8,
      alpha: 0.35,
      momentum: 0,
      visibleSteps: 20,
      viewMode: 'split',
      liveLatex: (p, q) => `f(x,y) = ${p}x^2 + ${q}y^2`,
    },
  },
  {
    id: 'gd-ravine',
    label: 'Ill-Conditioned Ravine (Zig-Zag)',
    tier: 'standard',
    description: 'Steep y-curvature (q = 1.8) makes α=0.48 bounce across the narrow canyon.',
    state: {
      expr: 'p*x^2 + q*y^2',
      p: 0.12,
      q: 1.8,
      x0: -2.4,
      y0: 1.4,
      alpha: 0.48,
      momentum: 0,
      visibleSteps: 25,
      viewMode: 'split',
      liveLatex: (p, q) => `f(x,y) = ${p}x^2 + ${q}y^2`,
    },
  },
  {
    id: 'gd-saddle',
    label: 'Saddle Point: p·x² - q·y²',
    tier: 'edge',
    description: 'Starting on y=0 traps GD at (0,0) because ∇f=0 even though it is NOT a minimum!',
    state: {
      expr: 'p*x^2 - q*y^2',
      p: 0.4,
      q: 0.4,
      x0: 2.2,
      y0: 0.0,
      alpha: 0.25,
      momentum: 0,
      visibleSteps: 25,
      viewMode: 'split',
      liveLatex: (p, q) => `f(x,y) = ${p}x^2 - ${q}y^2`,
    },
  },
  {
    id: 'gd-diverge',
    label: 'Divergent Learning Rate (α > 2/L)',
    tier: 'edge',
    description: 'Exceeding stability bound α = 2.8 causes steps to overshoot and explode!',
    state: {
      expr: 'p*x^2 + q*y^2',
      p: 0.4,
      q: 0.4,
      x0: 0.8,
      y0: 0.6,
      alpha: 2.8,
      momentum: 0,
      visibleSteps: 10,
      viewMode: 'split',
      liveLatex: (p, q) => `f(x,y) = ${p}x^2 + ${q}y^2`,
    },
  },
]

export const useGdStore = create<
  GdState & {
    activePresetId: string
    playing: boolean
    compiledFn: (x: number, y: number) => number
    syntaxError: string | null
    setExpr: (s: string) => void
    setPQ: (p: number, q: number) => void
    setStart: (x: number, y: number) => void
    setAlpha: (a: number) => void
    setMomentum: (m: number) => void
    setVisibleSteps: (n: number) => void
    setPlaying: (p: boolean) => void
    setViewMode: (v: GdState['viewMode']) => void
    applyPreset: (p: MathPreset<GdState>) => void
  }
>((set, get) => ({
  ...GD_PRESETS[1].state,
  activePresetId: GD_PRESETS[1].id,
  playing: false,
  compiledFn: compileSafe2DExpr(GD_PRESETS[1].state.expr, {
    p: GD_PRESETS[1].state.p,
    q: GD_PRESETS[1].state.q,
  }).fn!,
  syntaxError: null,
  setExpr: (expr) => {
    const st = get()
    const res = compileSafe2DExpr(expr, { p: st.p, q: st.q })
    if (res.fn) set({ expr, compiledFn: res.fn, syntaxError: null, activePresetId: '' })
    else set({ expr, syntaxError: res.error })
  },
  setPQ: (p, q) => {
    const st = get()
    const res = compileSafe2DExpr(st.expr, { p, q })
    if (res.fn) set({ p, q, compiledFn: res.fn, syntaxError: null })
    else set({ p, q })
  },
  setStart: (x0, y0) => set({ x0, y0 }),
  setAlpha: (alpha) => set({ alpha }),
  setMomentum: (momentum) => set({ momentum }),
  setVisibleSteps: (visibleSteps) => set({ visibleSteps }),
  setPlaying: (playing) => set({ playing }),
  setViewMode: (viewMode) => set({ viewMode }),
  applyPreset: (preset) => {
    const res = compileSafe2DExpr(preset.state.expr, {
      p: preset.state.p,
      q: preset.state.q,
    })
    set({
      ...preset.state,
      compiledFn: res.fn ?? ((x, y) => x * x + y * y),
      syntaxError: res.error,
      activePresetId: preset.id,
      playing: false,
    })
  },
}))

const GradientDescentCanvas: React.FC = () => {
  const st = useGdStore()
  const amber = '#f4d03f'

  const run = useMemo(
    () => runGradientDescent(st.compiledFn, st.x0, st.y0, st.alpha, 40, st.momentum),
    [st.compiledFn, st.x0, st.y0, st.alpha, st.momentum],
  )

  useEffect(() => {
    if (!st.playing) return
    const timer = window.setInterval(() => {
      const cur = useGdStore.getState()
      if (cur.visibleSteps >= run.points.length) cur.setPlaying(false)
      else cur.setVisibleSteps(cur.visibleSteps + 1)
    }, 180)
    return () => window.clearInterval(timer)
  }, [st.playing, run.points.length])

  const shownPts = run.points.slice(0, Math.max(1, st.visibleSteps))
  const current = shownPts[shownPts.length - 1]
  const formulaBanner = `\\mathbf{x}_{k+1} = \\mathbf{x}_k - \\alpha\\nabla f,\\quad f(x,y) = ${exprToLatex(st.expr)}`

  const evalHeight = useCallback(
    (x: number, y: number) => {
      const v = st.compiledFn(x, y)
      return Number.isFinite(v) ? Math.max(-4, Math.min(4, v * 0.5)) : 0
    },
    [st.compiledFn],
  )

  const statusAccent =
    run.status === 'converged' ? 'emerald' : run.status === 'diverged' || run.status === 'saddle-stagnation' ? 'rose' : 'amber'

  const hudItems = [
    { label: 'Status', value: run.status === 'saddle-stagnation' ? 'Saddle stagnation' : run.status[0].toUpperCase() + run.status.slice(1), accent: statusAccent as 'emerald' | 'rose' | 'amber' },
    { label: 'Step k', value: `${current?.iter ?? 0}`, accent: 'sky' as const },
    { label: 'Loss f', value: fmtNum(current?.loss ?? 0, 3) },
  ]

  const traj3D = useMemo(
    () =>
      shownPts.map(
        (p) =>
          [
            Math.max(-3, Math.min(3, p.x)),
            Math.max(-4, Math.min(4, p.loss * 0.5)) + 0.06,
            -Math.max(-3, Math.min(3, p.y)),
          ] as [number, number, number],
      ),
    [shownPts],
  )

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden">
      <div
        className="px-3 py-1.5 border-b flex items-center justify-between gap-2 shrink-0"
        style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-grid)' }}
      >
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => {
              if (st.visibleSteps >= run.points.length) st.setVisibleSteps(1)
              st.setPlaying(!st.playing)
            }}
            className="font-mono-num text-[10px] px-2.5 py-0.5 rounded font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--hl-sky)', color: 'var(--hl-on-accent)' }}
          >
            {st.playing ? 'Pause' : 'Run GD'}
          </button>
          <button
            onClick={() => {
              st.setPlaying(false)
              st.setVisibleSteps(Math.min(run.points.length, st.visibleSteps + 1))
            }}
            className="font-mono-num text-[10px] px-2 py-0.5 rounded border cursor-pointer"
            style={{ borderColor: 'var(--border-grid)', color: 'var(--fg-primary)' }}
          >
            Step +1
          </button>
          <button
            onClick={() => {
              st.setPlaying(false)
              st.setVisibleSteps(1)
            }}
            className="font-mono-num text-[10px] px-2 py-0.5 rounded border cursor-pointer"
            style={{ borderColor: 'var(--border-grid)', color: 'var(--fg-secondary)' }}
          >
            Reset
          </button>
        </div>

        <div className="flex rounded border p-0.5 font-mono-num text-[10px]" style={{ borderColor: 'var(--border-grid)' }}>
          {(['split', '3d', '2d'] as const).map((m) => (
            <button
              key={m}
              onClick={() => st.setViewMode(m)}
              className="px-2 py-0.5 rounded cursor-pointer"
              style={
                st.viewMode === m
                  ? { backgroundColor: 'var(--hl-sky)', color: 'var(--hl-on-accent)', fontWeight: 600 }
                  : { color: 'var(--fg-secondary)' }
              }
            >
              {m === 'split' ? '3D + 2D' : m === '3d' ? '3D' : '2D'}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
        {(st.viewMode === 'split' || st.viewMode === '3d') && (
          <div
            className={`relative flex-1 min-h-[240px] ${st.viewMode === 'split' ? 'border-b md:border-b-0 md:border-r' : ''}`}
            style={{ borderColor: 'var(--border-grid)' }}
          >
            <InteractiveSpace3D
              topLeftBanner={
                <GraphFormulaCard
                  latex={formulaBanner}
                  explanation="Each amber step slides downhill opposite the gradient (-∇f); α too large overshoots narrow valleys."
                />
              }
              hudItems={st.viewMode === '3d' ? hudItems : undefined}
            >
              <MonochromeSurfaceMesh evalHeight={evalHeight} range={3} segments={44} />
              {traj3D.length >= 2 && <Line points={traj3D} color={amber} lineWidth={3.2} />}
            </InteractiveSpace3D>
          </div>
        )}

        {(st.viewMode === 'split' || st.viewMode === '2d') && (
          <div className="flex-1 min-h-[240px]">
            <PlotCanvas2D
              initialScale={56}
              hudItems={hudItems}
              enableHoverProbe
              dragHandles={[
                {
                  id: 'gd-start',
                  x: st.x0,
                  y: st.y0,
                  color: 'amber',
                  label: 'x₀',
                  onDrag: (wx, wy) =>
                    st.setStart(
                      Math.max(-3, Math.min(3, Number(wx.toFixed(2)))),
                      Math.max(-3, Math.min(3, Number(wy.toFixed(2)))),
                    ),
                },
              ]}
              onWorldClick={(wx, wy) => st.setStart(Number(wx.toFixed(2)), Number(wy.toFixed(2)))}
              legendItems={[
                { label: 'GD Path (click to move x₀)', style: 'amber' },
                { label: 'Positive Contour', style: 'sky' },
                { label: 'Negative Contour', style: 'rose' },
              ]}
              draw={({ ctx, width, height, theme: th, toScreen, toWorld }) => {
                const [wxMin, wyMax] = toWorld(0, 0)
                const [wxMax, wyMin] = toWorld(width, height)
                const levels = [-2, -1, -0.3, 0.3, 0.8, 1.6, 3, 5]
                const cols = 58
                const rows = 58
                const dx = (wxMax - wxMin) / cols
                const dy = (wyMax - wyMin) / rows
                for (const lvl of levels) {
                  ctx.save()
                  ctx.strokeStyle = lvl < 0 ? th.rose : th.sky
                  if (lvl < 0) ctx.setLineDash([4, 3])
                  ctx.globalAlpha = 0.55
                  ctx.lineWidth = 1.1
                  ctx.beginPath()
                  for (let i = 0; i < cols; i++) {
                    for (let j = 0; j < rows; j++) {
                      const x0 = wxMin + i * dx
                      const x1 = x0 + dx
                      const y0 = wyMin + j * dy
                      const y1 = y0 + dy
                      const f00 = st.compiledFn(x0, y0) - lvl
                      const f10 = st.compiledFn(x1, y0) - lvl
                      const f11 = st.compiledFn(x1, y1) - lvl
                      const f01 = st.compiledFn(x0, y1) - lvl
                      const pts: [number, number][] = []
                      const interp = (xa: number, ya: number, fa: number, xb: number, yb: number, fb: number) => {
                        if ((fa <= 0 && fb > 0) || (fa > 0 && fb <= 0)) {
                          const t = fa / (fa - fb)
                          pts.push([xa + t * (xb - xa), ya + t * (yb - ya)])
                        }
                      }
                      interp(x0, y0, f00, x1, y0, f10)
                      interp(x1, y0, f10, x1, y1, f11)
                      interp(x1, y1, f11, x0, y1, f01)
                      interp(x0, y1, f01, x0, y0, f00)
                      if (pts.length >= 2) {
                        const [sx0, sy0] = toScreen(pts[0][0], pts[0][1])
                        const [sx1, sy1] = toScreen(pts[1][0], pts[1][1])
                        ctx.moveTo(sx0, sy0)
                        ctx.lineTo(sx1, sy1)
                      }
                    }
                  }
                  ctx.stroke()
                  ctx.restore()
                }

                ctx.strokeStyle = th.amber
                ctx.lineWidth = 2.6
                ctx.beginPath()
                shownPts.forEach((p, idx) => {
                  const [sx, sy] = toScreen(p.x, p.y)
                  if (idx === 0) ctx.moveTo(sx, sy)
                  else ctx.lineTo(sx, sy)
                })
                ctx.stroke()

                shownPts.forEach((p, idx) => {
                  const [sx, sy] = toScreen(p.x, p.y)
                  if (idx === 0) {
                    ctx.strokeStyle = th.amber
                    ctx.lineWidth = 2
                    ctx.beginPath()
                    ctx.arc(sx, sy, 6.5, 0, Math.PI * 2)
                    ctx.stroke()
                    drawCanvasTag(ctx, sx + 8, sy - 8, 'x₀', th.bg, th.amber, th.amber)
                  }
                  ctx.fillStyle = idx === shownPts.length - 1 ? th.emerald : th.amber
                  ctx.beginPath()
                  ctx.arc(sx, sy, idx === shownPts.length - 1 ? 5.5 : 2.6, 0, Math.PI * 2)
                  ctx.fill()
                })

                if (current) {
                  const [gx, gy] = numericalGradient2D(st.compiledFn, current.x, current.y)
                  const gn = Math.hypot(gx, gy)
                  if (gn > 1e-4) {
                    const [cx, cy] = toScreen(current.x, current.y)
                    const [nx, ny] = toScreen(current.x - (gx / gn) * 0.75, current.y - (gy / gn) * 0.75)
                    drawArrow2D(ctx, cx, cy, nx, ny, th.emerald, 2.4)
                    drawCanvasTag(ctx, nx + 5, ny, '-∇f', th.bg, th.emerald)
                  }
                }
              }}
            />
          </div>
        )}
      </div>
    </div>
  )
}

const GradientDescentControls: React.FC = () => {
  const st = useGdStore()
  return (
    <div className="space-y-2.5">
      <div
        className="rounded border p-2 overflow-x-auto"
        style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-grid)' }}
      >
        <KaTeXBlock math={`f(x,y) = ${exprToLatex(st.expr)}`} displayMode />
      </div>

      <ParameterPanel
        sliders={[
          {
            id: 'gd-p',
            label: 'x² Curvature p',
            value: st.p,
            min: 0.05,
            max: 2.0,
            step: 0.05,
            accent: 'sky',
            onChange: (p) => st.setPQ(p, st.q),
          },
          {
            id: 'gd-q',
            label: 'y² Curvature q',
            value: st.q,
            min: 0.05,
            max: 2.5,
            step: 0.05,
            accent: 'emerald',
            onChange: (q) => st.setPQ(st.p, q),
          },
          {
            id: 'gd-alpha',
            label: 'Learning Rate α',
            value: st.alpha,
            min: 0.02,
            max: 3.0,
            step: 0.02,
            accent: 'amber',
            onChange: st.setAlpha,
          },
          {
            id: 'gd-mom',
            label: 'Momentum β',
            value: st.momentum,
            min: 0,
            max: 0.9,
            step: 0.05,
            onChange: st.setMomentum,
          },
          {
            id: 'gd-steps',
            label: 'Visible Steps',
            value: st.visibleSteps,
            min: 1,
            max: 40,
            step: 1,
            precision: 0,
            onChange: st.setVisibleSteps,
          },
        ]}
        presets={GD_PRESETS}
        activePresetId={st.activePresetId}
        onSelectPreset={st.applyPreset}
      />

      <FormulaInputBox
        label="Surface f(x, y)"
        latexPrefix="f(x,y)"
        value={st.expr}
        onChange={st.setExpr}
        error={st.syntaxError}
        hint="vars: x, y, p, q"
      />
    </div>
  )
}

export const GradientDescentModule: MathModuleContract = {
  id: 'gradient-descent',
  courseCode: 'MI3050E',
  title: 'Gradient Descent & Loss Surfaces',
  subtitleVi: 'Tối ưu hóa & Thuật toán Gradient Descent',
  beginnerSummary:
    'Gradient descent steps opposite the gradient −∇f to minimize a multivariable loss surface. Its convergence speed and stability depend on the step size α relative to the surface curvature L (α < 2/L) and momentum β.',
  guidedSteps: [
    {
      id: 'gd-s1',
      prompt: 'Load "Ill-Conditioned Ravine", click RUN GD, then raise Momentum β to 0.7.',
      hint: 'Momentum cancels opposing canyon bounces and glides smoothly toward the minimum.',
    },
    {
      id: 'gd-s2',
      prompt: 'Load "Saddle Point" and click slightly off y=0 on the 2D contour.',
      hint: 'Exact symmetry on y=0 traps GD at (0,0); any tiny y-perturbation escapes downward!',
    },
  ],
  glossary: [
    { term: 'Gradient', symbol: '\\nabla f(x,y)', plainEnglish: 'Direction of steepest uphill climb.' },
    { term: 'Learning Rate', symbol: '\\alpha', plainEnglish: 'Step-size multiplier (must satisfy α < 2/L).' },
  ],
  theoryLatex: [
    '\\mathbf{x}_{k+1} = \\mathbf{x}_k - \\alpha \\nabla f(\\mathbf{x}_k), \\qquad \\mathbf{v}_{k+1} = \\beta\\mathbf{v}_k - \\alpha\\nabla f(\\mathbf{x}_k)',
  ],
  hypotheses: [
    'Zero gradient (∇f = 0) can be a minimum, maximum, or saddle point.',
    'If α > 2/L, iterations overshoot and diverge exponentially.',
  ],
  CanvasComponent: GradientDescentCanvas,
  ControlsComponent: GradientDescentControls,
}
