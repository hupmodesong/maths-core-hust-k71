import React, { useEffect, useMemo } from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D, type PlotDragHandle } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { PresetIcons, VisualPresetButton } from '../../components/primitives/VisualPresetButton'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import { prefersReducedMotion } from '../../utils/tween'

type InfMode = 'table' | 'hust-inf-zero' | 'one-pow-inf' | 'trap'
type PairId = 'sin' | 'ln1p' | 'expm1' | 'cos' | 'arctan' | 'pow'

interface InfPair {
  id: PairId
  label: string
  latex: string
  f: (u: number) => number
  g: (u: number) => number
}

const INF_PAIRS: InfPair[] = [
  { id: 'sin', label: 'sin(u) ~ u', latex: '\\sin u \\sim u', f: Math.sin, g: (u) => u },
  { id: 'ln1p', label: 'ln(1+u) ~ u', latex: '\\ln(1+u) \\sim u', f: (u) => (u > -0.99 ? Math.log(1 + u) : NaN), g: (u) => u },
  { id: 'expm1', label: 'eᵘ − 1 ~ u', latex: 'e^u - 1 \\sim u', f: (u) => Math.exp(u) - 1, g: (u) => u },
  { id: 'cos', label: '1 − cos(u) ~ u²/2', latex: '1 - \\cos u \\sim \\frac{u^2}{2}', f: (u) => 1 - Math.cos(u), g: (u) => 0.5 * u * u },
  { id: 'arctan', label: 'arctan(u) ~ u', latex: '\\arctan u \\sim u', f: Math.atan, g: (u) => u },
  { id: 'pow', label: '√(1+u) − 1 ~ u/2', latex: '(1+u)^{1/2} - 1 \\sim \\frac{u}{2}', f: (u) => (u >= -1 ? Math.sqrt(1 + u) - 1 : NaN), g: (u) => 0.5 * u },
]

interface InfState {
  mode: InfMode
  pairId: PairId
  uVal: number
  probeX: number
  playing: boolean
  speed: number
  setMode: (mode: InfMode) => void
  setPairId: (pairId: PairId) => void
  setUVal: (uVal: number) => void
  cycleSpeed: () => void
  togglePlaying: () => void
}

export const useInfStore = create<InfState>((set) => ({
  mode: 'table',
  pairId: 'ln1p',
  uVal: 0.25,
  probeX: 2.0,
  playing: false,
  speed: 1,
  setMode: (mode) =>
    set({
      mode,
      playing: false,
      probeX: mode === 'trap' ? 1.6 : 1.5,
    }),
  setPairId: (pairId) => set({ pairId }),
  setUVal: (uVal) => set({ uVal: Math.max(0.01, Math.min(1.5, uVal)), playing: false }),
  cycleSpeed: () => set((s) => ({ speed: s.speed === 0.5 ? 1 : s.speed === 1 ? 2 : 0.5 })),
  togglePlaying: () =>
    set((s) => {
      if (!s.playing && prefersReducedMotion()) return { playing: false }
      return { playing: !s.playing }
    }),
}))

