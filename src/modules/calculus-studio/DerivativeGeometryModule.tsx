import React, { useEffect, useMemo, useState } from 'react'
import { create } from 'zustand'
import type { MathModuleContract, MathPreset } from '../../types/curriculum'
import { centralDerivative, compileSafeExpr, exprToLatex, type ScalarFn } from '../../math/calculus'
import { fmtNum } from '../../math/constants'
import { PlotCanvas2D, type PlotDragHandle } from '../../components/primitives/PlotCanvas2D'
import { ParameterPanel } from '../../components/primitives/ParameterPanel'
import { FormulaInputBox } from '../../components/primitives/FormulaInputBox'
import { GraphFormulaCard } from '../../components/primitives/GraphFormulaCard'
import { drawArrow2D, drawCanvasTag, drawRightAngleMarker } from '../../components/primitives/canvasAnnotations'
import { drawMathCanvasText } from '../../components/primitives/canvasMathFont'

interface DerivState {
  tab: 'zoom' | 'power' | 'product' | 'chain'
  expr: string
  x0: number
  dx: number
  p: number
  q: number
}

const PRESETS: MathPreset<DerivState>[] = [
  {
    id: 'der-zoom',
    label: 'Secant -> Tangent Zoom: p·x² + q·sin(x)',
    tier: 'starter',
    description: 'Adjust p and q, then shrink dx → 0 to watch the secant line approach f\'(x₀).',
    state: { tab: 'zoom', expr: 'p*x^2 + q*sin(x)', x0: 1.0, dx: 0.8, p: 0.5, q: 1.0 },
  },
  {
    id: 'der-power',
    label: '3B1B Power Rule Geometry: (x + dx)² - x²',
    tier: 'starter',
    description: 'Growing a square of side x by dx adds two amber strips (2x·dx) plus a tiny rose corner (dx)²!',
    state: { tab: 'power', expr: 'x^2', x0: 1.8, dx: 0.35, p: 1, q: 1 },
  },
  {
    id: 'der-product',
    label: '3B1B Product Rule Rectangle: d(u·v) = u dv + v du',
    tier: 'standard',
    description: 'Growing width u by du and height v by dv adds a bottom strip u·dv and side strip v·du.',
    state: { tab: 'product', expr: 'p*x^2', x0: 1.8, dx: 0.35, p: 2.2, q: 1.4 },
  },
  {
    id: 'der-chain',
    label: '3B1B Chain Rule: dy/dx = (dy/du)(du/dx)',
    tier: 'standard',
    description: 'Nudging x by dx stretches u = p·x by p·dx, which stretches y = sin(q·u) by q·cos(q·u)·du!',
    state: { tab: 'chain', expr: 'sin(q*p*x)', x0: 0.8, dx: 0.25, p: 1.5, q: 1.2 },
  },
]

export const useDerivStore = create<
  DerivState & {
    activePresetId: string
    compiledFn: ScalarFn
    syntaxError: string | null
    setTab: (t: DerivState['tab']) => void
    setExpr: (s: string) => void
    setVal: (k: keyof DerivState, v: number) => void
    applyPreset: (p: MathPreset<DerivState>) => void
  }
>((set, get) => ({
  ...PRESETS[0].state,
  activePresetId: PRESETS[0].id,
  compiledFn: compileSafeExpr(PRESETS[0].state.expr, 'x', { p: PRESETS[0].state.p, q: PRESETS[0].state.q }).fn!,
  syntaxError: null,
  setTab: (tab) => set({ tab, activePresetId: '' }),
  setExpr: (expr) => {
    const st = get()
    const res = compileSafeExpr(expr, 'x', { p: st.p, q: st.q })
    if (res.fn) set({ expr, compiledFn: res.fn, syntaxError: null, activePresetId: '' })
    else set({ expr, syntaxError: res.error })
  },
  setVal: (k, v) => {
    const st = get()
    if (k === 'p' || k === 'q') {
      const nextP = k === 'p' ? v : st.p
      const nextQ = k === 'q' ? v : st.q
      const res = compileSafeExpr(st.expr, 'x', { p: nextP, q: nextQ })
      set({ [k]: v, compiledFn: res.fn ?? st.compiledFn, syntaxError: res.error, activePresetId: '' } as Partial<DerivState>)
    } else {
      set({ [k]: v, activePresetId: '' } as Partial<DerivState>)
    }
  },
  applyPreset: (pr) => {
    const res = compileSafeExpr(pr.state.expr, 'x', { p: pr.state.p, q: pr.state.q })
    set({
      ...pr.state,
      compiledFn: res.fn ?? (() => 0),
      syntaxError: res.error,
      activePresetId: pr.id,
    })
  },
}))

