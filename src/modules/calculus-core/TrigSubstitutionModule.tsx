import React from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'

type TrigCase = 'sin' | 'tan' | 'sec'

const useTrigSubStore = create<{
  trigCase: TrigCase
  a: number
  thetaDeg: number
  setField: (patch: Partial<{ trigCase: TrigCase; a: number; thetaDeg: number }>) => void
}>((set) => ({
  trigCase: 'sin',
  a: 3,
  thetaDeg: 38,
  setField: (patch) => set(patch),
}))

const CASES: Record<
  TrigCase,
  {
    label: string
    radical: string
    sub: string
    dx: string
    simplified: string
    opp: string
    adj: string
    hyp: string
    domain: string
  }
> = {
  sin: {
    label: '√(a² − x²) → x = a sin θ',
    radical: '\\sqrt{a^2 - x^2}',
    sub: 'x = a\\sin\\theta',
    dx: 'dx = a\\cos\\theta\\,d\\theta',
    simplified: 'a\\cos\\theta',
    opp: 'x',
    adj: '√(a² − x²)',
    hyp: 'a',
    domain: '−π/2 ≤ θ ≤ π/2',
  },
  tan: {
    label: '√(a² + x²) → x = a tan θ',
    radical: '\\sqrt{a^2 + x^2}',
    sub: 'x = a\\tan\\theta',
    dx: 'dx = a\\sec^2\\theta\\,d\\theta',
    simplified: 'a\\sec\\theta',
    opp: 'x',
    adj: 'a',
    hyp: '√(a² + x²)',
    domain: '−π/2 < θ < π/2',
  },
  sec: {
    label: '√(x² − a²) → x = a sec θ',
    radical: '\\sqrt{x^2 - a^2}',
    sub: 'x = a\\sec\\theta',
    dx: 'dx = a\\sec\\theta\\tan\\theta\\,d\\theta',
    simplified: 'a\\tan\\theta',
    opp: '√(x² − a²)',
    adj: 'a',
    hyp: 'x',
    domain: '0 ≤ θ < π/2 or π ≤ θ < 3π/2',
  },
}

const TrigSubCanvas: React.FC = () => {
  const { trigCase, a, thetaDeg } = useTrigSubStore()
  const c = CASES[trigCase]
  const rad = (thetaDeg * Math.PI) / 180

  const xVal =
    trigCase === 'sin'
      ? a * Math.sin(rad)
      : trigCase === 'tan'
        ? a * Math.tan(rad)
        : a / Math.cos(rad)
  const radVal =
    trigCase === 'sin'
      ? a * Math.cos(rad)
      : trigCase === 'tan'
        ? a / Math.cos(rad)
        : a * Math.tan(rad)

  // Draw clean proportional SVG right triangle
  const baseW = 240
  const triH = Math.max(60, Math.min(185, baseW * Math.tan(rad) * 0.72))
  const x0 = 130
  const y0 = 235
  const x1 = x0 + baseW
  const y1 = y0
  const x2 = x1
  const y2 = y0 - triH

  return (
    <div className="flex-1 flex flex-col justify-between p-5 space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center flex-1">
        {/* Live Reference Right Triangle */}
        <svg viewBox="0 0 460 280" className="w-full h-full max-h-[300px]">
          <line x1={x0} y1={y0} x2={x1} y2={y1} stroke="#F4D03F" strokeWidth="2.5" />
          <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#58C4DD" strokeWidth="2.5" />
          <line x1={x0} y1={y0} x2={x2} y2={y2} stroke="#83C167" strokeWidth="2.5" />
          {/* Right angle square */}
          <polyline
            points={`${x1 - 14},${y1} ${x1 - 14},${y1 - 14} ${x1},${y1 - 14}`}
            fill="none"
            stroke="#666666"
            strokeWidth="1.5"
          />
          {/* Angle arc */}
          <path
            d={`M ${x0 + 38},${y0} A 38 38 0 0 0 ${x0 + 38 * Math.cos(Math.atan2(triH, baseW))},${y0 - 38 * Math.sin(Math.atan2(triH, baseW))}`}
            fill="none"
            stroke="#9A72AC"
            strokeWidth="2"
          />
          <text x={x0 + 48} y={y0 - 12} fill="#9A72AC" fontSize="14" fontFamily="JetBrains Mono">
            θ = {thetaDeg}°
          </text>
          {/* Side labels */}
          <text x={(x0 + x1) / 2} y={y0 + 24} fill="#F4D03F" textAnchor="middle" fontSize="13" fontFamily="JetBrains Mono">
            adj = {c.adj}
          </text>
          <text x={x1 + 14} y={(y1 + y2) / 2 + 4} fill="#58C4DD" fontSize="13" fontFamily="JetBrains Mono">
            opp = {c.opp}
          </text>
          <text
            x={(x0 + x2) / 2 - 22}
            y={(y0 + y2) / 2 - 12}
            fill="#83C167"
            textAnchor="end"
            fontSize="13"
            fontFamily="JetBrains Mono"
          >
            hyp = {c.hyp}
          </text>
        </svg>

        {/* Live Algebraic Substitution Card */}
        <div className="space-y-3">
          <div className="rounded-lg border p-3.5 space-y-2" style={{ borderColor: '#1f1f1f' }}>
            <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#666666]">
              Live Substitution Readout (a = {a})
            </div>
            <KaTeXBlock math={`\\textcolor{#58C4DD}{${c.sub}},\\quad \\textcolor{#83C167}{${c.dx}}`} displayMode throttleMs={0} />
            <KaTeXBlock math={`\\textcolor{#F4D03F}{${c.radical}} = \\textcolor{#F4D03F}{${c.simplified}}`} displayMode throttleMs={0} />
          </div>
          <div className="grid grid-cols-2 gap-2 font-mono-num text-[11.5px]">
            <div className="rounded border p-2.5" style={{ borderColor: '#1f1f1f' }}>
              <div className="text-[#666666] text-[10px]">x(θ)</div>
              <div className="text-[#58C4DD] font-semibold">{xVal.toFixed(3)}</div>
            </div>
            <div className="rounded border p-2.5" style={{ borderColor: '#1f1f1f' }}>
              <div className="text-[#666666] text-[10px]">Radical value</div>
              <div className="text-[#F4D03F] font-semibold">{radVal.toFixed(3)}</div>
            </div>
          </div>
          <p className="text-[12px] text-[#888888]">
            Restricted invertible domain: <strong className="text-white">{c.domain}</strong>. Use the triangle to read off every trig ratio when substituting back in terms of x.
          </p>
        </div>
      </div>
    </div>
  )
}

