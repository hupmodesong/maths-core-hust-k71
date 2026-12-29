import React, { useEffect, useMemo } from 'react'
import { create } from 'zustand'
import type { MathModuleContract, MathPreset } from '../../types/curriculum'
import { compileSafeExpr, exprToLatex, type ScalarFn } from '../../math/calculus'
import { compileSafe2DExpr, computePathIntegral, type Field2DFn } from '../../math/optimization'
import { fmtNum } from '../../math/constants'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ParameterPanel } from '../../components/primitives/ParameterPanel'
import { FormulaInputBox } from '../../components/primitives/FormulaInputBox'
import { GraphFormulaCard } from '../../components/primitives/GraphFormulaCard'
import { drawArrow2D, drawCanvasTag } from '../../components/primitives/canvasAnnotations'

interface ContourState {
  pExpr: string
  qExpr: string
  xExpr: string
  yExpr: string
  tMax: number
  radius: number
  strength: number
  tFrac: number
}

const PRESETS: MathPreset<ContourState>[] = [
  {
    id: 'ci-conservative',
    label: 'Conservative Field F = k(x, y) on Circle',
    tier: 'starter',
    description: 'Curl is zero everywhere: closed-loop work vanishes regardless of radius R.',
    state: { pExpr: 'k*x', qExpr: 'k*y', xExpr: 'R*cos(t)', yExpr: 'R*sin(t)', tMax: 6.2832, radius: 1.5, strength: 1.0, tFrac: 1 },
  },
  {
    id: 'ci-vortex',
    label: 'Rotational Vortex F = k(-y, x) (Work = 2kπR²)',
    tier: 'standard',
    description: 'Adjust radius R or strength k to observe how work accumulates along the path.',
    state: { pExpr: '-k*y', qExpr: 'k*x', xExpr: 'R*cos(t)', yExpr: 'R*sin(t)', tMax: 6.2832, radius: 1.5, strength: 1.0, tFrac: 1 },
  },
  {
    id: 'ci-ellipse',
    label: 'Vortex on Ellipse: (R cos t, 0.6 R sin t)',
    tier: 'edge',
    description: 'Work around closed ellipse equals 2k × Area(ellipse).',
    state: { pExpr: '-k*y', qExpr: 'k*x', xExpr: 'R*cos(t)', yExpr: '0.6*R*sin(t)', tMax: 6.2832, radius: 1.8, strength: 1.2, tFrac: 1 },
  },
]

function compileAllContour(s: ContourState) {
  const pRes = compileSafe2DExpr(s.pExpr, { k: s.strength })
  const qRes = compileSafe2DExpr(s.qExpr, { k: s.strength })
  const xRes = compileSafeExpr(s.xExpr, 't', { R: s.radius })
  const yRes = compileSafeExpr(s.yExpr, 't', { R: s.radius })
  return {
    pFn: pRes.fn,
    qFn: qRes.fn,
    xFn: xRes.fn,
    yFn: yRes.fn,
    err: pRes.error || qRes.error || xRes.error || yRes.error,
  }
}

const initC = compileAllContour(PRESETS[1].state)

export const useContourStore = create<
  ContourState & {
    activePresetId: string
    pFn: Field2DFn
    qFn: Field2DFn
    xFn: ScalarFn
    yFn: ScalarFn
    syntaxError: string | null
    setExpr: (field: 'pExpr' | 'qExpr' | 'xExpr' | 'yExpr', val: string) => void
    setRadius: (r: number) => void
    setStrength: (s: number) => void
    setTFrac: (t: number) => void
    applyPreset: (p: MathPreset<ContourState>) => void
  }
>((set, get) => ({
  ...PRESETS[1].state,
  activePresetId: PRESETS[1].id,
  pFn: initC.pFn!,
  qFn: initC.qFn!,
  xFn: initC.xFn!,
  yFn: initC.yFn!,
  syntaxError: null,
  setExpr: (field, val) => {
    const next = { ...get(), [field]: val, activePresetId: '' }
    const res = compileAllContour(next)
    set({
      [field]: val,
      activePresetId: '',
      pFn: res.pFn ?? get().pFn,
      qFn: res.qFn ?? get().qFn,
      xFn: res.xFn ?? get().xFn,
      yFn: res.yFn ?? get().yFn,
      syntaxError: res.err,
    })
  },
  setRadius: (radius) => {
    const next = { ...get(), radius, activePresetId: '' }
    const res = compileAllContour(next)
    set({ radius, activePresetId: '', xFn: res.xFn ?? get().xFn, yFn: res.yFn ?? get().yFn })
  },
  setStrength: (strength) => {
    const next = { ...get(), strength, activePresetId: '' }
    const res = compileAllContour(next)
    set({ strength, activePresetId: '', pFn: res.pFn ?? get().pFn, qFn: res.qFn ?? get().qFn })
  },
  setTFrac: (tFrac) => set({ tFrac }),
  applyPreset: (pr) => {
    const res = compileAllContour(pr.state)
    set({
      ...pr.state,
      activePresetId: pr.id,
      pFn: res.pFn ?? (() => 0),
      qFn: res.qFn ?? (() => 0),
      xFn: res.xFn ?? ((t) => t),
      yFn: res.yFn ?? (() => 0),
      syntaxError: res.err,
    })
  },
}))

