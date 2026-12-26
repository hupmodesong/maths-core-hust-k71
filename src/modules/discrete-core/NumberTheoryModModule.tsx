import React, { useMemo } from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'

function extendedGcd(a: number, b: number): {
  gcd: number
  x: number
  y: number
  steps: { a: number; b: number; q: number; r: number }[]
} {
  const steps: { a: number; b: number; q: number; r: number }[] = []
  let oldR = Math.abs(Math.round(a))
  let r = Math.abs(Math.round(b))
  let oldS = 1
  let s = 0
  let oldT = 0
  let t = 1
  while (r !== 0) {
    const q = Math.floor(oldR / r)
    const rem = oldR - q * r
    steps.push({ a: oldR, b: r, q, r: rem })
    oldR = r
    r = rem
    const ns = oldS - q * s
    oldS = s
    s = ns
    const nt = oldT - q * t
    oldT = t
    t = nt
  }
  return { gcd: oldR, x: oldS, y: oldT, steps }
}

const useNtStore = create<{
  a: number
  b: number
  setField: (patch: Partial<{ a: number; b: number }>) => void
}>((set) => ({
  a: 35,
  b: 12,
  setField: (patch) => set(patch),
}))

const NumberTheoryCanvas: React.FC = () => {
  const { a, b } = useNtStore()
  const res = useMemo(() => extendedGcd(a, b), [a, b])
  const inv = res.gcd === 1 && a > 1 ? ((res.y % a) + a) % a : null

  return (
    <div className="flex-1 flex flex-col justify-center p-6 space-y-5">
      <div className="text-center">
        <KaTeXBlock
          math={`\\gcd(\\textcolor{#58C4DD}{${a}}, \\textcolor{#F4D03F}{${b}}) = \\textcolor{#83C167}{${res.gcd}} = (${res.x})\\cdot\\textcolor{#58C4DD}{${a}} + (${res.y})\\cdot\\textcolor{#F4D03F}{${b}}`}
          displayMode
          throttleMs={0}
        />
        {inv !== null && (
          <div className="font-mono-num text-xs text-[#83C167] mt-1">
            Modular inverse: {b}⁻¹ ≡ {inv} (mod {a})
          </div>
        )}
      </div>

      <div className="max-w-lg w-full mx-auto space-y-1.5">
        <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#666666]">
          Euclidean Division Trace
        </div>
        {res.steps.map((s, idx) => (
          <div
            key={idx}
            className="rounded border px-3.5 py-2 flex items-center justify-between font-mono-num text-xs"
            style={{ borderColor: '#1f1f1f' }}
          >
            <span className="text-[#737373]">Step {idx + 1}</span>
            <span className="text-white">
              {s.a} = <span className="text-[#58C4DD]">{s.q}</span>·{s.b} +{' '}
              <span className={s.r === 0 ? 'text-[#83C167]' : 'text-[#F4D03F]'}>{s.r}</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

const NumberTheoryControls: React.FC = () => {
  const { a, b, setField } = useNtStore()
  return (
    <div className="space-y-4">
      <ScrubbableNumberInput label="Modulus / a" value={a} min={2} max={120} step={1} onChange={(v) => setField({ a: Math.round(v) })} />
      <ScrubbableNumberInput label="Integer b" value={b} min={1} max={120} step={1} onChange={(v) => setField({ b: Math.round(v) })} />
    </div>
  )
}

export const NumberTheoryModModule: MathModuleContract = {
  id: 'number-theory-mod',
  courseCode: 'MI3010E',
  title: 'Modular Arithmetic, Euclid & Bézout',
  kind: 'algebraic-lab',
  beginnerSummary:
    "The Extended Euclidean Algorithm finds both gcd(a, b) and the exact Bézout integers (x, y) such that ax + by = gcd(a, b)—the mathematical core of RSA modular inverses.",
  formulaAnatomy: {
    title: "Bézout's Identity",
    fullLatex:
      '\\textcolor{#58C4DD}{a}x + \\textcolor{#F4D03F}{b}y = \\textcolor{#83C167}{\\gcd(a, b)}',
    terms: [
      { id: 'nt-a', latex: 'a', color: 'blue', label: 'Modulus', meaning: 'Often the modulus n in cryptography (ax ≡ 1 mod m).' },
      { id: 'nt-b', latex: 'b', color: 'yellow', label: 'Value', meaning: 'Has a modular inverse mod a iff gcd(a, b) = 1.' },
      { id: 'nt-g', latex: '\\gcd(a,b)', color: 'green', label: 'Greatest Common Divisor', meaning: 'Last nonzero remainder in the Euclidean division chain.' },
    ],
  },
  guidedSteps: [
    { id: 'nt-1', prompt: 'Try a = 35, b = 12 and confirm 12 × 3 ≡ 1 (mod 35).', hint: 'Bézout gives (−1)·35 + (3)·12 = 1, so y = 3 is the inverse of 12 mod 35.' },
  ],
  glossary: [
    { term: 'Coprime', symbol: '\\gcd(a,b)=1', plainEnglish: 'Sharing no prime factors; guarantees a modular inverse exists.' },
    { term: "Fermat's Little Theorem", symbol: 'a^{p-1}\\equiv 1 \\pmod p', plainEnglish: 'Fundamental identity for prime moduli used in RSA.' },
  ],
  theoryLatex: ['\\gcd(a,b) = \\gcd(b,\\; a\\bmod b)', 'ed \\equiv 1 \\pmod{\\varphi(N)}'],
  hypotheses: ['A modular inverse of b mod a exists if and only if gcd(a, b) = 1.'],
  CanvasComponent: NumberTheoryCanvas,
  ControlsComponent: NumberTheoryControls,
}
