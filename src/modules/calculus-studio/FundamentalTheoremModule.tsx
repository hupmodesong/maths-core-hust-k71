import React, { useEffect, useMemo, useState } from 'react'
import { create } from 'zustand'
import type { MathModuleContract, MathPreset } from '../../types/curriculum'
import { compileSafeExpr, exprToLatex, simpsonIntegral, type ScalarFn } from '../../math/calculus'
import { fmtNum } from '../../math/constants'
import { PlotCanvas2D, type PlotDragHandle } from '../../components/primitives/PlotCanvas2D'
import { ParameterPanel } from '../../components/primitives/ParameterPanel'
import { FormulaInputBox } from '../../components/primitives/FormulaInputBox'
import { GraphFormulaCard } from '../../components/primitives/GraphFormulaCard'
import { drawCanvasTag } from '../../components/primitives/canvasAnnotations'

interface FtcState {
  expr: string
  xUpper: number
  p: number
  q: number
}

const PRESETS: MathPreset<FtcState>[] = [
  {
    id: 'ftc-sin',
    label: 'Wave & Antiderivative: p·cos(q·t)',
    tier: 'starter',
    description: 'Whenever f(t) crosses zero, accumulated area A(x) hits a peak or valley (A\'(x) = 0)!',
    state: { expr: 'p*cos(q*t)', xUpper: 2.0, p: 1.5, q: 1.2 },
  },
  {
    id: 'ftc-quad',
    label: 'Parabola -> Cubic Area: p·t² + q',
    tier: 'standard',
    description: 'Positive f(t) keeps A(x) climbing; steeper f(x) gives a steeper tangent on A(x).',
    state: { expr: 'p*t^2 + q', xUpper: 1.5, p: 0.4, q: 0.3 },
  },
  {
    id: 'ftc-bell',
    label: 'Gaussian Bell -> S-Curve CDF',
    tier: 'standard',
    description: 'Area under a bell curve accumulates into a smooth S-shaped sigmoid with inflection at peak.',
    state: { expr: 'p*exp(-q*t^2)', xUpper: 1.2, p: 2.0, q: 0.8 },
  },
]

export const useFtcStore = create<
  FtcState & {
    activePresetId: string
    compiledFn: ScalarFn
    syntaxError: string | null
    setExpr: (s: string) => void
    setVal: (k: keyof FtcState, v: number) => void
    applyPreset: (p: MathPreset<FtcState>) => void
  }
>((set, get) => ({
  ...PRESETS[0].state,
  activePresetId: PRESETS[0].id,
  compiledFn: compileSafeExpr(PRESETS[0].state.expr, 't', { p: PRESETS[0].state.p, q: PRESETS[0].state.q }).fn!,
  syntaxError: null,
  setExpr: (expr) => {
    const st = get()
    const res = compileSafeExpr(expr, 't', { p: st.p, q: st.q })
    if (res.fn) set({ expr, compiledFn: res.fn, syntaxError: null, activePresetId: '' })
    else set({ expr, syntaxError: res.error })
  },
  setVal: (k, v) => {
    const st = get()
    if (k === 'p' || k === 'q') {
      const nextP = k === 'p' ? v : st.p
      const nextQ = k === 'q' ? v : st.q
      const res = compileSafeExpr(st.expr, 't', { p: nextP, q: nextQ })
      set({ [k]: v, compiledFn: res.fn ?? st.compiledFn, syntaxError: res.error, activePresetId: '' } as Partial<FtcState>)
    } else {
      set({ [k]: v, activePresetId: '' } as Partial<FtcState>)
    }
  },
  applyPreset: (pr) => {
    const res = compileSafeExpr(pr.state.expr, 't', { p: pr.state.p, q: pr.state.q })
    set({
      ...pr.state,
      compiledFn: res.fn ?? (() => 0),
      syntaxError: res.error,
      activePresetId: pr.id,
    })
  },
}))

