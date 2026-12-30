import React, { useEffect, useMemo, useRef } from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D, type PlotDragHandle } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { PresetIcons, VisualPresetButton } from '../../components/primitives/VisualPresetButton'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import { findLagrangeMvtPoint } from '../../math/hustCalcExtras'
import { prefersReducedMotion } from '../../utils/tween'

type Tab = 'mvt' | 'asymptotes'
type MvtPreset = 'cubic' | 'sin' | 'log'

const MVT_FUNCS: Record<MvtPreset, { label: string; latex: string; f: (x: number) => number; df: (x: number) => number }> = {
  cubic: {
    label: 'f(x) = x³ − 3x',
    latex: 'f(x) = x^3 - 3x',
    f: (x) => x * x * x - 3 * x,
    df: (x) => 3 * x * x - 3,
  },
  sin: {
    label: 'f(x) = sin(x)',
    latex: 'f(x) = \\sin x',
    f: Math.sin,
    df: Math.cos,
  },
  log: {
    label: 'f(x) = ln(x + 2)',
    latex: 'f(x) = \\ln(x + 2)',
    f: (x) => (x > -1.95 ? Math.log(x + 2) : NaN),
    df: (x) => (x > -1.95 ? 1 / (x + 2) : NaN),
  },
}

interface MvtState {
  tab: Tab
  mvtPreset: MvtPreset
  a: number
  b: number
  k: number
  scanX: number
  asymProbeX: number
  playing: boolean
  speed: number
  setTab: (tab: Tab) => void
  setMvtPreset: (p: MvtPreset) => void
  setA: (a: number) => void
  setB: (b: number) => void
  setK: (k: number) => void
  setField: (patch: Partial<MvtState>) => void
  cycleSpeed: () => void
  togglePlaying: () => void
}

export const useMvtStore = create<MvtState>((set, get) => ({
  tab: 'mvt',
  mvtPreset: 'cubic',
  a: -1,
  b: 2,
  k: 2,
  scanX: -0.2,
  asymProbeX: 3.5,
  playing: false,
  speed: 1,
  setTab: (tab) => set({ tab, playing: false }),
  setMvtPreset: (mvtPreset) => {
    const minA = mvtPreset === 'log' ? -1.9 : -2.5
    const safeA = Math.max(minA, get().a)
    set({ mvtPreset, a: safeA, scanX: safeA + 0.15, playing: false })
  },
  setA: (a) => set({ a: Math.min(a, get().b - 0.3), playing: false }),
  setB: (b) => set({ b: Math.max(b, get().a + 0.3), playing: false }),
  setK: (k) => set({ k: Math.max(-4, Math.min(6, k)), playing: false }),
  setField: (patch) => set(patch),
  cycleSpeed: () => set((s) => ({ speed: s.speed === 0.5 ? 1 : s.speed === 1 ? 2 : 0.5 })),
  togglePlaying: () =>
    set((s) => {
      if (!s.playing && prefersReducedMotion()) return { playing: false }
      return { playing: !s.playing }
    }),
}))

