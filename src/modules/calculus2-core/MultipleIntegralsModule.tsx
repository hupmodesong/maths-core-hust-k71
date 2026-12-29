import React, { useEffect, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'

export const useMultIntStore = create<{
  rMax: number
  thetaMaxDeg: number
  setField: (patch: Partial<{ rMax: number; thetaMaxDeg: number }>) => void
}>((set) => ({
  rMax: 2.2,
  thetaMaxDeg: 90,
  setField: (patch) => set(patch),
}))

const MultipleIntegralsCanvas: React.FC = () => {
  const { rMax, thetaMaxDeg } = useMultIntStore()
  const thMax = (thetaMaxDeg * Math.PI) / 180
  // Exact integral of 1 (area) and of r^2 over the polar sector
  const area = 0.5 * rMax * rMax * thMax
  const intX2Y2 = (Math.pow(rMax, 4) / 4) * thMax

  return (
    <div className="flex-1 min-h-[380px]">
      <PlotCanvas2D
        initialScale={78}
        polarGrid
        hudItems={[
          { label: 'Sector Area ∬ dA', value: area.toFixed(3), accent: 'sky' },
          { label: '∬ (x²+y²) dA', value: intX2Y2.toFixed(3), accent: 'amber' },
          { label: 'Jacobian det(J)', value: 'r', accent: 'emerald' },
        ]}
        draw={({ ctx, toScreen }) => {
          const rSteps = 6
          const tSteps = Math.max(4, Math.round(thetaMaxDeg / 15))
          ctx.save()
          ctx.strokeStyle = '#58c4dd'
          ctx.fillStyle = 'rgba(88,196,221,0.14)'
          ctx.lineWidth = 1.2

          // Filled sector
          const [ox, oy] = toScreen(0, 0)
          ctx.beginPath()
          ctx.moveTo(ox, oy)
          for (let i = 0; i <= 60; i++) {
            const t = (i / 60) * thMax
            const [sx, sy] = toScreen(rMax * Math.cos(t), rMax * Math.sin(t))
            ctx.lineTo(sx, sy)
          }
          ctx.closePath()
          ctx.fill()

          // Polar mesh cells demonstrating area grows proportionally to r
          for (let ir = 1; ir <= rSteps; ir++) {
            const r = (ir / rSteps) * rMax
            ctx.beginPath()
            for (let i = 0; i <= 60; i++) {
              const t = (i / 60) * thMax
              const [sx, sy] = toScreen(r * Math.cos(t), r * Math.sin(t))
              if (i === 0) ctx.moveTo(sx, sy)
              else ctx.lineTo(sx, sy)
            }
            ctx.stroke()
          }
          for (let it = 0; it <= tSteps; it++) {
            const t = (it / tSteps) * thMax
            const [sx, sy] = toScreen(rMax * Math.cos(t), rMax * Math.sin(t))
            ctx.beginPath()
            ctx.moveTo(ox, oy)
            ctx.lineTo(sx, sy)
            ctx.stroke()
          }
          ctx.restore()
        }}
      />
    </div>
  )
}

const MultipleIntegralsControls: React.FC = () => {
  const { rMax, thetaMaxDeg, setField } = useMultIntStore()
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    if (!playing) return
    let rafId = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const cur = useMultIntStore.getState().thetaMaxDeg
      const next = cur + dt * 55
      useMultIntStore.getState().setField({ thetaMaxDeg: next > 360 ? 15 : next })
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
        <span>{playing ? 'Pause θ sweep' : 'Animate θ sweep'}</span>
      </button>
      <ScrubbableNumberInput label="Outer radius R" value={rMax} min={0.5} max={3.0} step={0.1} onChange={(v) => { setPlaying(false); setField({ rMax: v }) }} />
      <ScrubbableNumberInput label="Sweep θ (deg)" value={thetaMaxDeg} min={15} max={360} step={15} onChange={(v) => { setPlaying(false); setField({ thetaMaxDeg: v }) }} />
      <p className="text-[11.5px] text-[#888888] leading-relaxed">
        Notice how outer polar wedges are much larger than inner wedges—that extra area factor is exactly the Jacobian <strong className="text-[#83C167]">r</strong> in <strong className="text-white">dA = r dr dθ</strong>.
      </p>
    </div>
  )
}

export const MultipleIntegralsModule: MathModuleContract = {
  id: 'multiple-integrals',
  courseCode: 'MI1121E',
  title: 'Double & Triple Integrals (Polar & Spherical)',
  kind: 'visual',
  beginnerSummary:
    'Switching from Cartesian rectangles to polar, cylindrical, or spherical coordinates always inserts the Jacobian volume scaling factor: r for polar/cylindrical and ρ² sin φ for spherical.',
  formulaAnatomy: {
    title: 'Polar Change of Variables',
    fullLatex:
      '\\iint_D f(x,y)\\,dA = \\int_\\alpha^\\beta \\int_0^R f(r\\cos\\theta, r\\sin\\theta)\\,\\textcolor{#83C167}{r}\\,\\textcolor{#58C4DD}{dr}\\,\\textcolor{#F4D03F}{d\\theta}',
    terms: [
      { id: 'mi-r', latex: 'r', color: 'green', label: 'Polar Jacobian', meaning: 'Outer rings have larger arc length r dθ than inner rings.' },
      { id: 'mi-dr', latex: 'dr', color: 'blue', label: 'Radial Step', meaning: 'Thickness of each concentric ring slice.' },
      { id: 'mi-dt', latex: 'd\\theta', color: 'yellow', label: 'Angular Step', meaning: 'Opening angle of each wedge.' },
    ],
  },
  guidedSteps: [
    { id: 'mi-1', prompt: 'Compare an inner ring cell near r = 0 with an outer cell at r = R.', hint: 'Both span the same Δr and Δθ, yet the outer cell has far more area—exactly proportional to r.' },
  ],
  glossary: [
    { term: 'Fubini’s Theorem', plainEnglish: 'Lets you evaluate a double integral as iterated single integrals in either order.' },
    { term: 'Spherical dV', symbol: '\\rho^2\\sin\\varphi\\,d\\rho\\,d\\varphi\\,d\\theta', plainEnglish: 'Volume element in spherical coordinates.' },
  ],
  theoryLatex: [
    '\\text{Polar: } dA = r\\,dr\\,d\\theta',
    '\\text{Spherical: } dV = \\rho^2\\sin\\varphi\\,d\\rho\\,d\\varphi\\,d\\theta',
  ],
  hypotheses: ['Always include the Jacobian determinant |det J| whenever changing variables in multiple integrals.'],
  CanvasComponent: MultipleIntegralsCanvas,
  ControlsComponent: MultipleIntegralsControls,
}