const FtcCanvas: React.FC = () => {
  const st = useFtcStore()
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const f = st.compiledFn
  const areaNow = simpsonIntegral(f, 0, st.xUpper, 120)
  const fNow = f(st.xUpper)

  useEffect(() => {
    if (!playing) return
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.08, (now - last) / 1000)
      last = now
      const cur = useFtcStore.getState().xUpper
      const next = cur >= 3.7 ? -1.4 : cur + dt * 0.9 * speed
      useFtcStore.getState().setVal('xUpper', Number(Math.min(3.8, next).toFixed(2)))
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, speed])

  const dragHandles = useMemo<PlotDragHandle[]>(
    () => [
      {
        id: 'ftc-x',
        x: st.xUpper,
        y: 0,
        color: 'sky',
        label: `x=${fmtNum(st.xUpper, 2)}`,
        axisLock: 'x',
        onDrag: (wx) => st.setVal('xUpper', Number(Math.max(-1.5, Math.min(3.8, wx)).toFixed(2))),
      },
    ],
    [st.xUpper],
  )

  const bannerTex = `f(t) = ${exprToLatex(st.expr)},\\quad A(x) = \\int_0^x f(t)\\,dt,\\; A'(x) = f(x)`

  return (
    <PlotCanvas2D
      initialScale={64}
      initialOffset={[1.4, 0.5]}
      dragHandles={dragHandles}
      animation={{
        playing,
        onToggle: () => setPlaying((p) => !p),
        speed,
        onCycleSpeed: () => setSpeed((s) => (s === 0.5 ? 1 : s === 1 ? 2 : 0.5)),
        label: 'Sweep x',
      }}
      probeReadout={(wx) => {
        const y = f(wx)
        const a = simpsonIntegral(f, 0, wx, 40)
        return [
          { label: 'f(t)', value: fmtNum(y, 2), accent: 'sky' },
          { label: 'A(x)', value: fmtNum(a, 2), accent: 'emerald' },
        ]
      }}
      topLeftBanner={
        <GraphFormulaCard
          latex={bannerTex}
          explanation="Drag x along the axis: each step dx adds an amber strip of area f(x)·dx, so the slope of green A(x) equals the height of blue f(x)."
        />
      }
      hudItems={[
        { label: 'Area A(x)', value: fmtNum(areaNow, 3), accent: 'emerald' },
        { label: 'Slope A\'(x) = f(x)', value: fmtNum(fNow, 3), accent: 'amber' },
      ]}
      legendItems={[
        { label: 'Rate Function f(t)', style: 'sky' },
        { label: 'Accumulated Area A(x)', style: 'emerald' },
        { label: 'Slice dA = f(x) dx', style: 'amber' },
      ]}
      draw={({ ctx, width, theme, hoveredTermId, toScreen, toWorld }) => {
        const [xMin] = toWorld(0, 0)
        const [xMax] = toWorld(width, 0)
        const hlX = hoveredTermId === 'ftc-x'
        const hlF = hoveredTermId === 'ftc-f'
        const hlRes = hoveredTermId === 'ftc-res'

        ctx.fillStyle = theme.sky
        ctx.globalAlpha = hlF ? 0.28 : 0.16
        ctx.beginPath()
        const [sx0, sy0] = toScreen(0, 0)
        ctx.moveTo(sx0, sy0)
        for (let i = 0; i <= 80; i++) {
          const t = (i / 80) * st.xUpper
          const [sx, sy] = toScreen(t, f(t))
          ctx.lineTo(sx, sy)
        }
        const [sxEnd, syEnd] = toScreen(st.xUpper, 0)
        ctx.lineTo(sxEnd, syEnd)
        ctx.closePath()
        ctx.fill()
        ctx.globalAlpha = 1

        ctx.strokeStyle = theme.sky
        ctx.lineWidth = hlF ? 3.5 : 2.4
        ctx.beginPath()
        for (let i = 0; i <= 200; i++) {
          const x = xMin + (i / 200) * (xMax - xMin)
          const [sx, sy] = toScreen(x, f(x))
          if (i === 0) ctx.moveTo(sx, sy)
          else ctx.lineTo(sx, sy)
        }
        ctx.stroke()

        ctx.strokeStyle = theme.emerald
        ctx.lineWidth = 2.6
        ctx.beginPath()
        for (let i = 0; i <= 140; i++) {
          const x = -2 + (i / 140) * 6
          const aVal = simpsonIntegral(f, 0, x, 40)
          const [sx, sy] = toScreen(x, aVal)
          if (i === 0) ctx.moveTo(sx, sy)
          else ctx.lineTo(sx, sy)
        }
        ctx.stroke()

        // Visible differential sliver dA = f(x)·dx
        const [sl1, sl2] = toScreen(st.xUpper, fNow)
        const sliverW = hlX ? 11 : 7
        ctx.save()
        ctx.fillStyle = theme.amber
        ctx.globalAlpha = hlX || hlRes ? 0.42 : 0.28
        ctx.fillRect(
          sxEnd - sliverW / 2,
          Math.min(syEnd, sl2),
          sliverW,
          Math.abs(syEnd - sl2),
        )
        ctx.globalAlpha = 1
        ctx.strokeStyle = theme.amber
        ctx.lineWidth = hlX || hlRes ? 3.5 : 2.6
        ctx.beginPath()
        ctx.moveTo(sxEnd, syEnd)
        ctx.lineTo(sl1, sl2)
        ctx.stroke()
        ctx.restore()

        // Vertical guide linking rate height f(x) to A'(x) tangent point
        const [ax, ay] = toScreen(st.xUpper, areaNow)
        ctx.save()
        ctx.strokeStyle = theme.amber
        ctx.globalAlpha = 0.55
        ctx.setLineDash([4, 3])
        ctx.lineWidth = 1.3
        ctx.beginPath()
        ctx.moveTo(sl1, sl2)
        ctx.lineTo(ax, ay)
        ctx.stroke()
        ctx.restore()

        const [t1x, t1y] = toScreen(st.xUpper - 0.8, areaNow - 0.8 * fNow)
        const [t2x, t2y] = toScreen(st.xUpper + 0.8, areaNow + 0.8 * fNow)
        ctx.strokeStyle = theme.amber
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(t1x, t1y)
        ctx.lineTo(t2x, t2y)
        ctx.stroke()
        ctx.fillStyle = theme.emerald
        ctx.beginPath()
        ctx.arc(ax, ay, 5, 0, Math.PI * 2)
        ctx.fill()

        const [midAx, midAy] = toScreen(st.xUpper * 0.5, f(st.xUpper * 0.5) * 0.45)
        drawCanvasTag(ctx, midAx - 28, midAy, `A=${fmtNum(areaNow, 2)}`, theme.bg, theme.sky, theme.sky)
        drawCanvasTag(ctx, sxEnd + 6, (syEnd + sl2) / 2, `f(x)=${fmtNum(fNow, 2)}`, theme.bg, theme.amber, theme.amber)
        drawCanvasTag(ctx, ax + 8, ay - 12, `slope = ${fmtNum(fNow, 2)}`, theme.bg, theme.emerald, theme.emerald)
      }}
    />
  )
}

