import React from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'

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
  setMode: (mode: InfMode) => void
  setPairId: (pairId: PairId) => void
  setUVal: (uVal: number) => void
}

const useInfStore = create<InfState>((set) => ({
  mode: 'table',
  pairId: 'ln1p',
  uVal: 0.25,
  setMode: (mode) => set({ mode }),
  setPairId: (pairId) => set({ pairId }),
  setUVal: (uVal) => set({ uVal: Math.max(0.01, Math.min(1.5, uVal)) }),
}))

const InfCanvas: React.FC = () => {
  const { mode, pairId, uVal } = useInfStore()
  const pair = INF_PAIRS.find((p) => p.id === pairId) ?? INF_PAIRS[0]

  if (mode === 'table') {
    const fv = pair.f(uVal)
    const gv = pair.g(uVal)
    const ratio = Math.abs(gv) > 1e-12 ? fv / gv : 1
    return (
      <div className="flex-1 flex flex-col min-h-0">
        <div className="px-4 py-3 border-b text-center" style={{ borderColor: '#1f1f1f' }}>
          <KaTeXBlock
            math={`\\text{As } u \\to 0:\\quad ${pair.latex} \\qquad \\left(\\frac{f(u)}{g(u)} \\to 1\\right)`}
            displayMode
            throttleMs={0}
          />
        </div>
        <div className="flex-1 min-h-[340px]">
          <PlotCanvas2D
            key={`table-${pairId}`}
            initialScale={120}
            initialOffset={[0.3, 0.25]}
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
    return (
      <div className="flex-1 flex flex-col min-h-0">
        <div className="px-4 py-3 border-b text-center" style={{ borderColor: '#1f1f1f' }}>
          <KaTeXBlock
            math="\\lim_{x\\to+\\infty} x^2[\\ln(x^2+5) - 2\\ln x] = \\lim_{x\\to+\\infty} x^2 \\ln\\!\\left(1+\\frac{5}{x^2}\\right) \\sim x^2 \\cdot \\frac{5}{x^2} = 5"
            displayMode
            throttleMs={0}
          />
        </div>
        <div className="flex-1 min-h-[340px]">
          <PlotCanvas2D
            key="hust-inf-zero"
            initialScale={42}
            initialOffset={[5, 3]}
            legendItems={[
              { label: 'x²[ln(x²+5) − 2 ln x]', style: 'sky' },
              { label: 'Horizontal limit y = 5', style: 'emerald' },
            ]}
            hudItems={[
              { label: 'Form', value: '∞ · 0 → 0/0', accent: 'rose' },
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
            }}
          />
        </div>
      </div>
    )
  }

  if (mode === 'one-pow-inf') {
    const e3 = Math.exp(3)
    return (
      <div className="flex-1 flex flex-col min-h-0">
        <div className="px-4 py-3 border-b text-center" style={{ borderColor: '#1f1f1f' }}>
          <KaTeXBlock
            math="\\lim_{x\\to+\\infty}\\left(1+\\frac{3}{x}\\right)^x = \\exp\\!\\left(\\lim_{x\\to+\\infty} x\\ln\\!\\left(1+\\frac{3}{x}\\right)\\right) = e^3 \\approx 20.086"
            displayMode
            throttleMs={0}
          />
        </div>
        <div className="flex-1 min-h-[340px]">
          <PlotCanvas2D
            key="one-pow-inf"
            initialScale={18}
            initialOffset={[10, 12]}
            legendItems={[
              { label: '(1 + 3/x)^x', style: 'sky' },
              { label: 'Asymptote y = e³', style: 'emerald' },
            ]}
            hudItems={[
              { label: 'Form', value: '1^∞', accent: 'rose' },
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
            }}
          />
        </div>
      </div>
    )
  }

  // trap mode: (sin x - x) / x^3 → -1/6
  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="px-4 py-3 border-b text-center" style={{ borderColor: '#1f1f1f' }}>
        <KaTeXBlock
          math="\\text{TRAP: } \\frac{\\sin x - x}{x^3} \\not\\equiv \\frac{x - x}{x^3} = 0 \\qquad \\text{Actual limit} = -\\frac{1}{6}"
          displayMode
          throttleMs={0}
        />
      </div>
      <div className="flex-1 min-h-[340px]">
        <PlotCanvas2D
          key="trap"
          initialScale={130}
          initialOffset={[0, -0.1]}
          legendItems={[
            { label: 'Actual (sin x − x)/x³', style: 'rose' },
            { label: 'Illegal naive substitution (0)', style: 'amber' },
          ]}
          hudItems={[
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
          }}
        />
      </div>
    </div>
  )
}

const InfControls: React.FC = () => {
  const { mode, pairId, uVal, setMode, setPairId, setUVal } = useInfStore()
  const modes: { id: InfMode; label: string; sub: string }[] = [
    { id: 'table', label: 'Equivalent Table (u → 0)', sub: 'Zoom-in ratio proof f/g → 1' },
    { id: 'hust-inf-zero', label: 'HUST Exam: ∞ · 0 Trick', sub: 'x²[ln(x²+5) − 2 ln x] → 5' },
    { id: 'one-pow-inf', label: '1^∞ Power Form', sub: '(1 + 3/x)^x → e³' },
    { id: 'trap', label: 'Cancellation Trap', sub: 'Why sin x − x ≁ 0 inside sums' },
  ]

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#666666]">
          Demonstration Mode
        </div>
        {modes.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setMode(m.id)}
            className="w-full px-3 py-2 rounded-md border text-left text-[12px] cursor-pointer transition-colors"
            style={{
              borderColor: mode === m.id ? '#ffffff' : '#1f1f1f',
              backgroundColor: mode === m.id ? '#141414' : '#000000',
              color: mode === m.id ? '#ffffff' : '#a3a3a3',
            }}
          >
            <div className="font-medium">{m.label}</div>
            <div className="font-mono-num text-[10px] text-[#666666]">{m.sub}</div>
          </button>
        ))}
      </div>

      {mode === 'table' && (
        <div className="space-y-3 pt-2 border-t" style={{ borderColor: '#1f1f1f' }}>
          <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#666666]">
            Infinitesimal Pair
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {INF_PAIRS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPairId(p.id)}
                className="px-2 py-1.5 rounded-md border text-[11px] font-mono-num cursor-pointer"
                style={{
                  borderColor: pairId === p.id ? '#58c4dd' : '#1f1f1f',
                  backgroundColor: pairId === p.id ? '#0d1a1f' : '#000000',
                  color: pairId === p.id ? '#58c4dd' : '#a3a3a3',
                }}
              >
                {p.label}
              </button>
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
      title: 'HUST Exam Problem: Evaluate lim_{x→+∞} x²[ln(x²+5) − 2 ln x]',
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