const InfCanvas: React.FC = () => {
  const { mode, pairId, uVal, probeX, playing, speed, setUVal, cycleSpeed, togglePlaying } = useInfStore()
  const pair = INF_PAIRS.find((p) => p.id === pairId) ?? INF_PAIRS[0]

  useEffect(() => {
    if (!playing || prefersReducedMotion()) return
    let rafId = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const st = useInfStore.getState()
      if (st.mode === 'table') {
        let next = st.uVal - dt * 0.52 * st.speed
        if (next < 0.015) next = 1.35
        useInfStore.setState({ uVal: Number(next.toFixed(3)) })
      } else if (st.mode === 'trap') {
        let next = st.probeX - dt * 0.65 * st.speed
        if (next < 0.02) next = 1.8
        useInfStore.setState({ probeX: Number(next.toFixed(3)) })
      } else {
        let next = st.probeX + dt * 3.4 * st.speed
        if (next > 16) next = 0.8
        useInfStore.setState({ probeX: Number(next.toFixed(2)) })
      }
      rafId = window.requestAnimationFrame(tick)
    }
    rafId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(rafId)
  }, [playing])

  const uHandles = useMemo<PlotDragHandle[]>(
    () => [
      {
        id: 'inf-u',
        x: uVal,
        y: Number.isFinite(pair.f(uVal)) ? pair.f(uVal) : 0,
        color: 'sky',
        label: `u=${uVal.toFixed(2)}`,
        axisLock: 'x',
        onDrag: (wx) => setUVal(Number(Math.max(0.01, Math.min(1.5, wx)).toFixed(3))),
      },
    ],
    [uVal, pair, setUVal],
  )

  if (mode === 'table') {
    const fv = pair.f(uVal)
    const gv = pair.g(uVal)
    const ratio = Math.abs(gv) > 1e-12 ? fv / gv : 1
    return (
      <div className="flex-1 flex flex-col min-h-0">
        <div className="px-3 py-1.5 border-b text-center" style={{ borderColor: '#1f1f1f' }}>
          <KaTeXBlock
            math={`\\text{As } u \\to 0:\\quad ${pair.latex} \\qquad \\left(\\frac{f(u)}{g(u)} \\to 1\\right)`}
            displayMode
            throttleMs={0}
          />
        </div>
        <div className="flex-1 min-h-[260px]">
          <PlotCanvas2D
            cameraKey="inf-table"
            initialScale={120}
            initialOffset={[0.3, 0.25]}
            dragHandles={uHandles}
            animation={{ playing, onToggle: togglePlaying, speed, onCycleSpeed: cycleSpeed, label: 'Decay u → 0' }}
            legendItems={[
              { label: 'Actual f(u)', style: 'sky' },
              { label: 'Equivalent g(u)', style: 'amber' },
            ]}
            hudItems={[
              { label: 'u', value: uVal.toFixed(3), accent: 'sky' },
              { label: 'f(u)', value: fv.toFixed(5), accent: 'sky' },
              { label: 'g(u)', value: gv.toFixed(5), accent: 'amber' },
              { label: 'Ratio f/g', value: ratio.toFixed(5), accent: 'emerald' },
            ]}
            draw={({ ctx, width, toScreen, toWorld }) => {
              const [wxMin] = toWorld(0, 0)
              const [wxMax] = toWorld(width, 0)
              const plot = (fn: (x: number) => number, color: string, dashed: boolean) => {
                ctx.save()
                ctx.strokeStyle = color
                ctx.lineWidth = dashed ? 2 : 2.5
                if (dashed) ctx.setLineDash([7, 5])
                ctx.beginPath()
                let on = false
                for (let i = 0; i <= 400; i++) {
                  const x = wxMin + (i / 400) * (wxMax - wxMin)
                  const y = fn(x)
                  if (!Number.isFinite(y) || Math.abs(y) > 20) {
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
              }
              plot(pair.f, '#58c4dd', false)
              plot(pair.g, '#f4d03f', true)

              const [px, pyF] = toScreen(uVal, fv)
              const [, pyG] = toScreen(uVal, gv)
              ctx.strokeStyle = '#83c167'
              ctx.lineWidth = 1.5
              ctx.beginPath()
              ctx.moveTo(px, pyF)
              ctx.lineTo(px, pyG)
              ctx.stroke()

              ctx.fillStyle = '#58c4dd'
              ctx.beginPath()
              ctx.arc(px, pyF, 4.5, 0, Math.PI * 2)
              ctx.fill()
              ctx.fillStyle = '#f4d03f'
              ctx.beginPath()
              ctx.arc(px, pyG, 4.5, 0, Math.PI * 2)
              ctx.fill()
            }}
          />
        </div>
      </div>
    )
  }

  if (mode === 'hust-inf-zero') {
    const pyNow = probeX >= 0.3 ? probeX * probeX * Math.log(1 + 5 / (probeX * probeX)) : NaN
    return (
      <div className="flex-1 flex flex-col min-h-0">
        <div className="px-3 py-1.5 border-b text-center" style={{ borderColor: '#1f1f1f' }}>
          <KaTeXBlock
            math={'\\lim_{x\\to+\\infty} x^2[\\ln(x^2+5) - 2\\ln x] = \\lim_{x\\to+\\infty} x^2 \\ln\\!\\left(1+\\frac{5}{x^2}\\right) \\sim x^2 \\cdot \\frac{5}{x^2} = 5'}
            displayMode
            throttleMs={0}
          />
        </div>
        <div className="flex-1 min-h-[260px]">
          <PlotCanvas2D
            cameraKey="inf-hust"
            initialScale={42}
            initialOffset={[5, 3]}
            animation={{ playing, onToggle: togglePlaying, speed, onCycleSpeed: cycleSpeed, label: 'Glide x → +∞' }}
            legendItems={[
              { label: 'x²[ln(x²+5) − 2 ln x]', style: 'sky' },
              { label: 'Horizontal limit y = 5', style: 'emerald' },
            ]}
            hudItems={[
              { label: `x = ${probeX.toFixed(1)}`, value: Number.isFinite(pyNow) ? pyNow.toFixed(4) : '—', accent: 'sky' },
              { label: 'Exact Limit', value: '5.000', accent: 'emerald' },
            ]}
            draw={({ ctx, width, toScreen, toWorld }) => {
              const [wxMin] = toWorld(0, 0)
              const [wxMax] = toWorld(width, 0)

              // Asymptote y = 5
              const [ax1, ay] = toScreen(wxMin, 5)
              const [ax2] = toScreen(wxMax, 5)
              ctx.save()
              ctx.strokeStyle = '#83c167'
              ctx.lineWidth = 1.6
              ctx.setLineDash([6, 5])
              ctx.beginPath()
              ctx.moveTo(ax1, ay)
              ctx.lineTo(ax2, ay)
              ctx.stroke()
              ctx.restore()

              ctx.save()
              ctx.strokeStyle = '#58c4dd'
              ctx.lineWidth = 2.4
              ctx.beginPath()
              let on = false
              for (let i = 0; i <= 400; i++) {
                const x = wxMin + (i / 400) * (wxMax - wxMin)
                if (x < 0.3) {
                  on = false
                  continue
                }
                const y = x * x * Math.log(1 + 5 / (x * x))
                const [sx, sy] = toScreen(x, y)
                if (!on) {
                  ctx.moveTo(sx, sy)
                  on = true
                } else ctx.lineTo(sx, sy)
              }
              ctx.stroke()
              ctx.restore()

              if (Number.isFinite(pyNow)) {
                const [px, py] = toScreen(probeX, pyNow)
                const [, pa] = toScreen(probeX, 5)
                ctx.save()
                ctx.strokeStyle = '#83c167'
                ctx.lineWidth = 1.4
                ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, pa); ctx.stroke()
                ctx.fillStyle = '#58c4dd'
                ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill()
                ctx.restore()
              }
            }}
          />
        </div>
      </div>
    )
  }

  if (mode === 'one-pow-inf') {
    const e3 = Math.exp(3)
    const pyNow = probeX >= 0.3 ? Math.pow(1 + 3 / probeX, probeX) : NaN
    return (
      <div className="flex-1 flex flex-col min-h-0">
        <div className="px-3 py-1.5 border-b text-center" style={{ borderColor: '#1f1f1f' }}>
          <KaTeXBlock
            math={'\\lim_{x\\to+\\infty}\\left(1+\\frac{3}{x}\\right)^x = \\exp\\!\\left(\\lim_{x\\to+\\infty} x\\ln\\!\\left(1+\\frac{3}{x}\\right)\\right) = e^3 \\approx 20.086'}
            displayMode
            throttleMs={0}
          />
        </div>
        <div className="flex-1 min-h-[260px]">
          <PlotCanvas2D
            cameraKey="inf-1pow"
            initialScale={18}
            initialOffset={[10, 12]}
            animation={{ playing, onToggle: togglePlaying, speed, onCycleSpeed: cycleSpeed, label: 'Glide x → +∞' }}
            legendItems={[
              { label: '(1 + 3/x)^x', style: 'sky' },
              { label: 'Asymptote y = e³', style: 'emerald' },
            ]}
            hudItems={[
              { label: `x = ${probeX.toFixed(1)}`, value: Number.isFinite(pyNow) ? pyNow.toFixed(3) : '—', accent: 'sky' },
              { label: 'Exact Limit', value: e3.toFixed(3), accent: 'emerald' },
            ]}
            draw={({ ctx, width, toScreen, toWorld }) => {
              const [wxMin] = toWorld(0, 0)
              const [wxMax] = toWorld(width, 0)

              const [ax1, ay] = toScreen(wxMin, e3)
              const [ax2] = toScreen(wxMax, e3)
              ctx.save()
              ctx.strokeStyle = '#83c167'
              ctx.lineWidth = 1.6
              ctx.setLineDash([6, 5])
              ctx.beginPath()
              ctx.moveTo(ax1, ay)
              ctx.lineTo(ax2, ay)
              ctx.stroke()
              ctx.restore()

              ctx.save()
              ctx.strokeStyle = '#58c4dd'
              ctx.lineWidth = 2.4
              ctx.beginPath()
              let on = false
              for (let i = 0; i <= 400; i++) {
                const x = wxMin + (i / 400) * (wxMax - wxMin)
                if (x < 0.3) {
                  on = false
                  continue
                }
                const y = Math.pow(1 + 3 / x, x)
                const [sx, sy] = toScreen(x, y)
                if (!on) {
                  ctx.moveTo(sx, sy)
                  on = true
                } else ctx.lineTo(sx, sy)
              }
              ctx.stroke()
              ctx.restore()

              if (Number.isFinite(pyNow)) {
                const [px, py] = toScreen(probeX, pyNow)
                const [, pa] = toScreen(probeX, e3)
                ctx.save()
                ctx.strokeStyle = '#83c167'
                ctx.lineWidth = 1.4
                ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, pa); ctx.stroke()
                ctx.fillStyle = '#58c4dd'
                ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill()
                ctx.restore()
              }
            }}
          />
        </div>
      </div>
    )
  }

  // trap mode: (sin x - x) / x^3 → -1/6
  const trapX = Math.max(0.02, probeX)
  const trapY = (Math.sin(trapX) - trapX) / (trapX * trapX * trapX)
  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="px-3 py-1.5 border-b text-center" style={{ borderColor: '#1f1f1f' }}>
        <KaTeXBlock
          math={'\\text{Trap: } \\frac{\\sin x - x}{x^3} \\not\\equiv \\frac{x - x}{x^3} = 0 \\qquad \\text{Actual limit} = -\\frac{1}{6}'}
          displayMode
          throttleMs={0}
        />
      </div>
      <div className="flex-1 min-h-[260px]">
        <PlotCanvas2D
          cameraKey="inf-trap"
          initialScale={130}
          initialOffset={[0, -0.1]}
          animation={{ playing, onToggle: togglePlaying, speed, onCycleSpeed: cycleSpeed, label: 'Glide x → 0' }}
          legendItems={[
            { label: 'Actual (sin x − x)/x³', style: 'rose' },
            { label: 'Illegal naive substitution (0)', style: 'amber' },
          ]}
          hudItems={[
            { label: `x = ${trapX.toFixed(2)}`, value: trapY.toFixed(4), accent: 'rose' },
            { label: 'Wrong Naive', value: '0.000', accent: 'amber' },
            { label: 'True Limit', value: '−0.1667 (−1/6)', accent: 'emerald' },
          ]}
          draw={({ ctx, width, toScreen, toWorld }) => {
            const [wxMin] = toWorld(0, 0)
            const [wxMax] = toWorld(width, 0)

            // Wrong line y = 0
            const [zx1, zy] = toScreen(wxMin, 0)
            const [zx2] = toScreen(wxMax, 0)
            ctx.save()
            ctx.strokeStyle = '#f4d03f'
            ctx.lineWidth = 1.6
            ctx.setLineDash([6, 5])
            ctx.beginPath()
            ctx.moveTo(zx1, zy)
            ctx.lineTo(zx2, zy)
            ctx.stroke()
            ctx.restore()

            ctx.save()
            ctx.strokeStyle = '#fc6255'
            ctx.lineWidth = 2.5
            ctx.beginPath()
            let on = false
            for (let i = 0; i <= 400; i++) {
              const x = wxMin + (i / 400) * (wxMax - wxMin)
              if (Math.abs(x) < 0.02) {
                on = false
                continue
              }
              const y = (Math.sin(x) - x) / (x * x * x)
              const [sx, sy] = toScreen(x, y)
              if (!on) {
                ctx.moveTo(sx, sy)
                on = true
              } else ctx.lineTo(sx, sy)
            }
            ctx.stroke()
            ctx.restore()

            const [tx, ty] = toScreen(0, -1 / 6)
            ctx.beginPath()
            ctx.arc(tx, ty, 5.5, 0, Math.PI * 2)
            ctx.fillStyle = '#000000'
            ctx.fill()
            ctx.strokeStyle = '#83c167'
            ctx.lineWidth = 2.2
            ctx.stroke()

            // Divergence probe showing error vs naive 0
            const [px, py] = toScreen(trapX, trapY)
            const [, p0] = toScreen(trapX, 0)
            ctx.save()
            ctx.strokeStyle = '#fc6255'
            ctx.lineWidth = 2.0
            ctx.beginPath(); ctx.moveTo(px, p0); ctx.lineTo(px, py); ctx.stroke()
            ctx.fillStyle = '#f4d03f'
            ctx.beginPath(); ctx.arc(px, p0, 4, 0, Math.PI * 2); ctx.fill()
            ctx.fillStyle = '#fc6255'
            ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill()
            ctx.restore()
          }}
        />
      </div>
    </div>
  )
}

