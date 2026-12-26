import React, { useMemo } from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import {
  solvePartialFractions,
  type PartialFractionCase,
} from '../../math/calculusTechniques'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'

interface PfState {
  caseType: PartialFractionCase
  P: number
  Q: number
  R: number
  r1: number
  r2: number
  c: number
  showComponents: boolean
  setField: <K extends keyof PfState>(k: K, v: PfState[K]) => void
  applyPreset: (p: Partial<PfState>) => void
}

const usePfStore = create<PfState>((set) => ({
  caseType: 'distinct-linear',
  P: 1,
  Q: 5,
  R: 1,
  r1: 1,
  r2: -2,
  c: 1,
  showComponents: true,
  setField: (k, v) => set({ [k]: v } as Partial<PfState>),
  applyPreset: (p) => set(p),
}))

const PRESETS: { label: string; state: Partial<PfState> }[] = [
  {
    label: 'Distinct: (5x+1)/((x−1)(x+2))',
    state: { caseType: 'distinct-linear', P: 0, Q: 5, R: 1, r1: 1, r2: -2, c: 1 },
  },
  {
    label: 'Repeated: (x²+2x+3)/((x−1)(x+1)²)',
    state: { caseType: 'repeated-linear', P: 1, Q: 2, R: 3, r1: 1, r2: -1, c: 1 },
  },
  {
    label: 'Quadratic: (2x²−x+4)/((x−1)(x²+1))',
    state: { caseType: 'irreducible-quadratic', P: 2, Q: -1, R: 4, r1: 1, r2: -2, c: 1 },
  },
]