const TrigSubControls: React.FC = () => {
  const { trigCase, a, thetaDeg, setField } = useTrigSubStore()
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#666666]">
          Radical Pattern
        </div>
        {(['sin', 'tan', 'sec'] as TrigCase[]).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setField({ trigCase: k })}
            className="w-full px-2.5 py-2 rounded-md border text-left font-mono-num text-[11px] cursor-pointer"
            style={{
              borderColor: trigCase === k ? '#ffffff' : '#1f1f1f',
              backgroundColor: trigCase === k ? '#141414' : '#000000',
              color: trigCase === k ? '#ffffff' : '#a3a3a3',
            }}
          >
            {CASES[k].label}
          </button>
        ))}
      </div>
      <ScrubbableNumberInput label="a (scale)" value={a} min={1} max={8} step={0.5} onChange={(v) => setField({ a: v })} />
      <ScrubbableNumberInput label="θ (deg)" value={thetaDeg} min={8} max={78} step={1} onChange={(v) => setField({ thetaDeg: v })} />
    </div>
  )
}

export const TrigSubstitutionModule: MathModuleContract = {
  id: 'trig-substitution',
  courseCode: 'MI1111E',
  title: 'Trigonometric Substitution',
  kind: 'algebraic-lab',
  beginnerSummary:
    'Eliminate square roots like √(a² − x²), √(a² + x²), and √(x² − a²) by mapping x onto a side of a right triangle so Pythagorean identities collapse the radical.',
  formulaAnatomy: {
    title: 'Pythagorean Identity Engine',
    fullLatex:
      '\\textcolor{#F4D03F}{1 - \\sin^2\\theta = \\cos^2\\theta},\\qquad \\textcolor{#58C4DD}{1 + \\tan^2\\theta = \\sec^2\\theta},\\qquad \\textcolor{#83C167}{\\sec^2\\theta - 1 = \\tan^2\\theta}',
    terms: [
      { id: 'ts-sin', latex: '1-\\sin^2\\theta', color: 'yellow', label: 'Sine Case', meaning: 'Clears √(a² − x²) using x = a sin θ.' },
      { id: 'ts-tan', latex: '1+\\tan^2\\theta', color: 'blue', label: 'Tangent Case', meaning: 'Clears √(a² + x²) using x = a tan θ.' },
      { id: 'ts-sec', latex: '\\sec^2\\theta-1', color: 'green', label: 'Secant Case', meaning: 'Clears √(x² − a²) using x = a sec θ.' },
    ],
  },
  guidedSteps: [
    { id: 'ts-1', prompt: 'Toggle between the three radical patterns and notice which triangle side holds the square root.', hint: 'It is always the single missing leg or hypotenuse from the Pythagorean theorem.' },
    { id: 'ts-2', prompt: 'Drag θ close to 75° in the tan case and observe how quickly x = a tan θ grows.', hint: 'tan θ → ∞ as θ → π/2, mapping the whole real line (−∞, ∞).' },
  ],
  glossary: [
    { term: 'Reference Triangle', plainEnglish: 'Right triangle constructed from the substitution ratio to invert back from θ to x.' },
    { term: 'Principal Branch', plainEnglish: 'Restricted θ interval ensuring the substitution is one-to-one and √(cos²θ) = cos θ ≥ 0.' },
  ],
  theoryLatex: [
    '\\int \\sqrt{a^2 - x^2}\\,dx = \\frac{a^2}{2}\\arcsin\\!\\left(\\frac{x}{a}\\right) + \\frac{x}{2}\\sqrt{a^2-x^2} + C',
    '\\int \\frac{dx}{\\sqrt{a^2 + x^2}} = \\ln\\left|x + \\sqrt{a^2 + x^2}\\right| + C',
  ],
  hypotheses: [
    'Assume a > 0.',
    'Always remember to multiply by dx (the Jacobian factor), never substitute inside the radical alone.',
  ],
  CanvasComponent: TrigSubCanvas,
  ControlsComponent: TrigSubControls,
}