const ContourCanvas: React.FC = () => {
  const st = useContourStore()
  const [playing, setPlaying] = React.useState(false)
  const [speed, setSpeed] = React.useState(1)

  useEffect(() => {
    if (!playing) return
    let raf = 0
    let last = performance.now()
    const step = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      const cur = useContourStore.getState().tFrac
      const next = cur + dt * 0.35 * speed
      useContourStore.getState().setTFrac(next > 1 ? 0.05 : next)
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [playing, speed])

  const integral = useMemo(
    () =>
      computePathIntegral(
        st.xFn,
        st.yFn,
        st.pFn,
        st.qFn,
        (x, y) => 0.5 * (x * x + y * y),
        0,
        st.tMax * st.tFrac,
        140,
      ),
    [st.xFn, st.yFn, st.pFn, st.qFn, st.tMax, st.tFrac],
  )

  const last = integral.samples[integral.samples.length - 1]

  return (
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
      topLeftBanner={
        <GraphFormulaCard
          latex={`\\int_C \\mathbf{F}\\cdot d\\mathbf{r},\\quad \\mathbf{F}=\\left(${exprToLatex(st.pExpr)},\\; ${exprToLatex(st.qExpr)}\\right)`}
          explanation="At the moving point, green/rose F pushes relative to amber tangent dr: aligned adds positive work, perpendicular adds zero."
        />
      }
      hudItems={[
        { label: 'Work ∫ F·dr', value: fmtNum(integral.lineWork, 3), accent: Math.abs(integral.lineWork) < 0.01 ? 'emerald' : 'sky' },
        { label: 'Scalar ∫ f ds', value: fmtNum(integral.scalarIntegral, 3), accent: 'amber' },
      ]}
      legendItems={[
        { label: 'Swept Path C', style: 'sky' },
        { label: 'Current Point r(t)', style: 'amber' },
      ]}
      draw={({ ctx, theme, toScreen }) => {
        ctx.strokeStyle = theme.axis
        ctx.fillStyle = theme.muted
        ctx.lineWidth = 1.1
        for (let gx = -3; gx <= 3; gx += 0.75) {
          for (let gy = -2.5; gy <= 2.5; gy += 0.75) {
            const fx = st.pFn(gx, gy)
            const fy = st.qFn(gx, gy)
            const mag = Math.hypot(fx, fy)
            if (!Number.isFinite(mag) || mag < 1e-4) continue
            const scale = 0.28 / Math.max(1, mag * 0.6)
            const [sx1, sy1] = toScreen(gx, gy)
            const [sx2, sy2] = toScreen(gx + fx * scale, gy + fy * scale)
            ctx.beginPath()
            ctx.moveTo(sx1, sy1)
            ctx.lineTo(sx2, sy2)
            ctx.stroke()
            ctx.beginPath()
            ctx.arc(sx2, sy2, 1.8, 0, Math.PI * 2)
            ctx.fill()
          }
        }

        ctx.save()
        ctx.strokeStyle = theme.muted
        ctx.setLineDash([4, 4])
        ctx.lineWidth = 1.5
        ctx.beginPath()
        for (let i = 0; i <= 100; i++) {
          const t = (i / 100) * st.tMax
          const [sx, sy] = toScreen(st.xFn(t), st.yFn(t))
          if (i === 0) ctx.moveTo(sx, sy)
          else ctx.lineTo(sx, sy)
        }
        ctx.stroke()
        ctx.restore()

        ctx.strokeStyle = theme.sky
        ctx.lineWidth = 3
        ctx.beginPath()
        integral.samples.forEach((pt, i) => {
          const [sx, sy] = toScreen(pt.x, pt.y)
          if (i === 0) ctx.moveTo(sx, sy)
          else ctx.lineTo(sx, sy)
        })
        ctx.stroke()

        if (last) {
          const [sx, sy] = toScreen(last.x, last.y)
          // Show local Field F(r) vs tangent dr at particle
          const h = 1e-3
          const dx = (st.xFn(last.t + h) - st.xFn(last.t - h)) / (2 * h)
          const dy = (st.yFn(last.t + h) - st.yFn(last.t - h)) / (2 * h)
          const dNorm = Math.hypot(dx, dy) || 1
          const fx = st.pFn(last.x, last.y)
          const fy = st.qFn(last.x, last.y)
          const fNorm = Math.hypot(fx, fy) || 1
          const [tx, ty] = toScreen(last.x + (dx / dNorm) * 0.7, last.y + (dy / dNorm) * 0.7)
          const [fxEnd, fyEnd] = toScreen(last.x + (fx / fNorm) * 0.7, last.y + (fy / fNorm) * 0.7)
          const align = fx * dx + fy * dy
          drawArrow2D(ctx, sx, sy, tx, ty, theme.amber, 2.6)
          drawArrow2D(ctx, sx, sy, fxEnd, fyEnd, align >= 0 ? theme.emerald : theme.rose, 2.6)
          drawCanvasTag(ctx, tx + 4, ty, 'dr', theme.bg, theme.amber)
          drawCanvasTag(ctx, fxEnd + 4, fyEnd, 'F', theme.bg, align >= 0 ? theme.emerald : theme.rose)

          ctx.fillStyle = theme.amber
          ctx.beginPath()
          ctx.arc(sx, sy, 5.5, 0, Math.PI * 2)
          ctx.fill()
        }
      }}
    />
  )
}

const ContourControls: React.FC = () => {
  const st = useContourStore()
  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 gap-1.5">
        <FormulaInputBox label="P(x, y)" latexPrefix="P" value={st.pExpr} onChange={(v) => st.setExpr('pExpr', v)} hint="x, y, k" />
        <FormulaInputBox label="Q(x, y)" latexPrefix="Q" value={st.qExpr} onChange={(v) => st.setExpr('qExpr', v)} hint="x, y, k" />
        <FormulaInputBox label="Path x(t)" latexPrefix="x(t)" value={st.xExpr} onChange={(v) => st.setExpr('xExpr', v)} hint="t, R" />
        <FormulaInputBox label="Path y(t)" latexPrefix="y(t)" value={st.yExpr} onChange={(v) => st.setExpr('yExpr', v)} hint="t, R" />
      </div>

      {st.syntaxError && (
        <div className="font-mono-num text-[10px]" style={{ color: 'var(--hl-rose)' }}>
          Syntax pending: {st.syntaxError}
        </div>
      )}

      <ParameterPanel
        sliders={[
          { id: 'ci-r', label: 'Path Scale R', value: st.radius, min: 0.4, max: 2.5, step: 0.1, accent: 'sky', onChange: st.setRadius },
          { id: 'ci-k', label: 'Field Strength k', value: st.strength, min: -2.5, max: 2.5, step: 0.1, accent: 'emerald', onChange: st.setStrength },
          { id: 'ci-t', label: 'Sweep Parameter t', value: st.tFrac, min: 0.05, max: 1, step: 0.01, accent: 'amber', onChange: st.setTFrac },
        ]}
        presets={PRESETS}
        activePresetId={st.activePresetId}
        onSelectPreset={st.applyPreset}
      />
    </div>
  )
}