const DerivCanvas: React.FC = () => {
  const st = useDerivStore()
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)

  const f = st.compiledFn
  const df = (x: number) => centralDerivative(f, x)
  const secant = (f(st.x0 + st.dx) - f(st.x0)) / Math.max(1e-4, st.dx)
  const exactSlope = df(st.x0)

  useEffect(() => {
    if (!playing) return
    let raf = 0
    let last = performance.now()
    let phase = 0
    const tick = (now: number) => {
      const dt = Math.min(0.08, (now - last) / 1000)
      last = now
      const stNow = useDerivStore.getState()
      if (stNow.tab === 'power' || stNow.tab === 'product') {
        phase += dt * 1.35 * speed
        const next = 0.03 + 0.42 * (0.5 - 0.5 * Math.cos(phase))
        stNow.setVal('dx', Number(next.toFixed(3)))
      } else {
        const cur = stNow.dx
        const next = cur <= 0.025 ? 1.4 : Math.max(0.02, cur - dt * 0.45 * speed)
        stNow.setVal('dx', Number(next.toFixed(3)))
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, speed])

  const dragHandles = useMemo<PlotDragHandle[]>(() => {
    if (st.tab !== 'zoom') return []
    return [
      {
        id: 'der-x0',
        x: st.x0,
        y: f(st.x0),
        color: 'sky',
        label: `x₀=${fmtNum(st.x0, 2)}`,
        onDrag: (wx) => st.setVal('x0', Number(Math.max(-3, Math.min(3, wx)).toFixed(2))),
      },
      {
        id: 'der-h',
        x: st.x0 + st.dx,
        y: f(st.x0 + st.dx),
        color: 'amber',
        label: `h=${fmtNum(st.dx, 2)}`,
        onDrag: (wx) =>
          st.setVal('dx', Number(Math.max(0.02, Math.min(2.2, Math.abs(wx - st.x0))).toFixed(2))),
      },
    ]
  }, [st.tab, st.x0, st.dx, f])

  const bannerTex =
    st.tab === 'zoom'
      ? `f(x) = ${exprToLatex(st.expr)},\\quad f'(x_0) = ${fmtNum(exactSlope, 3)}`
      : st.tab === 'power'
        ? `\\Delta(x^2) = 2x\\,dx + (dx)^2`
        : st.tab === 'product'
          ? `\\Delta(uv) = u\\,dv + v\\,du + du\\,dv`
          : `\\frac{dy}{dx} = \\frac{dy}{du}\\cdot\\frac{du}{dx}`

  const bannerExplain =
    st.tab === 'zoom'
      ? 'Drag x₀ or step h directly on the curve: the amber secant snaps onto the exact tangent f\'(x₀) as h → 0.'
      : st.tab === 'power'
        ? 'Growing a square of side x adds two amber strips (2x·dx) while the rose corner (dx)² vanishes relative to dx.'
        : st.tab === 'product'
          ? 'Growing rectangle u×v adds bottom strip u·dv and right strip v·du plus negligible corner du·dv.'
          : 'Nudging x by dx scales u by du/dx, which then scales y = sin(qu) by dy/du.'

  return (
    <PlotCanvas2D
      showGrid={st.tab === 'zoom'}
      initialScale={st.tab === 'zoom' ? 68 : 80}
      dragHandles={dragHandles}
      animation={{
        playing,
        onToggle: () => setPlaying((p) => !p),
        speed,
        onCycleSpeed: () => setSpeed((s) => (s === 0.5 ? 1 : s === 1 ? 2 : 0.5)),
        label: st.tab === 'power' || st.tab === 'product' ? 'Sweep dx' : 'h → 0',
      }}
      probeReadout={
        st.tab === 'zoom'
          ? (wx) => {
              const y = f(wx)
              const s = df(wx)
              if (!Number.isFinite(y) || !Number.isFinite(s)) return null
              return [
                { label: 'f(x)', value: fmtNum(y, 2), accent: 'sky' },
                { label: "f'(x)", value: fmtNum(s, 2), accent: 'emerald' },
              ]
            }
          : undefined
      }
      topLeftBanner={<GraphFormulaCard latex={bannerTex} explanation={bannerExplain} />}
      hudItems={
        st.tab === 'zoom'
          ? [
              { label: 'Secant Δf/dx', value: fmtNum(secant, 4), accent: 'amber' },
              { label: 'Exact f\'(x₀)', value: fmtNum(exactSlope, 4), accent: 'emerald' },
              { label: 'Step dx', value: fmtNum(st.dx, 3), accent: 'sky' },
            ]
          : st.tab === 'power'
            ? [
                { label: '2x·dx (strips)', value: fmtNum(2 * st.x0 * st.dx, 3), accent: 'amber' },
                { label: '(dx)² (corner)', value: fmtNum(st.dx * st.dx, 4), accent: 'rose' },
              ]
            : st.tab === 'product'
              ? [
                  { label: 'u·dv + v·du', value: fmtNum((st.p + st.q) * st.dx, 3), accent: 'amber' },
                  { label: 'du·dv', value: fmtNum(st.dx * st.dx, 4), accent: 'rose' },
                ]
              : [
                  { label: 'du = p·dx', value: fmtNum(st.p * st.dx, 3), accent: 'amber' },
                  { label: 'dy/dx', value: fmtNum(st.p * st.q * Math.cos(st.q * st.p * st.x0), 3), accent: 'emerald' },
                ]
      }
      legendItems={
        st.tab === 'zoom'
          ? [
              { label: 'Curve f(x)', style: 'sky' },
              { label: 'Derivative f\'(x)', style: 'emerald' },
              { label: 'Secant Chord (dx)', style: 'amber' },
            ]
          : [
              { label: 'Base Area', style: 'sky' },
              { label: 'First-Order Strips (dA)', style: 'amber' },
              { label: 'Higher-Order Corner (dx²)', style: 'rose' },
            ]
      }
      draw={({ ctx, width, height, theme, hoveredTermId, toScreen, toWorld }) => {
        if (st.tab === 'zoom') {
          const [xMin] = toWorld(0, 0)
          const [xMax] = toWorld(width, 0)
          const hlFp = hoveredTermId === 'dg-fp'
          const hlH = hoveredTermId === 'dg-h'
          const plot = (fn: (x: number) => number, color: string, lw: number) => {
            ctx.strokeStyle = color
            ctx.lineWidth = lw
            ctx.beginPath()
            let started = false
            for (let i = 0; i <= 220; i++) {
              const x = xMin + (i / 220) * (xMax - xMin)
              const y = fn(x)
              if (!Number.isFinite(y) || Math.abs(y) > 12) {
                started = false
                continue
              }
              const [sx, sy] = toScreen(x, y)
              if (!started) {
                ctx.moveTo(sx, sy)
                started = true
              } else ctx.lineTo(sx, sy)
            }
            ctx.stroke()
          }
          plot(f, theme.sky, 2.5)
          plot(df, theme.emerald, hlFp ? 3.2 : 1.8)

          const x1 = st.x0
          const x2 = st.x0 + st.dx
          const [lx1, ly1] = toScreen(x1 - 2, f(x1) - 2 * secant)
          const [lx2, ly2] = toScreen(x2 + 2, f(x2) + 2 * secant)
          ctx.strokeStyle = theme.amber
          ctx.lineWidth = hlFp || hlH ? 3 : 2
          ctx.beginPath()
          ctx.moveTo(lx1, ly1)
          ctx.lineTo(lx2, ly2)
          ctx.stroke()

          const [p1x, p1y] = toScreen(x1, f(x1))
          const [p2x, p2y] = toScreen(x2, f(x2))
          // Softly shaded rise-over-run triangle (dx, dy) + right-angle corner
          ctx.save()
          ctx.fillStyle = theme.amber
          ctx.globalAlpha = 0.14
          ctx.beginPath()
          ctx.moveTo(p1x, p1y)
          ctx.lineTo(p2x, p1y)
          ctx.lineTo(p2x, p2y)
          ctx.closePath()
          ctx.fill()
          ctx.globalAlpha = 1
          ctx.strokeStyle = theme.amber
          ctx.setLineDash([4, 3])
          ctx.lineWidth = 1.6
          ctx.beginPath()
          ctx.moveTo(p1x, p1y)
          ctx.lineTo(p2x, p1y)
          ctx.lineTo(p2x, p2y)
          ctx.stroke()
          ctx.restore()

          const dxPx = p2x - p1x
          const dyPx = p2y - p1y
          if (Math.abs(dxPx) > 12 && Math.abs(dyPx) > 12) {
            drawRightAngleMarker(ctx, p2x, p1y, -dxPx, 0, 0, dyPx, theme.amber, 10)
          }
          if (Math.abs(dxPx) > 18) {
            drawCanvasTag(ctx, (p1x + p2x) / 2 - 18, p1y + 14, `dx=${fmtNum(st.dx, 2)}`, theme.bg, theme.amber)
          }
          if (Math.abs(dyPx) > 18) {
            drawCanvasTag(ctx, p2x + 8, (p1y + p2y) / 2, `Δf=${fmtNum(f(x2) - f(x1), 2)}`, theme.bg, theme.amber)
          }

          ctx.fillStyle = theme.amber
          ctx.beginPath()
          ctx.arc(p1x, p1y, 5, 0, Math.PI * 2)
          ctx.arc(p2x, p2y, 4.5, 0, Math.PI * 2)
          ctx.fill()
          return
        }

        if (st.tab === 'power' || st.tab === 'product') {
          const wVal = st.tab === 'power' ? st.x0 : st.p
          const hVal = st.tab === 'power' ? st.x0 : st.q
          const scale = Math.min(width, height) * 0.16
          const ox = width * 0.28
          const oy = height * 0.72
          const wPx = wVal * scale
          const hPx = hVal * scale
          const dPx = st.dx * scale

          ctx.fillStyle = theme.sky
          ctx.globalAlpha = 0.25
          ctx.fillRect(ox, oy - hPx, wPx, hPx)
          ctx.globalAlpha = 1
          ctx.strokeStyle = theme.sky
          ctx.lineWidth = 2
          ctx.strokeRect(ox, oy - hPx, wPx, hPx)

          ctx.fillStyle = theme.amber
          ctx.globalAlpha = 0.45
          ctx.fillRect(ox + wPx, oy - hPx, dPx, hPx)
          ctx.fillRect(ox, oy - hPx - dPx, wPx, dPx)
          ctx.globalAlpha = 1
          ctx.strokeStyle = theme.amber
          ctx.strokeRect(ox + wPx, oy - hPx, dPx, hPx)
          ctx.strokeRect(ox, oy - hPx - dPx, wPx, dPx)

          ctx.fillStyle = theme.rose
          ctx.fillRect(ox + wPx, oy - hPx - dPx, dPx, dPx)

          drawCanvasTag(ctx, ox + wPx * 0.35, oy - hPx * 0.5, st.tab === 'power' ? 'x²' : 'u·v', theme.bg, theme.sky, theme.sky)
          drawCanvasTag(ctx, ox + wPx + dPx + 6, oy - hPx * 0.5, st.tab === 'power' ? 'x·dx' : 'v·du', theme.bg, theme.amber, theme.amber)
          drawCanvasTag(ctx, ox + wPx * 0.35, oy - hPx - dPx - 14, st.tab === 'power' ? 'x·dx' : 'u·dv', theme.bg, theme.amber, theme.amber)
          drawCanvasTag(ctx, ox + wPx + dPx + 6, oy - hPx - dPx * 0.5, '(dx)²', theme.bg, theme.rose, theme.rose)
          return
        }

        const padX = 70
        const spanW = width - 2 * padX
        const mapX = (v: number) => padX + ((v + 3) / 6) * spanW
        const drawLine = (yPos: number, label: string, val: number, dVal: number, color: string) => {
          ctx.strokeStyle = theme.axis
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.moveTo(padX, yPos)
          ctx.lineTo(padX + spanW, yPos)
          ctx.stroke()

          const px = mapX(val)
          const px2 = mapX(val + dVal)
          ctx.strokeStyle = color
          ctx.lineWidth = 5
          ctx.beginPath()
          ctx.moveTo(px, yPos)
          ctx.lineTo(px2, yPos)
          ctx.stroke()

          ctx.fillStyle = color
          ctx.beginPath()
          ctx.arc(px, yPos, 5.5, 0, Math.PI * 2)
          ctx.fill()

          drawMathCanvasText(
            ctx,
            `${label} = ${fmtNum(val, 2)}  (Δ = ${fmtNum(dVal, 3)})`,
            padX,
            yPos - 14,
            theme.fg,
            { fontSize: 12 },
          )
        }

        const u = st.p * st.x0
        const du = st.p * st.dx
        const y = Math.sin(st.q * u)
        const dy = Math.sin(st.q * (u + du)) - y
        drawLine(height * 0.28, 'x (input)', st.x0, st.dx, theme.sky)
        drawLine(height * 0.52, 'u = p·x', u, du, theme.amber)
        drawLine(height * 0.76, 'y = sin(q·u)', y, dy, theme.emerald)
        // Visual mapping arrows x -> u -> y
        drawArrow2D(ctx, mapX(st.x0), height * 0.30, mapX(u), height * 0.49, theme.sky, 1.6, true)
        drawArrow2D(ctx, mapX(u), height * 0.54, mapX(y), height * 0.73, theme.amber, 1.6, true)
      }}
    />
  )
}

const DerivControls: React.FC = () => {
  const st = useDerivStore()
  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-4 gap-1 p-0.5 rounded border" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-grid)' }}>
        {(
          [
            ['zoom', 'Zoom'],
            ['power', 'Power'],
            ['product', 'Product'],
            ['chain', 'Chain'],
          ] as const
        ).map(([t, lbl]) => (
          <button
            key={t}
            onClick={() => st.setTab(t)}
            className="py-1 rounded font-mono-num text-[10px] cursor-pointer"
            style={
              st.tab === t
                ? { backgroundColor: 'var(--hl-sky)', color: 'var(--hl-on-accent)', fontWeight: 600 }
                : { color: 'var(--fg-secondary)' }
            }
          >
            {lbl}
          </button>
        ))}
      </div>

      {st.tab === 'zoom' && (
        <FormulaInputBox
          label="Function f(x)"
          latexPrefix="f(x)"
          value={st.expr}
          onChange={st.setExpr}
          error={st.syntaxError}
          hint="vars: x, p, q"
        />
      )}

      <ParameterPanel
        sliders={[
          { id: 'der-x0', label: 'Point x₀', value: st.x0, min: -2, max: 2.5, step: 0.05, accent: 'sky', onChange: (v) => st.setVal('x0', v) },
          { id: 'der-dx', label: 'Step dx', value: st.dx, min: 0.01, max: 1.0, step: 0.01, accent: 'amber', onChange: (v) => st.setVal('dx', v) },
          { id: 'der-p', label: st.tab === 'product' ? 'Width u' : 'Coeff p', value: st.p, min: 0.2, max: 2.5, step: 0.1, accent: 'sky', onChange: (v) => st.setVal('p', v) },
          { id: 'der-q', label: st.tab === 'product' ? 'Height v' : 'Coeff q', value: st.q, min: 0.2, max: 2.5, step: 0.1, accent: 'emerald', onChange: (v) => st.setVal('q', v) },
        ]}
        presets={PRESETS}
        activePresetId={st.activePresetId}
        onSelectPreset={st.applyPreset}
      />
    </div>
  )
}

