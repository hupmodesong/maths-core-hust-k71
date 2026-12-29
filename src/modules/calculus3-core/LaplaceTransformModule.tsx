import React, { useEffect, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'

export const useLapStore = create<{
  a: number
  w: number
  setField: (patch: Partial<{ a: number; w: number }>) => void
}>((set) => ({
  a: 0.6,
  w: 2.5,
  setField: (patch) => set(patch),
}))

const LaplaceCanvas: React.FC = () => {
  const { a, w } = useLapStore()
  const stable = a > 0

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="px-3 py-1.5 border-b text-center" style={{ borderColor: '#1f1f1f' }}>
        <KaTeXBlock
          math={`\\mathcal{L}\\!\\left\\{${a === 0 ? '' : `e^{${a < 0 ? '' : '-'}${Math.abs(a).toFixed(1)}t}`}\\sin(${w.toFixed(1)}t)\\right\\} = \\frac{\\textcolor{#F4D03F}{${w.toFixed(1)}}}{(s ${a >= 0 ? '+' : '-'} \\textcolor{#58C4DD}{${Math.abs(a).toFixed(1)}})^2 + \\textcolor{#F4D03F}{${w.toFixed(1)}^2}}`}
          displayMode
          throttleMs={0}
        />
      </div>
      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 min-h-[300px]">
        <PlotCanvas2D
          initialScale={56}
          hudItems={[
            { label: 'Poles s', value: `${(-a).toFixed(1)} ± ${w.toFixed(1)}i`, accent: stable ? 'emerald' : 'rose' },
            { label: 'Stability', value: stable ? 'Stable (Re < 0)' : 'Unstable', accent: stable ? 'emerald' : 'rose' },
          ]}
          draw={({ ctx, height, toScreen }) => {
            // Left half-plane shade
            const [ox] = toScreen(0, 0)
            ctx.save()
            ctx.fillStyle = 'rgba(131,193,103,0.06)'
            ctx.fillRect(0, 0, ox, height)

            // Pole X markers
            for (const sgn of [-1, 1]) {
              const [px, py] = toScreen(-a, sgn * w)
              ctx.strokeStyle = stable ? '#83c167' : '#fc6255'
              ctx.lineWidth = 2.6
              ctx.beginPath()
              ctx.moveTo(px - 6, py - 6)
              ctx.lineTo(px + 6, py + 6)
              ctx.moveTo(px + 6, py - 6)
              ctx.lineTo(px - 6, py + 6)
              ctx.stroke()
            }
            ctx.restore()
          }}
        />
        <PlotCanvas2D
          initialScale={46}
          initialOffset={[4, 0]}
          draw={({ ctx, toScreen }) => {
            ctx.save()
            ctx.strokeStyle = '#58c4dd'
            ctx.lineWidth = 2.2
            ctx.beginPath()
            for (let i = 0; i <= 260; i++) {
              const t = (i / 260) * 10
              const y = Math.exp(-a * t) * Math.sin(w * t)
              const [sx, sy] = toScreen(t, Math.max(-5, Math.min(5, y)))
              if (i === 0) ctx.moveTo(sx, sy)
              else ctx.lineTo(sx, sy)
            }
            ctx.stroke()
            ctx.restore()
          }}
        />
      </div>
    </div>
  )
}

const LaplaceControls: React.FC = () => {
  const { a, w, setField } = useLapStore()
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    if (!playing) return
    let rafId = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = (now - start) / 1000
      useLapStore.getState().setField({ a: Number((0.575 + 0.925 * Math.sin(t * 0.75)).toFixed(2)) })
      rafId = window.requestAnimationFrame(tick)
    }
    rafId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(rafId)
  }, [playing])

  return (
    <div className="space-y-2.5">
      <button
        type="button"
        onClick={() => setPlaying((p) => !p)}
        className="w-full h-7 px-2.5 rounded border inline-flex items-center justify-center gap-1.5 text-[11px] font-medium cursor-pointer transition-colors"
        style={{
          borderColor: playing ? '#58C4DD66' : '#262626',
          backgroundColor: playing ? '#58C4DD14' : '#0a0a0a',
          color: playing ? '#58C4DD' : '#d4d4d4',
        }}
      >
        {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
        <span>{playing ? 'Pause pole sweep' : 'Animate pole sweep'}</span>
      </button>
      <ScrubbableNumberInput label="Decay rate a" value={a} min={-0.6} max={2.0} step={0.1} onChange={(v) => { setPlaying(false); setField({ a: v }) }} />
      <ScrubbableNumberInput label="Frequency ω" value={w} min={0.5} max={4.5} step={0.1} onChange={(v) => { setPlaying(false); setField({ w: v }) }} />
      <p className="text-[11.5px] text-[#888888] leading-relaxed">
        Left plot shows poles in the complex <strong>s-plane</strong>; right plot shows the matching time-domain waveform <strong>f(t)</strong>.
      </p>
    </div>
  )
}

export const LaplaceTransformModule: MathModuleContract = {
  id: 'laplace-transform',
  courseCode: 'MI1131E',
  title: 'Laplace Transforms & s-Plane Poles',
  kind: 'visual',
  beginnerSummary:
    'The Laplace transform converts differential equations into ordinary algebraic equations in s. Invert back to time using partial fractions—and read stability instantly from the real part of every pole.',
  formulaAnatomy: {
    title: 'Laplace Transform Definition',
    fullLatex:
      '\\mathcal{L}\\{f(t)\\} = \\int_0^\\infty \\textcolor{#58C4DD}{f(t)}\\,\\textcolor{#F4D03F}{e^{-st}}\\,dt',
    terms: [
      { id: 'lp-f', latex: 'f(t)', color: 'blue', label: 'Time Signal', meaning: 'Causal function defined for t ≥ 0.' },
      { id: 'lp-e', latex: 'e^{-st}', color: 'yellow', label: 'Exponential Probe', meaning: 'Tests f(t) against complex frequency s = σ + iω.' },
    ],
  },
  guidedSteps: [
    { id: 'lp-1', prompt: 'Push decay rate a below 0 so the poles cross into the right half-plane.', hint: 'Poles with Re(s) > 0 explode exponentially in time!' },
  ],
  glossary: [
    { term: 'Pole', plainEnglish: 'Value of s where the denominator of F(s) vanishes.' },
    { term: 'Partial-Fraction Inversion', plainEnglish: 'Decompose F(s) into simple poles to invert term-by-term back to f(t).' },
  ],
  theoryLatex: ['\\mathcal{L}\\{f\'(t)\\} = sF(s) - f(0)', '\\mathcal{L}\\{f\'\'(t)\\} = s^2F(s) - sf(0) - f\'(0)'],
  hypotheses: ['Requires f(t) to be piecewise continuous and of exponential order on [0, ∞).'],
  CanvasComponent: LaplaceCanvas,
  ControlsComponent: LaplaceControls,
}
