import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Line } from '@react-three/drei'
import * as THREE from 'three'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D, type PlotDragHandle } from '../../components/primitives/PlotCanvas2D'
import { InteractiveSpace3D } from '../../components/primitives/InteractiveSpace3D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { GraphFormulaCard } from '../../components/primitives/GraphFormulaCard'
import { drawArrow2D, drawCanvasTag, drawRightAngleMarker } from '../../components/primitives/canvasAnnotations'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import { prefersReducedMotion } from '../../utils/tween'

interface OrthProjState {
  dim: 2 | 3
  ax: number
  ay: number
  bx: number
  by: number
  bz: number
  showReflection: boolean
  setField: (patch: Partial<OrthProjState>) => void
}

export const useOrthProjStore = create<OrthProjState>((set) => ({
  dim: 2,
  ax: 2.0,
  ay: 0.9,
  bx: 1.2,
  by: 2.1,
  bz: 1.8,
  showReflection: true,
  setField: (patch) => set(patch),
}))

export function computeProj2D(ax: number, ay: number, bx: number, by: number) {
  const denom = Math.max(1e-6, ax * ax + ay * ay)
  const coeff = (ax * bx + ay * by) / denom
  const px = coeff * ax
  const py = coeff * ay
  const ex = bx - px
  const ey = by - py
  const rx = 2 * px - bx
  const ry = 2 * py - by
  const P = [
    [(ax * ax) / denom, (ax * ay) / denom],
    [(ax * ay) / denom, (ay * ay) / denom],
  ]
  return { px, py, ex, ey, rx, ry, P, dist: Math.hypot(ex, ey), projNorm: Math.hypot(px, py) }
}

const Plane3DScene: React.FC<{ bx: number; by: number; bz: number; showReflection: boolean }> = ({
  bx,
  by,
  bz,
  showReflection,
}) => {
  // Plane W spanned by a1 = (1, 0, 0.25) and a2 = (0, 1, -0.35) -> normal n = (-0.25, 0.35, 1)
  const n = [-0.25, 0.35, 1]
  const nLenSq = n[0] * n[0] + n[1] * n[1] + n[2] * n[2]
  const dot = bx * n[0] + by * n[1] + bz * n[2]
  const ex = (dot / nLenSq) * n[0]
  const ey = (dot / nLenSq) * n[1]
  const ez = (dot / nLenSq) * n[2]
  const px = bx - ex
  const py = by - ey
  const pz = bz - ez
  const rx = px - ex
  const ry = py - ey
  const rz = pz - ez

  const to3 = (x: number, y: number, z: number): [number, number, number] => [x, z, -y]

  const planeGeo = useMemo(() => {
    const g = new THREE.PlaneGeometry(5, 5)
    const normal = new THREE.Vector3(...to3(n[0], n[1], n[2])).normalize()
    g.lookAt(normal)
    return g
  }, [])

  React.useEffect(() => () => planeGeo.dispose(), [planeGeo])

  const nUnit = to3((n[0] / Math.sqrt(nLenSq)) * 2.5, (n[1] / Math.sqrt(nLenSq)) * 2.5, (n[2] / Math.sqrt(nLenSq)) * 2.5)

  return (
    <group>
      <mesh geometry={planeGeo} renderOrder={1}>
        <meshBasicMaterial color="#58C4DD" transparent opacity={0.18} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      {/* W⊥ normal line */}
      <Line points={[[-nUnit[0], -nUnit[1], -nUnit[2]], nUnit]} color="#FC6255" lineWidth={2} dashed dashSize={0.16} gapSize={0.12} />
      {/* b (gold), p (sky), residual e (rose) */}
      <Line points={[[0, 0, 0], to3(bx, by, bz)]} color="#F4D03F" lineWidth={3.5} />
      <Line points={[[0, 0, 0], to3(px, py, pz)]} color="#58C4DD" lineWidth={3.5} />
      <Line points={[to3(px, py, pz), to3(bx, by, bz)]} color="#FC6255" lineWidth={2.8} />
      {showReflection && (
        <Line points={[[0, 0, 0], to3(rx, ry, rz)]} color="#9A72AC" lineWidth={2.5} dashed dashSize={0.14} gapSize={0.1} />
      )}
    </group>
  )
}

