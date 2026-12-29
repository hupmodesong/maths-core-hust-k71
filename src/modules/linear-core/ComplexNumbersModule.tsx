import React, { useEffect, useMemo, useState } from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { complexRootsOfUnity } from '../../math/linearAlgebraCore'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'

export const useCxStore = create<{
  n: number
  r: number
  phiDeg: number
  setField: (patch: Partial<{ n: number; r: number; phiDeg: number }>) => void
}>((set) => ({
  n: 6,
  r: 1.5,
  phiDeg: 0,
  setField: (patch) => set(patch),
}))

const ComplexNumbersCanvas: React.FC = () => {
  const { n, r, phiDeg, setField } = useCxStore()
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  useEffect(() => {
    if (!playing) return
    let raf = 0
    let last = performance.now()
    const step = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      const cur = useCxStore.getState().phiDeg
      const next = cur + dt * 45 * speed
      setField({ phiDeg: next > 180 ? next - 360 : next })
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [playing, speed, setField])
  const phi = (phiDeg * Math.PI) / 180
  const roots = useMemo(() => complexRootsOfUnity(n, r, phi), [n, r, phi])
  const rootMag = Math.pow(r, 1 / n)

  return (
    <div className="flex-1 min-h-[380px]">
      <PlotCanvas2D
        initialScale={105}
        polarGrid
        enableHoverProbe
        dragHandles={[
          {
            id: 'cx-w',
            x: r * Math.cos(phi),
            y: r * Math.sin(phi),
            color: 'amber',
            label: 'w',
            onDrag: (wx, wy) => {
              const nextR = Math.max(0.2, Math.min(3.5, Math.round(Math.hypot(wx, wy) * 20) / 20))
              const nextDeg = Math.round((Math.atan2(wy, wx) * 180) / Math.PI)
              setField({ r: nextR, phiDeg: nextDeg })
            },
          },
        ]}
        animation={{
          playing,
          onToggle: () => setPlaying((p) => !p),
          speed,
          onCycleSpeed: () => setSpeed((s) => (s === 0.5 ? 1 : s === 1 ? 2 : 0.5)),
          label: 'φ',
        }}
        hudItems={[
          { label: 'Target |w| = r', value: r.toFixed(2), accent: 'amber' },
          { label: 'Root radius r^(1/n)', value: rootMag.toFixed(3), accent: 'sky' },
          { label: 'Roots n', value: String(n), accent: 'emerald' },
        ]}
        legendItems={[
          { label: 'Target w = r e^{iφ}', style: 'amber' },
          { label: 'n-th roots polygon', style: 'sky' },
        ]}
        draw={({ ctx, toScreen }) => {
          const [ox, oy] = toScreen(0, 0)

          // Circle of radius r^(1/n)
          ctx.save()
          ctx.setLineDash([4, 4])
          ctx.strokeStyle = '#333333'
          ctx.beginPath()
          ctx.arc(ox, oy, rootMag * 105, 0, Math.PI * 2)
          ctx.stroke()
          ctx.restore()

          // Regular n-gon connecting roots
          if (roots.length >= 2) {
            ctx.save()
            ctx.strokeStyle = '#58c4dd'
            ctx.fillStyle = 'rgba(88,196,221,0.1)'
            ctx.lineWidth = 1.8
            ctx.beginPath()
            roots.forEach((pt, idx) => {
              const [sx, sy] = toScreen(pt.re, pt.im)
              if (idx === 0) ctx.moveTo(sx, sy)
              else ctx.lineTo(sx, sy)
            })
            ctx.closePath()
            ctx.fill()
            ctx.stroke()
            ctx.restore()
          }

          // Root vectors
          roots.forEach((pt, idx) => {
            const [sx, sy] = toScreen(pt.re, pt.im)
            ctx.strokeStyle = idx === 0 ? '#83c167' : '#58c4dd'
            ctx.lineWidth = idx === 0 ? 2.6 : 1.6
            ctx.beginPath()
            ctx.moveTo(ox, oy)
            ctx.lineTo(sx, sy)
            ctx.stroke()
            ctx.fillStyle = idx === 0 ? '#83c167' : '#58c4dd'
            ctx.beginPath()
            ctx.arc(sx, sy, 4.2, 0, Math.PI * 2)
            ctx.fill()
          })

          // Target w
          const [wx, wy] = toScreen(r * Math.cos(phi), r * Math.sin(phi))
          ctx.strokeStyle = '#f4d03f'
          ctx.lineWidth = 2.6
          ctx.beginPath()
          ctx.moveTo(ox, oy)
          ctx.lineTo(wx, wy)
          ctx.stroke()
          ctx.fillStyle = '#f4d03f'
          ctx.beginPath()
          ctx.arc(wx, wy, 5, 0, Math.PI * 2)
          ctx.fill()
        }}
      />
    </div>
  )
}

const ComplexNumbersControls: React.FC = () => {
  const { n, r, phiDeg, setField } = useCxStore()
  return (
    <div className="space-y-2.5">
      <ScrubbableNumberInput label="Root degree n" value={n} min={2} max={12} step={1} onChange={(v) => setField({ n: Math.round(v) })} />
      <ScrubbableNumberInput label="Modulus r" value={r} min={0.4} max={2.4} step={0.1} onChange={(v) => setField({ r: v })} />
      <ScrubbableNumberInput label="Angle φ (deg)" value={phiDeg} min={-180} max={180} step={5} onChange={(v) => setField({ phiDeg: v })} />
    </div>
  )
}

export const ComplexNumbersModule: MathModuleContract = {
  id: 'complex-roots-unity',
  courseCode: 'MI1141E',
  title: 'Complex Numbers & Roots of Unity',
  kind: 'visual',
  beginnerSummary:
    "Multiplying complex numbers adds angles and multiplies lengths. Solving zⁿ = w therefore divides the angle by n and places all n roots at the vertices of a regular n-gon on the Argand plane.",
  formulaAnatomy: {
    title: "De Moivre's Formula & n-th Roots",
    fullLatex:
      'z_k = \\textcolor{#F4D03F}{r^{1/n}}\\,\\exp\\!\\left(i\\,\\frac{\\textcolor{#58C4DD}{\\varphi} + 2\\pi \\textcolor{#83C167}{k}}{n}\\right),\\quad k = 0,\\dots,n-1',
    terms: [
      { id: 'cx-r', latex: 'r^{1/n}', color: 'yellow', label: 'Root Radius', meaning: 'Every root sits on the same circle of radius r^(1/n).' },
      { id: 'cx-phi', latex: '\\varphi', color: 'blue', label: 'Base Argument', meaning: 'Rotates the entire regular polygon by φ/n.' },
      { id: 'cx-k', latex: 'k', color: 'green', label: 'Root Index', meaning: 'Steps around the circle in equal 2π/n increments.' },
    ],
  },
  guidedSteps: [
    { id: 'cx-1', prompt: 'Set r = 1, φ = 0, and n = 5 to inspect the 5th roots of unity.', hint: 'The sum of all n-th roots of unity is always exactly 0 (symmetric polygon centroid).' },
    { id: 'cx-2', prompt: 'Rotate φ from 0° to 180° to solve zⁿ = −r.', hint: 'The green principal root shifts by 180°/n, rotating the entire n-gon.' },
  ],
  glossary: [
    { term: 'Modulus', symbol: '|z| = \\sqrt{x^2+y^2}', plainEnglish: 'Distance from origin to z in the complex plane.' },
    { term: 'Argument', symbol: '\\arg(z) = \\varphi', plainEnglish: 'Angle measured counterclockwise from the positive real axis.' },
  ],
  theoryLatex: [
    'e^{i\\theta} = \\cos\\theta + i\\sin\\theta',
    '\\left(r e^{i\\theta}\\right)^n = r^n e^{in\\theta}',
  ],
  hypotheses: [
    'Every nonzero complex number has exactly n distinct complex n-th roots.',
  ],
  CanvasComponent: ComplexNumbersCanvas,
  ControlsComponent: ComplexNumbersControls,
}
