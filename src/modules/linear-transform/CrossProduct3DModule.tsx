import React, { useEffect, useMemo } from 'react'
import { Html, Line } from '@react-three/drei'
import { create } from 'zustand'
import * as THREE from 'three'
import type { MathModuleContract, MathPreset } from '../../types/curriculum'
import { crossProduct3D, determinant, dotProduct } from '../../math/linearAlgebra'
import { fmtNum } from '../../math/constants'
import { InteractiveSpace3D } from '../../components/primitives/InteractiveSpace3D'
import { ParameterPanel } from '../../components/primitives/ParameterPanel'
import { GraphFormulaCard } from '../../components/primitives/GraphFormulaCard'
import { useAppStore } from '../../store/useAppStore'

interface CrossState {
  u: [number, number, number]
  v: [number, number, number]
  w: [number, number, number]
  showVolumeBox: boolean
}

const PRESETS: MathPreset<CrossState>[] = [
  {
    id: 'cp-ortho',
    label: 'Right-Hand Axes (i × j = k)',
    tier: 'starter',
    description: 'Unit x and y span a 1×1 square; u × v points straight up along z with length = Area = 1.',
    state: { u: [1.5, 0, 0], v: [0, 1.5, 0], w: [0, 0, 1.6], showVolumeBox: false },
  },
  {
    id: 'cp-parallelepiped',
    label: '3D Parallelepiped Volume = (u × v) · c',
    tier: 'standard',
    description: 'Dotting u × v with a 3rd vector c computes signed 3D volume det([u, v, c])!',
    state: { u: [1.8, 0.3, 0], v: [0.4, 1.6, 0.3], w: [0.3, 0.4, 1.7], showVolumeBox: true },
  },
  {
    id: 'cp-parallel',
    label: 'Parallel Vectors (u × v = 0 Collapse!)',
    tier: 'edge',
    description: 'When v is parallel to u, the parallelogram flattens to zero area so u × v vanishes.',
    state: { u: [1.6, 0.8, 0.4], v: [-1.6, -0.8, -0.4], w: [0, 0, 1.5], showVolumeBox: false },
  },
]

const useCpStore = create<
  CrossState & {
    activePresetId: string
    setVec: (which: 'u' | 'v' | 'w', idx: 0 | 1 | 2, val: number) => void
    setShowBox: (b: boolean) => void
    applyPreset: (p: MathPreset<CrossState>) => void
  }
>((set) => ({
  ...PRESETS[1].state,
  activePresetId: PRESETS[1].id,
  setVec: (which, idx, val) =>
    set((s) => {
      const next = [...s[which]] as [number, number, number]
      next[idx] = val
      return { [which]: next, activePresetId: '' } as Partial<CrossState>
    }),
  setShowBox: (showVolumeBox) => set({ showVolumeBox }),
  applyPreset: (p) => set({ ...p.state, activePresetId: p.id }),
}))

// Map math (x,y,z) -> Three.js (x, z, -y) so z is vertical up
const to3 = (p: [number, number, number]): [number, number, number] => [p[0], p[2], -p[1]]

