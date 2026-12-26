import React, { useState } from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'

type IbpExampleId = 'x-exp' | 'x-sin' | 'x2-exp' | 'ln-x'

interface IbpSpec {
  id: IbpExampleId
  label: string
  integralLatex: string
  uLatex: string
  dvLatex: string
  duLatex: string
  vLatex: string
  resultLatex: string
  liateNote: string
  rows: { sign: string; u: string; dv: string }[]
  fn: (x: number) => number
  anti: (x: number) => number
}

const IBP_EXAMPLES: IbpSpec[] = [
  {
    id: 'x-exp',
    label: '∫ x eˣ dx',
    integralLatex: '\\int \\textcolor{#58C4DD}{x}\\,\\textcolor{#F4D03F}{e^x\\,dx}',
    uLatex: 'x',
    dvLatex: 'e^x\\,dx',
    duLatex: 'dx',
    vLatex: 'e^x',
    resultLatex: '\\textcolor{#58C4DD}{x}\\textcolor{#FC6255}{e^x} - \\textcolor{#FC6255}{e^x} + C = e^x(x-1) + C',
    liateNote: 'A (algebraic x) beats E (exponential eˣ) in LIATE, so choose u = x.',
    rows: [
      { sign: '+', u: 'x', dv: 'e^x' },
      { sign: '−', u: '1', dv: 'e^x' },
      { sign: '+', u: '0', dv: 'e^x' },
    ],
    fn: (x) => x * Math.exp(x),
    anti: (x) => (x - 1) * Math.exp(x),
  },
  {
    id: 'x-sin',
    label: '∫ x sin(x) dx',
    integralLatex: '\\int \\textcolor{#58C4DD}{x}\\,\\textcolor{#F4D03F}{\\sin x\\,dx}',
    uLatex: 'x',
    dvLatex: '\\sin x\\,dx',
    duLatex: 'dx',
    vLatex: '-\\cos x',
    resultLatex: '-\\textcolor{#58C4DD}{x}\\textcolor{#FC6255}{\\cos x} + \\sin x + C',
    liateNote: 'A (algebraic x) beats T (trig sin x), so differentiate x down to 0.',
    rows: [
      { sign: '+', u: 'x', dv: '\\sin x' },
      { sign: '−', u: '1', dv: '-\\cos x' },
      { sign: '+', u: '0', dv: '-\\sin x' },
    ],
    fn: (x) => x * Math.sin(x),
    anti: (x) => -x * Math.cos(x) + Math.sin(x),
  },
  {
    id: 'x2-exp',
    label: '∫ x² eˣ dx',
    integralLatex: '\\int \\textcolor{#58C4DD}{x^2}\\,\\textcolor{#F4D03F}{e^x\\,dx}',
    uLatex: 'x^2',
    dvLatex: 'e^x\\,dx',
    duLatex: '2x\\,dx',
    vLatex: 'e^x',
    resultLatex: 'e^x(x^2 - 2x + 2) + C',
    liateNote: 'Tabular integration handles repeated IBP cleanly: differentiate u = x² three times.',
    rows: [
      { sign: '+', u: 'x^2', dv: 'e^x' },
      { sign: '−', u: '2x', dv: 'e^x' },
      { sign: '+', u: '2', dv: 'e^x' },
      { sign: '−', u: '0', dv: 'e^x' },
    ],
    fn: (x) => x * x * Math.exp(x),
    anti: (x) => (x * x - 2 * x + 2) * Math.exp(x),
  },
  {
    id: 'ln-x',
    label: '∫ ln(x) dx',
    integralLatex: '\\int \\textcolor{#58C4DD}{\\ln x}\\,\\textcolor{#F4D03F}{1\\,dx}',
    uLatex: '\\ln x',
    dvLatex: '1\\,dx',
    duLatex: '\\frac{1}{x}\\,dx',
    vLatex: 'x',
    resultLatex: 'x\\ln x - x + C',
    liateNote: 'L (logarithmic ln x) tops LIATE! Pair it with the hidden factor dv = 1 dx.',
    rows: [
      { sign: '+', u: '\\ln x', dv: '1' },
      { sign: '−', u: '\\frac{1}{x}', dv: 'x' },
    ],
    fn: (x) => (x > 0.05 ? Math.log(x) : NaN),
    anti: (x) => (x > 0.05 ? x * Math.log(x) - x : NaN),
  },
]

const useIbpStore = create<{ id: IbpExampleId; setId: (id: IbpExampleId) => void }>((set) => ({
  id: 'x-exp',
  setId: (id) => set({ id }),
}))

