import React, { useEffect, useMemo, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { create } from 'zustand'
import { Line } from '@react-three/drei'
import type { MathModuleContract } from '../../types/curriculum'
import {
  InteractiveSpace3D,
  MonochromeSurfaceMesh,
} from '../../components/primitives/InteractiveSpace3D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'

const useSurfStore = create<{
  heightScale: number
  flowVz: number
  setField: (patch: Partial<{ heightScale: number; flowVz: number }>) => void
}>((set) => ({
  heightScale: 1.6,
  flowVz: 1.2,
  setField: (patch) => set(patch),
}))

const to3 = (x: number, y: number, z: number): [number, number, number] => [x, z, -y]

const SurfaceIntegralsCanvas: React.FC = () => {
  const { heightScale, flowVz } = useSurfStore()
  const R = 2.0
  // Dome z = h * max(0, 1 - (x^2+y^2)/R^2); upward flux of F = (0, 0, flowVz) over disk R^2 = pi*R^2*flowVz
  const fluxExact = Math.PI * R * R * flowVz

  const evalHeight = useMemo(
    () => (x: number, y: number) => {
      const r2 = x * x + y * y
      return r2 <= R * R ? heightScale * (1 - r2 / (R * R)) : 0
    },
    [heightScale],
  )

  const normals = useMemo(() => {
    const arrows: { start: [number, number, number]; end: [number, number, number] }[] = []
    for (const gx of [-1.2, -0.4, 0.4, 1.2]) {
      for (const gy of [-1.2, -0.4, 0.4, 1.2]) {
        const r2 = gx * gx + gy * gy
        if (r2 > (R - 0.15) * (R - 0.15)) continue
        const z = heightScale * (1 - r2 / (R * R))
        // Surface gradient z_x = -2h x / R^2, z_y = -2h y / R^2 => normal (-z_x, -z_y, 1)
        const nx = (2 * heightScale * gx) / (R * R)
        const ny = (2 * heightScale * gy) / (R * R)
        const nz = 1
        const len = Math.hypot(nx, ny, nz)
        arrows.push({
          start: to3(gx, gy, z),
          end: to3(gx + (nx / len) * 0.75, gy + (ny / len) * 0.75, z + (nz / len) * 0.75),
        })
      }
    }
    return arrows
  }, [heightScale])

  return (
    <div className="flex-1 min-h-[380px]">
      <InteractiveSpace3D
        cameraPosition={[5.2, 4.0, 5.2]}
        hudItems={[
          { label: 'Flow F', value: `(0, 0, ${flowVz.toFixed(1)})`, accent: 'sky' },
          { label: 'Flux ∬ F·dS', value: fluxExact.toFixed(2), accent: 'emerald' },
        ]}
      >
        <MonochromeSurfaceMesh evalHeight={evalHeight} range={2.1} segments={32} showGroundProjection={false} />
        {normals.map((a, i) => (
          <group key={i}>
            <Line points={[a.start, a.end]} color="#F4D03F" lineWidth={2.2} />
            <Line
              points={[a.start, [a.start[0], a.start[1] + flowVz * 0.55, a.start[2]]]}
              color="#58C4DD"
              lineWidth={1.8}
            />
          </group>
        ))}
      </InteractiveSpace3D>
    </div>
  )
}

const SurfaceIntegralsControls: React.FC = () => {
  const { heightScale, flowVz, setField } = useSurfStore()
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    if (!playing) return
    let rafId = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = (now - start) / 1000
      useSurfStore.getState().setField({ heightScale: Number((1.275 + 1.025 * Math.sin(t * 0.85)).toFixed(2)) })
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
        <span>{playing ? 'Pause dome height' : 'Animate dome height'}</span>
      </button>
      <ScrubbableNumberInput label="Dome height h" value={heightScale} min={0.2} max={2.6} step={0.1} onChange={(v) => { setPlaying(false); setField({ heightScale: v }) }} />
      <ScrubbableNumberInput label="Upward flow Fz" value={flowVz} min={-2.0} max={2.5} step={0.1} onChange={(v) => { setPlaying(false); setField({ flowVz: v }) }} />
      <p className="text-[11.5px] text-[#888888] leading-relaxed">
        Notice that raising the dome height h tilts the yellow normals <strong className="text-[#F4D03F]">n</strong>, yet the total upward flux of the vertical field <strong className="text-[#8a8a8a]">F = (0, 0, F<sub>z</sub>)</strong> stays strictly <strong className="text-white">πR²F<sub>z</sub></strong>!
      </p>
    </div>
  )
}

export const SurfaceIntegralsFluxModule: MathModuleContract = {
  id: 'surface-integrals-flux',
  courseCode: 'MI1121E',
  title: 'Surface Integrals & 3D Flux',
  kind: 'visual',
  beginnerSummary:
    'A flux surface integral measures how much of a 3D vector field F punches straight through an oriented surface S by summing F · n across every tiny surface patch.',
  formulaAnatomy: {
    title: 'Flux Surface Integral',
    fullLatex:
      '\\iint_S \\textcolor{#58C4DD}{\\mathbf{F}} \\cdot \\textcolor{#F4D03F}{d\\mathbf{S}} = \\iint_D \\textcolor{#58C4DD}{\\mathbf{F}} \\cdot \\textcolor{#F4D03F}{(-g_x, -g_y, 1)}\\,dA',
    terms: [
      { id: 'sf-f', latex: '\\mathbf{F}', color: 'blue', label: 'Vector Field', meaning: 'Fluid velocity or electric field piercing the surface.' },
      { id: 'sf-ds', latex: 'd\\mathbf{S}', color: 'yellow', label: 'Oriented Area Vector', meaning: 'Points along the unit normal n, scaled by patch area dS.' },
    ],
  },
  guidedSteps: [
    { id: 'sf-1', prompt: 'Change dome height h from 0.4 to 2.4 while holding Fz fixed and watch the flux readout.', hint: 'Only the projected area perpendicular to the vertical flow contributes to F · dS.' },
  ],
  glossary: [
    { term: 'Unit Normal', symbol: '\\mathbf{n}', plainEnglish: 'Unit vector perpendicular to the tangent plane at each point on S.' },
    { term: 'Oriented Surface', plainEnglish: 'Surface with a consistent choice of “positive” side for outward normals.' },
  ],
  theoryLatex: ['\\iint_S \\mathbf{F}\\cdot d\\mathbf{S} = \\iint_D \\mathbf{F}(\\mathbf{r}(u,v))\\cdot(\\mathbf{r}_u\\times\\mathbf{r}_v)\\,du\\,dv'],
  hypotheses: ['Surface S must be orientable and piecewise smooth.'],
  CanvasComponent: SurfaceIntegralsCanvas,
  ControlsComponent: SurfaceIntegralsControls,
}
