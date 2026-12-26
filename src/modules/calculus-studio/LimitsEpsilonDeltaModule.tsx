import React, { useMemo } from 'react'
import { create } from 'zustand'
import type { MathModuleContract, MathPreset } from '../../types/curriculum'
import { compileSafeExpr, exprToLatex, type ScalarFn } from '../../math/calculus'
import { fmtNum } from '../../math/constants'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ParameterPanel } from '../../components/primitives/ParameterPanel'
import { FormulaInputBox } from '../../components/primitives/FormulaInputBox'
import { GraphFormulaCard } from '../../components/primitives/GraphFormulaCard'
import { drawCanvasTag } from '../../components/primitives/canvasAnnotations'

interface LimitState {
  expr: string
  c: number
  eps: number
  delta: number
  p: number
  targetL: number
  autoL: boolean
  jumpMode: boolean
}

const PRESETS: MathPreset<LimitState>[] = [
  {
    id: 'lim-smooth',
    label: 'Continuous Curve: p·x² near x = c',
    tier: 'starter',
    description: 'Shrink δ until the whole curve inside (c-δ, c+δ) stays inside the emerald L ± ε band.',
    state: { expr: 'p*x^2', c: 1.0, eps: 0.6, delta: 0.45, p: 0.8, targetL: 0.8, autoL: true, jumpMode: false },
  },
  {
    id: 'lim-hole',
    label: 'Removable Hole: (x² - 1)/(x - 1)',
    tier: 'standard',
    description: 'Undefined right at x = 1, yet the limit L = 2 still exists cleanly!',
    state: { expr: 'p*(x^2 - 1)/(x - 1)', c: 1.0, eps: 0.5, delta: 0.4, p: 1.0, targetL: 2.0, autoL: true, jumpMode: false },
  },
  {
    id: 'lim-jump',
    label: 'Jump Discontinuity: p·sign(x - c)',
    tier: 'edge',
    description: 'Left limit ≠ right limit: for ε < p, NO positive δ can trap both sides inside L ± ε.',
    state: { expr: 'p*(x >= 0.5 ? 1 : -1) + 0.5', c: 0.5, eps: 0.4, delta: 0.25, p: 0.8, targetL: 0.5, autoL: false, jumpMode: true },
  },
  {
    id: 'lim-sin',
    label: 'Wild Oscillation: sin(p / x) near 0',
    tier: 'edge',
    description: 'Swings between -1 and +1 infinitely often near 0: shrinking δ NEVER traps it!',
    state: { expr: 'sin(p / x)', c: 0.0, eps: 0.5, delta: 0.35, p: 2.0, targetL: 0.0, autoL: false, jumpMode: false },
  },
]

export const useLimStore = create<
  LimitState & {
    activePresetId: string
    compiledFn: ScalarFn
    syntaxError: string | null
    setExpr: (s: string) => void
    setVal: (k: keyof LimitState, v: number) => void
    setTargetL: (l: number) => void
    setAutoL: (a: boolean) => void
    applyPreset: (p: MathPreset<LimitState>) => void
  }
>((set, get) => ({
  ...PRESETS[0].state,
  activePresetId: PRESETS[0].id,
  compiledFn: compileSafeExpr(PRESETS[0].state.expr, 'x', { p: PRESETS[0].state.p }).fn!,
  syntaxError: null,
  setExpr: (expr) => {
    const st = get()
    const res = compileSafeExpr(expr, 'x', { p: st.p })
    if (res.fn) set({ expr, compiledFn: res.fn, syntaxError: null, activePresetId: '' })
    else set({ expr, syntaxError: res.error })
  },
  setVal: (k, v) => {
    const st = get()
    if (k === 'p') {
      const res = compileSafeExpr(st.expr, 'x', { p: v })
      set({ p: v, compiledFn: res.fn ?? st.compiledFn, syntaxError: res.error, activePresetId: '' })
    } else {
      set({ [k]: v, activePresetId: '' } as Partial<LimitState>)
    }
  },
  setTargetL: (targetL) => set({ targetL, autoL: false, activePresetId: '' }),
  setAutoL: (autoL) => set({ autoL }),
  applyPreset: (pr) => {
    const res = compileSafeExpr(pr.state.expr, 'x', { p: pr.state.p })
    set({
      ...pr.state,
      compiledFn: res.fn ?? (() => 0),
      syntaxError: res.error,
      activePresetId: pr.id,
    })
  },
}))

