import React, { useEffect, useState } from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { PresetIcons, VisualPresetButton } from '../../components/primitives/VisualPresetButton'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import { evalSequencePreset, type SequencePresetId } from '../../math/hustCalcExtras'

const PRESET_LIST: { id: SequencePresetId; latex: string; label: string }[] = [
  { id: 'euler-e', latex: '(1+\\tfrac{1}{n})^n', label: '→ e' },
  { id: 'alt-harmonic', latex: '\\frac{(-1)^n}{n}', label: '→ 0' },
  { id: 'heron-sqrt2', latex: 'x_{n+1}=\\tfrac{x_n+2/x_n}{2}', label: '→ √2' },
  { id: 'sin-bounded', latex: '\\sin n', label: 'BW bounded' },
  { id: 'harmonic-div', latex: 'H_n=\\sum\\tfrac{1}{k}', label: '→ ∞' },
]

interface SeqState {
  presetId: SequencePresetId
  nMax: number
  eps: number
  setField: (patch: Partial<SeqState>) => void
}

export const useSeqStore = create<SeqState>((set) => ({
  presetId: 'alt-harmonic',
  nMax: 24,
  eps: 0.15,
  setField: (patch) => set(patch),
}))

const SeqCanvas: React.FC = () => {
  const { presetId, nMax, eps } = useSeqStore()
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const res = evalSequencePreset(presetId, nMax, eps)
  const yCenter = res.limit !== null ? res.limit : presetId === 'harmonic-div' ? 2.2 : 0

  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(() => {
      const cur = useSeqStore.getState().nMax
      useSeqStore.getState().setField({ nMax: cur >= 45 ? 6 : cur + 1 })
    }, Math.round(280 / speed))
    return () => window.clearInterval(timer)
  }, [playing, speed])

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="px-3 py-1.5 border-b text-center" style={{ borderColor: '#1a1a1a' }}>
        <KaTeXBlock math={res.latex} displayMode throttleMs={0} />
      </div>

      <div className="flex-1 min-h-[260px]">
        <PlotCanvas2D
          key={presetId}
          initialScale={presetId === 'alt-harmonic' ? 120 : presetId === 'sin-bounded' ? 68 : 72}
          initialOffset={[nMax * 0.48, yCenter]}
          animation={{
            playing,
            onToggle: () => setPlaying((p) => !p),
            speed,
            onCycleSpeed: () => setSpeed((s) => (s === 0.5 ? 1 : s === 1 ? 2 : 0.5)),
            label: 'Add terms',
          }}
          legendItems={[
            { label: 'Terms a_n', style: 'sky' },
            ...(res.limit !== null ? [{ label: 'Limit L ± ε', style: 'emerald' as const }] : []),
            ...(res.firstNInsideEps !== null ? [{ label: 'N(ε)', style: 'amber' as const }] : []),
          ]}
          hudItems={[
            { label: 'Limit', value: res.limit !== null ? res.limit.toFixed(4) : 'None', accent: res.converges ? 'emerald' : 'rose' },
            { label: 'Tail spread', value: res.cauchyTailSpread.toFixed(4), accent: res.converges ? 'emerald' : 'amber' },
            ...(res.limit !== null
              ? [{ label: 'N(ε)', value: res.firstNInsideEps !== null ? String(res.firstNInsideEps) : `> ${nMax}`, accent: 'amber' as const }]
              : []),
          ]}
          draw={({ ctx, width, toScreen, toWorld }) => {
            const [wxMin] = toWorld(0, 0)
            const [wxMax] = toWorld(width, 0)

            // Shaded L ± ε band
            if (res.limit !== null) {
              const [, syTop] = toScreen(0, res.limit + eps)
              const [, syBot] = toScreen(0, res.limit - eps)
              ctx.save()
              ctx.fillStyle = 'rgba(131, 193, 103, 0.14)'
              ctx.fillRect(0, syTop, width, syBot - syTop)
              ctx.strokeStyle = '#83c167'
              ctx.lineWidth = 1.5
              ctx.setLineDash([6, 5])
              const [lx1, ly] = toScreen(wxMin, res.limit)
              const [lx2] = toScreen(wxMax, res.limit)
              ctx.beginPath()
              ctx.moveTo(lx1, ly)
              ctx.lineTo(lx2, ly)
              ctx.stroke()
              ctx.restore()
            }

            // N(ε) vertical marker
            if (res.firstNInsideEps !== null) {
              const [nx, nyTop] = toScreen(res.firstNInsideEps, yCenter + 2.5)
              const [, nyBot] = toScreen(res.firstNInsideEps, yCenter - 2.5)
              ctx.save()
              ctx.strokeStyle = '#f4d03f'
              ctx.lineWidth = 1.5
              ctx.setLineDash([4, 4])
              ctx.beginPath()
              ctx.moveTo(nx, nyTop)
              ctx.lineTo(nx, nyBot)
              ctx.stroke()
              ctx.restore()
            }

            // Term stems and points
            const baseVal = res.limit !== null ? res.limit : 0
            for (let i = 0; i < res.terms.length; i++) {
              const n = i + 1
              const val = res.terms[i]
              const [sx, sy] = toScreen(n, val)
              const [, sBase] = toScreen(n, baseVal)
              const inside = res.firstNInsideEps !== null && n >= res.firstNInsideEps

              ctx.strokeStyle = inside ? 'rgba(131, 193, 103, 0.35)' : 'rgba(88, 196, 221, 0.25)'
              ctx.lineWidth = 1.2
              ctx.beginPath()
              ctx.moveTo(sx, sBase)
              ctx.lineTo(sx, sy)
              ctx.stroke()

              ctx.beginPath()
              ctx.arc(sx, sy, 3.6, 0, Math.PI * 2)
              ctx.fillStyle = inside ? '#83c167' : '#58c4dd'
              ctx.fill()
            }
          }}
        />
      </div>

      <div className="px-3 py-1.5 border-t text-[12px] text-[#888888]" style={{ borderColor: '#1a1a1a' }}>
        {res.note}
      </div>
    </div>
  )
}