export const ContourIntegralModule: MathModuleContract = {
  id: 'contour-integral',
  courseCode: 'MI1121E',
  title: 'Contour & Line Integrals',
  subtitleVi: 'Tích phân đường & Trường vector',
  beginnerSummary:
    'A vector line integral ∫_C F · dr sums the tangential component of a force field F along a curve C, measuring the total work performed moving a particle from start to finish.',
  guidedSteps: [
    {
      id: 'ci-s1',
      prompt: 'Try typing a custom Lissajous path like x(t) = R*sin(2*t), y(t) = R*cos(t).',
      hint: 'Watch the vector field push along some segments and oppose others!',
    },
  ],
  glossary: [
    { term: 'Line Integral (Work)', symbol: '\\int_C \\mathbf{F}\\cdot d\\mathbf{r}', plainEnglish: 'Total push of vector field F along curve C.' },
    { term: 'Conservative Field', symbol: '\\mathbf{F} = \\nabla \\varphi', plainEnglish: 'Zero swirl; closed-loop work is always 0.' },
  ],
  theoryLatex: [
    '\\int_C \\mathbf{F}\\cdot d\\mathbf{r} = \\int_{t_1}^{t_2} (P\\,x\'(t) + Q\\,y\'(t))\\,dt',
    '\\oint_{\\partial D} (P\\,dx + Q\\,dy) = \\iint_D (Q_x - P_y)\\,dA',
  ],
  hypotheses: ['Path independence holds only when Q_x = P_y on a simply connected domain.'],
  CanvasComponent: ContourCanvas,
  ControlsComponent: ContourControls,
}
