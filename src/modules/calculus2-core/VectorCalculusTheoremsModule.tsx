import React, { useEffect, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'

export const useVecStore = create<{
  mode: 'curl' | 'div'
  radius: number
  setField: (patch: Partial<{ mode: 'curl' | 'div'; radius: number }>) => void
}>((set) => ({
  mode: 'curl',
  radius: 1.8,
  setField: (patch) => set(patch),
}))

// Curl mode: F = (-y, x) => curl = 2, div = 0
// Div mode:  F = (x, y)  => curl = 0, div = 2
const VectorTheoremsCanvas: React.FC = () => {
  const { mode, radius } = useVecStore()
  const area = Math.PI * radius * radius
  const value = 2 * area

  return (
    <div className="flex-1 min-h-[380px]">
      <PlotCanvas2D
        initialScale={72}
        hudItems={[
          { label: mode === 'curl' ? '∮ F·dr (boundary)' : '∮ F·n ds (flux)', value: value.toFixed(3), accent: 'sky' },
          { label: mode === 'curl' ? '∬ curl(F) dA' : '∬ div(F) dA', value: value.toFixed(3), accent: 'emerald' },
          { label: 'Match?', value: 'Exact', accent: 'emerald' },
        ]}
        draw={({ ctx, toScreen }) => {
          const [ox, oy] = toScreen(0, 0)
          // Region disk
          ctx.save()
          ctx.fillStyle = mode === 'curl' ? 'rgba(88,196,221,0.1)' : 'rgba(131,193,103,0.1)'
          ctx.strokeStyle = mode === 'curl' ? '#58c4dd' : '#83c167'
          ctx.lineWidth = 2.0
          ctx.beginPath()
          ctx.arc(ox, oy, radius * 72, 0, Math.PI * 2)
          ctx.fill()
          ctx.stroke()

          // Vector field arrows
          ctx.strokeStyle = '#f4d03f'
          ctx.lineWidth = 1.4
          for (let gx = -3; gx <= 3; gx += 0.75) {
            for (let gy = -2.25; gy <= 2.25; gy += 0.75) {
              const vx = mode === 'curl' ? -gy * 0.2 : gx * 0.2
              const vy = mode === 'curl' ? gx * 0.2 : gy * 0.2
              const [sx, sy] = toScreen(gx, gy)
              const [ex, ey] = toScreen(gx + vx, gy + vy)
              ctx.beginPath()
              ctx.moveTo(sx, sy)
              ctx.lineTo(ex, ey)
              ctx.stroke()
              ctx.fillStyle = '#f4d03f'
              ctx.beginPath()
              ctx.arc(ex, ey, 1.8, 0, Math.PI * 2)
              ctx.fill()
            }
          }
          ctx.restore()
        }}
      />
    </div>
  )
}

const VectorTheoremsControls: React.FC = () => {
  const { mode, radius, setField } = useVecStore()
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    if (!playing) return
    let rafId = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = (now - start) / 1000
      useVecStore.getState().setField({ radius: Number((1.575 + 0.925 * Math.sin(t * 0.85)).toFixed(2)) })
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
        <span>{playing ? 'Pause radius R' : 'Animate radius R'}</span>
      </button>
      <div className="grid grid-cols-2 gap-1">
        {(['curl', 'div'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setField({ mode: m })}
            className="px-2 py-1.5 rounded-md border font-mono-num text-[11px] cursor-pointer"
            style={{
              borderColor: mode === m ? '#ffffff' : '#1f1f1f',
              backgroundColor: mode === m ? '#141414' : '#000000',
              color: mode === m ? '#ffffff' : '#a3a3a3',
            }}
          >
            {m === 'curl' ? 'Curl (Green)' : 'Flux (Divergence)'}
          </button>
        ))}
      </div>
      <ScrubbableNumberInput label="Disk radius R" value={radius} min={0.6} max={2.6} step={0.1} onChange={(v) => { setPlaying(false); setField({ radius: v }) }} />
      <p className="text-[11.5px] text-[#888888] leading-relaxed">
        {mode === 'curl'
          ? 'Field F = (−y, x): macroscopic swirl around the boundary equals the sum of all microscopic curls inside.'
          : 'Field F = (x, y): total outward flux across the circle equals the sum of all interior sources.'}
      </p>
    </div>
  )
}

export const VectorCalculusTheoremsModule: MathModuleContract = {
  id: 'vector-calculus-theorems',
  courseCode: 'MI1121E',
  title: "Green's, Stokes' & Divergence Theorems",
  kind: 'visual',
  beginnerSummary:
    'All three grand theorems of vector calculus are higher-dimensional Fundamental Theorems of Calculus: summing microscopic curl or divergence inside equals measuring circulation or flux on the boundary.',
  formulaAnatomy: {
    title: "Green's Theorem (Circulation Form)",
    fullLatex:
      '\\oint_{\\textcolor{#58C4DD}{\\partial D}} \\mathbf{F}\\cdot d\\mathbf{r} = \\iint_{\\textcolor{#83C167}{D}} \\left(\\frac{\\partial Q}{\\partial x} - \\frac{\\partial P}{\\partial y}\\right)\\,dA',
    terms: [
      { id: 'vt-b', latex: '\\partial D', color: 'blue', label: 'Boundary Loop', meaning: 'Counterclockwise closed boundary curve around region D.' },
      { id: 'vt-d', latex: 'D', color: 'green', label: 'Interior Region', meaning: '2D region where microscopic curl is integrated.' },
    ],
  },
  guidedSteps: [
    { id: 'vt-1', prompt: 'Toggle between Curl and Flux and double the disk radius R.', hint: 'Both boundary and interior integrals scale as R² (4× larger), staying identically equal.' },
  ],
  glossary: [
    { term: "Stokes' Theorem", symbol: '\\oint \\mathbf{F}\\cdot d\\mathbf{r} = \\iint (\\nabla\\times\\mathbf{F})\\cdot d\\mathbf{S}', plainEnglish: '3D generalization of Green’s circulation theorem.' },
    { term: 'Divergence Theorem', symbol: '\\iint \\mathbf{F}\\cdot d\\mathbf{S} = \\iiint (\\nabla\\cdot\\mathbf{F})\\,dV', plainEnglish: 'Relates outward flux through a closed surface to volume divergence.' },
  ],
  theoryLatex: [
    '\\oint_{\\partial D} (P\\,dx + Q\\,dy) = \\iint_D \\left(\\frac{\\partial Q}{\\partial x} - \\frac{\\partial P}{\\partial y}\\right)\\,dA',
    '\\iint_{\\partial \\Omega} \\mathbf{F}\\cdot d\\mathbf{S} = \\iiint_\\Omega \\nabla\\cdot\\mathbf{F}\\,dV',
  ],
  hypotheses: ['Vector field F must be C¹ across the entire interior region (no holes/singularities).'],
  CanvasComponent: VectorTheoremsCanvas,
  ControlsComponent: VectorTheoremsControls,
}
