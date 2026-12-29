import React, { useEffect, useMemo, useState } from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'

type SeriesId = 'pseries' | 'geometric' | 'alternating' | 'harmonic'

export const useSeriesStore = create<{
  id: SeriesId
  p: number
  r: number
  N: number
  setField: (patch: Partial<{ id: SeriesId; p: number; r: number; N: number }>) => void
}>((set) => ({
  id: 'pseries',
  p: 1.5,
  r: 0.7,
  N: 25,
  setField: (patch) => set(patch),
}))

const SeriesCanvas: React.FC = () => {
  const { id, p, r, N, setField } = useSeriesStore()
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(() => {
      const cur = useSeriesStore.getState().N
      setField({ N: cur >= 40 ? 2 : cur + 1 })
    }, Math.max(80, Math.round(280 / speed)))
    return () => window.clearInterval(timer)
  }, [playing, speed, setField])
  const { terms, partials, status } = useMemo(() => {
    const a: number[] = []
    const s: number[] = []
    let acc = 0
    for (let n = 1; n <= N; n++) {
      let an = 0
      if (id === 'pseries') an = 1 / Math.pow(n, p)
      else if (id === 'harmonic') an = 1 / n
      else if (id === 'geometric') an = Math.pow(r, n - 1)
      else an = (n % 2 === 1 ? 1 : -1) / n
      acc += an
      a.push(an)
      s.push(acc)
    }
    const conv =
      id === 'geometric'
        ? Math.abs(r) < 1
        : id === 'pseries'
          ? p > 1
          : id === 'alternating'
            ? true
            : false
    return { terms: a, partials: s, status: conv ? 'Converges' : 'Diverges' }
  }, [id, p, r, N])

  return (
    <div className="flex-1 min-h-[380px]">
      <PlotCanvas2D
        initialScale={36}
        initialOffset={[12, 1.5]}
        enableHoverProbe
        animation={{
          playing,
          onToggle: () => setPlaying((p) => !p),
          speed,
          onCycleSpeed: () => setSpeed((s) => (s === 0.5 ? 1 : s === 1 ? 2 : 0.5)),
          label: 'N',
        }}
        hudItems={[
          { label: 'Test verdict', value: status, accent: status === 'Converges' ? 'emerald' : 'rose' },
          { label: `Partial S_${N}`, value: partials[partials.length - 1].toFixed(4), accent: 'sky' },
          { label: `Term a_${N}`, value: terms[terms.length - 1].toFixed(4), accent: 'amber' },
        ]}
        legendItems={[
          { label: 'Partial sums S_N', style: 'sky' },
          { label: 'Terms a_n', style: 'amber' },
        ]}
        draw={({ ctx, toScreen }) => {
          // Draw a_n bars
          ctx.save()
          ctx.strokeStyle = '#f4d03f'
          ctx.lineWidth = 2
          terms.forEach((an, idx) => {
            const n = idx + 1
            const [bx, by0] = toScreen(n, 0)
            const [, by1] = toScreen(n, an)
            ctx.beginPath()
            ctx.moveTo(bx, by0)
            ctx.lineTo(bx, by1)
            ctx.stroke()
          })

          // Draw S_N curve
          ctx.strokeStyle = '#58c4dd'
          ctx.lineWidth = 2.4
          ctx.beginPath()
          partials.forEach((sn, idx) => {
            const [sx, sy] = toScreen(idx + 1, sn)
            if (idx === 0) ctx.moveTo(sx, sy)
            else ctx.lineTo(sx, sy)
          })
          ctx.stroke()
          partials.forEach((sn, idx) => {
            const [sx, sy] = toScreen(idx + 1, sn)
            ctx.fillStyle = '#58c4dd'
            ctx.beginPath()
            ctx.arc(sx, sy, 2.8, 0, Math.PI * 2)
            ctx.fill()
          })
          ctx.restore()
        }}
      />
    </div>
  )
}