const SeqControls: React.FC = () => {
  const { presetId, nMax, eps, setField } = useSeqStore()
  return (
    <div className="space-y-2.5">
      <div className="space-y-1.5">
        <div className="text-[11.5px] text-[#737373]">Sequence</div>
        {PRESET_LIST.map((p) => (
          <VisualPresetButton
            key={p.id}
            compact
            active={presetId === p.id}
            onClick={() => setField({ presetId: p.id })}
            latex={p.latex}
            label={p.label}
            thumbnail={PresetIcons.dots(p.id === 'harmonic-div' ? '#FC6255' : p.id === 'sin-bounded' ? '#F4D03F' : '#83C167')}
          />
        ))}
      </div>

      <div className="space-y-3 pt-2 border-t" style={{ borderColor: '#1a1a1a' }}>
        <ScrubbableNumberInput label="Terms N" value={nMax} onChange={(v) => setField({ nMax: Math.round(v) })} step={1} min={8} max={40} precision={0} />
        <ScrubbableNumberInput label="Tolerance ε" value={eps} onChange={(v) => setField({ eps: v })} step={0.02} min={0.04} max={0.5} precision={2} />
      </div>
    </div>
  )
}

export const SequencesCauchyModule: MathModuleContract = {
  id: 'sequences-cauchy-bw',
  courseCode: 'MI1111E',
  title: 'Real sequences, Cauchy criterion & Bolzano–Weierstrass',
  kind: 'visual',
  beginnerSummary:
    'A sequence converges to L when every tail eventually stays trapped inside L ± ε. In complete spaces like ℝ, you do not even need to know L in advance: Cauchy sequences (whose terms cluster arbitrarily close to each other) always converge, and every bounded sequence contains a convergent subsequence.',
  formulaAnatomy: {
    title: 'Cauchy convergence criterion',
    fullLatex:
      '\\forall\\textcolor{#83C167}{\\varepsilon > 0}\\;\\exists\\textcolor{#F4D03F}{N}:\\; m,n \\ge \\textcolor{#F4D03F}{N} \\implies |\\textcolor{#58C4DD}{a_m - a_n}| < \\textcolor{#83C167}{\\varepsilon}',
    terms: [
      { id: 'seq-eps', latex: '\\varepsilon', color: 'green', label: 'Band width', meaning: 'Any positive tolerance around the tail cluster.' },
      { id: 'seq-n', latex: 'N', color: 'yellow', label: 'Threshold index', meaning: 'Point past which all remaining terms stay close together.' },
      { id: 'seq-diff', latex: 'a_m - a_n', color: 'blue', label: 'Tail spread', meaning: 'Distance between any two terms beyond index N.' },
    ],
  },
  workedDerivations: [
    {
      title: 'Why the harmonic series fails Cauchy',
      latex: 'H_{2n} - H_n = \\frac{1}{n+1} + \\cdots + \\frac{1}{2n} \\ge n \\cdot \\frac{1}{2n} = \\frac{1}{2}',
      explanation: 'Even though individual steps 1/n → 0, blocks of length n always add at least 1/2, so H_n cannot be Cauchy.',
    },
    {
      title: 'Monotone convergence for Euler’s sequence',
      latex: 'a_n = \\left(1 + \\frac{1}{n}\\right)^n < a_{n+1} < 3 \\implies \\lim_{n\\to\\infty} a_n = e',
      explanation: 'By completeness of ℝ, every increasing sequence with an upper bound converges to its supremum.',
    },
  ],
  guidedSteps: [
    { id: 'seq-1', prompt: 'Tighten ε on (−1)^n/n and observe how N(ε) jumps upward past 1/ε.', hint: 'Convergence requires all indices n ≥ N(ε) to remain inside the band.' },
    { id: 'seq-2', prompt: 'Compare sin(n) with harmonic partial sums H_n.', hint: 'sin(n) is bounded and admits convergent subsequences (Bolzano–Weierstrass), whereas H_n is unbounded.' },
  ],
  glossary: [
    { term: 'Cauchy sequence', plainEnglish: 'A sequence whose tail terms grow arbitrarily close to each other regardless of knowing the limit.' },
    { term: 'Bolzano–Weierstrass', plainEnglish: 'Every bounded sequence in ℝ (or ℝⁿ) has at least one convergent subsequence.' },
  ],
  theoryLatex: [
    'a_n \\to L \\iff \\forall\\varepsilon > 0\\;\\exists N:\\; n \\ge N \\implies |a_n - L| < \\varepsilon',
    '\\text{In } \\mathbb{R}:\\; (a_n) \\text{ converges} \\iff (a_n) \\text{ is Cauchy}',
  ],
  hypotheses: [
    'Shrinking consecutive gaps |a_{n+1} − a_n| → 0 does NOT imply convergence (counterexample: harmonic partial sums H_n).',
  ],
  CanvasComponent: SeqCanvas,
  ControlsComponent: SeqControls,
}