const MvtCanvas: React.FC = () => {
  const { tab, mvtPreset, a, b, k, scanX, asymProbeX, playing, speed, setA, setB, cycleSpeed, togglePlaying } = useMvtStore()
  const fnObjForHandles = MVT_FUNCS[mvtPreset]
  const scanDirRef = useRef(1)
  const kDirRef = useRef(1)
  const pauseTimerRef = useRef(0)

  const minAForAnim = mvtPreset === 'log' ? -1.9 : -2.5
  const safeAForAnim = Math.max(minAForAnim, a)
  const safeBForAnim = Math.max(safeAForAnim + 0.3, b)
  const cTarget = useMemo(
    () => findLagrangeMvtPoint(fnObjForHandles.f, fnObjForHandles.df, safeAForAnim, safeBForAnim),
    [fnObjForHandles, safeAForAnim, safeBForAnim],
  )

  useEffect(() => {
    if (!playing || prefersReducedMotion()) return
    let rafId = 0
    let last = performance.now()
    pauseTimerRef.current = 0
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const st = useMvtStore.getState()
      if (pauseTimerRef.current > 0) {
        pauseTimerRef.current = Math.max(0, pauseTimerRef.current - dt)
        rafId = window.requestAnimationFrame(tick)
        return
      }
      if (st.tab === 'mvt') {
        const fnO = MVT_FUNCS[st.mvtPreset]
        const lo = Math.max(st.mvtPreset === 'log' ? -1.9 : -2.5, st.a)
        const hi = Math.max(lo + 0.3, st.b)
        const cNow = findLagrangeMvtPoint(fnO.f, fnO.df, lo, hi)
        const prev = Math.max(lo, Math.min(hi, st.scanX))
        let next = prev + scanDirRef.current * dt * 0.9 * st.speed
        if (next >= hi) { next = hi; scanDirRef.current = -1 }
        else if (next <= lo) { next = lo; scanDirRef.current = 1 }
        if ((prev - cNow) * (next - cNow) <= 0 && Math.abs(next - cNow) < 0.08) {
          next = cNow
          pauseTimerRef.current = 0.55
        }
        st.setField({ scanX: Number(next.toFixed(3)) })
      } else {
        const prevK = st.k
        let nextK = prevK + kDirRef.current * dt * 1.3 * st.speed
        if (nextK >= 6) { nextK = 6; kDirRef.current = -1 }
        else if (nextK <= -4) { nextK = -4; kDirRef.current = 1 }
        if ((prevK + 1) * (nextK + 1) <= 0 && Math.abs(nextK + 1) < 0.14) {
          nextK = -1
          pauseTimerRef.current = 0.65
        }
        let nextPx = st.asymProbeX + dt * 2.2 * st.speed
        if (nextPx > 10.5) nextPx = 2.0
        st.setField({ k: Number(nextK.toFixed(2)), asymProbeX: Number(nextPx.toFixed(2)) })
      }
      rafId = window.requestAnimationFrame(tick)
    }
    rafId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(rafId)
  }, [playing])

  const mvtHandles = useMemo<PlotDragHandle[]>(() => {
    const minA = mvtPreset === 'log' ? -1.9 : -2.5
    const safeA = Math.max(minA, a)
    const safeB = Math.max(safeA + 0.3, b)
    return [
      {
        id: 'mvt-a',
        x: safeA,
        y: Number.isFinite(fnObjForHandles.f(safeA)) ? fnObjForHandles.f(safeA) : 0,
        color: 'amber',
        label: `a=${safeA.toFixed(2)}`,
        labelPlacement: 'left',
        axisLock: 'x',
        onDrag: (wx) => setA(Number(Math.max(minA, Math.min(safeB - 0.3, wx)).toFixed(2))),
      },
      {
        id: 'mvt-b',
        x: safeB,
        y: Number.isFinite(fnObjForHandles.f(safeB)) ? fnObjForHandles.f(safeB) : 0,
        color: 'amber',
        label: `b=${safeB.toFixed(2)}`,
        labelPlacement: 'right',
        axisLock: 'x',
        onDrag: (wx) => setB(Number(Math.max(safeA + 0.3, Math.min(3.5, wx)).toFixed(2))),
      },
    ]
  }, [a, b, mvtPreset, fnObjForHandles, setA, setB])

  if (tab === 'mvt') {
    const fnObj = fnObjForHandles
    const minA = mvtPreset === 'log' ? -1.9 : -2.5
    const safeA = Math.max(minA, a)
    const safeB = Math.max(safeA + 0.3, b)
    const fa = fnObj.f(safeA)
    const fb = fnObj.f(safeB)
    const secantSlope = (fb - fa) / (safeB - safeA)
    const c = cTarget
    const fc = fnObj.f(c)
    const dfc = fnObj.df(c)
    const clampedScan = Math.max(safeA, Math.min(safeB, scanX))
    const fScan = fnObj.f(clampedScan)
    const dfScan = fnObj.df(clampedScan)
    const atMatch = Math.abs(clampedScan - c) < 0.04

    return (
      <div className="flex-1 flex flex-col min-h-0">
        <div className="px-3 py-1.5 border-b text-center overflow-x-auto" style={{ borderColor: '#1f1f1f' }}>
          <KaTeXBlock
            math={`${fnObj.latex}:\\quad f'(c) = \\frac{f(b)-f(a)}{b-a} = ${secantSlope.toFixed(3)} \\implies c \\approx ${c.toFixed(3)}`}
            displayMode
            throttleMs={0}
          />
        </div>
        <div className="flex-1 min-h-[260px] flex flex-col">
          <PlotCanvas2D
            cameraKey={`mvt-${mvtPreset}`}
            initialScale={64}
            initialOffset={[0.5, 0]}
            dragHandles={mvtHandles}
            animation={{ playing, onToggle: togglePlaying, speed, onCycleSpeed: cycleSpeed, label: 'Scan tangent' }}
            legendItems={[
              { label: 'f(x)', style: 'sky' },
              { label: 'Secant chord [a, b]', style: 'amber' },
              { label: 'Parallel tangent at c', style: 'emerald' },
            ]}
            hudItems={[
              { label: 'Secant slope', value: secantSlope.toFixed(3), accent: 'amber' },
              { label: atMatch ? "f'(x) = secant!" : `f'(${clampedScan.toFixed(2)})`, value: Number.isFinite(dfScan) ? dfScan.toFixed(3) : '—', accent: atMatch ? 'emerald' : 'sky' },
              { label: 'Point c', value: c.toFixed(3), accent: 'emerald' },
            ]}
            draw={({ ctx, width, toScreen, toWorld }) => {
              const [wxMin] = toWorld(0, 0)
              const [wxMax] = toWorld(width, 0)

              // Curve
              ctx.save()
              ctx.strokeStyle = '#58c4dd'
              ctx.lineWidth = 2.4
              ctx.beginPath()
              let on = false
              for (let i = 0; i <= 400; i++) {
                const x = wxMin + (i / 400) * (wxMax - wxMin)
                const y = fnObj.f(x)
                if (!Number.isFinite(y) || Math.abs(y) > 40) {
                  on = false
                  continue
                }
                const [sx, sy] = toScreen(x, y)
                if (!on) {
                  ctx.moveTo(sx, sy)
                  on = true
                } else ctx.lineTo(sx, sy)
              }
              ctx.stroke()
              ctx.restore()

              // Secant line
              const [ax, ay] = toScreen(a, fa)
              const [bx, by] = toScreen(b, fb)
              ctx.save()
              ctx.strokeStyle = '#f4d03f'
              ctx.lineWidth = 2
              ctx.setLineDash([7, 5])
              ctx.beginPath()
              ctx.moveTo(ax, ay)
              ctx.lineTo(bx, by)
              ctx.stroke()
              ctx.restore()

              // Parallel tangent at c
              const [tx1, ty1] = toScreen(c - 1.4, fc - dfc * 1.4)
              const [tx2, ty2] = toScreen(c + 1.4, fc + dfc * 1.4)
              ctx.save()
              ctx.strokeStyle = '#83c167'
              ctx.lineWidth = atMatch ? 3.0 : 2.0
              ctx.globalAlpha = atMatch ? 1 : 0.65
              ctx.beginPath()
              ctx.moveTo(tx1, ty1)
              ctx.lineTo(tx2, ty2)
              ctx.stroke()
              ctx.restore()

              // Scanning tangent probe
              if (Number.isFinite(fScan) && Number.isFinite(dfScan)) {
                const [sx1, sy1] = toScreen(clampedScan - 1.0, fScan - dfScan * 1.0)
                const [sx2, sy2] = toScreen(clampedScan + 1.0, fScan + dfScan * 1.0)
                const [spx, spy] = toScreen(clampedScan, fScan)
                ctx.save()
                ctx.strokeStyle = atMatch ? '#83c167' : '#ffffff'
                ctx.lineWidth = atMatch ? 2.8 : 1.7
                ctx.beginPath()
                ctx.moveTo(sx1, sy1)
                ctx.lineTo(sx2, sy2)
                ctx.stroke()
                if (atMatch) {
                  ctx.fillStyle = '#83c16744'
                  ctx.beginPath()
                  ctx.arc(spx, spy, 15, 0, Math.PI * 2)
                  ctx.fill()
                }
                ctx.fillStyle = atMatch ? '#83c167' : '#ffffff'
                ctx.beginPath()
                ctx.arc(spx, spy, 4.5, 0, Math.PI * 2)
                ctx.fill()
                ctx.restore()
              }

              // Dots
              for (const [px, py, col] of [[ax, ay, '#f4d03f'], [bx, by, '#f4d03f'], [...toScreen(c, fc), '#83c167']] as [number, number, string][]) {
                ctx.beginPath()
                ctx.arc(px, py, 5.5, 0, Math.PI * 2)
                ctx.fillStyle = col
                ctx.fill()
                ctx.strokeStyle = '#000000'
                ctx.lineWidth = 2
                ctx.stroke()
              }
            }}
          />
        </div>
      </div>
    )
  }

  // Asymptotes / Curve sketching mode: f(x) = (x² + k) / (x - 1) = x + 1 + (k + 1) / (x - 1)
  const r = k + 1
  const hasExtrema = r > 0.01
  const isHole = Math.abs(k + 1) < 0.08
  const probeY = Math.abs(asymProbeX - 1) > 0.1 ? (asymProbeX * asymProbeX + k) / (asymProbeX - 1) : NaN

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="px-3 py-1.5 border-b text-center" style={{ borderColor: '#1f1f1f' }}>
        <KaTeXBlock
          math={`f(x) = \\frac{x^2 ${k >= 0 ? '+' : '-'} ${Math.abs(k).toFixed(1)}}{x - 1} = x + 1 ${r >= 0 ? '+' : '-'} \\frac{${Math.abs(r).toFixed(1)}}{x - 1}`}
          displayMode
          throttleMs={0}
        />
      </div>
      <div className="flex-1 min-h-[260px]">
        <PlotCanvas2D
          initialScale={38}
          initialOffset={[1, 2]}
          animation={{ playing, onToggle: togglePlaying, speed, onCycleSpeed: cycleSpeed, label: 'Sweep k' }}
          legendItems={[
            { label: 'f(x)', style: 'sky' },
            { label: 'Vertical x = 1', style: 'rose' },
            { label: 'Oblique y = x + 1', style: 'emerald' },
          ]}
          hudItems={[
            { label: isHole ? 'Removable hole!' : 'Vertical', value: isHole ? '(1, 2) cancels' : 'x = 1', accent: isHole ? 'amber' : 'rose' },
            { label: 'Oblique', value: 'y = x + 1', accent: 'emerald' },
            {
              label: `x=${asymProbeX.toFixed(1)} gap`,
              value: Number.isFinite(probeY) ? Math.abs(probeY - (asymProbeX + 1)).toFixed(2) : '—',
              accent: hasExtrema ? 'amber' : 'sky',
            },
          ]}
          draw={({ ctx, width, height, toScreen, toWorld }) => {
            const [wxMin] = toWorld(0, 0)
            const [wxMax] = toWorld(width, 0)

            // Vertical asymptote x = 1
            const [vx] = toScreen(1, 0)
            ctx.save()
            ctx.strokeStyle = '#fc6255'
            ctx.lineWidth = 1.6
            ctx.setLineDash([6, 5])
            ctx.beginPath()
            ctx.moveTo(vx, 0)
            ctx.lineTo(vx, height)
            ctx.stroke()
            ctx.restore()

            // Oblique asymptote y = x + 1
            const [ox1, oy1] = toScreen(wxMin, wxMin + 1)
            const [ox2, oy2] = toScreen(wxMax, wxMax + 1)
            ctx.save()
            ctx.strokeStyle = '#83c167'
            ctx.lineWidth = 1.6
            ctx.setLineDash([6, 5])
            ctx.beginPath()
            ctx.moveTo(ox1, oy1)
            ctx.lineTo(ox2, oy2)
            ctx.stroke()
            ctx.restore()

            // Function curve
            ctx.save()
            ctx.strokeStyle = '#58c4dd'
            ctx.lineWidth = 2.4
            ctx.beginPath()
            let on = false
            for (let i = 0; i <= 500; i++) {
              const x = wxMin + (i / 500) * (wxMax - wxMin)
              if (Math.abs(x - 1) < 0.05) {
                on = false
                continue
              }
              const y = (x * x + k) / (x - 1)
              if (!Number.isFinite(y) || Math.abs(y) > 40) {
                on = false
                continue
              }
              const [sx, sy] = toScreen(x, y)
              if (!on) {
                ctx.moveTo(sx, sy)
                on = true
              } else ctx.lineTo(sx, sy)
            }
            ctx.stroke()
            ctx.restore()

            // Local extrema
            if (hasExtrema) {
              const sq = Math.sqrt(r)
              for (const xe of [1 - sq, 1 + sq]) {
                const ye = (xe * xe + k) / (xe - 1)
                const [ex, ey] = toScreen(xe, ye)
                ctx.beginPath()
                ctx.arc(ex, ey, 5.5, 0, Math.PI * 2)
                ctx.fillStyle = '#f4d03f'
                ctx.fill()
                ctx.strokeStyle = '#000000'
                ctx.lineWidth = 2
                ctx.stroke()
              }
            }

            // Highlight removable hole at k = -1
            if (isHole) {
              const [hx, hy] = toScreen(1, 2)
              ctx.beginPath()
              ctx.arc(hx, hy, 12, 0, Math.PI * 2)
              ctx.fillStyle = '#f4d03f33'
              ctx.fill()
              ctx.beginPath()
              ctx.arc(hx, hy, 5.5, 0, Math.PI * 2)
              ctx.fillStyle = '#000000'
              ctx.fill()
              ctx.strokeStyle = '#f4d03f'
              ctx.lineWidth = 2.4
              ctx.stroke()
            }

            // Gliding x → +∞ probe comparing f(x) vs oblique line y = x + 1
            if (Number.isFinite(probeY)) {
              const [px, pyF] = toScreen(asymProbeX, probeY)
              const [, pyA] = toScreen(asymProbeX, asymProbeX + 1)
              ctx.strokeStyle = '#83c167'
              ctx.lineWidth = 1.6
              ctx.beginPath()
              ctx.moveTo(px, pyF)
              ctx.lineTo(px, pyA)
              ctx.stroke()
              ctx.fillStyle = '#58c4dd'
              ctx.beginPath()
              ctx.arc(px, pyF, 5, 0, Math.PI * 2)
              ctx.fill()
              ctx.fillStyle = '#83c167'
              ctx.beginPath()
              ctx.arc(px, pyA, 4, 0, Math.PI * 2)
              ctx.fill()
            }
          }}
        />
      </div>
    </div>
  )
}