export const DerivativeGeometryModule: MathModuleContract = {
  id: 'derivative-geometry',
  courseCode: 'MI1111E',
  title: 'Derivatives: Zoom, Power, Product & Chain Rules',
  subtitleVi: 'Đạo hàm: Hình học quy tắc lũy thừa, tích & hàm hợp',
  beginnerSummary:
    "Zoom infinitely close into any smooth curve and it flattens into a straight line of slope f'(x). Geometrically, the Power Rule is the outer rim of a growing square, the Product Rule is two strips on a growing rectangle, and the Chain Rule links three rates of change.",
  guidedSteps: [
    {
      id: 'der-s1',
      prompt: 'In Zoom mode, try typing your own function like "exp(-x^2)" or "x^3 - p*x" and shrink dx -> 0.01.',
      hint: 'Watch the amber secant line snap onto the exact tangent slope while the emerald f\'(x) curve tracks every peak and valley!',
    },
  ],
  glossary: [
    { term: 'Derivative', symbol: 'f\'(x) = \\lim_{dx\\to 0}\\frac{f(x+dx)-f(x)}{dx}', plainEnglish: 'Sensitivity of output to a tiny input nudge.' },
  ],
  theoryLatex: [
    'd(x^2) = 2x\\,dx + (dx)^2, \\quad d(uv) = u\\,dv + v\\,du, \\quad \\frac{dy}{dx} = \\frac{dy}{du}\\frac{du}{dx}',
  ],
  hypotheses: ['Differentiability requires smooth local linearity (no corners, cusps, or vertical jumps).'],
  CanvasComponent: DerivCanvas,
  ControlsComponent: DerivControls,
}
