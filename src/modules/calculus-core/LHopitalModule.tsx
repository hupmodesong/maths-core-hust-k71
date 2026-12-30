import React, { useEffect, useMemo } from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D, type PlotDragHandle } from '../../components/primitives/PlotCanvas2D'
import { PresetIcons, VisualPresetButton } from '../../components/primitives/VisualPresetButton'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import { numericDerivative } from '../../math/calculusTechniques'
import { prefersReducedMotion } from '../../utils/tween'

interface LhPreset {
  id: string
  label: string
  form: string
  a: number
  f: (x: number) => number
  g: (x: number) => number
  latex: string
  limitText: string
}

const LH_PRESETS: LhPreset[] = [
  {
    id: 'sinc',
    label: 'sin(x) / x as x → 0',
    form: '0/0',
    a: 0,
    f: (x) => Math.sin(x),
    g: (x) => x,
    latex: '\\lim_{x\\to 0} \\frac{\\sin x}{x} = \\lim_{x\\to 0} \\frac{\\cos x}{1} = 1',
    limitText: '1.000',
  },
  {
    id: 'one-minus-cos',
    label: '(1 − cos x) / x² as x → 0',
    form: '0/0 (twice)',
    a: 0,
    f: (x) => 1 - Math.cos(x),
    g: (x) => x * x,
    latex: '\\lim_{x\\to 0} \\frac{1 - \\cos x}{x^2} = \\lim_{x\\to 0} \\frac{\\sin x}{2x} = \\lim_{x\\to 0} \\frac{\\cos x}{2} = \\frac{1}{2}',
    limitText: '0.500',
  },
  {
    id: 'exp-linear',
    label: '(eˣ − 1 − x) / x² as x → 0',
    form: '0/0 (twice)',
    a: 0,
    f: (x) => Math.exp(x) - 1 - x,
    g: (x) => x * x,
    latex: '\\lim_{x\\to 0} \\frac{e^x - 1 - x}{x^2} = \\lim_{x\\to 0} \\frac{e^x - 1}{2x} = \\lim_{x\\to 0} \\frac{e^x}{2} = \\frac{1}{2}',
    limitText: '0.500',
  },
  {
    id: 'ln-ratio',
    label: 'ln(x) / (x − 1) as x → 1',
    form: '0/0',
    a: 1,
    f: (x) => (x > 0.01 ? Math.log(x) : NaN),
    g: (x) => x - 1,
    latex: '\\lim_{x\\to 1} \\frac{\\ln x}{x-1} = \\lim_{x\\to 1} \\frac{1/x}{1} = 1',
    limitText: '1.000',
  },
  {
    id: 'hust-inf-zero',
    label: 'x²[ln(x²+5) − 2 ln x] as x → +∞',
    form: '∞ · 0 → 0/0',
    a: Infinity,
    f: (x) => (x > 0.1 ? Math.log(1 + 5 / (x * x)) : NaN),
    g: (x) => (x > 0.1 ? 1 / (x * x) : NaN),
    latex: '\\lim_{x\\to+\\infty} x^2[\\ln(x^2+5)-2\\ln x] = \\lim_{x\\to+\\infty}\\frac{\\ln(1+5/x^2)}{1/x^2} = 5',
    limitText: '5.000',
  },
  {
    id: 'one-pow-inf',
    label: '(1 + 3/x)^x as x → +∞',
    form: '1^∞ → exp(0/0)',
    a: Infinity,
    f: (x) => (x > 0.2 ? Math.log(1 + 3 / x) : NaN),
    g: (x) => (x > 0.2 ? 1 / x : NaN),
    latex: '\\lim_{x\\to+\\infty}\\left(1+\\frac{3}{x}\\right)^x = \\exp\\!\\left(\\lim_{x\\to+\\infty}\\frac{\\ln(1+3/x)}{1/x}\\right) = e^3 \\approx 20.086',
    limitText: '3.000',
  },
]

interface LhState {
  id: string
  probeX: number
  playing: boolean
  speed: number
  setId: (id: string) => void
  setProbeX: (x: number) => void
  cycleSpeed: () => void
  togglePlaying: () => void
}

