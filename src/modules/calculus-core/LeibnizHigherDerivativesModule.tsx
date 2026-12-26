import React from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import { evalLeibnizPreset, type LeibnizPresetId } from '../../math/hustCalcExtras'

const PRESET_META: { id: LeibnizPresetId; label: string; sub: string }[] = [
  { id: 'exp-linear-partial', label: 'HUST Exam: (x+1)e^(x+3y)', sub: '∂ⁿf/∂xⁿ (freeze y)' },
  { id: 'quad-exp', label: 'x² e^(2x)', sub: 'Degree-2 polynomial cutoff' },
  { id: 'linear-sin', label: 'x sin(x)', sub: 'Phase shift +π/2 per step' },
  { id: 'log-linear', label: 'ln(1 + x)', sub: 'Factorial Maclaurin pattern' },
]

interface LeibnizState {
  presetId: LeibnizPresetId
  n: number
  yFixed: number
  setPresetId: (id: LeibnizPresetId) => void
  setN: (n: number) => void
  setYFixed: (y: number) => void
}

const useLeibnizStore = create<LeibnizState>((set) => ({
  presetId: 'exp-linear-partial',
  n: 10,
  yFixed: 0,
  setPresetId: (presetId) => set({ presetId }),
  setN: (n) => set({ n: Math.max(1, Math.min(20, Math.round(n))) }),
  setYFixed: (yFixed) => set({ yFixed: Math.max(-1, Math.min(1, yFixed)) }),
}))