const MvtControls: React.FC = () => {
  const { tab, mvtPreset, a, b, k, setTab, setMvtPreset, setA, setB, setK } = useMvtStore()

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 gap-1.5">
        <VisualPresetButton
          compact
          active={tab === 'mvt'}
          onClick={() => setTab('mvt')}
          latex={"f'(c)"}
          label="MVT"
          thumbnail={PresetIcons.implicitCurve('#83C167')}
          accentColor="#83C167"
        />
        <VisualPresetButton
          compact
          active={tab === 'asymptotes'}
          onClick={() => setTab('asymptotes')}
          label="Asymptotes"
          thumbnail={PresetIcons.asymptote('#FC6255')}
          accentColor="#FC6255"
        />
      </div>

      {tab === 'mvt' ? (
        <div className="space-y-2.5 pt-2 border-t" style={{ borderColor: '#1f1f1f' }}>
          {(Object.keys(MVT_FUNCS) as MvtPreset[]).map((key) => (
            <VisualPresetButton
              key={key}
              compact
              active={mvtPreset === key}
              onClick={() => setMvtPreset(key)}
              latex={MVT_FUNCS[key].latex}
              thumbnail={
                key === 'cubic'
                  ? PresetIcons.curvePoly3('#58C4DD')
                  : key === 'sin'
                    ? PresetIcons.curveSin('#58C4DD')
                    : PresetIcons.curveLog('#83C167')
              }
            />
          ))}
          <ScrubbableNumberInput label="Left endpoint a" value={a} onChange={setA} step={0.1} min={-1.8} max={2.5} precision={2} />
          <ScrubbableNumberInput label="Right endpoint b" value={b} onChange={setB} step={0.1} min={-1.2} max={3.0} precision={2} />
        </div>
      ) : (
        <div className="space-y-3 pt-2 border-t" style={{ borderColor: '#1f1f1f' }}>
          <ScrubbableNumberInput label="Numerator constant k" value={k} onChange={setK} step={0.2} min={-4} max={6} precision={1} />
          <div className="p-3 rounded-md border text-[11px] leading-relaxed text-[#a3a3a3]" style={{ borderColor: '#1f1f1f' }}>
            Polynomial long division reveals the oblique asymptote <span className="text-[#83c167] font-mono-num">y = x + 1</span>. When <span className="font-mono-num">k = −1</span>, the hole cancels and the curve collapses into a line!
          </div>
        </div>
      )}
    </div>
  )
}