export const useLhStore = create<LhState>((set) => ({
  id: 'sinc',
  probeX: 1.4,
  playing: false,
  speed: 1,
  setId: (id) => {
    const preset = LH_PRESETS.find((x) => x.id === id) ?? LH_PRESETS[0]
    const isInf = !Number.isFinite(preset.a)
    set({ id, probeX: isInf ? 1.5 : preset.a + 1.4, playing: false })
  },
  setProbeX: (probeX) => set({ probeX, playing: false }),
  cycleSpeed: () => set((s) => ({ speed: s.speed === 0.5 ? 1 : s.speed === 1 ? 2 : 0.5 })),
  togglePlaying: () =>
    set((s) => {
      if (!s.playing && prefersReducedMotion()) return { playing: false }
      return { playing: !s.playing }
    }),
}))

const LHopitalCanvas: React.FC = () => {
  const { id, probeX, playing, speed, setProbeX, cycleSpeed, togglePlaying } = useLhStore()
  const p = LH_PRESETS.find((x) => x.id === id) ?? LH_PRESETS[0]
  const isInf = !Number.isFinite(p.a)
  const twiceApplied = p.id === 'one-minus-cos' || p.id === 'exp-linear'
  const lim = Number(p.limitText)

  useEffect(() => {
    if (!playing || prefersReducedMotion()) return
    let rafId = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const st = useLhStore.getState()
      const pr = LH_PRESETS.find((x) => x.id === st.id) ?? LH_PRESETS[0]
      if (!Number.isFinite(pr.a)) {
        let next = st.probeX + dt * 3.0 * st.speed
        if (next > 14) next = 0.8
        useLhStore.setState({ probeX: Number(next.toFixed(2)) })
      } else {
        let next = st.probeX - dt * 0.72 * st.speed
        if (next < pr.a + 0.03) next = pr.a + 1.8
        useLhStore.setState({ probeX: Number(next.toFixed(3)) })
      }
      rafId = window.requestAnimationFrame(tick)
    }
    rafId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(rafId)
  }, [playing])

  const ratio0 = p.f(probeX) / p.g(probeX)
  const dfAt = (x: number) => numericDerivative(p.f, x)
  const dgAt = (x: number) => numericDerivative(p.g, x)
  const ratio1 = dfAt(probeX) / dgAt(probeX)
  const ratio2 = twiceApplied ? numericDerivative(dfAt, probeX) / numericDerivative(dgAt, probeX) : NaN

  const dragHandles = useMemo<PlotDragHandle[]>(
    () => [
      {
        id: 'lh-probe',
        x: probeX,
        y: Number.isFinite(ratio0) ? Math.max(-4, Math.min(8, ratio0)) : lim,
        color: 'sky',
        label: `x=${probeX.toFixed(2)}`,
        axisLock: 'x',
        onDrag: (wx) => {
          const clamped = isInf
            ? Math.max(0.5, Math.min(18, wx))
            : Math.max(p.a + 0.03, Math.min(p.a + 3.0, wx))
          setProbeX(Number(clamped.toFixed(2)))
        },
      },
    ],
    [probeX, ratio0, lim, isInf, p.a, setProbeX],
  )

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="px-3 py-1.5 border-b text-center overflow-x-auto" style={{ borderColor: '#1f1f1f' }}>
        <KaTeXBlock math={p.latex} displayMode throttleMs={0} />
      </div>
      <div className="flex-1 min-h-[260px]">
        <PlotCanvas2D
          cameraKey={`lh-${p.id}`}
          initialScale={isInf ? 42 : 75}
          initialOffset={isInf ? [5, lim * 0.6] : [p.a, 0.5]}
          dragHandles={dragHandles}
          animation={{
            playing,
            onToggle: togglePlaying,
            speed,
            onCycleSpeed: cycleSpeed,
            label: isInf ? 'Glide x → +∞' : 'Glide x → a',
          }}
          legendItems={[
            { label: 'f(x)/g(x)', style: 'sky' },
            { label: "f'(x)/g'(x)", style: 'amber' },
            ...(twiceApplied ? [{ label: "f''(x)/g''(x)", style: 'emerald' as const }] : []),
            ...(isInf ? [{ label: `Asymptote y = ${lim.toFixed(1)}`, style: 'emerald' as const }] : []),
          ]}
          hudItems={[
            { label: 'f/g', value: Number.isFinite(ratio0) ? ratio0.toFixed(3) : '—', accent: 'sky' },
            { label: "f'/g'", value: Number.isFinite(ratio1) ? ratio1.toFixed(3) : '—', accent: 'amber' },
            ...(twiceApplied
              ? [{ label: "f''/g''", value: Number.isFinite(ratio2) ? ratio2.toFixed(3) : '—', accent: 'emerald' as const }]
              : [{ label: p.id === 'one-pow-inf' ? 'Exp lim' : 'Limit L', value: p.limitText, accent: 'emerald' as const }]),
          ]}
          draw={({ ctx, width, toScreen, toWorld }) => {
            const [wxMin] = toWorld(0, 0)
            const [wxMax] = toWorld(width, 0)

            const plot = (fn: (x: number) => number, color: string, w: number) => {
              ctx.save()
              ctx.strokeStyle = color
              ctx.lineWidth = w
              ctx.beginPath()
              let on = false
              for (let i = 0; i <= 400; i++) {
                const x = wxMin + (i / 400) * (wxMax - wxMin)
                if (isInf && x < 0.25) {
                  on = false
                  continue
                }
                if (!isInf && Math.abs(x - p.a) < 0.015) {
                  on = false
                  continue
                }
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

            plot((x) => p.f(x) / p.g(x), '#58c4dd', 2.4)
            plot((x) => numericDerivative(p.f, x) / numericDerivative(p.g, x), '#f4d03f', 1.8)
            if (twiceApplied) {
              ctx.save()
              ctx.setLineDash([5, 4])
              plot((x) => numericDerivative(dfAt, x) / numericDerivative(dgAt, x), '#83c167', 1.7)
              ctx.restore()
            }

            // Live probe comparison dots at x = probeX
            const [px] = toScreen(probeX, 0)
            if (Number.isFinite(ratio0) && Number.isFinite(ratio1)) {
              const [, y0] = toScreen(probeX, ratio0)
              const [, y1] = toScreen(probeX, ratio1)
              ctx.save()
              ctx.setLineDash([3, 3])
              ctx.strokeStyle = '#666666'
              ctx.lineWidth = 1.2
              ctx.beginPath()
              ctx.moveTo(px, y0)
              ctx.lineTo(px, y1)
              ctx.stroke()
              ctx.setLineDash([])
              ctx.fillStyle = '#58c4dd'
              ctx.beginPath(); ctx.arc(px, y0, 4.5, 0, Math.PI * 2); ctx.fill()
              ctx.fillStyle = '#f4d03f'
              ctx.beginPath(); ctx.arc(px, y1, 4.5, 0, Math.PI * 2); ctx.fill()
              if (twiceApplied && Number.isFinite(ratio2)) {
                const [, y2] = toScreen(probeX, ratio2)
                ctx.fillStyle = '#83c167'
                ctx.beginPath(); ctx.arc(px, y2, 4.5, 0, Math.PI * 2); ctx.fill()
              }
              ctx.restore()
            }

            if (isInf) {
              const [ax1, ay] = toScreen(wxMin, lim)
              const [ax2] = toScreen(wxMax, lim)
              ctx.save()
              ctx.strokeStyle = '#83c167'
              ctx.lineWidth = 1.6
              ctx.setLineDash([6, 5])
              ctx.beginPath()
              ctx.moveTo(ax1, ay)
              ctx.lineTo(ax2, ay)
              ctx.stroke()
              ctx.restore()
            } else {
              // Mark target limit point
              const [lx, ly] = toScreen(p.a, lim)
              ctx.beginPath()
              ctx.arc(lx, ly, 5.5, 0, Math.PI * 2)
              ctx.fillStyle = '#000000'
              ctx.fill()
              ctx.strokeStyle = '#83c167'
              ctx.lineWidth = 2.2
              ctx.stroke()
            }
          }}
        />
      </div>
    </div>
  )
}

