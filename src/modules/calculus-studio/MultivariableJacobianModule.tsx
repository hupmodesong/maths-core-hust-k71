import React, { useEffect } from 'react'
import { compile, type EvalFunction } from 'mathjs'
import { create } from 'zustand'
import type { MathModuleContract, MathPreset } from '../../types/curriculum'
import { exprToLatex } from '../../math/calculus'
import { fmtNum } from '../../math/constants'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ParameterPanel } from '../../components/primitives/ParameterPanel'
import { FormulaInputBox } from '../../components/primitives/FormulaInputBox'
import { GraphFormulaCard } from '../../components/primitives/GraphFormulaCard'
import { drawArrow2D, drawCanvasTag } from '../../components/primitives/canvasAnnotations'

interface JacState {
  xExpr: string
  yExpr: string
  isPolar: boolean
  u0: number
  v0: number
  k: number
}

type UVFn = (u: number, v: number) => number

function compileUV(expr: string, k: number): { fn: UVFn | null; error: string | null } {
  try {
    const c: EvalFunction = compile(expr.trim())
    const probe = c.evaluate({ u: 1, v: 0.5, k, pi: Math.PI, e: Math.E })
    if (typeof probe !== 'number') return { fn: null, error: 'Must return number' }
    return {
      fn: (u, v) => {
        try {
          const val = c.evaluate({ u, v, k, pi: Math.PI, e: Math.E })
          return typeof val === 'number' && Number.isFinite(val) ? val : 0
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

const PRESETS: MathPreset<JacState>[] = [
  {
    id: 'jac-polar',
    label: 'Polar Coordinates: (k*u*cos(v), k*u*sin(v))',
    tier: 'starter',
    description: 'Tiny du × dv patches stretch proportionally to radius r=u (det J = k²u) — explaining r dr dθ!',
    state: { xExpr: 'k * u * cos(v)', yExpr: 'k * u * sin(v)', isPolar: true, u0: 1.6, v0: 0.7, k: 1.0 },
  },
  {
    id: 'jac-wave',
    label: 'Nonlinear Ripple: (u + k*sin(2*v), v + k*sin(2*u))',
    tier: 'standard',
    description: 'Zoomed locally around (u₀, v₀), even curvy warps look like a straight parallelogram J!',
    state: { xExpr: 'u + k * sin(2 * v)', yExpr: 'v + k * sin(2 * u)', isPolar: false, u0: 0.6, v0: 0.5, k: 0.45 },
  },
  {
    id: 'jac-singular',
    label: 'Origin Singularity (u = 0 -> det J = 0)',
    tier: 'edge',
    description: 'At r = 0, changing θ=v moves nowhere: the v-column of J vanishes and area collapses to 0!',
    state: { xExpr: 'k * u * cos(v)', yExpr: 'k * u * sin(v)', isPolar: true, u0: 0.0, v0: 0.8, k: 1.0 },
  },
]

const initX = compileUV(PRESETS[0].state.xExpr, PRESETS[0].state.k).fn!
const initY = compileUV(PRESETS[0].state.yExpr, PRESETS[0].state.k).fn!

export const useJacStore = create<
  JacState & {
    activePresetId: string
    xFn: UVFn
    yFn: UVFn
    syntaxError: string | null
    setExpr: (which: 'xExpr' | 'yExpr', val: string) => void
    setVal: (k: 'u0' | 'v0' | 'k', v: number) => void
    applyPreset: (p: MathPreset<JacState>) => void
  }
>((set, get) => ({
  ...PRESETS[0].state,
  activePresetId: PRESETS[0].id,
  xFn: initX,
  yFn: initY,
  syntaxError: null,
  setExpr: (which, val) => {
    const next = { ...get(), [which]: val, isPolar: false, activePresetId: '' }
    const rx = compileUV(next.xExpr, next.k)
    const ry = compileUV(next.yExpr, next.k)
    set({
      [which]: val,
      isPolar: false,
      activePresetId: '',
      xFn: rx.fn ?? get().xFn,
      yFn: ry.fn ?? get().yFn,
      syntaxError: rx.error || ry.error,
    })
  },
  setVal: (key, v) => {
    if (key === 'k') {
      const rx = compileUV(get().xExpr, v)
      const ry = compileUV(get().yExpr, v)
      set({ k: v, xFn: rx.fn ?? get().xFn, yFn: ry.fn ?? get().yFn, activePresetId: '' })
    } else {
      set({ [key]: v, activePresetId: '' })
    }
  },
  applyPreset: (pr) => {
    const rx = compileUV(pr.state.xExpr, pr.state.k)
    const ry = compileUV(pr.state.yExpr, pr.state.k)
    set({
      ...pr.state,
      activePresetId: pr.id,
      xFn: rx.fn ?? ((u) => u),
      yFn: ry.fn ?? ((_u, v) => v),
      syntaxError: rx.error || ry.error,
    })
  },
}))

const JacCanvas: React.FC = () => {
  const st = useJacStore()
  const [playing, setPlaying] = React.useState(false)
  const [speed, setSpeed] = React.useState(1)

  useEffect(() => {
    if (!playing) return
    let raf = 0
    let last = performance.now()
    const step = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      const cur = useJacStore.getState().k
      const next = cur + dt * 0.55 * speed
      useJacStore.getState().setVal('k', next > 1.8 ? 0.2 : Number(next.toFixed(3)))
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [playing, speed])
  const mapPt = (u: number, v: number): [number, number] => [st.xFn(u, v), st.yFn(u, v)]

  const h = 1e-4
  const [x0, y0] = mapPt(st.u0, st.v0)
  const [xU, yU] = mapPt(st.u0 + h, st.v0)
  const [xV, yV] = mapPt(st.u0, st.v0 + h)
  const ju: [number, number] = [(xU - x0) / h, (yU - y0) / h]
  const jv: [number, number] = [(xV - x0) / h, (yV - y0) / h]
  const detJ = ju[0] * jv[1] - ju[1] * jv[0]

  const bannerTex = `x=${exprToLatex(st.xExpr)},\\; y=${exprToLatex(st.yExpr)},\\; |\\det J| = ${fmtNum(Math.abs(detJ), 2)}`

  return (
    <PlotCanvas2D
      initialScale={66}
      enableHoverProbe
      animation={{
        playing,
        onToggle: () => setPlaying((p) => !p),
        speed,
        onCycleSpeed: () => setSpeed((s) => (s === 0.5 ? 1 : s === 1 ? 2 : 0.5)),
        label: 'k',
      }}
      topLeftBanner={
        <GraphFormulaCard
          latex={bannerTex}
          explanation="Zoomed at (u₀, v₀), the nonlinear warp acts like linear matrix J, stretching the du×dv square into a parallelogram of area |det J| du dv."
        />
      }
      hudItems={[
        { label: 'Area scale |det J|', value: fmtNum(Math.abs(detJ), 3), accent: Math.abs(detJ) < 0.05 ? 'rose' : 'emerald' },
        { label: 'Orientation', value: detJ >= 0 ? '+ (preserved)' : '− (flipped)', accent: detJ >= 0 ? 'sky' : 'rose' },
      ]}
      legendItems={[
        { label: 'Warped u-Grid & ∂f/∂u', style: 'sky' },
        { label: 'Warped v-Grid & ∂f/∂v', style: 'amber' },
        { label: 'Local Parallelogram |det J|', style: 'fill' },
      ]}
      draw={({ ctx, height, theme, toScreen }) => {
        const uVals = st.isPolar ? [0.4, 0.8, 1.2, 1.6, 2.0, 2.4] : [-2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2]
        const vVals = st.isPolar ? [0, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0] : [-2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2]

        const drawCurve = (pts: [number, number][], color: string) => {
          ctx.save()
          ctx.strokeStyle = color
          ctx.globalAlpha = 0.35
          ctx.lineWidth = 1.3
          ctx.beginPath()
          pts.forEach(([x, y], i) => {
            const [sx, sy] = toScreen(x, y)
            if (i === 0) ctx.moveTo(sx, sy)
            else ctx.lineTo(sx, sy)
          })
          ctx.stroke()
          ctx.restore()
        }

        for (const u of uVals) {
          const pts: [number, number][] = []
          for (let i = 0; i <= 50; i++) {
            const v = st.isPolar ? (i / 50) * Math.PI : -2 + (i / 50) * 4
            pts.push(mapPt(u, v))
          }
          drawCurve(pts, theme.amber)
        }
        for (const v of vVals) {
          const pts: [number, number][] = []
          for (let i = 0; i <= 50; i++) {
            const u = st.isPolar ? (i / 50) * 2.5 : -2 + (i / 50) * 4
            pts.push(mapPt(u, v))
          }
          drawCurve(pts, theme.sky)
        }

        const eps = 0.35
        const [p0x, p0y] = toScreen(x0, y0)
        const [p1x, p1y] = toScreen(x0 + eps * ju[0], y0 + eps * ju[1])
        const [p2x, p2y] = toScreen(x0 + eps * (ju[0] + jv[0]), y0 + eps * (ju[1] + jv[1]))
        const [p3x, p3y] = toScreen(x0 + eps * jv[0], y0 + eps * jv[1])

        ctx.fillStyle = theme.emerald
        ctx.globalAlpha = 0.25
        ctx.beginPath()
        ctx.moveTo(p0x, p0y)
        ctx.lineTo(p1x, p1y)
        ctx.lineTo(p2x, p2y)
        ctx.lineTo(p3x, p3y)
        ctx.closePath()
        ctx.fill()
        ctx.globalAlpha = 1

        ctx.strokeStyle = theme.sky
        ctx.lineWidth = 2.8
        ctx.beginPath()
        ctx.moveTo(p0x, p0y)
        ctx.lineTo(p1x, p1y)
        ctx.stroke()

        ctx.strokeStyle = theme.amber
        ctx.beginPath()
        ctx.moveTo(p0x, p0y)
        ctx.lineTo(p3x, p3y)
        ctx.stroke()

        // Inset showing original flat (du x dv) square in (u,v)-space transforming via J
        const boxX = 24
        const boxY = height - 118
        const boxW = 46
        ctx.fillStyle = theme.bg
        ctx.fillRect(boxX - 8, boxY - 22, 138, 78)
        ctx.strokeStyle = theme.axis
        ctx.strokeRect(boxX - 8, boxY - 22, 138, 78)
        ctx.fillStyle = theme.sky
        ctx.globalAlpha = 0.22
        ctx.fillRect(boxX, boxY, boxW, boxW)
        ctx.globalAlpha = 1
        ctx.strokeStyle = theme.sky
        ctx.strokeRect(boxX, boxY, boxW, boxW)
        drawCanvasTag(ctx, boxX - 4, boxY - 12, 'du×dv (u,v)', theme.bg, theme.secondary)
        drawArrow2D(ctx, boxX + boxW + 6, boxY + boxW / 2, boxX + boxW + 38, boxY + boxW / 2, theme.emerald, 2)
        drawCanvasTag(ctx, boxX + boxW + 40, boxY + boxW / 2, `|det J|=${fmtNum(Math.abs(detJ), 2)}`, theme.bg, theme.emerald)
      }}
    />
  )
}

const JacControls: React.FC = () => {
  const st = useJacStore()
  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-1 gap-1.5">
        <FormulaInputBox label="Map x(u, v)" latexPrefix="x(u,v)" value={st.xExpr} onChange={(v) => st.setExpr('xExpr', v)} hint="u, v, k" />
        <FormulaInputBox label="Map y(u, v)" latexPrefix="y(u,v)" value={st.yExpr} onChange={(v) => st.setExpr('yExpr', v)} hint="u, v, k" />
      </div>
      {st.syntaxError && (
        <div className="font-mono-num text-[10px]" style={{ color: 'var(--hl-rose)' }}>
          Syntax pending: {st.syntaxError}
        </div>
      )}

      <ParameterPanel
        sliders={[
          { id: 'jac-u0', label: st.isPolar ? 'Radius r = u₀' : 'Input u₀', value: st.u0, min: 0, max: 2.2, step: 0.05, accent: 'sky', onChange: (v) => st.setVal('u0', v) },
          { id: 'jac-v0', label: st.isPolar ? 'Angle θ = v₀' : 'Input v₀', value: st.v0, min: -1.5, max: 2.8, step: 0.05, accent: 'amber', onChange: (v) => st.setVal('v0', v) },
          { id: 'jac-k', label: 'Warp Scale k', value: st.k, min: 0, max: 1.5, step: 0.05, accent: 'emerald', onChange: (v) => st.setVal('k', v) },
        ]}
        presets={PRESETS}
        activePresetId={st.activePresetId}
        onSelectPreset={st.applyPreset}
      />
    </div>
  )
}

export const MultivariableJacobianModule: MathModuleContract = {
  id: 'multivariable-jacobian',
  courseCode: 'MI1121E',
  title: 'Jacobian Matrix & Area Distortion (|det J|)',
  subtitleVi: 'Ma trận Jacobi & Đổi biến tích phân bội',
  beginnerSummary:
    'Under any smooth coordinate transformation (x(u,v), y(u,v)), the local Jacobian matrix J acts as the best linear approximation, stretching an infinitesimal grid square by the exact area factor |det J|.',
  guidedSteps: [
    {
      id: 'jac-s1',
      prompt: 'Try typing x(u,v) = u^2 - v^2, y(u,v) = 2*u*v (complex squaring) and inspect |det J|.',
      hint: 'Away from (0,0) angles stay 90° and area scales by 4(u²+v²)!',
    },
  ],
  glossary: [{ term: 'Jacobian Determinant', symbol: '|\\det J| = |x_u y_v - x_v y_u|', plainEnglish: 'Local area stretching factor of a nonlinear coordinate change.' }],
  theoryLatex: ['J(u,v) = \\begin{bmatrix}\\partial x/\\partial u & \\partial x/\\partial v \\\\ \\partial y/\\partial u & \\partial y/\\partial v\\end{bmatrix}, \\qquad dx\\,dy = |\\det J|\\,du\\,dv'],
  hypotheses: ['A smooth change of variables must stay locally invertible (det J ≠ 0) away from isolated boundary singularities like r = 0.'],
  CanvasComponent: JacCanvas,
  ControlsComponent: JacControls,
}