export const MvtCurveSketchingModule: MathModuleContract = {
  id: 'mvt-curve-sketching',
  courseCode: 'MI1111E',
  title: "Rolle's, Lagrange MVT & Oblique Asymptotes",
  kind: 'visual',
  beginnerSummary:
    "Lagrange's Mean Value Theorem says your instantaneous speed must match your average speed at least once on any smooth trip. In curve sketching, polynomial division separates rational graphs into a straight oblique asymptote plus a vertical blow-up term.",
  formulaAnatomy: {
    title: 'Lagrange Mean Value Theorem',
    fullLatex:
      '\\textcolor{#83C167}{f\'(c)} = \\frac{\\textcolor{#58C4DD}{f(b)} - \\textcolor{#58C4DD}{f(a)}}{\\textcolor{#F4D03F}{b - a}}, \\quad c \\in (a, b)',
    terms: [
      { id: 'mvt-dfc', latex: "f'(c)", color: 'green', label: 'Instantaneous Slope', meaning: 'Tangent line at c is strictly parallel to the secant chord.' },
      { id: 'mvt-rise', latex: 'f(b)-f(a)', color: 'blue', label: 'Total Change', meaning: 'Net vertical rise across the closed interval [a, b].' },
      { id: 'mvt-run', latex: 'b-a', color: 'yellow', label: 'Interval Width', meaning: 'Total horizontal distance between endpoints.' },
    ],
  },
  workedDerivations: [
    {
      title: 'Oblique Asymptote Formula',
      latex: 'a = \\lim_{x\\to\\pm\\infty} \\frac{f(x)}{x}, \\qquad b = \\lim_{x\\to\\pm\\infty} \\bigl(f(x) - ax\\bigr)',
      explanation: 'For rational functions with deg(numerator) = deg(denominator) + 1, long division yields ax + b directly.',
    },
    {
      title: 'Apply to f(x) = (x² + k) / (x − 1)',
      latex: '\\frac{x^2+k}{x-1} = x + 1 + \\frac{k+1}{x-1} \\implies y = x + 1,\\; x = 1',
      explanation: 'Remainder (k+1)/(x−1) vanishes as |x| → ∞, leaving the oblique line y = x + 1.',
    },
  ],
  guidedSteps: [
    { id: 'mvt-1', prompt: 'Slide a and b apart on f(x) = x³ − 3x and verify the green tangent stays parallel to the yellow secant.', hint: 'If f(a) = f(b), Lagrange reduces to Rolle’s Theorem with slope 0.' },
    { id: 'mvt-2', prompt: 'Open the Asymptotes tab and drag k from +2 down to −2.', hint: 'Notice the two yellow local extrema collide and disappear past k = −1.' },
  ],
  glossary: [
    { term: "Rolle's Theorem", plainEnglish: 'Special case of MVT: if f(a) = f(b), there exists c ∈ (a, b) with f′(c) = 0.' },
    { term: 'Oblique (Slant) Asymptote', symbol: 'y = ax + b', plainEnglish: 'A non-horizontal straight line approached by f(x) as x → +∞ or −∞.' },
  ],
  theoryLatex: [
    'f \\in C([a,b]) \\cap D((a,b)) \\implies \\exists c\\in(a,b):\\; f\'(c) = \\frac{f(b)-f(a)}{b-a}',
    'y = ax + b:\\; a = \\lim_{x\\to\\infty}\\frac{f(x)}{x},\\; b = \\lim_{x\\to\\infty}(f(x)-ax)',
  ],
  hypotheses: [
    'MVT fails if f has a sharp corner (non-differentiable) or jump discontinuity inside (a, b).',
    'Always check both +∞ and −∞ separately when computing oblique asymptotes for radicals like √(x²+1).',
  ],
  CanvasComponent: MvtCanvas,
  ControlsComponent: MvtControls,
}