const IntegrationTechniquesCanvas: React.FC = () => {
  const { id } = useIbpStore()
  const [step, setStep] = useState(3)
  const ex = IBP_EXAMPLES.find((e) => e.id === id) ?? IBP_EXAMPLES[0]

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="p-4 border-b space-y-3" style={{ borderColor: '#1f1f1f' }}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-[1.15em]">
            <KaTeXBlock math={ex.integralLatex} throttleMs={0} />
          </div>
          <div className="flex gap-1">
            {[1, 2, 3].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStep(s)}
                className="px-2 py-1 rounded border font-mono-num text-[10px] cursor-pointer"
                style={{
                  borderColor: step === s ? '#ffffff' : '#1f1f1f',
                  backgroundColor: step === s ? '#141414' : '#000000',
                  color: step === s ? '#ffffff' : '#737373',
                }}
              >
                Step {s}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
          <div className="rounded border px-2 py-2" style={{ borderColor: '#58C4DD44' }}>
            <div className="font-mono-num text-[9.5px] text-[#58C4DD] uppercase">u (diff)</div>
            <KaTeXBlock math={`\\textcolor{#58C4DD}{${ex.uLatex}}`} throttleMs={0} />
          </div>
          <div className="rounded border px-2 py-2" style={{ borderColor: '#F4D03F44' }}>
            <div className="font-mono-num text-[9.5px] text-[#F4D03F] uppercase">dv (int)</div>
            <KaTeXBlock math={`\\textcolor{#F4D03F}{${ex.dvLatex}}`} throttleMs={0} />
          </div>
          <div
            className="rounded border px-2 py-2 transition-opacity"
            style={{ borderColor: '#83C16744', opacity: step >= 2 ? 1 : 0.25 }}
          >
            <div className="font-mono-num text-[9.5px] text-[#83C167] uppercase">du</div>
            <KaTeXBlock math={`\\textcolor{#83C167}{${ex.duLatex}}`} throttleMs={0} />
          </div>
          <div
            className="rounded border px-2 py-2 transition-opacity"
            style={{ borderColor: '#FC625544', opacity: step >= 2 ? 1 : 0.25 }}
          >
            <div className="font-mono-num text-[9.5px] text-[#FC6255] uppercase">v</div>
            <KaTeXBlock math={`\\textcolor{#FC6255}{${ex.vLatex}}`} throttleMs={0} />
          </div>
        </div>

        {step >= 3 && (
          <div className="rounded border px-3 py-2 text-center" style={{ borderColor: '#1f1f1f' }}>
            <KaTeXBlock math={ex.resultLatex} displayMode throttleMs={0} />
            <p className="text-[11.5px] text-[#888888] mt-1">{ex.liateNote}</p>
          </div>
        )}
      </div>

      {/* Plot + Tabular DI Table */}
      <div className="flex-1 grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_220px] min-h-[260px]">
        <PlotCanvas2D
          initialScale={46}
          initialOffset={[1.2, 0]}
          legendItems={[
            { label: 'Integrand f(x)', style: 'sky' },
            { label: 'Antiderivative F(x)', style: 'emerald' },
          ]}
          draw={({ ctx, width, toScreen, toWorld }) => {
            const [wxMin] = toWorld(0, 0)
            const [wxMax] = toWorld(width, 0)
            const drawCurve = (fn: (x: number) => number, color: string) => {
              ctx.save()
              ctx.strokeStyle = color
              ctx.lineWidth = 2.2
              ctx.beginPath()
              let on = false
              for (let i = 0; i <= 360; i++) {
                const x = wxMin + (i / 360) * (wxMax - wxMin)
                const y = fn(x)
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
            }
            drawCurve(ex.fn, '#58c4dd')
            drawCurve(ex.anti, '#83c167')
          }}
        />
        <div
          className="border-t md:border-t-0 md:border-l p-3 space-y-2"
          style={{ borderColor: '#1f1f1f', backgroundColor: '#000000' }}
        >
          <div className="font-mono-num text-[9.5px] uppercase tracking-wider text-[#666666]">
            DI Tabular Method
          </div>
          <div className="space-y-1">
            {ex.rows.map((r, i) => (
              <div
                key={i}
                className="grid grid-cols-3 text-center py-1.5 rounded border text-[12px]"
                style={{ borderColor: '#1a1a1a' }}
              >
                <span className="font-mono-num text-[#a3a3a3]">{r.sign}</span>
                <KaTeXBlock math={`\\textcolor{#58C4DD}{${r.u}}`} throttleMs={0} />
                <KaTeXBlock math={`\\textcolor{#F4D03F}{${r.dv}}`} throttleMs={0} />
              </div>
            ))}
          </div>
          <p className="text-[10.5px] text-[#666666] leading-snug">
            Multiply diagonally with alternating signs until D reaches 0.
          </p>
        </div>
      </div>
    </div>
  )
}