const LimitsCanvas: React.FC = () => {
  const st = useLimStore()

  const L = useMemo(() => {
    if (!st.autoL) return st.targetL
    const vL = st.compiledFn(st.c - 1e-4)
    const vR = st.compiledFn(st.c + 1e-4)
    if (Number.isFinite(vL) && Number.isFinite(vR)) return 0.5 * (vL + vR)
    return st.targetL
  }, [st.autoL, st.targetL, st.compiledFn, st.c])

  const passesEpsDelta = useMemo(() => {
    for (let i = 1; i <= 120; i++) {
      const frac = i / 120
      for (const sgn of [-1, 1]) {
        const x = st.c + sgn * frac * st.delta * 0.99
        const y = st.compiledFn(x)
        if (Number.isFinite(y) && Math.abs(y - L) > st.eps) return false
      }
    }
    return true
  }, [st.compiledFn, st.c, st.eps, st.delta, L])

  return (
    <PlotCanvas2D
      initialScale={80}
      topLeftBanner={
        <GraphFormulaCard
          latex={`f(x) = ${exprToLatex(st.expr)},\\quad |f(x) - L| < \\varepsilon`}
          explanation="Shrink the input window c ± δ until every point on f(x) stays trapped inside the green target band L ± ε."
        />
      }
      hudItems={[
        { label: 'Check', value: passesEpsDelta ? 'Valid δ (trapped)' : 'Escapes ε-band', accent: passesEpsDelta ? 'emerald' : 'rose' },
        { label: 'ε / δ', value: `${fmtNum(st.eps, 2)} / ${fmtNum(st.delta, 2)}`, accent: 'amber' },
        { label: 'Target L', value: fmtNum(L, 2), accent: 'sky' },
      ]}
      legendItems={[
        { label: 'Function f(x)', style: 'sky' },
        { label: 'Target ε-band (L ± ε)', style: 'emerald' },
        { label: 'Input δ-window (c ± δ)', style: passesEpsDelta ? 'amber' : 'rose' },
      ]}
      draw={({ ctx, width, height, theme, toScreen, toWorld }) => {
        const [xMin] = toWorld(0, 0)
        const [xMax] = toWorld(width, 0)

        const [, syTop] = toScreen(0, L + st.eps)
        const [, syBot] = toScreen(0, L - st.eps)
        ctx.fillStyle = theme.emerald
        ctx.globalAlpha = 0.13
        ctx.fillRect(0, syTop, width, syBot - syTop)
        ctx.globalAlpha = 1

        // Dashed L ± ε bounds
        ctx.save()
        ctx.strokeStyle = theme.emerald
        ctx.globalAlpha = 0.55
        ctx.setLineDash([5, 4])
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.moveTo(0, syTop)
        ctx.lineTo(width, syTop)
        ctx.moveTo(0, syBot)
        ctx.lineTo(width, syBot)
        ctx.stroke()
        ctx.restore()

        const [sxLeft] = toScreen(st.c - st.delta, 0)
        const [sxRight] = toScreen(st.c + st.delta, 0)
        const winColor = passesEpsDelta ? theme.amber : theme.rose
        ctx.fillStyle = winColor
        ctx.globalAlpha = 0.14
        ctx.fillRect(sxLeft, 0, sxRight - sxLeft, height)
        ctx.globalAlpha = 1

        // Dashed c ± δ bounds
        ctx.save()
        ctx.strokeStyle = winColor
        ctx.globalAlpha = 0.65
        ctx.setLineDash([5, 4])
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.moveTo(sxLeft, 0)
        ctx.lineTo(sxLeft, height)
        ctx.moveTo(sxRight, 0)
        ctx.lineTo(sxRight, height)
        ctx.stroke()
        ctx.restore()

        // Intersection ε-δ target trapping box
        ctx.save()
        ctx.strokeStyle = passesEpsDelta ? theme.emerald : theme.rose
        ctx.lineWidth = 2
        ctx.setLineDash([6, 3])
        ctx.strokeRect(
          sxLeft,
          Math.min(syTop, syBot),
          sxRight - sxLeft,
          Math.abs(syBot - syTop),
        )
        ctx.restore()

        ctx.strokeStyle = theme.sky
        ctx.lineWidth = 2.5
        ctx.beginPath()
        let started = false
        let prevY = 0
        for (let i = 0; i <= 450; i++) {
          const x = xMin + (i / 450) * (xMax - xMin)
          const y = st.compiledFn(x)
          if (!Number.isFinite(y) || Math.abs(y) > 8 || (started && Math.abs(y - prevY) > 1.2 && st.jumpMode)) {
            started = false
            prevY = y
            continue
          }
          prevY = y
          const [sx, sy] = toScreen(x, y)
          if (!started) {
            ctx.moveTo(sx, sy)
            started = true
          } else ctx.lineTo(sx, sy)
        }
        ctx.stroke()

        // Punctured open target circle at (c, L)
        const [cx, cy] = toScreen(st.c, L)
        ctx.fillStyle = theme.bg
        ctx.strokeStyle = theme.emerald
        ctx.lineWidth = 2.4
        ctx.beginPath()
        ctx.arc(cx, cy, 5, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()

        drawCanvasTag(ctx, sxRight + 4, syTop + 12, `L + ε (${fmtNum(L + st.eps, 2)})`, theme.bg, theme.emerald, theme.emerald)
        drawCanvasTag(ctx, sxRight + 4, syBot - 12, `L - ε (${fmtNum(L - st.eps, 2)})`, theme.bg, theme.emerald, theme.emerald)
        drawCanvasTag(
          ctx,
          cx - 35,
          height - 54,
          passesEpsDelta ? `c ± δ trapped ✓` : `c ± δ escapes ε ✗`,
          theme.bg,
          passesEpsDelta ? theme.emerald : theme.rose,
          passesEpsDelta ? theme.emerald : theme.rose,
        )
      }}
    />
  )
}

const LimitsControls: React.FC = () => {
  const st = useLimStore()
  return (
    <div className="space-y-2.5">
      <FormulaInputBox
        label="Function f(x)"
        latexPrefix="f(x)"
        value={st.expr}
        onChange={st.setExpr}
        error={st.syntaxError}
        hint="vars: x, p"
      />

      <ParameterPanel
        sliders={[
          { id: 'lim-eps', label: 'Tolerance ε (Vertical Band)', value: st.eps, min: 0.08, max: 1.5, step: 0.02, accent: 'emerald', onChange: (v) => st.setVal('eps', v) },
          { id: 'lim-del', label: 'Window δ (Horizontal Width)', value: st.delta, min: 0.02, max: 1.2, step: 0.02, accent: 'amber', onChange: (v) => st.setVal('delta', v) },
          { id: 'lim-c', label: 'Approach Point c', value: st.c, min: -2, max: 2, step: 0.1, accent: 'sky', onChange: (v) => st.setVal('c', v) },
          { id: 'lim-p', label: 'Parameter p', value: st.p, min: 0.3, max: 4, step: 0.1, onChange: (v) => st.setVal('p', v) },
          { id: 'lim-L', label: st.autoL ? 'Target L (Auto)' : 'Target L (Manual)', value: st.targetL, min: -4, max: 4, step: 0.1, accent: 'emerald', onChange: st.setTargetL },
        ]}
        presets={PRESETS}
        activePresetId={st.activePresetId}
        onSelectPreset={st.applyPreset}
      />
    </div>
  )
}

export const LimitsEpsilonDeltaModule: MathModuleContract = {
  id: 'limits-epsilon-delta',
  courseCode: 'MI1111E',
  title: 'Limits & Continuity (ε-δ Sandbox)',
  subtitleVi: 'Giới hạn hàm số & Định nghĩa ε-δ',
  beginnerSummary:
    'A limit L exists at c when forcing f(x) within any tiny vertical tolerance ε around L can always be guaranteed by trapping x inside a sufficiently narrow horizontal window δ around c.',
  guidedSteps: [
    {
      id: 'lim-s1',
      prompt: 'Shrink Tolerance ε to 0.25, then drag Window δ smaller until the HUD turns green (VALID δ).',
      hint: 'For continuous functions, no matter how tiny ε gets, you can always find a small enough δ!',
    },
    {
      id: 'lim-s2',
      prompt: 'Try typing your own custom curve like "sin(p*x)" or load "Wild Oscillation".',
      hint: 'When a function jumps or oscillates infinitely near c, shrinking δ never traps it inside L ± ε!',
    },
  ],
  glossary: [
    { term: 'ε-δ Definition', symbol: '0<|x-c|<\\delta \\implies |f(x)-L|<\\varepsilon', plainEnglish: 'Every input within δ of c lands within ε of L.' },
  ],
  theoryLatex: [
    '\\lim_{x\\to c} f(x) = L \\iff \\forall \\varepsilon > 0,\\; \\exists \\delta > 0 : 0 < |x - c| < \\delta \\implies |f(x) - L| < \\varepsilon',
    'g(x) \\le f(x) \\le h(x),\\; \\lim g = \\lim h = L \\implies \\lim_{x\\to c} f(x) = L',
  ],
  hypotheses: ['The limit depends ONLY on values near c, never on f(c) itself (removable holes still have valid limits!).'],
  CanvasComponent: LimitsCanvas,
  ControlsComponent: LimitsControls,
}