const OrthProjCanvas: React.FC = () => {
  const st = useOrthProjStore()
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [animPhase, setAnimPhase] = useState(2.2)
  const orbitRef = useRef(0)
  const p2 = useMemo(() => computeProj2D(st.ax, st.ay, st.bx, st.by), [st.ax, st.ay, st.bx, st.by])

  useEffect(() => {
    if (!playing) return
    if (prefersReducedMotion()) {
      setPlaying(false)
      return
    }
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const cur = useOrthProjStore.getState()
      if (cur.dim === 2) {
        setAnimPhase((prev) => (prev + dt * 0.85 * speed) % (cur.showReflection ? 2.4 : 1.4))
      } else {
        orbitRef.current += dt * 0.9 * speed
        const t = orbitRef.current
        cur.setField({
          bx: Number((1.7 * Math.cos(t)).toFixed(2)),
          by: Number((1.4 * Math.sin(t)).toFixed(2)),
          bz: Number((1.3 + 0.7 * Math.sin(2 * t)).toFixed(2)),
        })
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, speed])

  const dragHandles = useMemo<PlotDragHandle[]>(
    () =>
      st.dim === 2
        ? [
            {
              id: 'op-a',
              x: st.ax,
              y: st.ay,
              color: 'sky',
              label: 'a',
              onDrag: (wx, wy) => {
                setPlaying(false)
                setAnimPhase(2.2)
                if (Math.hypot(wx, wy) > 0.25) {
                  st.setField({ ax: Number(wx.toFixed(2)), ay: Number(wy.toFixed(2)) })
                }
              },
            },
            {
              id: 'op-b',
              x: st.bx,
              y: st.by,
              color: 'amber',
              label: 'b',
              onDrag: (wx, wy) => {
                setPlaying(false)
                setAnimPhase(2.2)
                st.setField({ bx: Number(wx.toFixed(2)), by: Number(wy.toFixed(2)) })
              },
            },
          ]
        : [],
    [st.dim, st.ax, st.ay, st.bx, st.by],
  )

  if (st.dim === 3) {
    const n = [-0.25, 0.35, 1]
    const nLenSq = n[0] * n[0] + n[1] * n[1] + n[2] * n[2]
    const dot = st.bx * n[0] + st.by * n[1] + st.bz * n[2]
    const dist = Math.abs(dot) / Math.sqrt(nLenSq)

    return (
      <InteractiveSpace3D
        cameraPosition={[5.4, 4.3, 5.4]}
        animation={{
          playing,
          onToggle: () => setPlaying((p) => !p),
          speed,
          onCycleSpeed: () => setSpeed((v) => (v === 0.5 ? 1 : v === 1 ? 2 : 0.5)),
          label: 'Orbit b',
        }}
        topLeftBanner={
          <GraphFormulaCard
            latex={'\\mathbf{b} = \\mathbf{p} + \\mathbf{e}, \\quad \\mathbf{p} \\in W,\\; \\mathbf{e} \\in W^\\perp'}
            explanation="Cyan plane is W (dim 2); dashed red normal line is W⊥ (dim 1). Orbit or scrub b to see its closest point p and reflection Rb."
          />
        }
        hudItems={[
          { label: 'dim W + dim W⊥', value: '2 + 1 = 3', accent: 'sky' },
          { label: 'dist(b, W) = ‖e‖', value: dist.toFixed(3), accent: 'rose' },
        ]}
      >
        <Plane3DScene bx={st.bx} by={st.by} bz={st.bz} showReflection={st.showReflection} />
      </InteractiveSpace3D>
    )
  }

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="flex-1 min-h-[320px]">
        <PlotCanvas2D
          initialScale={74}
          dragHandles={dragHandles}
          animation={{
            playing,
            onToggle: () => {
              if (!playing) setAnimPhase(0)
              setPlaying((p) => !p)
            },
            speed,
            onCycleSpeed: () => setSpeed((v) => (v === 0.5 ? 1 : v === 1 ? 2 : 0.5)),
            label: 'Drop & Reflect',
          }}
          topLeftBanner={
            <GraphFormulaCard
              latex={`P = \\frac{\\mathbf{a}\\mathbf{a}^T}{\\mathbf{a}^T\\mathbf{a}} = \\begin{pmatrix}${p2.P[0][0].toFixed(2)}&${p2.P[0][1].toFixed(2)}\\\\${p2.P[1][0].toFixed(2)}&${p2.P[1][1].toFixed(2)}\\end{pmatrix},\\; R = 2P - I`}
              explanation="Drag target b (gold) or basis a (sky). Projection p minimizes distance ‖b − p‖; orthogonal reflection Rb mirrors across W."
            />
          }
          hudItems={[
            { label: 'p = Pb', value: `(${p2.px.toFixed(2)}, ${p2.py.toFixed(2)})`, accent: 'sky' },
            { label: 'dist = ‖e‖', value: p2.dist.toFixed(3), accent: 'rose' },
            { label: 'tr(P)', value: (p2.P[0][0] + p2.P[1][1]).toFixed(2), accent: 'emerald' },
          ]}
          legendItems={[
            { label: 'Subspace W = span(a)', style: 'sky' },
            { label: 'Complement W⊥', style: 'dashed' },
            { label: 'Residual e ∈ W⊥', style: 'rose' },
            { label: 'Target b', style: 'amber' },
          ]}
          draw={({ ctx, toScreen }) => {
            const len = Math.max(1e-6, Math.hypot(st.ax, st.ay))
            const ux = st.ax / len
            const uy = st.ay / len
            const nx = -uy
            const ny = ux

            const dropT = playing ? Math.min(1, animPhase) : 1
            const reflectT = playing ? Math.max(0, Math.min(1, animPhase - 1)) : 1

            // Draw W line (brief mirror flash right around phase = 1)
            const [wx1, wy1] = toScreen(-ux * 5, -uy * 5)
            const [wx2, wy2] = toScreen(ux * 5, uy * 5)
            ctx.save()
            const flash = playing && animPhase > 0.9 && animPhase < 1.25
            ctx.strokeStyle = flash ? '#83C167' : 'rgba(88, 196, 221, 0.5)'
            ctx.lineWidth = flash ? 3.2 : 2
            ctx.beginPath()
            ctx.moveTo(wx1, wy1)
            ctx.lineTo(wx2, wy2)
            ctx.stroke()

            // Draw W⊥ line
            const [nx1, ny1] = toScreen(-nx * 5, -ny * 5)
            const [nx2, ny2] = toScreen(nx * 5, ny * 5)
            ctx.setLineDash([5, 5])
            ctx.strokeStyle = '#404040'
            ctx.lineWidth = 1.6
            ctx.beginPath()
            ctx.moveTo(nx1, ny1)
            ctx.lineTo(nx2, ny2)
            ctx.stroke()
            ctx.restore()

            const [oxS, oyS] = toScreen(0, 0)
            const [pxS, pyS] = toScreen(p2.px, p2.py)
            const [bxS, byS] = toScreen(st.bx, st.by)
            const [rxS, ryS] = toScreen(p2.rx, p2.ry)
            const [wxDirX, wxDirY] = toScreen(ux, uy)

            // Pythagorean right triangle shading
            if (p2.dist > 0.12 && dropT > 0.85) {
              ctx.save()
              ctx.fillStyle = 'rgba(131, 193, 103, 0.09)'
              ctx.beginPath()
              ctx.moveTo(oxS, oyS)
              ctx.lineTo(pxS, pyS)
              ctx.lineTo(bxS, byS)
              ctx.closePath()
              ctx.fill()
              ctx.restore()
              drawRightAngleMarker(ctx, pxS, pyS, wxDirX - oxS, wxDirY - oyS, bxS - pxS, byS - pyS, '#83C167', 12)
            }

            // Animated dropping residual segment & dot
            const dropX = st.bx + (p2.px - st.bx) * dropT
            const dropY = st.by + (p2.py - st.by) * dropT
            const [dxS, dyS] = toScreen(dropX, dropY)

            drawArrow2D(ctx, oxS, oyS, bxS, byS, '#F4D03F', 2.8)
            drawArrow2D(ctx, oxS, oyS, pxS, pyS, '#58C4DD', 3.0)
            ctx.save()
            ctx.setLineDash([5, 4])
            ctx.strokeStyle = '#FC6255'
            ctx.lineWidth = 2.2
            ctx.beginPath()
            ctx.moveTo(bxS, byS)
            ctx.lineTo(dxS, dyS)
            ctx.stroke()
            ctx.restore()
            if (dropT < 0.99) {
              ctx.beginPath()
              ctx.arc(dxS, dyS, 5.2, 0, Math.PI * 2)
              ctx.fillStyle = '#FC6255'
              ctx.fill()
            } else {
              drawArrow2D(ctx, pxS, pyS, bxS, byS, '#FC6255', 2.4)
            }

            if (st.showReflection && reflectT > 0.02) {
              const refX = p2.px + (p2.rx - p2.px) * reflectT
              const refY = p2.py + (p2.ry - p2.py) * reflectT
              const [rfxS, rfyS] = toScreen(refX, refY)
              drawArrow2D(ctx, oxS, oyS, rfxS, rfyS, '#9A72AC', 2.2)
              if (reflectT < 0.99) {
                ctx.beginPath()
                ctx.arc(rfxS, rfyS, 4.8, 0, Math.PI * 2)
                ctx.fillStyle = '#9A72AC'
                ctx.fill()
              } else {
                drawCanvasTag(ctx, rxS + 8, ryS + 4, 'Rb', '#000000', '#9A72AC', '#9A72AC')
              }
            }

            drawCanvasTag(ctx, pxS + 8, pyS + 16, 'p = Pb', '#000000', '#58C4DD', '#58C4DD')
            const [mx, my] = toScreen(0.5 * (p2.px + st.bx), 0.5 * (p2.py + st.by))
            drawCanvasTag(ctx, mx + 8, my, 'e ∈ W⊥', '#000000', '#FC6255', '#FC6255')
          }}
        />
      </div>

      <div className="px-4 py-2 border-t border-[#1a1a1a] bg-[#050505] flex flex-wrap items-center justify-between gap-2 text-[12px] font-mono-num text-[#a3a3a3]">
        <span>
          Pythagoras: ‖p‖² + ‖e‖² ={' '}
          <strong className="text-white">{(p2.projNorm ** 2 + p2.dist ** 2).toFixed(2)}</strong>{' '}
          = ‖b‖² ={' '}
          <strong className="text-[#F4D03F]">{(st.bx ** 2 + st.by ** 2).toFixed(2)}</strong>
        </span>
        <span className="text-[#83C167]">P² = P · Pᵀ = P · rank(P) = 1</span>
      </div>
    </div>
  )
}