const FtcControls: React.FC = () => {
  const st = useFtcStore()
  return (
    <div className="space-y-2.5">
      <FormulaInputBox
        label="Rate function f(t)"
        latexPrefix="f(t)"
        value={st.expr}
        onChange={st.setExpr}
        error={st.syntaxError}
        hint="vars: t, p, q"
      />
      <ParameterPanel
        sliders={[
          { id: 'ftc-x', label: 'Upper Bound x', value: st.xUpper, min: -1.5, max: 3.8, step: 0.05, accent: 'amber', onChange: (v) => st.setVal('xUpper', v) },
          { id: 'ftc-p', label: 'Amplitude p', value: st.p, min: 0.2, max: 2.5, step: 0.1, accent: 'sky', onChange: (v) => st.setVal('p', v) },
          { id: 'ftc-q', label: 'Freq / Shift q', value: st.q, min: 0.2, max: 2.5, step: 0.1, accent: 'emerald', onChange: (v) => st.setVal('q', v) },
        ]}
        presets={PRESETS}
        activePresetId={st.activePresetId}
        onSelectPreset={st.applyPreset}
      />
    </div>
  )
}

export const FundamentalTheoremModule: MathModuleContract = {
  id: 'fundamental-theorem',
  courseCode: 'MI1111E',
  title: 'Fundamental Theorem of Calculus (A\'(x) = f(x))',
  subtitleVi: 'Định lý cơ bản của Giải tích',
  beginnerSummary:
    'Differentiation and integration are exact inverses: the instantaneous rate at which accumulated area A(x) = ∫_a^x f(t) dt grows at any point x equals the exact height f(x) of the boundary strip.',
  guidedSteps: [
    {
      id: 'ftc-s1',
      prompt: 'Slide Upper Bound x until f(x) hits zero and watch the amber tangent on A(x).',
      hint: 'When f(x) = 0, adding dx adds zero new area, so the emerald A(x) curve flattens horizontally!',
    },
  ],
  glossary: [
    { term: 'Antiderivative', symbol: 'A(x) = \\int_a^x f(t)\\,dt', plainEnglish: 'Running total area whose instantaneous slope equals f(x).' },
  ],
  theoryLatex: [
    '\\frac{d}{dx}\\left(\\int_a^x f(t)\\,dt\\right) = f(x), \\qquad \\int_a^b F\'(x)\\,dx = F(b) - F(a)',
    '\\int_a^{\\infty} \\frac{dx}{x^p} \\text{ converges} \\iff p > 1; \\qquad \\int_0^a \\frac{dx}{x^p} \\text{ converges} \\iff p < 1',
  ],
  hypotheses: ['Continuity of f guarantees A(x) is differentiable with A\'(x) = f(x).'],
  CanvasComponent: FtcCanvas,
  ControlsComponent: FtcControls,
}