const PartialFractionsCanvas: React.FC = () => {
  const st = usePfStore()
  const res = useMemo(() => solvePartialFractions(st), [st])

  if (!res.valid) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 text-center">
        <div className="max-w-md rounded-lg border border-[#fc6255]/50 bg-[#fc6255]/10 px-5 py-4 text-sm text-[#fc6255]">
          {res.error}
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Live Symbolic Decomposition Strip */}
      <div
        className="px-4 py-3 border-b space-y-2 shrink-0 overflow-x-auto"
        style={{ borderColor: '#1f1f1f', backgroundColor: '#000000' }}
      >
        <div className="flex flex-wrap items-center justify-center gap-2 text-[1.02em]">
          <KaTeXBlock math={`${res.originalLatex} = ${res.decomposedLatex}`} throttleMs={0} />
        </div>
        <div className="text-center text-[0.9em] text-[#a3a3a3]">
          <KaTeXBlock math={`\\int ${res.originalLatex}\\,dx = ${res.antiderivativeLatex}`} throttleMs={0} />
        </div>
      </div>

      {/* Live Plot of Original R(x) & Colored Partial Fraction Components */}
      <div className="flex-1 min-h-[300px]">
        <PlotCanvas2D
          initialScale={56}
          initialOffset={[0, 0]}
          legendItems={[
            { label: 'R(x) total', style: 'solid' },
            ...res.evalParts.map((p, i) => ({
              label: p.label,
              style: (i === 0 ? 'sky' : i === 1 ? 'amber' : 'emerald') as 'sky' | 'amber' | 'emerald',
            })),
          ]}
          hudItems={[
            { label: 'A', value: res.coefficients.A.toFixed(3), accent: 'sky' },
            { label: 'B', value: res.coefficients.B.toFixed(3), accent: 'amber' },
            ...(st.caseType !== 'distinct-linear'
              ? [{ label: 'C', value: res.coefficients.C.toFixed(3), accent: 'emerald' as const }]
              : []),
          ]}
          draw={({ ctx, width, height, toScreen, toWorld }) => {
            const [wxMin] = toWorld(0, 0)
            const [wxMax] = toWorld(width, 0)

            // Vertical asymptotes (poles)
            ctx.save()
            ctx.setLineDash([4, 4])
            ctx.strokeStyle = '#fc625588'
            ctx.lineWidth = 1.2
            for (const pole of res.asymptotes) {
              const [px] = toScreen(pole, 0)
              ctx.beginPath()
              ctx.moveTo(px, 0)
              ctx.lineTo(px, height)
              ctx.stroke()
            }
            ctx.restore()

            const plotFn = (fn: (x: number) => number, color: string, lineWidth: number, alpha = 1) => {
              ctx.save()
              ctx.strokeStyle = color
              ctx.lineWidth = lineWidth
              ctx.globalAlpha = alpha
              ctx.beginPath()
              let drawing = false
              const samples = 520
              for (let i = 0; i <= samples; i++) {
                const x = wxMin + (i / samples) * (wxMax - wxMin)
                const y = fn(x)
                if (!Number.isFinite(y) || Math.abs(y) > 25) {
                  drawing = false
                  continue
                }
                const [sx, sy] = toScreen(x, y)
                if (!drawing) {
                  ctx.moveTo(sx, sy)
                  drawing = true
                } else {
                  ctx.lineTo(sx, sy)
                }
              }
              ctx.stroke()
              ctx.restore()
            }

            if (st.showComponents) {
              for (const part of res.evalParts) {
                plotFn(part.fn, part.color, 1.8, 0.85)
              }
            }
            plotFn(res.evalOriginal, '#ffffff', 2.4, 1)
          }}
        />
      </div>

      {/* Inline Step-by-Step Solver Strip */}
      <div
        className="border-t px-4 py-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5"
        style={{ borderColor: '#1f1f1f', backgroundColor: '#000000' }}
      >
        {res.steps.map((s, idx) => (
          <div
            key={s.title}
            className="rounded-md border px-3 py-2 space-y-1"
            style={{ borderColor: '#1a1a1a' }}
          >
            <div className="font-mono-num text-[9.5px] uppercase tracking-wider text-[#666666]">
              Step {idx + 1} · {s.title}
            </div>
            <div className="overflow-x-auto text-[0.86em]">
              <KaTeXBlock math={s.latex} throttleMs={0} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

const PartialFractionsControls: React.FC = () => {
  const st = usePfStore()
  const cases: { id: PartialFractionCase; label: string }[] = [
    { id: 'distinct-linear', label: 'Distinct Linear' },
    { id: 'repeated-linear', label: 'Repeated Linear' },
    { id: 'irreducible-quadratic', label: 'Quadratic Factor' },
  ]

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#666666]">
          Factorization Case
        </div>
        <div className="grid grid-cols-1 gap-1">
          {cases.map((c) => {
            const active = st.caseType === c.id
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => st.setField('caseType', c.id)}
                className="px-2.5 py-1.5 rounded-md border text-left text-[12px] cursor-pointer transition-colors"
                style={{
                  borderColor: active ? '#ffffff' : '#1f1f1f',
                  backgroundColor: active ? '#141414' : '#000000',
                  color: active ? '#ffffff' : '#a3a3a3',
                }}
              >
                {c.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#666666]">
          Worked Presets
        </div>
        <div className="space-y-1">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => st.applyPreset(p.state)}
              className="w-full px-2.5 py-1.5 rounded-md border text-left font-mono-num text-[10.5px] text-[#a3a3a3] hover:text-white hover:bg-[#141414] cursor-pointer transition-colors"
              style={{ borderColor: '#1f1f1f' }}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2 pt-1 border-t" style={{ borderColor: '#1f1f1f' }}>
        <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#666666]">
          Numerator Coefficients
        </div>
        {st.caseType !== 'distinct-linear' && (
          <ScrubbableNumberInput label="P (x²)" value={st.P} min={-8} max={8} step={0.5} onChange={(v) => st.setField('P', v)} />
        )}
        <ScrubbableNumberInput label="Q (x)" value={st.Q} min={-8} max={8} step={0.5} onChange={(v) => st.setField('Q', v)} />
        <ScrubbableNumberInput label="R (const)" value={st.R} min={-8} max={8} step={0.5} onChange={(v) => st.setField('R', v)} />
      </div>

      <div className="space-y-2 pt-1 border-t" style={{ borderColor: '#1f1f1f' }}>
        <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#666666]">
          Denominator Roots / Factor
        </div>
        <ScrubbableNumberInput label="r₁" value={st.r1} min={-4} max={4} step={0.5} onChange={(v) => st.setField('r1', v)} />
        {st.caseType !== 'irreducible-quadratic' ? (
          <ScrubbableNumberInput label="r₂" value={st.r2} min={-4} max={4} step={0.5} onChange={(v) => st.setField('r2', v)} />
        ) : (
          <ScrubbableNumberInput label="c (x²+c²)" value={st.c} min={0.5} max={4} step={0.5} onChange={(v) => st.setField('c', v)} />
        )}
      </div>

      <label className="flex items-center gap-2 text-[12px] text-[#a3a3a3] cursor-pointer pt-1">
        <input
          type="checkbox"
          checked={st.showComponents}
          onChange={(e) => st.setField('showComponents', e.target.checked)}
          className="accent-white"
        />
        Overlay colored partial fraction curves
      </label>
    </div>
  )
}

export const PartialFractionsModule: MathModuleContract = {
  id: 'partial-fractions',
  courseCode: 'MI1111E',
  title: 'Partial Fraction Decomposition',
  kind: 'algebraic-lab',
  beginnerSummary:
    'Split any proper rational function P(x)/Q(x) into a sum of elementary fractions whose integrals are instant logarithms and arctangents—and watch the colored curves sum back to the original curve.',
  formulaAnatomy: {
    title: 'Partial Fraction Decomposition Anatomy',
    fullLatex:
      '\\frac{P(x)}{\\textcolor{#9A72AC}{(x - r_1)(x - r_2)}} = \\frac{\\textcolor{#58C4DD}{A}}{x - r_1} + \\frac{\\textcolor{#F4D03F}{B}}{x - r_2} \\implies \\int = \\textcolor{#58C4DD}{A}\\ln|x-r_1| + \\textcolor{#F4D03F}{B}\\ln|x-r_2| + C',
    terms: [
      {
        id: 'pf-denom',
        latex: '(x-r_1)(x-r_2)',
        color: 'purple',
        label: 'Factored Denominator',
        meaning: 'Every real root gives a vertical asymptote (pole) of the rational function.',
        visualHint: 'Look at the dashed red vertical lines on the graph.',
      },
      {
        id: 'pf-A',
        latex: 'A',
        color: 'blue',
        label: 'Residue A',
        meaning: 'Found by Heaviside cover-up: plug x = r₁ into the remaining fraction.',
        visualHint: 'Controls the blue hyperbola A/(x − r₁) and log coefficient.',
      },
      {
        id: 'pf-B',
        latex: 'B',
        color: 'yellow',
        label: 'Residue B',
        meaning: 'Found by plugging x = r₂ into the remaining fraction after covering (x − r₂).',
        visualHint: 'Controls the yellow hyperbola B/(x − r₂) that sums with blue to give white R(x).',
      },
    ],
  },
  workedDerivations: [
    {
      title: 'Verify Properness (Long Division Check)',
      latex: '\\deg P(x) < \\deg Q(x)',
      explanation: 'Always confirm the numerator degree is strictly smaller than the denominator degree. If not, perform polynomial long division first and decompose only the remainder.',
    },
    {
      title: 'Match Each Factor Type to Its Template',
      latex: '\\frac{A}{x-r},\\quad \\frac{B_1}{x-r} + \\dots + \\frac{B_k}{(x-r)^k},\\quad \\frac{Cx + D}{x^2 + bx + c}',
      explanation: 'Distinct linear factors take one constant, repeated linear factors take every power 1..k, and irreducible quadratics take a linear numerator Cx + D.',
    },
    {
      title: 'Integrate Each Piece Directly',
      latex: '\\int \\frac{dx}{x-r} = \\ln|x-r|,\\quad \\int \\frac{dx}{(x-r)^2} = -\\frac{1}{x-r},\\quad \\int \\frac{dx}{x^2+c^2} = \\frac{1}{c}\\arctan\\!\\left(\\frac{x}{c}\\right)',
      explanation: 'Every real rational integral breaks down into just three elementary primitives: logs, negative powers, and arctangent.',
    },
  ],
  guidedSteps: [
    {
      id: 'pf-1',
      prompt: 'Load the Distinct preset and verify that A = 2 and B = 3 satisfy 2(x+2) + 3(x−1) = 5x+1.',
      hint: 'Check x = 1: (5(1)+1)/(1+2) = 6/3 = 2. Check x = −2: (−10+1)/(−2−1) = −9/−3 = 3.',
    },
    {
      id: 'pf-2',
      prompt: 'Switch to Repeated Linear and compare the blue, yellow, and green curves near the double pole x = −1.',
      hint: 'Notice the green 1/(x+1)² term stays positive on both sides of x = −1 and integrates to a power, not a log.',
    },
    {
      id: 'pf-3',
      prompt: 'Switch to Quadratic Factor and increase c from 1 to 3. Watch the arctan term shrink while the curve widens.',
      hint: 'The constant C over (x²+c²) integrates to (C/c) arctan(x/c).',
    },
  ],
  glossary: [
    { term: 'Proper Fraction', symbol: '\\deg P < \\deg Q', plainEnglish: 'Degree of numerator is strictly smaller than denominator; required before splitting.' },
    { term: 'Heaviside Cover-Up', symbol: 'A = \\lim_{x\\to r_1}(x-r_1)R(x)', plainEnglish: 'Shortcut to find linear-pole coefficients by hiding (x − r) and plugging in x = r.' },
    { term: 'Irreducible Quadratic', symbol: 'b^2 - 4ac < 0', plainEnglish: 'Quadratic factor with no real roots, requiring numerator Bx + C.' },
    { term: 'Double Pole', symbol: '(x-r)^2', plainEnglish: 'Repeated linear factor that produces both 1/(x−r) and 1/(x−r)² terms.' },
  ],
  theoryLatex: [
    '\\frac{Px+Q}{(x-r_1)(x-r_2)} = \\frac{A}{x-r_1} + \\frac{B}{x-r_2}',
    '\\frac{Px^2+Qx+R}{(x-r_1)(x^2+c^2)} = \\frac{A}{x-r_1} + \\frac{Bx+C}{x^2+c^2}',
  ],
  hypotheses: [
    'Always run polynomial long division first whenever deg(P) ≥ deg(Q).',
    'Every real polynomial factors uniquely into linear and irreducible quadratic factors (Fundamental Theorem of Algebra).',
    'For repeated factors (x − r)^k, omit none of the intermediate powers 1, 2, …, k.',
  ],
  CanvasComponent: PartialFractionsCanvas,
  ControlsComponent: PartialFractionsControls,
}