const OrthProjControls: React.FC = () => {
  const st = useOrthProjStore()

  return (
    <div className="space-y-3.5">
      <div className="grid grid-cols-2 gap-1 p-0.5 rounded border border-[#222222] bg-[#060606]">
        {([2, 3] as const).map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => st.setField({ dim: d })}
            className="h-8 rounded-sm text-[12px] font-medium cursor-pointer transition-colors"
            style={{
              backgroundColor: st.dim === d ? '#1f1f1f' : 'transparent',
              color: st.dim === d ? '#ffffff' : '#8a8a8a',
            }}
          >
            {d}D {d === 2 ? 'Line W' : 'Plane W'}
          </button>
        ))}
      </div>

      <div className="space-y-2.5">
        <ScrubbableNumberInput latexLabel={'b_x'} value={st.bx} onChange={(v) => st.setField({ bx: v })} step={0.1} min={-3} max={3} precision={2} />
        <ScrubbableNumberInput latexLabel={'b_y'} value={st.by} onChange={(v) => st.setField({ by: v })} step={0.1} min={-3} max={3} precision={2} />
        {st.dim === 3 && (
          <ScrubbableNumberInput latexLabel={'b_z'} value={st.bz} onChange={(v) => st.setField({ bz: v })} step={0.1} min={-3} max={3} precision={2} />
        )}
      </div>

      <label className="flex items-center gap-2 text-[12.5px] text-[#d4d4d4] cursor-pointer pt-1">
        <input
          type="checkbox"
          checked={st.showReflection}
          onChange={(e) => st.setField({ showReflection: e.target.checked })}
          className="accent-[#9A72AC]"
        />
        <span>Show orthogonal reflection Rb (R = 2P − I)</span>
      </label>

      <div className="p-3 rounded border border-[#1f1f1f] bg-[#060606] space-y-1.5 text-[12px] text-[#a3a3a3]">
        <div className="text-white font-medium">Direct sum decomposition</div>
        <div className="overflow-x-auto">
          <KaTeXBlock math={'V = W \\oplus W^\\perp,\\quad \\mathbf{b} = P\\mathbf{b} + (I-P)\\mathbf{b}'} throttleMs={0} />
        </div>
        <p className="leading-snug">
          Orthogonal reflection R = 2P − I satisfies RᵀR = I and reverses the W⊥ component while fixing W.
        </p>
      </div>
    </div>
  )
}

