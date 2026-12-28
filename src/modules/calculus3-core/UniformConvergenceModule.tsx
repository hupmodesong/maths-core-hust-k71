import React, { useEffect, useState } from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import { evalUniformConvPreset, type UniformConvPresetId } from '../../math/hustCalcExtras'

const PRESET_LIST: { id: UniformConvPresetId; label: string }[] = [
  { id: 'xn-power', label: 'x^n on [0, 1] (non-uniform)' },
  { id: 'sliding-bump', label: 'nx / (1 + n²x²) (non-uniform)' },
  { id: 'sin-over-n', label: 'sin(nπx) / n (uniform)' },
]

interface UcState {
  presetId: UniformConvPresetId
  n: number
  eps: number
  setField: (patch: Partial<UcState>) => void
}

export const useUcStore = create<UcState>((set) => ({
  presetId: 'xn-power',
  n: 6,
  eps: 0.25,
  setField: (patch) => set(patch),
}))

const UcCanvas: React.FC = () => {
  const { presetId, n, eps } = useUcStore()
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const res = evalUniformConvPreset(presetId, n)

  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(() => {
      const cur = useUcStore.getState().n
      useUcStore.getState().setField({ n: cur >= 30 ? 1 : cur + 1 })
    }, Math.round(320 / speed))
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
          initialScale={220}
          initialOffset={[0.5, 0.35]}
          animation={{
            playing,
            onToggle: () => setPlaying((p) => !p),
            speed,
            onCycleSpeed: () => setSpeed((s) => (s === 0.5 ? 1 : s === 1 ? 2 : 0.5)),
            label: 'n → ∞',
          }}
          legendItems={[
            { label: `f_${n}(x)`, style: 'sky' },
            { label: 'Pointwise limit f(x)', style: 'amber' },
            { label: 'ε-tube', style: 'emerald' },
          ]}
          hudItems={[
            { label: '‖f_n − f‖_∞', value: res.supError.toFixed(3), accent: res.uniform ? 'emerald' : 'rose' },
            { label: 'Uniform?', value: res.uniform ? 'Yes' : 'No', accent: res.uniform ? 'emerald' : 'rose' },
            { label: '∫₀¹ f_n dx', value: res.intFn.toFixed(4), accent: 'sky' },
            { label: '∫₀¹ f dx', value: res.intLim.toFixed(4), accent: 'amber' },
          ]}
          draw={({ ctx, toScreen }) => {
            // Shaded ε-tube around y = 0 on [0, 1]
            const [x0, yTop] = toScreen(0, eps)
            const [x1, yBot] = toScreen(1, -eps)
            ctx.save()
            ctx.fillStyle = 'rgba(131, 193, 103, 0.14)'
            ctx.fillRect(x0, yTop, x1 - x0, yBot - yTop)
            ctx.restore()

            // Pointwise limit f(x) = 0 dashed
            const [lx0, ly0] = toScreen(0, 0)
            const [lx1] = toScreen(1, 0)
            ctx.save()
            ctx.strokeStyle = '#f4d03f'
            ctx.lineWidth = 2
            ctx.setLineDash([6, 5])
            ctx.beginPath()
            ctx.moveTo(lx0, ly0)
            ctx.lineTo(lx1, ly0)
            ctx.stroke()
            ctx.restore()

            // f_n(x)
            ctx.save()
            ctx.strokeStyle = '#58c4dd'
            ctx.lineWidth = 2.6
            ctx.beginPath()
            for (let i = 0; i <= 260; i++) {
              const x = i / 260
              const [sx, sy] = toScreen(x, res.evalFn(x))
              if (i === 0) ctx.moveTo(sx, sy)
              else ctx.lineTo(sx, sy)
            }
            ctx.stroke()
            ctx.restore()

            // Jump dot at (1, 1) for x^n
            if (presetId === 'xn-power') {
              const [px, py] = toScreen(1, 1)
              ctx.beginPath()
              ctx.arc(px, py, 5, 0, Math.PI * 2)
              ctx.fillStyle = '#f4d03f'
              ctx.fill()
            }
          }}
        />
      </div>
    </div>
  )
}