const InfControls: React.FC = () => {
  const { mode, pairId, uVal, setMode, setPairId, setUVal } = useInfStore()
  const modes: { id: InfMode; latex: string; label: string }[] = [
    { id: 'table', latex: 'f(u)\\sim g(u)', label: 'u → 0' },
    { id: 'hust-inf-zero', latex: '\\infty\\cdot 0', label: '→ 0/0' },
    { id: 'one-pow-inf', latex: '1^\\infty', label: '→ exp(g ln f)' },
    { id: 'trap', latex: '\\sin x - x', label: 'Cancel trap' },
  ]

  return (
    <div className="space-y-2.5">
      <div className="space-y-1.5">
        <div className="text-[11.5px] text-[#737373]">Mode</div>
        {modes.map((m) => (
          <VisualPresetButton
            key={m.id}
            compact
            active={mode === m.id}
            onClick={() => setMode(m.id)}
            latex={m.latex}
            label={m.label}
            thumbnail={PresetIcons.curveLine(m.id === 'trap' ? '#FC6255' : '#58C4DD')}
          />
        ))}
      </div>

      {mode === 'table' && (
        <div className="space-y-3 pt-2 border-t" style={{ borderColor: '#1f1f1f' }}>
          <div className="text-[11.5px] text-[#737373]">Pair</div>
          <div className="grid grid-cols-2 gap-1.5">
            {INF_PAIRS.map((p) => (
              <VisualPresetButton
                key={p.id}
                compact
                active={pairId === p.id}
                onClick={() => setPairId(p.id)}
                latex={p.latex}
              />
            ))}
          </div>
          <ScrubbableNumberInput
            label="Test value u → 0"
            value={uVal}
            onChange={setUVal}
            step={0.02}
            min={0.01}
            max={1.5}
            precision={3}
          />
        </div>
      )}
    </div>
  )
}