const LHopitalControls: React.FC = () => {
  const { id, setId } = useLhStore()
  return (
    <div className="space-y-2">
      <div className="text-[11.5px] text-[#737373]">
        Indeterminate limit
      </div>
      {LH_PRESETS.map((p) => (
        <VisualPresetButton
          key={p.id}
          compact
          active={id === p.id}
          onClick={() => setId(p.id)}
          latex={p.latex.split('=')[0].trim()}
          label={p.form}
          thumbnail={PresetIcons.curveSin('#58C4DD')}
        />
      ))}
    </div>
  )
}

export const LHopitalModule: MathModuleContract = {
  id: 'lhopital-rule',
  courseCode: 'MI1111E',
  title: "L'Hôpital's Rule & Indeterminate Forms",
  kind: 'visual',
  beginnerSummary:
    "When both f(x) and g(x) vanish (0/0) or explode (∞/∞), their ratio near a is governed by their relative rates of change f'(x)/g'(x). Zoom in near the hole to watch both curves meet at the exact limit.",
  formulaAnatomy: {
    title: "L'Hôpital's Rule",
    fullLatex:
      '\\lim_{x\\to a}\\frac{\\textcolor{#58C4DD}{f(x)}}{\\textcolor{#F4D03F}{g(x)}} = \\lim_{x\\to a}\\frac{\\textcolor{#58C4DD}{f\'(x)}}{\\textcolor{#F4D03F}{g\'(x)}}',
    terms: [
      { id: 'lh-f', latex: 'f(x), f\'(x)', color: 'blue', label: 'Numerator Race', meaning: 'Slope of f measures how fast the numerator leaves zero.' },
      { id: 'lh-g', latex: 'g(x), g\'(x)', color: 'yellow', label: 'Denominator Race', meaning: 'Slope of g measures how fast the denominator leaves zero.' },
    ],
  },
  workedDerivations: [
    {
      title: 'Rewrite ∞ · 0 as 0/0',
      latex: '\\lim_{x\\to+\\infty} x^2[\\ln(x^2+5)-2\\ln x] = \\lim_{x\\to+\\infty} x^2\\ln\\!\\left(1+\\frac{5}{x^2}\\right) = \\lim_{x\\to+\\infty}\\frac{\\ln(1+5/x^2)}{1/x^2}',
      explanation: 'Combine logarithms using 2 ln x = ln(x²), then move x² to the denominator as 1/x².',
    },
    {
      title: "Apply L'Hôpital's Rule",
      latex: '\\lim_{x\\to+\\infty}\\frac{\\frac{-10/x^3}{1+5/x^2}}{-2/x^3} = \\lim_{x\\to+\\infty}\\frac{5}{1+5/x^2} = 5',
      explanation: 'The factor −2/x³ cancels cleanly from numerator and denominator.',
    },
  ],
  guidedSteps: [
    { id: 'lh-1', prompt: 'Zoom in on x = 0 for sin(x)/x and compare the blue original ratio with the yellow derivative ratio.', hint: 'Both smoothly converge to the green circle at y = 1.' },
    { id: 'lh-2', prompt: 'Select (1 − cos x)/x² and explain why one differentiation is not enough.', hint: 'After one step you get sin(x)/(2x), which is still 0/0!' },
  ],
  glossary: [
    { term: 'Indeterminate Form', symbol: '0/0,\\; \\infty/\\infty', plainEnglish: 'Limit cannot be read from individual limits alone; other forms (0·∞, 1^∞, ∞−∞) must be rewritten first.' },
    { term: 'Cauchy Mean Value Theorem', plainEnglish: 'The rigorous proof engine behind L’Hôpital’s rule.' },
  ],
  theoryLatex: [
    '\\lim_{x\\to a}\\frac{f(x)}{g(x)} = \\lim_{x\\to a}\\frac{f\'(x)}{g\'(x)} \\quad (0/0 \\text{ or } \\infty/\\infty)',
    '1^\\infty:\\; \\lim f(x)^{g(x)} = \\exp\\!\\left(\\lim g(x)\\ln f(x)\\right)',
  ],
  hypotheses: [
    'Never apply L’Hôpital’s rule to a non-indeterminate form (like 0/1 or 1/0).',
    'Differentiate numerator and denominator separately—do NOT apply the quotient rule.',
  ],
  CanvasComponent: LHopitalCanvas,
  ControlsComponent: LHopitalControls,
}
