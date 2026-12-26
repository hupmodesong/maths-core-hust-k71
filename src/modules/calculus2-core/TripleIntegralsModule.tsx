import React, { useMemo } from 'react'
import { create } from 'zustand'
import { Line } from '@react-three/drei'
import type { MathModuleContract } from '../../types/curriculum'
import { InteractiveSpace3D } from '../../components/primitives/InteractiveSpace3D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'

type CoordMode = 'cylindrical' | 'spherical' | 'tetrahedron'

interface TiState {
  coordMode: CoordMode
  R: number
  H: number
  phiDeg: number
  setField: (patch: Partial<TiState>) => void
}

const useTiStore = create<TiState>((set) => ({
  coordMode: 'cylindrical',
  R: 1.6,
  H: 2.0,
  phiDeg: 90,
  setField: (patch) => set(patch),
}))

const to3 = (x: number, y: number, z: number): [number, number, number] => [x, z, -y]

const TiCanvas: React.FC = () => {
  const { coordMode, R, H, phiDeg } = useTiStore()
  const phiMax = (phiDeg * Math.PI) / 180

  const volume = useMemo(() => {
    if (coordMode === 'cylindrical') return Math.PI * R * R * H
    if (coordMode === 'spherical') return ((2 * Math.PI) / 3) * R * R * R * (1 - Math.cos(phiMax))
    return (R * R * H) / 6
  }, [coordMode, R, H, phiMax])

  const latex = useMemo(() => {
    if (coordMode === 'cylindrical') {
      return `V = \\int_0^{2\\pi}\\!\\int_0^{${R.toFixed(1)}}\\!\\int_0^{${H.toFixed(1)}} r\\,dz\\,dr\\,d\\theta = \\pi R^2 H \\approx ${volume.toFixed(3)}`
    }
    if (coordMode === 'spherical') {
      return `V = \\int_0^{2\\pi}\\!\\int_0^{${phiDeg}^{\\circ}}\\!\\int_0^{${R.toFixed(1)}} \\rho^2\\sin\\phi\\,d\\rho\\,d\\phi\\,d\\theta \\approx ${volume.toFixed(3)}`
    }
    return `V = \\int_0^{${R.toFixed(1)}}\\!\\int_0^{R-x}\\!\\int_0^{H(1-(x+y)/R)} dz\\,dy\\,dx = \\frac{R^2 H}{6} \\approx ${volume.toFixed(3)}`
  }, [coordMode, R, H, phiDeg, volume])

  const lines = useMemo(() => {
    const out: { pts: [number, number, number][]; color: string }[] = []
    if (coordMode === 'cylindrical') {
      for (let zi = 0; zi <= 4; zi++) {
        const z = (zi / 4) * H
        const ring: [number, number, number][] = []
        for (let i = 0; i <= 48; i++) {
          const th = (i / 48) * Math.PI * 2
          ring.push(to3(R * Math.cos(th), R * Math.sin(th), z))
        }
        out.push({ pts: ring, color: zi === 0 || zi === 4 ? '#58c4dd' : '#3a6f7d' })
      }
      for (let i = 0; i < 8; i++) {
        const th = (i / 8) * Math.PI * 2
        out.push({
          pts: [to3(R * Math.cos(th), R * Math.sin(th), 0), to3(R * Math.cos(th), R * Math.sin(th), H)],
          color: '#f4d03f',
        })
      }
    } else if (coordMode === 'spherical') {
      for (let pi = 1; pi <= 5; pi++) {
        const phi = (pi / 5) * phiMax
        const rr = R * Math.sin(phi)
        const z = R * Math.cos(phi)
        const ring: [number, number, number][] = []
        for (let i = 0; i <= 48; i++) {
          const th = (i / 48) * Math.PI * 2
          ring.push(to3(rr * Math.cos(th), rr * Math.sin(th), z))
        }
        out.push({ pts: ring, color: pi === 5 ? '#83c167' : '#58c4dd' })
      }
      for (let ti = 0; ti < 8; ti++) {
        const th = (ti / 8) * Math.PI * 2
        const arc: [number, number, number][] = []
        for (let i = 0; i <= 24; i++) {
          const phi = (i / 24) * phiMax
          arc.push(to3(R * Math.sin(phi) * Math.cos(th), R * Math.sin(phi) * Math.sin(th), R * Math.cos(phi)))
        }
        out.push({ pts: arc, color: '#f4d03f' })
      }
      if (phiDeg < 179) {
        const rr = R * Math.sin(phiMax)
        const z = R * Math.cos(phiMax)
        for (let ti = 0; ti < 4; ti++) {
          const th = (ti / 4) * Math.PI * 2
          out.push({ pts: [to3(0, 0, 0), to3(rr * Math.cos(th), rr * Math.sin(th), z)], color: '#83c167' })
        }
      }
    } else {
      const o = to3(0, 0, 0)
      const ax = to3(R, 0, 0)
      const ay = to3(0, R, 0)
      const az = to3(0, 0, H)
      out.push({ pts: [o, ax, ay, o], color: '#58c4dd' })
      out.push({ pts: [o, az, ax], color: '#f4d03f' })
      out.push({ pts: [az, ay], color: '#83c167' })
    }
    return out
  }, [coordMode, R, H, phiMax, phiDeg])

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="px-4 py-3 border-b text-center overflow-x-auto" style={{ borderColor: '#1f1f1f' }}>
        <KaTeXBlock math={latex} displayMode throttleMs={0} />
      </div>
      <div className="flex-1 min-h-[360px]">
        <InteractiveSpace3D
          cameraPosition={[4.8, 3.8, 4.8]}
          hudItems={[
            { label: 'Jacobian', value: coordMode === 'cylindrical' ? 'r' : coordMode === 'spherical' ? 'ρ² sin φ' : '1', accent: 'amber' },
            { label: 'Exact Volume', value: volume.toFixed(4), accent: 'emerald' },
          ]}
        >
          {lines.map((l, idx) => (
            <Line key={idx} points={l.pts} color={l.color} lineWidth={2} />
          ))}
        </InteractiveSpace3D>
      </div>
    </div>
  )
}

