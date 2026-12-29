import React, { useMemo } from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'

export const useRecStore = create<{
  c1: number
  c2: number
  setField: (patch: Partial<{ c1: number; c2: number }>) => void
}>((set) => ({
  c1: 1,
  c2: 1,
  setField: (patch) => set(patch),
}))

const RecurrenceCanvas: React.FC = () => {
  const { c1, c2 } = useRecStore()
  const { seq, disc, rootText } = useMemo(() => {
    const out = [0, 1]
    for (let i = 2; i <= 14; i++) {
      out.push(c1 * out[i - 1] + c2 * out[i - 2])
    }
    const d = c1 * c1 + 4 * c2
    let rt = ''
    if (d >= 0) {
      const r1 = (c1 + Math.sqrt(d)) / 2
      const r2 = (c1 - Math.sqrt(d)) / 2
      rt = `r₁=${r1.toFixed(2)}, r₂=${r2.toFixed(2)}`
    } else {
      rt = `complex (Δ=${d.toFixed(2)})`
    }
    return { seq: out, disc: d, rootText: rt }
  }, [c1, c2])

  const maxVal = Math.max(1, ...seq.map((v) => Math.abs(v)))

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="px-3 py-1.5 border-b text-center" style={{ borderColor: '#1f1f1f' }}>
        <KaTeXBlock
          math={`a_n = \\textcolor{#58C4DD}{${c1}}a_{n-1} + \\textcolor{#F4D03F}{${c2}}a_{n-2} \\implies r^2 - (${c1})r - (${c2}) = 0`}
          displayMode
          throttleMs={0}
        />
      </div>
      <div className="flex-1 min-h-[300px]">
        <PlotCanvas2D
          initialScale={34}
          initialOffset={[7, 2]}
          hudItems={[
            { label: 'Roots', value: rootText, accent: disc >= 0 ? 'emerald' : 'amber' },
            { label: 'a₁₀', value: String(Math.round(seq[10])), accent: 'sky' },
          ]}
          draw={({ ctx, toScreen }) => {
            ctx.save()
            seq.forEach((v, n) => {
              const scaled = (v / maxVal) * 5
              const [bx, by0] = toScreen(n, 0)
              const [, by1] = toScreen(n, scaled)
              ctx.strokeStyle = '#58c4dd'
              ctx.lineWidth = 6
              ctx.beginPath()
              ctx.moveTo(bx, by0)
              ctx.lineTo(bx, by1)
              ctx.stroke()
            })
            ctx.restore()
          }}
        />
      </div>
    </div>
  )
}

const RecurrenceControls: React.FC = () => {
  const { c1, c2, setField } = useRecStore()
  return (
    <div className="space-y-2.5">
      <ScrubbableNumberInput label="c₁ (a_{n-1})" value={c1} min={-2} max={3} step={0.5} onChange={(v) => setField({ c1: v })} />
      <ScrubbableNumberInput label="c₂ (a_{n-2})" value={c2} min={-2} max={2} step={0.5} onChange={(v) => setField({ c2: v })} />
      <button
        type="button"
        onClick={() => setField({ c1: 1, c2: 1 })}
        className="w-full px-2.5 py-1.5 rounded border border-[#1f1f1f] font-mono-num text-[11px] text-[#a3a3a3] hover:text-white hover:bg-[#141414] cursor-pointer"
      >
        Fibonacci (c₁=1, c₂=1)
      </button>
    </div>
  )
}

export const CombinatoricsRecurrenceModule: MathModuleContract = {
  id: 'combinatorics-recurrence',
  courseCode: 'MI3010E',
  title: 'Combinatorics & Recurrence Relations',
  kind: 'algebraic-lab',
  beginnerSummary:
    'Solve linear recurrence relations like Fibonacci by finding the roots of the characteristic polynomial r² − c₁r − c₂ = 0—the discrete cousin of linear ODEs.',
  formulaAnatomy: {
    title: 'Second-Order Linear Recurrence',
    fullLatex:
      'a_n = \\textcolor{#58C4DD}{c_1}a_{n-1} + \\textcolor{#F4D03F}{c_2}a_{n-2} \\implies a_n = A\\,\\textcolor{#83C167}{r_1^n} + B\\,\\textcolor{#FC6255}{r_2^n}',
    terms: [
      { id: 'rec-c1', latex: 'c_1, c_2', color: 'blue', label: 'Weights', meaning: 'Coefficients combining the two previous terms.' },
      { id: 'rec-r1', latex: 'r_1, r_2', color: 'green', label: 'Characteristic Roots', meaning: 'Dominant root |r₁| controls asymptotic exponential growth.' },
    ],
  },
  guidedSteps: [
    { id: 'rec-1', prompt: 'Keep Fibonacci (c₁=1, c₂=1) and verify the dominant root is the golden ratio φ ≈ 1.618.', hint: 'r = (1 + √5)/2 ≈ 1.61803.' },
  ],
  glossary: [
    { term: 'Inclusion-Exclusion', symbol: '|A\\cup B|=|A|+|B|-|A\\cap B|', plainEnglish: 'Exact counting rule subtracting overlapping subsets.' },
    { term: 'Generating Function', symbol: '\\sum a_n x^n', plainEnglish: 'Encodes an entire sequence as a formal power series.' },
  ],
  theoryLatex: ['F_n = \\frac{\\varphi^n - \\psi^n}{\\sqrt{5}},\\quad \\varphi = \\frac{1+\\sqrt{5}}{2}'],
  hypotheses: ['For a repeated characteristic root r₁ = r₂ = r, the general solution becomes (A + Bn) rⁿ.'],
  CanvasComponent: RecurrenceCanvas,
  ControlsComponent: RecurrenceControls,
}
