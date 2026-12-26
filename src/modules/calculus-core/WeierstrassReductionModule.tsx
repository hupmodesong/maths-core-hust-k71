import React from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import { wallisIntegral } from '../../math/hustCalcExtras'

type Mode = 'weierstrass' | 'wallis'

interface WrState {
  mode: Mode
  a: number
  b: number
  n: number
  setMode: (mode: Mode) => void
  setA: (a: number) => void
  setB: (b: number) => void
  setN: (n: number) => void
}

const useWrStore = create<WrState>((set) => ({
  mode: 'weierstrass',
  a: 2,
  b: 1,
  n: 4,
  setMode: (mode) => set({ mode }),
  setA: (a) => set({ a: Math.max(1.5, Math.min(5, a)) }),
  setB: (b) => set({ b: Math.max(-4, Math.min(4, b)) }),
  setN: (n) => set({ n: Math.max(0, Math.min(12, Math.round(n))) }),
}))

const WrCanvas: React.FC = () => {
  const { mode, a, b, n } = useWrStore()

  if (mode === 'weierstrass') {
    const valid = a > Math.abs(b)
    const exactPi = valid ? Math.PI / Math.sqrt(a * a - b * b) : Infinity

    return (
      <div className="flex-1 flex flex-col min-h-0">
        <div className="px-4 py-3 border-b text-center space-y-1" style={{ borderColor: '#1f1f1f' }}>
          <KaTeXBlock
            math={'t = \\tan\\!\\frac{x}{2} \\implies \\sin x = \\frac{2t}{1+t^2},\\; \\cos x = \\frac{1-t^2}{1+t^2},\\; dx = \\frac{2\\,dt}{1+t^2}'}
            displayMode
            throttleMs={0}
          />
          <KaTeXBlock
            math={
              valid
                ? `\\int_0^{\\pi} \\frac{dx}{${a.toFixed(1)} ${b >= 0 ? '+' : '-'} ${Math.abs(b).toFixed(1)}\\cos x} = \\frac{\\pi}{\\sqrt{${(a * a - b * b).toFixed(2)}}} \\approx ${exactPi.toFixed(4)}`
                : `\\text{Singular integrand on } [0, \\pi] \\text{ because } |b| \\ge a`
            }
            throttleMs={0}
          />
        </div>
        <div className="flex-1 min-h-[320px]">
          <PlotCanvas2D
            key="weierstrass"
            initialScale={75}
            initialOffset={[Math.PI / 2, 0.5]}
            legendItems={[
              { label: '1 / (a + b cos x)', style: 'sky' },
              { label: 'Area on [0, π]', style: 'fill' },
            ]}
            hudItems={[
              { label: 'a', value: a.toFixed(1), accent: 'sky' },
              { label: 'b', value: b.toFixed(1), accent: 'amber' },
              {
                label: '∫₀^π dx/(a+b cos x)',
                value: valid ? exactPi.toFixed(4) : 'Diverges (|b| ≥ a)',
                accent: valid ? 'emerald' : 'rose',
              },
            ]}
            draw={({ ctx, width, toScreen, toWorld }) => {
              const [wxMin] = toWorld(0, 0)
              const [wxMax] = toWorld(width, 0)

              // Shaded area on [0, π]
              if (valid) {
                ctx.save()
                ctx.fillStyle = 'rgba(88, 196, 221, 0.18)'
                ctx.beginPath()
                const [sx0, sy0] = toScreen(0, 0)
                ctx.moveTo(sx0, sy0)
                for (let i = 0; i <= 160; i++) {
                  const x = (i / 160) * Math.PI
                  const y = 1 / (a + b * Math.cos(x))
                  const [sx, sy] = toScreen(x, y)
                  ctx.lineTo(sx, sy)
                }
                const [sx1, sy1] = toScreen(Math.PI, 0)
                ctx.lineTo(sx1, sy1)
                ctx.closePath()
                ctx.fill()
                ctx.restore()
              }

              // Curve
              ctx.save()
              ctx.strokeStyle = valid ? '#58c4dd' : '#fc6255'
              ctx.lineWidth = 2.4
              ctx.beginPath()
              let on = false
              for (let i = 0; i <= 420; i++) {
                const x = wxMin + (i / 420) * (wxMax - wxMin)
                const denom = a + b * Math.cos(x)
                if (Math.abs(denom) < 0.04) {
                  on = false
                  continue
                }
                const y = 1 / denom
                if (!Number.isFinite(y) || Math.abs(y) > 25) {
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
            }}
          />
        </div>
      </div>
    )
  }

  // Wallis reduction mode
  const val = wallisIntegral(n)
  const ratio = n >= 2 ? (n - 1) / n : 1

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="px-4 py-3 border-b text-center" style={{ borderColor: '#1f1f1f' }}>
        <KaTeXBlock
          math={`I_{${n}} = \\int_0^{\\pi/2} \\sin^{${n}} x\\,dx = ${n >= 2 ? `\\frac{${n - 1}}{${n}} I_{${n - 2}}` : n === 0 ? '\\frac{\\pi}{2}' : '1'} \\approx ${val.toFixed(5)}`}
          displayMode
          throttleMs={0}
        />
      </div>
      <div className="flex-1 min-h-[320px]">
        <PlotCanvas2D
          key="wallis"
          initialScale={140}
          initialOffset={[Math.PI / 4, 0.45]}
          legendItems={[
            { label: `sin^${n}(x)`, style: 'sky' },
            { label: 'Wallis Area I_n', style: 'fill' },
          ]}
          hudItems={[
            { label: 'n', value: String(n), accent: 'sky' },
            { label: 'I_n', value: val.toFixed(5), accent: 'emerald' },
            { label: 'Step factor (n−1)/n', value: n >= 2 ? `${n - 1}/${n} = ${ratio.toFixed(3)}` : 'Base case', accent: 'amber' },
          ]}
          draw={({ ctx, toScreen }) => {
            // Shaded region [0, π/2]
            ctx.save()
            ctx.fillStyle = 'rgba(88, 196, 221, 0.18)'
            ctx.beginPath()
            const [sx0, sy0] = toScreen(0, 0)
            ctx.moveTo(sx0, sy0)
            for (let i = 0; i <= 180; i++) {
              const x = (i / 180) * (Math.PI / 2)
              const y = Math.pow(Math.sin(x), n)
              const [sx, sy] = toScreen(x, y)
              ctx.lineTo(sx, sy)
            }
            const [sx1, sy1] = toScreen(Math.PI / 2, 0)
            ctx.lineTo(sx1, sy1)
            ctx.closePath()
            ctx.fill()
            ctx.restore()

            ctx.save()
            ctx.strokeStyle = '#58c4dd'
            ctx.lineWidth = 2.5
            ctx.beginPath()
            for (let i = 0; i <= 200; i++) {
              const x = (i / 200) * (Math.PI / 2)
              const y = Math.pow(Math.sin(x), n)
              const [sx, sy] = toScreen(x, y)
              if (i === 0) ctx.moveTo(sx, sy)
              else ctx.lineTo(sx, sy)
            }
            ctx.stroke()
            ctx.restore()
          }}
        />
      </div>
    </div>
  )
}

const WrControls: React.FC = () => {
  const { mode, a, b, n, setMode, setA, setB, setN } = useWrStore()

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => setMode('weierstrass')}
          className="px-2.5 py-2 rounded-md border text-[11px] font-medium cursor-pointer"
          style={{
            borderColor: mode === 'weierstrass' ? '#ffffff' : '#1f1f1f',
            backgroundColor: mode === 'weierstrass' ? '#141414' : '#000000',
            color: mode === 'weierstrass' ? '#ffffff' : '#a3a3a3',
          }}
        >
          Weierstrass
        </button>
        <button
          type="button"
          onClick={() => setMode('wallis')}
          className="px-2.5 py-2 rounded-md border text-[11px] font-medium cursor-pointer"
          style={{
            borderColor: mode === 'wallis' ? '#ffffff' : '#1f1f1f',
            backgroundColor: mode === 'wallis' ? '#141414' : '#000000',
            color: mode === 'wallis' ? '#ffffff' : '#a3a3a3',
          }}
        >
          Wallis I_n
        </button>
      </div>

      {mode === 'weierstrass' ? (
        <div className="space-y-3 pt-2 border-t" style={{ borderColor: '#1f1f1f' }}>
          <ScrubbableNumberInput label="Constant a" value={a} onChange={setA} step={0.1} min={1.5} max={5} precision={1} />
          <ScrubbableNumberInput label="Cosine coeff b" value={b} onChange={setB} step={0.1} min={-4} max={4} precision={1} />
        </div>
      ) : (
        <div className="space-y-3 pt-2 border-t" style={{ borderColor: '#1f1f1f' }}>
          <ScrubbableNumberInput label="Power n" value={n} onChange={setN} step={1} min={0} max={12} precision={0} />
          <div className="p-3 rounded-md border text-[11px] leading-relaxed text-[#a3a3a3]" style={{ borderColor: '#1f1f1f' }}>
            Even <span className="font-mono-num">n</span> ends with <span className="text-[#83c167] font-mono-num">· π/2</span>; odd <span className="font-mono-num">n</span> ends with <span className="text-[#f4d03f] font-mono-num">· 1</span>.
          </div>
        </div>
      )}
    </div>
  )
}