export const OrthogonalProjectionComplementModule: MathModuleContract = {
  id: 'orthogonal-projection-complement',
  courseCode: 'MI1141E',
  title: 'Orthogonal Complements, Projection Matrices & Reflections',
  kind: 'visual',
  beginnerSummary:
    'Every vector b splits uniquely into a shadow p inside subspace W and a strictly perpendicular error e in its orthogonal complement W⊥. Drag b to watch the projection matrix P, minimum distance, and orthogonal reflection Rb update simultaneously in 2D and 3D.',
  formulaAnatomy: {
    title: 'Orthogonal Decomposition & Reflection',
    fullLatex: '\\mathbf{b} = \\underbrace{P\\mathbf{b}}_{\\mathbf{p}\\in W} + \\underbrace{(I - P)\\mathbf{b}}_{\\mathbf{e}\\in W^\\perp}, \\qquad R = 2P - I',
    terms: [
      { id: 'op-p', latex: 'P', color: 'blue', label: 'Projection matrix', meaning: 'Symmetric idempotent matrix (P² = P = Pᵀ) mapping V onto W.' },
      { id: 'op-e', latex: 'I - P', color: 'red', label: 'Complement projector', meaning: 'Projects onto W⊥ to extract the shortest error vector e.' },
      { id: 'op-h', latex: 'R', color: 'purple', label: 'Orthogonal reflection', meaning: 'Mirrors across W satisfying R² = I and Rᵀ = R.' },
    ],
  },
  workedDerivations: [
    {
      title: 'Deriving P = A(AᵀA)⁻¹Aᵀ from orthogonality',
      latex: 'A^T(\\mathbf{b} - A\\hat{\\mathbf{x}}) = \\mathbf{0} \\implies \\hat{\\mathbf{x}} = (A^TA)^{-1}A^T\\mathbf{b} \\implies P = A(A^TA)^{-1}A^T',
      explanation: 'Requiring the residual e to sit in W⊥ = N(Aᵀ) yields the normal equations immediately.',
    },
    {
      title: 'Why tr(P) equals dim(W)',
      latex: 'P^2 = P \\implies \\lambda_i \\in \\{0, 1\\} \\implies \\operatorname{tr}(P) = \\sum \\lambda_i = \\operatorname{rank}(P) = \\dim W',
      explanation: 'Vectors in W have eigenvalue 1; vectors in W⊥ have eigenvalue 0.',
    },
  ],
  guidedSteps: [
    { id: 'op-g1', prompt: 'Drag target b until b lies on the dashed W⊥ line.', hint: 'Projection p collapses to the origin: Pb = 0.' },
    { id: 'op-g2', prompt: 'Verify Pythagoras in the bottom bar while dragging a and b.', hint: '‖p‖² + ‖e‖² always equals ‖b‖².' },
    { id: 'op-g3', prompt: 'Switch to 3D Plane W and scrub bz.', hint: 'See the residual vector drop orthogonally onto the plane.' },
  ],
  glossary: [
    { term: 'Orthogonal complement', symbol: 'W^\\perp', plainEnglish: 'Set of all vectors perpendicular to every vector in W.' },
    { term: 'Idempotent', symbol: 'P^2 = P', plainEnglish: 'Projecting a shadow a second time leaves it unchanged.' },
    { term: 'Best approximation', symbol: '\\min_{w\\in W}\\|b-w\\|', plainEnglish: 'The orthogonal projection Pb uniquely minimizes distance to W.' },
    { term: 'Orthogonal reflection', symbol: 'R = 2P - I', plainEnglish: 'Mirrors vectors across W while preserving all lengths.' },
  ],
  theoryLatex: [
    'P = A(A^T A)^{-1} A^T, \\qquad P^T = P, \\qquad P^2 = P',
    '\\dim W + \\dim W^\\perp = n, \\qquad W \\cap W^\\perp = \\{\\mathbf{0}\\}',
    'R = 2P - I \\implies R^T R = I, \\quad R^2 = I',
  ],
  hypotheses: [
    'Columns of A must be linearly independent so AᵀA is invertible.',
    'Orthogonal projection P is uniquely determined by W, independent of which basis A you pick.',
    'If W = span(u₁,…,uₖ) is already orthonormal, then P = u₁u₁ᵀ + … + uₖuₖᵀ.',
  ],
  CanvasComponent: OrthProjCanvas,
  ControlsComponent: OrthProjControls,
}
