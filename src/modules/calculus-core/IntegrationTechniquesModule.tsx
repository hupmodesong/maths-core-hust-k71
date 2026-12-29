import React, { useEffect, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import { MathText } from '../../components/common/MathText'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { PresetIcons, VisualPresetButton } from '../../components/primitives/VisualPresetButton'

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
  const [step, setStep] = useState(4)
  const [playing, setPlaying] = useState(false)
  const ex = IBP_EXAMPLES.find((e) => e.id === id) ?? IBP_EXAMPLES[0]

  useEffect(() => {
    setStep(4)
    setPlaying(false)
  }, [id])

  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(() => {
      setStep((s) => {
        if (s >= 4) {
          setPlaying(false)
          return 4
        }
        return s + 1
      })
    }, 1050)
    return () => window.clearInterval(timer)
  }, [playing])

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="p-3.5 border-b space-y-3 bg-gradient-to-b from-[#070707] to-black" style={{ borderColor: '#1f1f1f' }}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-[1.15em]">
            <KaTeXBlock math={ex.integralLatex} throttleMs={0} />
          </div>
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => {
                if (!playing && step >= 4) setStep(1)
                setPlaying((p) => !p)
              }}
              className="h-6.5 px-2.5 rounded border inline-flex items-center gap-1 text-[10.5px] font-medium cursor-pointer transition-colors"
              style={{
                borderColor: playing ? '#58C4DD66' : '#303030',
                backgroundColor: playing ? '#58C4DD16' : '#111111',
                color: playing ? '#58C4DD' : '#ffffff',
              }}
            >
              {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              <span>{playing ? 'Pause' : 'Play'}</span>
            </button>
            {[1, 2, 3, 4].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setPlaying(false)
                  setStep(s)
                }}
                className="h-6.5 px-2 rounded border text-[10.5px] cursor-pointer transition-colors"
                style={{
                  borderColor: step === s ? '#ffffff' : '#1f1f1f',
                  backgroundColor: step === s ? '#141414' : '#000000',
                  color: step === s ? '#ffffff' : '#737373',
                }}
              >
                {s === 1 ? '1. Pick u, dv' : s === 2 ? '2. du, v' : s === 3 ? '3. DI' : '4. Result'}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
          <div className={`rounded border px-2 py-2 transition-all ${step === 1 ? 'anim-term-pop' : ''}`} style={{ borderColor: '#58C4DD66' }}>
            <div className="text-[10px] text-[#58C4DD]"><KaTeXBlock math={'u \\;(\\text{diff})'} throttleMs={0} /></div>
            <KaTeXBlock math={`\\textcolor{#58C4DD}{${ex.uLatex}}`} throttleMs={0} />
          </div>
          <div className={`rounded border px-2 py-2 transition-all ${step === 1 ? 'anim-term-pop' : ''}`} style={{ borderColor: '#F4D03F66' }}>
            <div className="text-[10px] text-[#F4D03F]"><KaTeXBlock math={'dv \\;(\\text{int})'} throttleMs={0} /></div>
            <KaTeXBlock math={`\\textcolor{#F4D03F}{${ex.dvLatex}}`} throttleMs={0} />
          </div>
          <div
            className={`rounded border px-2 py-2 transition-all ${step === 2 ? 'anim-term-pop' : ''}`}
            style={{ borderColor: '#83C16766', opacity: step >= 2 ? 1 : 0.22 }}
          >
            <div className="text-[10px] text-[#83C167]"><KaTeXBlock math={'du'} throttleMs={0} /></div>
            <KaTeXBlock math={`\\textcolor{#83C167}{${ex.duLatex}}`} throttleMs={0} />
          </div>
          <div
            className={`rounded border px-2 py-2 transition-all ${step === 2 ? 'anim-term-pop' : ''}`}
            style={{ borderColor: '#FC625566', opacity: step >= 2 ? 1 : 0.22 }}
          >
            <div className="text-[10px] text-[#FC6255]"><KaTeXBlock math={'v'} throttleMs={0} /></div>
            <KaTeXBlock math={`\\textcolor{#FC6255}{${ex.vLatex}}`} throttleMs={0} />
          </div>
        </div>

        {step >= 4 && (
          <div className="rounded border px-3 py-2 text-center anim-term-pop" style={{ borderColor: '#242424', backgroundColor: '#060606' }}>
            <KaTeXBlock math={ex.resultLatex} displayMode throttleMs={0} />
            <p className="text-[11.5px] text-[#9a9a9a] mt-1">
              <MathText text={ex.liateNote} />
            </p>
          </div>
        )}
      </div>

      {/* Plot + Tabular DI Table */}
      <div className="flex-1 grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_236px] min-h-[260px]">
        <PlotCanvas2D
          initialScale={46}
          initialOffset={[1.2, 0]}
          legendItems={[
            { label: 'Integrand f(x)', latex: 'f(x)', style: 'sky' },
            { label: 'Antiderivative F(x)', latex: 'F(x)', style: 'emerald' },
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
          <div className="text-[11px] font-medium text-[#808080]">
            DI Tabular Method
          </div>
          <div className="relative space-y-1.5">
            {ex.rows.length >= 2 && step >= 3 && (
              <svg
                viewBox={`0 0 200 ${ex.rows.length * 40}`}
                className="absolute inset-0 w-full h-full pointer-events-none"
                preserveAspectRatio="none"
              >
                {ex.rows.slice(0, -1).map((_, i) => (
                  <line
                    key={`di-diag-${i}`}
                    x1="100"
                    y1={i * 40 + 20}
                    x2="162"
                    y2={(i + 1) * 40 + 20}
                    stroke={i % 2 === 0 ? '#83C167' : '#FC6255'}
                    strokeWidth="1.6"
                    strokeOpacity="0.65"
                    className="anim-edge-draw"
                    style={{ '--edge-len': '80' } as React.CSSProperties}
                  />
                ))}
              </svg>
            )}
            {ex.rows.map((r, i) => (
              <div
                key={i}
                className="relative grid grid-cols-3 text-center py-1.5 rounded border text-[12px] bg-[#060606]/90"
                style={{
                  borderColor: step >= 3 ? '#2e2e2e' : '#1a1a1a',
                  opacity: step >= 3 || i === 0 ? 1 : 0.35,
                  transition: 'opacity 220ms ease',
                }}
              >
                <span className="text-[#a3a3a3] font-medium">{r.sign}</span>
                <KaTeXBlock math={`\\textcolor{#58C4DD}{${r.u}}`} throttleMs={0} />
                <KaTeXBlock math={`\\textcolor{#F4D03F}{${r.dv}}`} throttleMs={0} />
              </div>
            ))}
          </div>
          <p className="text-[11px] text-[#737373] leading-snug">
            <MathText text="Multiply diagonally with alternating signs until $D$ reaches $0$." />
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
      <div className="font-mono-num text-[10px] text-[#666666]">
        Choose Integral
      </div>
      <div className="space-y-1.5">
        {IBP_EXAMPLES.map((ex) => (
          <VisualPresetButton
            key={ex.id}
            compact
            active={id === ex.id}
            onClick={() => setId(ex.id)}
            latex={ex.integralLatex}
            thumbnail={PresetIcons.areaFill('#58C4DD')}
          />
        ))}
      </div>
      <div className="rounded-md border p-3 space-y-1.5" style={{ borderColor: '#1f1f1f' }}>
        <div className="font-mono-num text-[10px] text-[#666666]">
          LIATE Priority Rule for u
        </div>
        <div className="text-[11.5px] text-[#a3a3a3] space-y-1">
          <div><strong className="text-white">L</strong> — <MathText text="Logarithmic (ln x, log x)" /></div>
          <div><strong className="text-white">I</strong> — <MathText text="Inverse trig (arctan x, arcsin x)" /></div>
          <div><strong className="text-white">A</strong> — <MathText text="Algebraic (x, x², polynomials)" /></div>
          <div><strong className="text-white">T</strong> — <MathText text="Trigonometric (sin x, cos x)" /></div>
          <div><strong className="text-white">E</strong> — <MathText text="Exponential (eˣ, 2ˣ)" /></div>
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