export const InfinitesimalsLimitsModule: MathModuleContract = {
  id: 'infinitesimals-indeterminate',
  courseCode: 'MI1111E',
  title: 'Equivalent Infinitesimals & Indeterminate Tricks',
  kind: 'visual',
  beginnerSummary:
    "As u → 0, curves like sin(u), ln(1+u), and eᵘ−1 hug simple polynomials like u and u²/2 so tightly that their ratio approaches 1. Replacing factors safely collapses brutal exam limits in one line—as long as you never substitute inside a cancelling difference!",
  formulaAnatomy: {
    title: 'Equivalence Relation as u → 0',
    fullLatex:
      '\\textcolor{#58C4DD}{f(u)} \\sim \\textcolor{#F4D03F}{g(u)} \\iff \\lim_{u\\to 0}\\frac{\\textcolor{#58C4DD}{f(u)}}{\\textcolor{#F4D03F}{g(u)}} = \\textcolor{#83C167}{1}',
    terms: [
      { id: 'inf-f', latex: 'f(u)', color: 'blue', label: 'Exact Function', meaning: 'The complicated transcendental expression near 0.' },
      { id: 'inf-g', latex: 'g(u)', color: 'yellow', label: 'Leading Polynomial', meaning: 'First nonzero Taylor term controlling the local rate.' },
      { id: 'inf-1', latex: '1', color: 'green', label: 'Asymptotic Ratio', meaning: 'Valid to swap in products and quotients only.' },
    ],
  },
  workedDerivations: [
    {
      title: 'Example: lim_{x→+∞} x²[ln(x²+5) − 2 ln x]',
      latex: 'x^2[\\ln(x^2+5) - \\ln(x^2)] = x^2 \\ln\\!\\left(1 + \\frac{5}{x^2}\\right)',
      explanation: 'Merge the logarithms first to convert ∞ − ∞ into ∞ · 0.',
    },
    {
      title: 'Method A: Equivalent Infinitesimal (1-line shortcut)',
      latex: 'u = \\frac{5}{x^2} \\to 0 \\implies \\ln(1+u) \\sim u \\implies x^2 \\cdot \\frac{5}{x^2} = 5',
      explanation: 'Because ln(1 + u) is a multiplicative factor (not subtracted), swapping it for u is 100% rigorous.',
    },
    {
      title: "Method B: L'Hôpital's Rule (as written on the exam sheet)",
      latex: '\\lim_{x\\to+\\infty}\\frac{\\ln(1+5/x^2)}{1/x^2} = \\lim_{x\\to+\\infty}\\frac{\\frac{-10/x^3}{1+5/x^2}}{-2/x^3} = \\lim_{x\\to+\\infty}\\frac{5}{1+5/x^2} = 5',
      explanation: 'Differentiating numerator and denominator cancels −2/x³ immediately.',
    },
    {
      title: 'The Subtraction Trap: (sin x − x) / x³',
      latex: '\\sin x = x - \\frac{x^3}{6} + o(x^3) \\implies \\frac{\\sin x - x}{x^3} \\to -\\frac{1}{6}',
      explanation: 'Replacing sin x with x cancels the leading term and erases the true −x³/6 term!',
    },
  ],
  guidedSteps: [
    { id: 'inf-1', prompt: 'Scrub u down toward 0.01 for ln(1+u) ~ u and watch the ratio f/g lock onto 1.00000.', hint: 'Both curves become indistinguishable near the origin.' },
    { id: 'inf-2', prompt: 'Switch to "Cancellation Trap" to compare the red curve against the wrong yellow line y = 0.', hint: 'Whenever leading terms subtract to zero, use Taylor expansion instead.' },
  ],
  glossary: [
    { term: 'Equivalent Infinitesimal', symbol: 'f \\sim g', plainEnglish: 'Two functions vanishing together whose ratio converges to 1.' },
    { term: 'Little-o Remainder', symbol: 'o(u^k)', plainEnglish: 'Higher-order error terms that vanish faster than u^k as u → 0.' },
  ],
  theoryLatex: [
    'u\\to 0:\\; \\sin u \\sim \\tan u \\sim \\arcsin u \\sim \\arctan u \\sim \\ln(1+u) \\sim e^u - 1 \\sim u',
    '1 - \\cos u \\sim \\frac{u^2}{2}, \\qquad (1+u)^\\alpha - 1 \\sim \\alpha u',
  ],
  hypotheses: [
    'Only substitute equivalent infinitesimals in products and quotients—never inside differences where leading terms cancel.',
    'If substituting inside a sum or difference yields 0, expand both terms with Maclaurin polynomials to the first surviving power.',
  ],
  CanvasComponent: InfCanvas,
  ControlsComponent: InfControls,
}