const SeriesControls: React.FC = () => {
  const { id, p, r, N, setField } = useSeriesStore()
  const list: { id: SeriesId; label: string }[] = [
    { id: 'pseries', label: 'p-Series: Σ 1/nᵖ' },
    { id: 'harmonic', label: 'Harmonic: Σ 1/n' },
    { id: 'geometric', label: 'Geometric: Σ rⁿ⁻¹' },
    { id: 'alternating', label: 'Alternating: Σ (−1)ⁿ⁻¹/n' },
  ]
  return (
    <div className="space-y-2.5">
      <div className="space-y-1">
        {list.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setField({ id: s.id })}
            className="w-full px-2.5 py-1.5 rounded border text-left font-mono-num text-[11px] cursor-pointer"
            style={{
              borderColor: id === s.id ? '#ffffff' : '#1f1f1f',
              backgroundColor: id === s.id ? '#141414' : '#000000',
              color: id === s.id ? '#ffffff' : '#a3a3a3',
            }}
          >
            {s.label}
          </button>
        ))}
      </div>
      {id === 'pseries' && <ScrubbableNumberInput label="Exponent p" value={p} min={0.4} max={3.0} step={0.1} onChange={(v) => setField({ p: v })} />}
      {id === 'geometric' && <ScrubbableNumberInput label="Ratio r" value={r} min={-1.15} max={1.15} step={0.05} onChange={(v) => setField({ r: v })} />}
      <ScrubbableNumberInput label="Terms N" value={N} min={5} max={45} step={1} onChange={(v) => setField({ N: Math.round(v) })} />
    </div>
  )
}

export const SeriesConvergenceModule: MathModuleContract = {
  id: 'series-convergence',
  courseCode: 'MI1131E',
  title: 'Infinite Series & Convergence Tests',
  kind: 'visual',
  beginnerSummary:
    'A series converges if and only if its sequence of partial sums S_N approaches a finite horizontal ceiling. Compare harmonic divergence with alternating harmonic convergence to ln(2).',
  formulaAnatomy: {
    title: 'Ratio Test & Partial Sums',
    fullLatex:
      'S_N = \\sum_{n=1}^N \\textcolor{#F4D03F}{a_n},\\qquad L = \\lim_{n\\to\\infty}\\left|\\frac{\\textcolor{#58C4DD}{a_{n+1}}}{a_n}\\right|',
    terms: [
      { id: 'sc-an', latex: 'a_n', color: 'yellow', label: 'General Term', meaning: 'Must approach 0 (necessary, NOT sufficient for convergence!).' },
      { id: 'sc-r', latex: 'a_{n+1}/a_n', color: 'blue', label: 'Ratio Test Limit', meaning: 'L < 1 converges absolutely, L > 1 diverges, L = 1 is inconclusive.' },
    ],
  },
  guidedSteps: [
    { id: 'sc-1', prompt: 'Inspect Alternating Harmonic and watch S_N bounce above and below ln(2) ≈ 0.693.', hint: 'Alternating terms trap the true sum between every consecutive pair of partial sums.' },
  ],
  glossary: [
    { term: 'Absolute Convergence', symbol: '\\sum |a_n| < \\infty', plainEnglish: 'Strongest convergence; allows rearranging terms freely.' },
    { term: 'Conditional Convergence', plainEnglish: 'Σ a_n converges while Σ |a_n| diverges (e.g., alternating harmonic).' },
  ],
  theoryLatex: [
    '\\sum_{n=0}^\\infty r^n = \\frac{1}{1-r} \\quad (|r|<1)',
    '\\sum_{n=1}^\\infty \\frac{1}{n^p} < \\infty \\iff p > 1',
  ],
  hypotheses: ['The divergence test proves divergence if a_n ↛ 0, but can never prove convergence.'],
  CanvasComponent: SeriesCanvas,
  ControlsComponent: SeriesControls,
}
