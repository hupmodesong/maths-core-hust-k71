import React, { useEffect, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import { MathText } from '../../components/common/MathText'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { PresetIcons, VisualPresetButton } from '../../components/primitives/VisualPresetButton'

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
  const { trigCase, a, thetaDeg, setField } = useTrigSubStore()
  const [playing, setPlaying] = useState(false)
  const c = CASES[trigCase]
  const rad = (thetaDeg * Math.PI) / 180

  useEffect(() => {
    if (!playing) return
    let raf = 0
    let last = performance.now()
    let phase = Math.asin(Math.max(-1, Math.min(1, (thetaDeg - 43) / 30)))
    const tick = (now: number) => {
      const dt = Math.min(0.08, (now - last) / 1000)
      last = now
      phase += dt * 1.1
      const deg = Math.round(43 + 30 * Math.sin(phase))
      setField({ thetaDeg: deg })
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing])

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

  const collapseLatex =
    trigCase === 'sin'
      ? `\\sqrt{a^2 - x^2} = \\sqrt{a^2 - a^2\\sin^2\\theta} = \\sqrt{a^2\\cos^2\\theta} = \\textcolor{#F4D03F}{a\\cos\\theta}`
      : trigCase === 'tan'
        ? `\\sqrt{a^2 + x^2} = \\sqrt{a^2 + a^2\\tan^2\\theta} = \\sqrt{a^2\\sec^2\\theta} = \\textcolor{#F4D03F}{a\\sec\\theta}`
        : `\\sqrt{x^2 - a^2} = \\sqrt{a^2\\sec^2\\theta - a^2} = \\sqrt{a^2\\tan^2\\theta} = \\textcolor{#F4D03F}{a\\tan\\theta}`

  // Draw clean proportional SVG right triangle with crisp KaTeX overlay labels
  const W = 460
  const H = 280
  const baseW = 228
  const triH = Math.max(58, Math.min(180, baseW * Math.tan(rad) * 0.72))
  const x0 = 112
  const y0 = 232
  const x1 = x0 + baseW
  const y1 = y0
  const x2 = x1
  const y2 = y0 - triH

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-black">
      {/* Live 3-step Pythagorean Identity Collapse Bar */}
      <div className="px-3.5 py-2 border-b border-[#1a1a1a] bg-gradient-to-b from-[#070707] to-black flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div key={`ts-eq-${trigCase}`} className="overflow-x-auto no-scrollbar anim-term-pop">
          <KaTeXBlock math={collapseLatex} displayMode throttleMs={0} />
        </div>
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          className="h-6.5 px-2.5 rounded border inline-flex items-center gap-1 text-[10.5px] font-medium cursor-pointer shrink-0 transition-colors"
          style={{
            borderColor: playing ? '#58C4DD66' : '#303030',
            backgroundColor: playing ? '#58C4DD16' : '#111111',
            color: playing ? '#58C4DD' : '#ffffff',
          }}
        >
          {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
          <span>{playing ? 'Pause' : 'Sweep θ'}</span>
        </button>
      </div>

      <div className="flex-1 p-3.5 grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
        {/* Live Reference Right Triangle with KaTeX HTML labels */}
        <div className="relative w-full max-w-[460px] mx-auto" style={{ aspectRatio: `${W} / ${H}` }}>
          <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 w-full h-full">
            <polygon
              points={`${x0},${y0} ${x1},${y1} ${x2},${y2}`}
              fill="rgba(88, 196, 221, 0.06)"
            />
            <line x1={x0} y1={y0} x2={x1} y2={y1} stroke="#F4D03F" strokeWidth="2.5" strokeLinecap="round" />
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#58C4DD" strokeWidth="2.5" strokeLinecap="round" />
            <line x1={x0} y1={y0} x2={x2} y2={y2} stroke="#83C167" strokeWidth="2.5" strokeLinecap="round" />
            {/* Right angle square */}
            <polyline
              points={`${x1 - 14},${y1} ${x1 - 14},${y1 - 14} ${x1},${y1 - 14}`}
              fill="none"
              stroke="#666666"
              strokeWidth="1.5"
            />
            {/* Angle arc */}
            <path
              d={`M ${x0 + 40},${y0} A 40 40 0 0 0 ${x0 + 40 * Math.cos(Math.atan2(triH, baseW))},${y0 - 40 * Math.sin(Math.atan2(triH, baseW))}`}
              fill="none"
              stroke="#9A72AC"
              strokeWidth="2"
            />
          </svg>

          {/* Crisp KaTeX angle & side labels */}
          <div
            className="absolute -translate-y-1/2 text-[12px] whitespace-nowrap"
            style={{ left: `${((x0 + 48) / W) * 100}%`, top: `${((y0 - 16) / H) * 100}%`, color: '#9A72AC' }}
          >
            <KaTeXBlock math={`\\theta = ${thetaDeg}^\\circ`} throttleMs={0} />
          </div>
          <div
            className="absolute -translate-x-1/2 text-[12.5px] whitespace-nowrap"
            style={{ left: `${((x0 + x1) / 2 / W) * 100}%`, top: `${((y0 + 12) / H) * 100}%`, color: '#F4D03F' }}
          >
            <MathText text={`adj = ${c.adj}`} />
          </div>
          <div
            className="absolute -translate-y-1/2 text-[12.5px] whitespace-nowrap"
            style={{ left: `${((x1 + 12) / W) * 100}%`, top: `${((y1 + y2) / 2 / H) * 100}%`, color: '#58C4DD' }}
          >
            <MathText text={`opp = ${c.opp}`} />
          </div>
          <div
            className="absolute -translate-x-full -translate-y-1/2 text-[12.5px] whitespace-nowrap pr-2"
            style={{ left: `${((x0 + x2) / 2 / W) * 100}%`, top: `${((y0 + y2) / 2 - 14) / H * 100}%`, color: '#83C167' }}
          >
            <MathText text={`hyp = ${c.hyp}`} />
          </div>
        </div>

        {/* Live Algebraic Substitution Card */}
        <div className="space-y-3">
          <div className="rounded-lg border p-3.5 space-y-2" style={{ borderColor: '#1f1f1f', backgroundColor: '#050505' }}>
            <div className="text-[11px] text-[#808080]">
              <KaTeXBlock math={`a = ${a}`} throttleMs={0} />
            </div>
            <KaTeXBlock math={`\\textcolor{#58C4DD}{${c.sub}},\\quad \\textcolor{#83C167}{${c.dx}}`} displayMode throttleMs={0} />
            <KaTeXBlock math={`\\textcolor{#F4D03F}{${c.radical}} = \\textcolor{#F4D03F}{${c.simplified}}`} displayMode throttleMs={0} />
          </div>
          <div className="grid grid-cols-2 gap-2 text-[12px]">
            <div className="rounded border p-2.5 bg-[#050505]" style={{ borderColor: '#1f1f1f' }}>
              <div className="text-[#737373] text-[10.5px]"><KaTeXBlock math={'x(\\theta)'} throttleMs={0} /></div>
              <div className="font-mono-num text-[#58C4DD] font-semibold">{xVal.toFixed(3)}</div>
            </div>
            <div className="rounded border p-2.5 bg-[#050505]" style={{ borderColor: '#1f1f1f' }}>
              <div className="text-[#737373] text-[10.5px]"><KaTeXBlock math={c.radical} throttleMs={0} /></div>
              <div className="font-mono-num text-[#F4D03F] font-semibold">{radVal.toFixed(3)}</div>
            </div>
          </div>
          <p className="text-[12px] text-[#9a9a9a]">
            Restricted invertible domain:{' '}
            <strong className="text-white"><MathText text={c.domain} /></strong>. Read off every trig ratio from the triangle to substitute back in terms of{' '}
            <KaTeXBlock math={'x'} throttleMs={0} />.
          </p>
        </div>
      </div>
    </div>
  )
}

const TrigSubControls: React.FC = () => {
  const { trigCase, a, thetaDeg, setField } = useTrigSubStore()
  return (
    <div className="space-y-2.5">
      <div className="space-y-1.5">
        <div className="font-mono-num text-[10px] text-[#737373]">
          Radical Pattern
        </div>
        {(['sin', 'tan', 'sec'] as TrigCase[]).map((k) => (
          <VisualPresetButton
            key={k}
            active={trigCase === k}
            onClick={() => setField({ trigCase: k })}
            latex={CASES[k].radical}
            subLatex={CASES[k].sub}
            thumbnail={PresetIcons.triangle(k === 'sin' ? '#F4D03F' : k === 'tan' ? '#58C4DD' : '#83C167')}
          />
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