const UcControls: React.FC = () => {
  const { presetId, n, eps, setField } = useUcStore()
  return (
    <div className="space-y-2.5">
      <div className="space-y-1.5">
        <div className="text-[11.5px] text-[#737373]">Function sequence</div>
        {PRESET_LIST.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setField({ presetId: p.id })}
            className="w-full px-3 py-2 rounded-md border text-left text-[12px] cursor-pointer transition-colors"
            style={{
              borderColor: presetId === p.id ? '#ffffff' : '#1f1f1f',
              backgroundColor: presetId === p.id ? '#141414' : '#000000',
              color: presetId === p.id ? '#ffffff' : '#a3a3a3',
            }}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="space-y-3 pt-2 border-t" style={{ borderColor: '#1a1a1a' }}>
        <ScrubbableNumberInput label="Index n" value={n} onChange={(v) => setField({ n: Math.round(v) })} step={1} min={1} max={30} precision={0} />
        <ScrubbableNumberInput label="Tube ε" value={eps} onChange={(v) => setField({ eps: v })} step={0.05} min={0.05} max={0.6} precision={2} />
      </div>
    </div>
  )
}

export const UniformConvergenceModule: MathModuleContract = {
  id: 'uniform-convergence',
  courseCode: 'MI1131E',
  title: 'Pointwise vs. uniform convergence',
  kind: 'visual',
  beginnerSummary:
    'Pointwise convergence checks each x separately, allowing a narrow spike to escape forever. Uniform convergence forces the entire graph of f_n to fit simultaneously inside the ε-tube around f, preserving continuity and permitting limit–integral interchange.',
  formulaAnatomy: {
    title: 'Uniform convergence in sup-norm',
    fullLatex:
      'f_n \\rightrightarrows f \\iff \\lim_{n\\to\\infty}\\sup_{x\\in D}\\,|\\textcolor{#58C4DD}{f_n(x)} - \\textcolor{#F4D03F}{f(x)}| = \\textcolor{#83C167}{0}',
    terms: [
      { id: 'uc-fn', latex: 'f_n(x)', color: 'blue', label: 'Approximation', meaning: 'Must stay inside the ε-tube across every x at once.' },
      { id: 'uc-f', latex: 'f(x)', color: 'yellow', label: 'Limit function', meaning: 'Guaranteed continuous if f_n are continuous and convergence is uniform.' },
      { id: 'uc-0', latex: '0', color: 'green', label: 'Zero sup error', meaning: 'Worst-case vertical gap over the whole domain collapses.' },
    ],
  },
  workedDerivations: [
    {
      title: 'Why f_n(x) = x^n fails uniform convergence on [0, 1]',
      latex: '\\sup_{x\\in[0,1)} |x^n - 0| = 1 \\not\\to 0',
      explanation: 'Even for huge n, continuous functions x^n converge pointwise to a discontinuous step limit, proving convergence cannot be uniform.',
    },
    {
      title: 'Weierstrass M-test for function series',
      latex: '|u_n(x)| \\le M_n \\text{ and } \\sum M_n < \\infty \\implies \\sum u_n(x) \\text{ converges uniformly}',
      explanation: 'Majorizing by a convergent numeric series immediately justifies term-by-term integration.',
    },
  ],
  guidedSteps: [
    { id: 'uc-1', prompt: 'Increase n on x^n and on nx/(1+n²x²) and notice the maximum error never leaves the tube.', hint: 'The sliding bump peak stays at height 0.5 while marching toward x = 0.' },
    { id: 'uc-2', prompt: 'Switch to sin(nπx)/n and confirm the entire wave collapses inside the green ε-tube.', hint: 'Here ‖f_n − 0‖_∞ = 1/n → 0.' },
  ],
  glossary: [
    { term: 'Sup-norm', symbol: '\\|g\\|_\\infty = \\sup|g(x)|', plainEnglish: 'Worst-case vertical distance over the entire domain.' },
    { term: 'Weierstrass M-test', plainEnglish: 'Sufficient test proving uniform convergence of a series of functions.' },
  ],
  theoryLatex: [
    'f_n \\rightrightarrows f \\text{ and } f_n \\in C([a,b]) \\implies f \\in C([a,b]) \\text{ and } \\lim\\int_a^b f_n = \\int_a^b f',
    '\\sup_{x\\in D}|f_n(x) - f(x)| \\to 0',
  ],
  hypotheses: [
    'Uniform convergence alone does NOT allow interchanging limit and derivative; uniform convergence of f_n′ is required.',
  ],
  CanvasComponent: UcCanvas,
  ControlsComponent: UcControls,
}