export const WeierstrassReductionModule: MathModuleContract = {
  id: 'weierstrass-reduction',
  courseCode: 'MI1111E',
  title: 'Weierstrass t = tan(x/2) & Wallis Reduction',
  kind: 'visual',
  beginnerSummary:
    "The Weierstrass substitution t = tan(x/2) converts every rational expression of sin(x) and cos(x) into a pure polynomial/rational integral in t. Meanwhile, Wallis's reduction formula computes ∫ sinⁿ(x) dx on [0, π/2] in seconds using a double-factorial product.",
  formulaAnatomy: {
    title: 'Weierstrass Universal Substitution',
    fullLatex:
      't = \\tan\\frac{x}{2}:\\; \\textcolor{#58C4DD}{\\sin x = \\frac{2t}{1+t^2}},\\; \\textcolor{#F4D03F}{\\cos x = \\frac{1-t^2}{1+t^2}},\\; \\textcolor{#83C167}{dx = \\frac{2\\,dt}{1+t^2}}',
    terms: [
      { id: 'wr-s', latex: '\\sin x', color: 'blue', label: 'Rational Sine', meaning: 'Eliminates trig using half-angle identity.' },
      { id: 'wr-c', latex: '\\cos x', color: 'yellow', label: 'Rational Cosine', meaning: 'Pure ratio of quadratics in t.' },
      { id: 'wr-d', latex: 'dx', color: 'green', label: 'Jacobian Factor', meaning: 'Derivative of x = 2 arctan(t).' },
    ],
  },
  workedDerivations: [
    {
      title: 'Solve ∫ dx / (a + b cos x) for a > |b|',
      latex: '\\int \\frac{2\\,dt/(1+t^2)}{a + b(1-t^2)/(1+t^2)} = \\int \\frac{2\\,dt}{(a+b) + (a-b)t^2}',
      explanation: 'The denominator (1 + t²) cancels cleanly, leaving a basic arctangent integral.',
    },
    {
      title: 'Evaluate on [0, π] (so t runs from 0 to +∞)',
      latex: '\\frac{2}{\\sqrt{a^2-b^2}}\\left[\\arctan\\!\\left(\\sqrt{\\frac{a-b}{a+b}}\\,t\\right)\\right]_0^{\\infty} = \\frac{\\pi}{\\sqrt{a^2-b^2}}',
      explanation: 'Since arctan(+∞) = π/2, the factor of 2 cancels with 1/2.',
    },
  ],
  guidedSteps: [
    { id: 'wr-1', prompt: 'In Weierstrass mode, raise |b| above a and observe the curve turn red and diverge.', hint: 'When a + b cos x = 0 inside [0, π], the denominator hits a vertical asymptote.' },
    { id: 'wr-2', prompt: 'Switch to Wallis I_n and step n from 0 up to 8.', hint: 'Higher powers crush sinⁿ(x) closer to x = π/2, shrinking the shaded area.' },
  ],
  glossary: [
    { term: 'Weierstrass Substitution', symbol: 't = \\tan(x/2)', plainEnglish: 'Universal half-angle tangent substitution turning rational trig integrals into rational functions of t.' },
    { term: 'Wallis Formula', symbol: 'I_n = \\frac{n-1}{n}I_{n-2}', plainEnglish: 'Integration-by-parts recurrence for definite powers of sine and cosine on [0, π/2].' },
  ],
  theoryLatex: [
    '\\int \\frac{dx}{a+b\\cos x} = \\frac{2}{\\sqrt{a^2-b^2}}\\arctan\\!\\left(\\sqrt{\\frac{a-b}{a+b}}\\tan\\frac{x}{2}\\right) + C \\quad (a > |b|)',
    'I_n = \\int_0^{\\pi/2}\\sin^n x\\,dx = \\frac{n-1}{n}I_{n-2}, \\quad I_0 = \\frac{\\pi}{2},\\; I_1 = 1',
  ],
  hypotheses: [
    'Weierstrass substitution t = tan(x/2) has a jump discontinuity at x = π + 2kπ; take one-sided limits at x = π.',
    'Always check whether a simpler substitution (like u = sin x for odd powers) works before reaching for t = tan(x/2).',
  ],
  CanvasComponent: WrCanvas,
  ControlsComponent: WrControls,
}
