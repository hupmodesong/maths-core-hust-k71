import React, { useEffect, useMemo, useState } from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { evaluateImproperPIntegral } from '../../math/calculusTechniques'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { PresetIcons, VisualPresetButton } from '../../components/primitives/VisualPresetButton'

export const useImpStore = create<{
  type: 'type1' | 'type2'
  p: number
  bound: number
  setField: (patch: Partial<{ type: 'type1' | 'type2'; p: number; bound: number }>) => void
}>((set) => ({
  type: 'type1',
  p: 1.5,
  bound: 8,
  setField: (patch) => set(patch),
}))

const ImproperIntegralsCanvas: React.FC = () => {
  const { type, p, bound, setField } = useImpStore()
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  useEffect(() => {
    if (!playing) return
    let raf = 0
    let last = performance.now()
    const step = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      const cur = useImpStore.getState()
      if (cur.type === 'type1') {
        const next = cur.bound + dt * 3.0 * speed
        setField({ bound: next > 20 ? 1.5 : next })
      } else {
        const next = cur.bound - dt * 0.25 * speed
        setField({ bound: next < 0.02 ? 0.9 : next })
      }
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [playing, speed, setField])
  const res = useMemo(() => evaluateImproperPIntegral(p, bound, type), [p, bound, type])
  const area = res.partialArea(bound)

  return (
    <div className="flex-1 min-h-[380px]">
      <PlotCanvas2D
        initialScale={52}
        initialOffset={type === 'type1' ? [4, 1.2] : [0.9, 2.2]}
        enableHoverProbe
        dragHandles={[
          {
            id: 'imp-bound',
            x: bound,
            y: 0,
            color: 'amber',
            label: type === 'type1' ? 'b' : 'a',
            axisLock: 'x',
            onDrag: (wx) => {
              const clamped =
                type === 'type1'
                  ? Math.max(1.2, Math.min(20, Math.round(wx * 10) / 10))
                  : Math.max(0.02, Math.min(0.95, Math.round(wx * 100) / 100))
              setField({ bound: clamped })
            },
          },
        ]}
        animation={{
          playing,
          onToggle: () => setPlaying((p) => !p),
          speed,
          onCycleSpeed: () => setSpeed((s) => (s === 0.5 ? 1 : s === 1 ? 2 : 0.5)),
          label: type === 'type1' ? 'b→∞' : 'a→0',
        }}
        hudItems={[
          { label: 'Status', value: res.converges ? 'Converges' : 'Diverges', accent: res.converges ? 'emerald' : 'rose' },
          { label: 'Partial Area', value: area.toFixed(4), accent: 'sky' },
          { label: 'Exact Limit', value: res.converges ? res.value.toFixed(4) : '+∞', accent: res.converges ? 'amber' : 'rose' },
        ]}
        legendItems={[
          { label: '1 / xᵖ', style: 'sky' },
          { label: 'Shaded accumulation', style: 'fill' },
        ]}
        draw={({ ctx, width, toScreen, toWorld }) => {
          const [wxMin] = toWorld(0, 0)
          const [wxMax] = toWorld(width, 0)

          // Shaded area
          const lo = type === 'type1' ? 1 : Math.max(0.01, bound)
          const hi = type === 'type1' ? bound : 1
          ctx.save()
          ctx.fillStyle = res.converges ? 'rgba(88,196,221,0.2)' : 'rgba(252,98,85,0.22)'
          ctx.beginPath()
          const [sx0, sy0] = toScreen(lo, 0)
          ctx.moveTo(sx0, sy0)
          for (let i = 0; i <= 220; i++) {
            const x = lo + (i / 220) * (hi - lo)
            const y = Math.min(20, Math.pow(x, -p))
            const [sx, sy] = toScreen(x, y)
            ctx.lineTo(sx, sy)
          }
          const [sx1, sy1] = toScreen(hi, 0)
          ctx.lineTo(sx1, sy1)
          ctx.closePath()
          ctx.fill()
          ctx.restore()

          // Curve 1/x^p
          ctx.save()
          ctx.strokeStyle = '#58c4dd'
          ctx.lineWidth = 2.4
          ctx.beginPath()
          let on = false
          for (let i = 0; i <= 400; i++) {
            const x = Math.max(0.015, wxMin + (i / 400) * (wxMax - wxMin))
            const y = Math.pow(x, -p)
            if (!Number.isFinite(y) || y > 25) {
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
        }}
      />
    </div>
  )
}

const ImproperIntegralsControls: React.FC = () => {
  const { type, p, bound, setField } = useImpStore()
  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 gap-1.5">
        <VisualPresetButton
          compact
          active={type === 'type1'}
          onClick={() => setField({ type: 'type1', bound: 8 })}
          latex={'\\int_1^b \\frac{dx}{x^p}'}
          thumbnail={PresetIcons.areaFill('#58C4DD')}
        />
        <VisualPresetButton
          compact
          active={type === 'type2'}
          onClick={() => setField({ type: 'type2', bound: 0.08 })}
          latex={'\\int_\\varepsilon^1 \\frac{dx}{x^p}'}
          thumbnail={PresetIcons.asymptote('#FC6255')}
          accentColor="#FC6255"
        />
      </div>
      <ScrubbableNumberInput label="Exponent p" value={p} min={0.2} max={3.5} step={0.1} onChange={(v) => setField({ p: v })} />
      {type === 'type1' ? (
        <ScrubbableNumberInput label="Upper b" value={bound} min={1.5} max={40} step={0.5} onChange={(v) => setField({ bound: v })} />
      ) : (
        <ScrubbableNumberInput label="Lower ε" value={bound} min={0.01} max={0.9} step={0.01} onChange={(v) => setField({ bound: v })} />
      )}
      <div className="rounded-md border p-3 text-[12px] text-[#a3a3a3] leading-relaxed" style={{ borderColor: '#1f1f1f' }}>
        {type === 'type1'
          ? 'Type I tail integral converges iff p > 1. At p = 1 (harmonic tail 1/x), ln(b) grows forever.'
          : 'Type II singularity integral at x = 0 converges iff p < 1. The rules flip!'}
      </div>
    </div>
  )
}

export const ImproperIntegralsModule: MathModuleContract = {
  id: 'improper-integrals',
  courseCode: 'MI1111E',
  title: 'Improper Integrals & p-Test Convergence',
  kind: 'visual',
  beginnerSummary:
    'An unbounded interval or a vertical asymptote encloses a finite area if and only if the integrand decays faster than the critical boundary p = 1 (for ∞) or blows up slower than p = 1 (near a singularity).',
  formulaAnatomy: {
    title: 'Improper p-Integral Threshold',
    fullLatex:
      '\\int_1^{\\textcolor{#FC6255}{\\infty}} \\frac{dx}{x^{\\textcolor{#58C4DD}{p}}} = \\begin{cases} \\frac{1}{\\textcolor{#58C4DD}{p}-1} & \\text{if } \\textcolor{#83C167}{p > 1} \\\\ +\\infty & \\text{if } \\textcolor{#FC6255}{p \\le 1} \\end{cases}',
    terms: [
      { id: 'imp-p', latex: 'p', color: 'blue', label: 'Decay Exponent', meaning: 'Controls how quickly 1/xᵖ shrinks as x → ∞.' },
      { id: 'imp-inf', latex: '\\infty', color: 'red', label: 'Infinite Bound', meaning: 'Evaluated strictly as a limit as b → ∞.' },
    ],
  },
  guidedSteps: [
    { id: 'imp-1', prompt: 'In Type I, set p = 1.0 and push b from 5 to 40.', hint: 'The area equals ln(b), which diverges slowly to infinity.' },
    { id: 'imp-2', prompt: 'Switch to Type II and try p = 0.5 vs p = 1.5.', hint: '∫₀¹ x⁻⁰·⁵ dx = 2 converges even though 1/√x blows up at x = 0.' },
  ],
  glossary: [
    { term: 'Type I Improper', symbol: '\\int_a^\\infty f(x)dx', plainEnglish: 'Integral with an infinite integration limit.' },
    { term: 'Type II Improper', symbol: '\\int_a^b f(x)dx', plainEnglish: 'Integral whose integrand blows up inside or at an endpoint of [a, b].' },
    { term: 'Comparison Test', plainEnglish: 'If 0 ≤ f(x) ≤ g(x) and ∫g converges, then ∫f converges too.' },
  ],
  theoryLatex: [
    '\\int_1^\\infty x^{-p}\\,dx \\text{ converges} \\iff p > 1',
    '\\int_0^1 x^{-p}\\,dx \\text{ converges} \\iff p < 1',
  ],
  hypotheses: [
    'Never ignore an interior vertical asymptote; split the integral at the discontinuity first.',
    'An integral over (−∞, ∞) converges only if BOTH (−∞, 0] and [0, ∞) converge independently.',
  ],
  CanvasComponent: ImproperIntegralsCanvas,
  ControlsComponent: ImproperIntegralsControls,
}