const CrossScene: React.FC = () => {
  const { u, v, w, showVolumeBox } = useCpStore()
  const theme = useAppStore((s) => s.theme)
  const isLight = theme === 'light'
  const sky = isLight ? '#0284c7' : '#38bdf8'
  const emerald = isLight ? '#059669' : '#10b981'
  const amber = isLight ? '#d97706' : '#f59e0b'
  const rose = isLight ? '#e11d48' : '#f43f5e'
  const badgeBg = isLight ? 'rgba(248,250,252,0.94)' : 'rgba(13,17,25,0.92)'
  const cp = useMemo(() => crossProduct3D(u, v), [u, v])

  const paraGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry()
    const a = to3([0, 0, 0])
    const b = to3(u)
    const c = to3([u[0] + v[0], u[1] + v[1], u[2] + v[2]])
    const d = to3(v)
    geo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3),
    )
    geo.computeVertexNormals()
    return geo
  }, [u, v])

  useEffect(() => () => paraGeo.dispose(), [paraGeo])

  const uv: [number, number, number] = [u[0] + v[0], u[1] + v[1], u[2] + v[2]]
  const uw: [number, number, number] = [u[0] + w[0], u[1] + w[1], u[2] + w[2]]
  const vw: [number, number, number] = [v[0] + w[0], v[1] + w[1], v[2] + w[2]]
  const uvw: [number, number, number] = [u[0] + v[0] + w[0], u[1] + v[1] + w[1], u[2] + v[2] + w[2]]

  return (
    <group>
      {/* Shaded Parallelogram spanned by u and v */}
      <mesh geometry={paraGeo}>
        <meshBasicMaterial color={sky} transparent opacity={0.22} side={THREE.DoubleSide} />
      </mesh>
      <Line points={[to3([0, 0, 0]), to3(u), to3(uv), to3(v), to3([0, 0, 0])]} color={sky} lineWidth={1.5} />

      {/* u (Sky), v (Emerald), u x v (Amber) with 3D labels */}
      <Line points={[to3([0, 0, 0]), to3(u)]} color={sky} lineWidth={3.5} />
      <Line points={[to3([0, 0, 0]), to3(v)]} color={emerald} lineWidth={3.5} />
      <Line points={[to3([0, 0, 0]), to3(cp)]} color={amber} lineWidth={4} />
      <Html position={to3(u)} center>
        <div className="px-1 rounded font-mono-num text-[9px] pointer-events-none shadow-sm" style={{ backgroundColor: badgeBg, color: sky }}>u</div>
      </Html>
      <Html position={to3(v)} center>
        <div className="px-1 rounded font-mono-num text-[9px] pointer-events-none shadow-sm" style={{ backgroundColor: badgeBg, color: emerald }}>v</div>
      </Html>
      <Html position={to3(cp)} center>
        <div className="px-1.5 py-0.5 rounded border font-mono-num text-[9px] whitespace-nowrap pointer-events-none shadow-sm" style={{ backgroundColor: badgeBg, borderColor: amber, color: amber }}>
          u × v (Area = {fmtNum(Math.hypot(...cp), 2)})
        </div>
      </Html>

      {/* 3D Parallelepiped edges if enabled */}
      {showVolumeBox && (
        <group>
          <Line points={[to3([0, 0, 0]), to3(w)]} color={rose} lineWidth={3} />
          <Line points={[to3(u), to3(uw)]} color="#94a3b8" dashed dashSize={0.12} gapSize={0.08} lineWidth={1.2} />
          <Line points={[to3(v), to3(vw)]} color="#94a3b8" dashed dashSize={0.12} gapSize={0.08} lineWidth={1.2} />
          <Line points={[to3(uv), to3(uvw)]} color="#94a3b8" dashed dashSize={0.12} gapSize={0.08} lineWidth={1.2} />
          <Line points={[to3(w), to3(uw), to3(uvw), to3(vw), to3(w)]} color="#94a3b8" lineWidth={1.2} />
        </group>
      )}
    </group>
  )
}

const CrossCanvas: React.FC = () => {
  const { u, v, w, showVolumeBox } = useCpStore()
  const cp = crossProduct3D(u, v)
  const area = Math.hypot(...cp)
  const signedVol = determinant([u, v, w])
  const dotCheck = dotProduct(cp, w)

  return (
    <InteractiveSpace3D
      cameraPosition={[5.5, 4.5, 5.5]}
      topLeftBanner={
        <GraphFormulaCard
          latex={`\\|\\mathbf{u}\\times\\mathbf{v}\\| = ${fmtNum(area, 2)},\\quad (\\mathbf{u}\\times\\mathbf{v})\\cdot\\mathbf{c} = ${fmtNum(dotCheck, 2)}`}
          explanation="Amber u×v stands perpendicular to u and v with length equal to the blue parallelogram area; dotting with c gives signed 3D volume."
        />
      }
      hudItems={[
        { label: 'u × v', value: `[${cp.map((x) => fmtNum(x, 2)).join(', ')}]`, accent: 'amber' },
        { label: 'AREA ||u×v||', value: fmtNum(area, 3), accent: 'sky' },
        ...(showVolumeBox
          ? [{ label: 'DET (u×v)·c', value: fmtNum(dotCheck, 3), accent: signedVol >= 0 ? ('emerald' as const) : ('rose' as const) }]
          : []),
      ]}
    >
      <CrossScene />
    </InteractiveSpace3D>
  )
}