const TiControls: React.FC = () => {
  const { coordMode, R, H, phiDeg, setField } = useTiStore()
  const modes: { id: CoordMode; label: string }[] = [
    { id: 'cylindrical', label: 'Cylindrical (r dr dθ dz)' },
    { id: 'spherical', label: 'Spherical (ρ² sin φ dρ dφ dθ)' },
    { id: 'tetrahedron', label: 'Cartesian Tetrahedron' },
  ]

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#666666]">
          Coordinate System
        </div>
        {modes.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setField({ coordMode: m.id })}
            className="w-full px-3 py-2 rounded-md border text-left text-[12px] cursor-pointer transition-colors"
            style={{
              borderColor: coordMode === m.id ? '#ffffff' : '#1f1f1f',
              backgroundColor: coordMode === m.id ? '#141414' : '#000000',
              color: coordMode === m.id ? '#ffffff' : '#a3a3a3',
            }}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="space-y-2.5 pt-2 border-t" style={{ borderColor: '#1f1f1f' }}>
        <ScrubbableNumberInput label={coordMode === 'spherical' ? 'Radius ρ' : 'Radius / Base R'} value={R} onChange={(v) => setField({ R: v })} step={0.1} min={0.6} max={2.5} precision={1} />
        {coordMode !== 'spherical' ? (
          <ScrubbableNumberInput label="Height H" value={H} onChange={(v) => setField({ H: v })} step={0.1} min={0.6} max={3.0} precision={1} />
        ) : (
          <ScrubbableNumberInput label="Polar angle φ_max (deg)" value={phiDeg} onChange={(v) => setField({ phiDeg: v })} step={5} min={15} max={180} precision={0} />
        )}
      </div>
    </div>
  )
}