const LeibnizCanvas: React.FC = () => {
  const { presetId, n, yFixed } = useLeibnizStore()
  const res = evalLeibnizPreset(presetId, n, yFixed)
  const aliveCount = res.terms.filter((t) => t.alive).length

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="px-4 py-3 border-b text-center" style={{ borderColor: '#1f1f1f' }}>
        <KaTeXBlock
          math={`${res.fnLatex} \\implies ${res.targetLatex} = ${res.resultLatex}`}
          displayMode
          throttleMs={0}
        />
      </div>

      <div className="flex-1 min-h-[280px]">
        <PlotCanvas2D
          key={presetId}
          initialScale={presetId === 'linear-sin' ? 42 : 52}
          initialOffset={presetId === 'log-linear' ? [1.2, 0] : [-0.5, 2]}
          legendItems={[
            { label: 'f(x)', style: 'sky' },
            { label: `d^${n}f/dx^${n} (clamped ±80)`, style: 'amber' },
          ]}
          hudItems={[
            { label: 'Order n', value: String(n), accent: 'sky' },
            { label: 'Surviving terms', value: String(aliveCount), accent: 'emerald' },
            ...(presetId === 'exp-linear-partial'
              ? [{ label: 'Slice y', value: yFixed.toFixed(1), accent: 'amber' as const }]
              : []),
          ]}
          draw={({ ctx, width, toScreen, toWorld }) => {
            const [wxMin] = toWorld(0, 0)
            const [wxMax] = toWorld(width, 0)

            const plot = (fn: (x: number) => number, color: string, lineWidth: number) => {
              ctx.save()
              ctx.strokeStyle = color
              ctx.lineWidth = lineWidth
              ctx.beginPath()
              let on = false
              for (let i = 0; i <= 420; i++) {
                const x = wxMin + (i / 420) * (wxMax - wxMin)
                const y = fn(x)
                if (!Number.isFinite(y) || Math.abs(y) > 80) {
                  on = false
                  continue
                }
                const [sx, sy] = toScreen(x, y)
                if (!on) {
                  ctx.moveTo(sx, sy)
                  on = true
                } else {
                  ctx.lineTo(sx, sy)
                }
              }
              ctx.stroke()
              ctx.restore()
            }

            plot(res.evalF, '#58c4dd', 2.2)
            plot(res.evalDn, '#f4d03f', 2.0)

            // Highlight x = 0 evaluation marker for f^(n)(0)
            const y0 = res.evalDn(0)
            if (Number.isFinite(y0) && Math.abs(y0) <= 80) {
              const [sx, sy] = toScreen(0, y0)
              ctx.beginPath()
              ctx.arc(sx, sy, 5, 0, Math.PI * 2)
              ctx.fillStyle = '#000000'
              ctx.fill()
              ctx.strokeStyle = '#83c167'
              ctx.lineWidth = 2
              ctx.stroke()
            }
          }}
        />
      </div>

      {/* Leibniz term expansion table */}
      <div
        className="px-4 py-3 border-t text-[12px] overflow-x-auto"
        style={{ borderColor: '#1f1f1f', backgroundColor: '#000000' }}
      >
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="font-mono-num text-[10px] uppercase tracking-wider text-[#666666]">
            Leibniz Binomial Expansion Breakdown
          </span>
          <span className="text-[11px] text-[#a3a3a3]">{res.note}</span>
        </div>
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b text-[10px] uppercase tracking-wider text-[#666666]" style={{ borderColor: '#1f1f1f' }}>
              <th className="py-1.5 pr-3 font-mono-num">k</th>
              <th className="py-1.5 pr-3">Binomial</th>
              <th className="py-1.5 pr-3">u^(k)</th>
              <th className="py-1.5 pr-3">v^(n−k)</th>
              <th className="py-1.5">Term</th>
            </tr>
          </thead>
          <tbody>
            {res.terms.map((t) => (
              <tr
                key={t.k}
                className="border-b last:border-b-0"
                style={{
                  borderColor: '#141414',
                  color: t.alive ? '#83c167' : '#555555',
                }}
              >
                <td className="py-1.5 pr-3 font-mono-num">{t.k}</td>
                <td className="py-1.5 pr-3"><KaTeXBlock math={t.binom} throttleMs={0} /></td>
                <td className="py-1.5 pr-3"><KaTeXBlock math={t.uDeriv} throttleMs={0} /></td>
                <td className="py-1.5 pr-3"><KaTeXBlock math={t.vDeriv} throttleMs={0} /></td>
                <td className="py-1.5"><KaTeXBlock math={t.termLatex} throttleMs={0} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

const LeibnizControls: React.FC = () => {
  const { presetId, n, yFixed, setPresetId, setN, setYFixed } = useLeibnizStore()

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#666666]">
          Function Preset
        </div>
        {PRESET_META.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setPresetId(p.id)}
            className="w-full px-3 py-2 rounded-md border text-left text-[12px] cursor-pointer transition-colors"
            style={{
              borderColor: presetId === p.id ? '#ffffff' : '#1f1f1f',
              backgroundColor: presetId === p.id ? '#141414' : '#000000',
              color: presetId === p.id ? '#ffffff' : '#a3a3a3',
            }}
          >
            <div className="font-medium">{p.label}</div>
            <div className="font-mono-num text-[10px] text-[#666666]">{p.sub}</div>
          </button>
        ))}
      </div>

      <div className="space-y-3 pt-2 border-t" style={{ borderColor: '#1f1f1f' }}>
        <ScrubbableNumberInput
          label="Derivative Order n"
          value={n}
          onChange={setN}
          step={1}
          min={1}
          max={20}
          precision={0}
        />
        {presetId === 'exp-linear-partial' && (
          <ScrubbableNumberInput
            label="Fixed Slice y"
            value={yFixed}
            onChange={setYFixed}
            step={0.1}
            min={-1}
            max={1}
            precision={1}
          />
        )}
      </div>

      <div className="p-3 rounded-md border text-[11px] leading-relaxed text-[#a3a3a3]" style={{ borderColor: '#1f1f1f', backgroundColor: '#000000' }}>
        <span className="text-[#83c167] font-medium">Exam Shortcut:</span> Always assign the low-degree polynomial to{' '}
        <span className="text-[#58c4dd]">u(x)</span> so <span className="font-mono-num">u^(k) = 0</span> kills the tail of the binomial sum.
      </div>
    </div>
  )
}

export const LeibnizHigherDerivativesModule: MathModuleContract = {
  id: 'leibniz-higher-derivatives',
  courseCode: 'MI1111E',
  title: "Leibniz's Rule & Higher-Order Derivatives",
  kind: 'visual',
  beginnerSummary:
    "Differentiating a product ten times by hand looks terrifying until you notice the binomial pattern: (uv)^(n) mirrors (u+v)^n. Choose the polynomial factor as u(x) so its derivatives collapse to zero after just one or two terms.",
  formulaAnatomy: {
    title: "Leibniz's General Product Rule",
    fullLatex:
      '(\\textcolor{#58C4DD}{u}\\textcolor{#F4D03F}{v})^{(n)} = \\sum_{k=0}^{n} \\textcolor{#83C167}{\\binom{n}{k}} \\textcolor{#58C4DD}{u^{(k)}} \\textcolor{#F4D03F}{v^{(n-k)}}',
    terms: [
      { id: 'lb-u', latex: 'u^{(k)}', color: 'blue', label: 'Polynomial Factor', meaning: 'Pick the factor whose derivatives vanish quickly.' },
      { id: 'lb-v', latex: 'v^{(n-k)}', color: 'yellow', label: 'Cyclic Factor', meaning: 'Exponential or trig factor whose n-th derivative has a closed formula.' },
      { id: 'lb-b', latex: '\\binom{n}{k}', color: 'green', label: 'Binomial Weight', meaning: 'Counts how many ways k derivatives hit u and n−k hit v.' },
    ],
  },
  workedDerivations: [
    {
      title: 'HUST Exam Problem: Find ∂¹⁰f/∂x¹⁰ for f(x,y) = (x+1)e^{x+3y}',
      latex: 'u(x) = x + 1, \\quad v(x) = e^{x+3y} \\quad (y \\text{ held constant})',
      explanation: 'When taking partial derivatives strictly with respect to x, treat e^{3y} as a constant scalar inside v(x).',
    },
    {
      title: 'Evaluate polynomial derivatives u^(k)',
      latex: 'u^{(0)} = x+1, \\quad u^{(1)} = 1, \\quad u^{(k)} = 0 \\;\\; (k \\ge 2)',
      explanation: 'Every term from k = 2 to k = 10 disappears identically.',
    },
    {
      title: 'Evaluate exponential derivatives v^(n−k)',
      latex: '\\frac{\\partial^m}{\\partial x^m} e^{x+3y} = e^{x+3y} \\quad \\forall m \\ge 0',
      explanation: 'The exponential reproduces itself unchanged on every differentiation with respect to x.',
    },
    {
      title: 'Assemble k = 0 and k = 1 for n = 10',
      latex: '\\frac{\\partial^{10} f}{\\partial x^{10}}(x,y) = \\binom{10}{0}(x+1)e^{x+3y} + \\binom{10}{1}(1)e^{x+3y} = (x+11)e^{x+3y}',
      explanation: 'Binomial weights 1 and 10 combine cleanly to give (x + 11)e^{x+3y}.',
    },
  ],
  guidedSteps: [
    { id: 'lb-1', prompt: 'Inspect the default HUST Exam preset at n = 10 and verify only k = 0 and k = 1 survive.', hint: 'All rows with k ≥ 2 vanish because u′′(x) = 0.' },
    { id: 'lb-2', prompt: 'Switch to x²e^(2x) and scrub n from 1 to 6 to see k = 2 turn on at n ≥ 2.', hint: 'Notice the factor of 2^n, 2^(n−1), 2^(n−2) from the chain rule.' },
  ],
  glossary: [
    { term: "Leibniz's Rule", symbol: '(uv)^{(n)}', plainEnglish: 'Generalized product rule expanding the n-th derivative of a product using binomial coefficients.' },
    { term: 'Partial Derivative Order', symbol: '\\partial^n f / \\partial x^n', plainEnglish: 'Repeatedly differentiate with respect to x while treating all other variables (like y) as fixed constants.' },
  ],
  theoryLatex: [
    '(uv)^{(n)} = \\sum_{k=0}^{n} \\binom{n}{k} u^{(k)} v^{(n-k)}',
    '\\frac{\\partial^n}{\\partial x^n}\\bigl[(x+1)e^{x+3y}\\bigr] = (x+n+1)e^{x+3y}',
  ],
  hypotheses: [
    'Both u and v must be at least n-times differentiable on the interval of interest.',
    'For partial derivatives ∂ⁿ/∂xⁿ, y acts strictly as a constant parameter—never differentiate 3y with respect to x.',
  ],
  CanvasComponent: LeibnizCanvas,
  ControlsComponent: LeibnizControls,
}