const CrossControls: React.FC = () => {
  const st = useCpStore()
  return (
    <div className="space-y-2.5">
      <button
        onClick={() => st.setShowBox(!st.showVolumeBox)}
        className="w-full py-1.5 rounded border font-mono-num text-[11px] cursor-pointer"
        style={
          st.showVolumeBox
            ? { backgroundColor: 'var(--hl-rose)', color: '#ffffff', borderColor: 'var(--hl-rose)' }
            : { backgroundColor: 'var(--bg-canvas)', color: 'var(--fg-secondary)', borderColor: 'var(--border-grid)' }
        }
      >
        {st.showVolumeBox ? '3D Parallelepiped Vector c: ON' : 'Show 3rd Vector c (3D Volume)'}
      </button>

      <ParameterPanel
        sliders={[
          { id: 'cp-ux', label: 'uₓ (Sky)', value: st.u[0], min: -2.5, max: 2.5, step: 0.1, accent: 'sky', onChange: (val) => st.setVec('u', 0, val) },
          { id: 'cp-uy', label: 'uᵧ (Sky)', value: st.u[1], min: -2.5, max: 2.5, step: 0.1, accent: 'sky', onChange: (val) => st.setVec('u', 1, val) },
          { id: 'cp-vx', label: 'vₓ (Emerald)', value: st.v[0], min: -2.5, max: 2.5, step: 0.1, accent: 'emerald', onChange: (val) => st.setVec('v', 0, val) },
          { id: 'cp-vy', label: 'vᵧ (Emerald)', value: st.v[1], min: -2.5, max: 2.5, step: 0.1, accent: 'emerald', onChange: (val) => st.setVec('v', 1, val) },
          ...(st.showVolumeBox
            ? [{ id: 'cp-wz', label: 'c_z Height (Rose)', value: st.w[2], min: -2.5, max: 2.5, step: 0.1, accent: 'rose' as const, onChange: (val: number) => st.setVec('w', 2, val) }]
            : []),
        ]}
        presets={PRESETS}
        activePresetId={st.activePresetId}
        onSelectPreset={st.applyPreset}
      />
    </div>
  )
}

export const CrossProduct3DModule: MathModuleContract = {
  id: 'cross-product-3d',
  courseCode: 'MI1141E',
  title: '3D Cross Product & Determinant Duality',
  subtitleVi: 'Tích có hướng 3D & Thể tích định thức',
  beginnerSummary:
    'The cross product u × v produces a single 3D vector standing perpendicular to both u and v, whose length equals the shaded parallelogram area! Dotting it with a 3rd vector c gives the exact 3D box volume det([u, v, c]).',
  guidedSteps: [
    {
      id: 'cp-s1',
      prompt: 'Slide c_z from +1.7 down through 0 to -1.7 in Parallelepiped mode.',
      hint: 'Crossing c_z = 0 flips orientation from right-handed (+) to left-handed (-), changing determinant sign!',
    },
  ],
  glossary: [
    { term: 'Cross Product', symbol: '\\mathbf{u}\\times\\mathbf{v}', plainEnglish: 'Vector perpendicular to u and v with length = ||u|| ||v|| sin(θ).' },
  ],
  theoryLatex: [
    '\\det([\\mathbf{u},\\mathbf{v},\\mathbf{c}]) = (\\mathbf{u}\\times\\mathbf{v})\\cdot\\mathbf{c}',
  ],
  hypotheses: [
    'u × v = 0 if and only if u and v are parallel (linearly dependent).',
  ],
  CanvasComponent: CrossCanvas,
  ControlsComponent: CrossControls,
}