export const TripleIntegralsModule: MathModuleContract = {
  id: 'triple-integrals-coords',
  courseCode: 'MI1121E',
  title: 'Triple Integrals: Cylindrical & Spherical Coordinates',
  kind: 'visual',
  beginnerSummary:
    'Triple integrals accumulate density over 3D solids. Picking cylindrical (r dr dθ dz) for axially symmetric cylinders or spherical (ρ² sin φ dρ dφ dθ) for cones and balls turns awkward radical limits into constant bounds.',
  formulaAnatomy: {
    title: '3D Volume Element Jacobians',
    fullLatex:
      'dV = dx\\,dy\\,dz = \\textcolor{#58C4DD}{r}\\,dr\\,d\\theta\\,dz = \\textcolor{#F4D03F}{\\rho^2\\sin\\phi}\\,d\\rho\\,d\\phi\\,d\\theta',
    terms: [
      { id: 'ti-r', latex: 'r', color: 'blue', label: 'Cylindrical Jacobian', meaning: 'Arc width r dθ grows linearly with distance r from the z-axis.' },
      { id: 'ti-s', latex: '\\rho^2\\sin\\phi', color: 'yellow', label: 'Spherical Jacobian', meaning: 'Surface element on a sphere of radius ρ at colatitude φ.' },
    ],
  },
  workedDerivations: [
    {
      title: 'Spherical Cone / Cap Volume Formula',
      latex: '\\int_0^{2\\pi}\\!\\int_0^{\\phi_0}\\!\\int_0^{R} \\rho^2\\sin\\phi\\,d\\rho\\,d\\phi\\,d\\theta = \\frac{2\\pi R^3}{3}(1 - \\cos\\phi_0)',
      explanation: 'At φ₀ = π/2 you recover hemisphere volume 2πR³/3; at φ₀ = π you recover full sphere 4πR³/3.',
    },
    {
      title: 'Tetrahedron Bounded by Coordinate Planes',
      latex: 'V = \\int_0^R \\int_0^{R-x} H\\!\\left(1 - \\frac{x+y}{R}\\right)dy\\,dx = \\frac{R^2 H}{6}',
      explanation: 'Matches 1/3 × base area (R²/2) × height (H).',
    },
  ],
  guidedSteps: [
    { id: 'ti-1', prompt: 'In Spherical mode, set φ_max = 180° and verify volume equals (4/3)πR³.', hint: '1 − cos(180°) = 2.' },
    { id: 'ti-2', prompt: 'Switch to Cylindrical mode and compare the Jacobian factor r against spherical ρ² sin φ.', hint: 'Notice both carry the exact dimensions of length³ when multiplied by differentials.' },
  ],
  glossary: [
    { term: 'Cylindrical Coordinates', symbol: '(r, \\theta, z)', plainEnglish: 'Polar coordinates in the xy-plane paired with vertical height z.' },
    { term: 'Spherical Coordinates', symbol: '(\\rho, \\phi, \\theta)', plainEnglish: 'Distance ρ from origin, colatitude φ from +z-axis, and azimuth θ.' },
  ],
  theoryLatex: [
    '\\iiint_E f\\,dV = \\iiint f(r\\cos\\theta, r\\sin\\theta, z)\\,r\\,dz\\,dr\\,d\\theta',
    '\\iiint_E f\\,dV = \\iiint f(\\rho\\sin\\phi\\cos\\theta, \\rho\\sin\\phi\\sin\\theta, \\rho\\cos\\phi)\\,\\rho^2\\sin\\phi\\,d\\rho\\,d\\phi\\,d\\theta',
  ],
  hypotheses: [
    'Always constrain colatitude φ to [0, π] so sin φ ≥ 0 and the Jacobian determinant stays nonnegative.',
  ],
  CanvasComponent: TiCanvas,
  ControlsComponent: TiControls,
}