const IntegrationTechniquesControls: React.FC = () => {
  const { id, setId } = useIbpStore()
  return (
    <div className="space-y-3">
      <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#666666]">
        Choose Integral
      </div>
      <div className="space-y-1">
        {IBP_EXAMPLES.map((ex) => (
          <button
            key={ex.id}
            type="button"
            onClick={() => setId(ex.id)}
            className="w-full px-3 py-2 rounded-md border text-left font-mono-num text-[12px] cursor-pointer transition-colors"
            style={{
              borderColor: id === ex.id ? '#ffffff' : '#1f1f1f',
              backgroundColor: id === ex.id ? '#141414' : '#000000',
              color: id === ex.id ? '#ffffff' : '#a3a3a3',
            }}
          >
            {ex.label}
          </button>
        ))}
      </div>
      <div className="rounded-md border p-3 space-y-1.5" style={{ borderColor: '#1f1f1f' }}>
        <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#666666]">
          LIATE Priority Rule for u
        </div>
        <div className="text-[12px] text-[#a3a3a3] space-y-0.5">
          <div><strong className="text-white">L</strong> — Logarithmic (ln x, log x)</div>
          <div><strong className="text-white">I</strong> — Inverse trig (arctan x, arcsin x)</div>
          <div><strong className="text-white">A</strong> — Algebraic (x, x², polynomials)</div>
          <div><strong className="text-white">T</strong> — Trigonometric (sin x, cos x)</div>
          <div><strong className="text-white">E</strong> — Exponential (eˣ, 2ˣ)</div>
        </div>
      </div>
    </div>
  )
}

export const IntegrationTechniquesModule: MathModuleContract = {
  id: 'integration-techniques',
  courseCode: 'MI1111E',
  title: 'u-Substitution & Integration by Parts',
  kind: 'algebraic-lab',
  beginnerSummary:
    'Reverse the chain rule (u-substitution) and the product rule (integration by parts). Pick u using LIATE and watch the green antiderivative track the area beneath the blue curve.',
  formulaAnatomy: {
    title: 'Integration by Parts Formula',
    fullLatex:
      '\\int \\textcolor{#58C4DD}{u}\\,\\textcolor{#F4D03F}{dv} = \\textcolor{#58C4DD}{u}\\textcolor{#FC6255}{v} - \\int \\textcolor{#FC6255}{v}\\,\\textcolor{#83C167}{du}',
    terms: [
      { id: 'ibp-u', latex: 'u', color: 'blue', label: 'Factor to Differentiate', meaning: 'Picked highest on LIATE so it gets simpler after differentiating.' },
      { id: 'ibp-dv', latex: 'dv', color: 'yellow', label: 'Factor to Integrate', meaning: 'The remaining part of the integrand whose antiderivative v is easy.' },
      { id: 'ibp-v', latex: 'v', color: 'red', label: 'Antiderivative of dv', meaning: 'v = ∫ dv (drop the +C until the final step).' },
      { id: 'ibp-du', latex: 'du', color: 'green', label: 'Differential of u', meaning: 'du = u′(x) dx; swaps differentiation burden onto a simpler factor.' },
    ],
  },
  guidedSteps: [
    { id: 'ibp-1', prompt: 'Compare ∫ x eˣ dx with ∫ x² eˣ dx in the DI table.', hint: 'Each derivative of xⁿ lowers the polynomial degree by 1 until it hits zero.' },
    { id: 'ibp-2', prompt: 'Select ∫ ln(x) dx and verify why u = ln x and dv = 1 dx works.', hint: 'We do not know ∫ ln x dx yet, so ln x must be differentiated into 1/x.' },
  ],
  glossary: [
    { term: 'u-Substitution', symbol: '\\int f(g(x))g\'(x)dx = \\int f(u)du', plainEnglish: 'Reverses the chain rule by absorbing an inner function and its derivative.' },
    { term: 'LIATE', plainEnglish: 'Heuristic ordering for choosing u: Logs, Inverse trig, Algebraic, Trig, Exponential.' },
    { term: 'DI Method', plainEnglish: 'Tabular shortcut for repeating integration by parts multiple times without nested parentheses.' },
  ],
  theoryLatex: [
    '\\int u\\,dv = uv - \\int v\\,du',
    '\\int_a^b f(g(x))g\'(x)\\,dx = \\int_{g(a)}^{g(b)} f(u)\\,du',
  ],
  hypotheses: [
    'Both u and v must be continuously differentiable on the interval of integration.',
    'For definite integrals, evaluate [uv] at the original limits a and b, or change limits when applying u-substitution.',
  ],
  CanvasComponent: IntegrationTechniquesCanvas,
  ControlsComponent: IntegrationTechniquesControls,
}
