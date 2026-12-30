import React, { useEffect, useMemo, useRef, useState } from 'react'
import { create } from 'zustand'
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Pause, Play } from 'lucide-react'
import { Line } from '@react-three/drei'
import * as THREE from 'three'
import type { MathModuleContract } from '../../types/curriculum'
import { computeRrefSteps, type RowOpType } from '../../math/linearAlgebraCore'
import { easeInOutCubic, prefersReducedMotion } from '../../utils/tween'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { InteractiveSpace3D } from '../../components/primitives/InteractiveSpace3D'
import { PresetIcons, VisualPresetButton } from '../../components/primitives/VisualPresetButton'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import { drawMathCanvasText } from '../../components/primitives/canvasMathFont'

export function interpolateMatrix(prev: number[][], cur: number[][], t: number): number[][] {
  const alpha = Math.max(0, Math.min(1, Number.isFinite(t) ? t : 1))
  if (prev.length !== cur.length) return cur.map((r) => r.map((v) => (Number.isFinite(v) ? v : 0)))
  return cur.map((row, r) => {
    const pRow = prev[r]
    if (!pRow || pRow.length !== row.length) return row.map((v) => (Number.isFinite(v) ? v : 0))
    return row.map((v, c) => {
      const a = Number.isFinite(pRow[c]) ? pRow[c] : 0
      const b = Number.isFinite(v) ? v : 0
      return a + (b - a) * alpha
    })
  })
}

type DimMode = 2 | 3
type ViewMode = 'space' | 'rows'

const PRESETS_2X2: { label: string; latex: string; m: number[][] }[] = [
  {
    label: 'Unique (det ≠ 0)',
    latex: '\\det A = 4',
    m: [
      [2, 1, 5],
      [0, 2, 2],
    ],
  },
  {
    label: 'Swap Trigger',
    latex: 'R_1 \\leftrightarrow R_2',
    m: [
      [0, 2, 4],
      [2, 1, 5],
    ],
  },
  {
    label: 'Shear Demo',
    latex: 'R_2 - 2R_1',
    m: [
      [1, 0, 1],
      [2, 1, 4],
    ],
  },
  {
    label: 'Singular (det = 0)',
    latex: '\\det A = 0',
    m: [
      [1, 2, 3],
      [2, 4, 6],
    ],
  },
]

const PRESETS_3X3: { label: string; latex: string; m: number[][] }[] = [
  {
    label: 'Rank 3',
    latex: '\\text{rank}=3',
    m: [
      [2, 1, -1, 8],
      [-3, -1, 2, -11],
      [-2, 1, 2, -3],
    ],
  },
  {
    label: 'Free Var',
    latex: '\\text{null}=1',
    m: [
      [1, 2, 1, 4],
      [2, 4, 3, 9],
      [3, 6, 4, 13],
    ],
  },
  {
    label: 'Inconsistent',
    latex: '0 = c',
    m: [
      [1, 1, 1, 2],
      [0, 1, 2, 3],
      [1, 2, 3, 7],
    ],
  },
]

interface RrefStoreState {
  dim: DimMode
  viewMode: ViewMode
  matrix: number[][]
  stepIdx: number
  setDim: (dim: DimMode) => void
  setViewMode: (v: ViewMode) => void
  setCell: (r: number, c: number, val: number) => void
  loadPreset: (m: number[][]) => void
  setStepIdx: (idx: number) => void
}

export const useRrefStore = create<RrefStoreState>((set) => ({
  dim: 2,
  viewMode: 'space',
  matrix: PRESETS_2X2[0].m.map((r) => [...r]),
  stepIdx: 0,
  setDim: (dim) =>
    set({
      dim,
      matrix: (dim === 2 ? PRESETS_2X2[0].m : PRESETS_3X3[0].m).map((r) => [...r]),
      stepIdx: 0,
    }),
  setViewMode: (viewMode) => set({ viewMode }),
  setCell: (r, c, val) =>
    set((s) => {
      const next = s.matrix.map((row) => [...row])
      next[r][c] = Number.isFinite(val) ? val : 0
      return { matrix: next, stepIdx: 0 }
    }),
  loadPreset: (m) => set({ matrix: m.map((r) => [...r]), stepIdx: 0 }),
  setStepIdx: (stepIdx) => set({ stepIdx }),
}))

const OP_BADGE: Record<RowOpType, { label: string; color: string }> = {
  init: { label: 'Start', color: '#737373' },
  shear: { label: 'Shear (×1)', color: '#83C167' },
  swap: { label: 'Swap (×−1)', color: '#F4D03F' },
  scale: { label: 'Scale (×c)', color: '#58C4DD' },
}

const to3 = (x: number, y: number, z: number): [number, number, number] => [x, z, -y]

/** 3D Parallelepiped spanned by the 3 row vectors of leading 3×3 matrix */
const Parallelepiped3D: React.FC<{ m: number[][]; det: number; ghost?: boolean }> = ({ m, det, ghost = false }) => {
  const v1 = useMemo(() => new THREE.Vector3(...to3(m[0][0], m[0][1], m[0][2])), [m])
  const v2 = useMemo(() => new THREE.Vector3(...to3(m[1][0], m[1][1], m[1][2])), [m])
  const v3 = useMemo(() => new THREE.Vector3(...to3(m[2][0], m[2][1], m[2][2])), [m])
  const scale = useMemo(() => {
    const mx = Math.max(1, v1.length(), v2.length(), v3.length())
    return mx > 2.8 ? 2.8 / mx : 1
  }, [v1, v2, v3])

  const s1 = v1.clone().multiplyScalar(scale)
  const s2 = v2.clone().multiplyScalar(scale)
  const s3 = v3.clone().multiplyScalar(scale)
  const O = new THREE.Vector3(0, 0, 0)
  const s12 = s1.clone().add(s2)
  const s13 = s1.clone().add(s3)
  const s23 = s2.clone().add(s3)
  const s123 = s12.clone().add(s3)

  const col = ghost ? '#666666' : Math.abs(det) < 1e-6 ? '#FC6255' : det > 0 ? '#58C4DD' : '#FC6255'
  const edges: [[number, number, number], [number, number, number]][] = [
    [O, s1], [O, s2], [O, s3],
    [s1, s12], [s1, s13], [s2, s12], [s2, s23], [s3, s13], [s3, s23],
    [s12, s123], [s13, s123], [s23, s123],
  ].map(([a, b]) => [
    [a.x, a.y, a.z],
    [b.x, b.y, b.z],
  ])

  const facesGeo = useMemo(() => {
    const pts = [
      O, s1, s12, O, s12, s2,
      O, s1, s13, O, s13, s3,
      O, s2, s23, O, s23, s3,
      s3, s13, s123, s3, s123, s23,
      s2, s12, s123, s2, s123, s23,
      s1, s12, s123, s1, s123, s13,
    ]
    const arr = new Float32Array(pts.length * 3)
    pts.forEach((p, i) => {
      arr[i * 3] = p.x
      arr[i * 3 + 1] = p.y
      arr[i * 3 + 2] = p.z
    })
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(arr, 3))
    g.computeVertexNormals()
    return g
  }, [s1.x, s1.y, s1.z, s2.x, s2.y, s2.z, s3.x, s3.y, s3.z])

  React.useEffect(() => () => facesGeo.dispose(), [facesGeo])

  if (ghost) {
    return (
      <group>
        {edges.map((seg, i) => (
          <Line key={i} points={seg} color="#666666" lineWidth={1.1} dashed dashSize={0.14} gapSize={0.1} />
        ))}
      </group>
    )
  }

  return (
    <group>
      <mesh geometry={facesGeo} renderOrder={1}>
        <meshBasicMaterial color={col} transparent opacity={0.14} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      {edges.map((seg, i) => (
        <Line key={i} points={seg} color={i < 3 ? (i === 0 ? '#58C4DD' : i === 1 ? '#F4D03F' : '#83C167') : col} lineWidth={i < 3 ? 3 : 1.4} />
      ))}
    </group>
  )
}

/** 3D Equation Plane ax + by + cz = d */
const EquationPlane3D: React.FC<{ a: number; b: number; c: number; d: number; color: string }> = ({
  a,
  b,
  c,
  d,
  color,
}) => {
  const geom = useMemo(() => {
    const n = new THREE.Vector3(...to3(a, b, c))
    const len = n.length()
    if (len < 1e-6) return null
    const unitN = n.divideScalar(len)
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), unitN)
    const center = unitN.clone().multiplyScalar(Math.max(-3.5, Math.min(3.5, d / len)))
    return { center, quat }
  }, [a, b, c, d])

  if (!geom) return null

  return (
    <mesh position={[geom.center.x, geom.center.y, geom.center.z]} quaternion={geom.quat}>
      <planeGeometry args={[5.2, 5.2]} />
      <meshBasicMaterial color={color} transparent opacity={0.18} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
  )
}

const GaussianRrefCanvas: React.FC = () => {
  const { dim, viewMode, matrix, stepIdx, setCell, setStepIdx } = useRrefStore()
  const [autoPlay, setAutoPlay] = useState(false)
  const [speed, setSpeed] = useState<number>(1)
  const [morphT, setMorphT] = useState(1)
  const res = useMemo(() => computeRrefSteps(matrix, dim), [matrix, dim])
  const clampedIdx = Math.min(stepIdx, res.steps.length - 1)
  const cur = res.steps[clampedIdx]
  const prev = res.steps[Math.max(0, clampedIdx - 1)]
  const badge = OP_BADGE[cur.opType]

  const fromMatrixRef = useRef<number[][]>(cur.matrix)
  const displayMatrixRef = useRef<number[][]>(cur.matrix)
  const prevKeyRef = useRef<string>(`${dim}-${clampedIdx}`)

  const stepKey = `${dim}-${clampedIdx}`
  useEffect(() => {
    if (stepKey === prevKeyRef.current) {
      fromMatrixRef.current = cur.matrix
      displayMatrixRef.current = cur.matrix
      setMorphT(1)
      return
    }
    prevKeyRef.current = stepKey
    if (prefersReducedMotion()) {
      fromMatrixRef.current = cur.matrix
      displayMatrixRef.current = cur.matrix
      setMorphT(1)
      return
    }
    fromMatrixRef.current = displayMatrixRef.current.map((r) => [...r])
    setMorphT(0)
    let rafId = 0
    let elapsed = 0
    let last = performance.now()
    const duration = 0.48 / speed
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      elapsed += dt
      const u = Math.min(1, elapsed / duration)
      setMorphT(u)
      if (u < 1) {
        rafId = window.requestAnimationFrame(tick)
      }
    }
    rafId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(rafId)
  }, [stepKey, cur.matrix, speed])

  const displayMatrix = useMemo(() => {
    const m = interpolateMatrix(fromMatrixRef.current, cur.matrix, easeInOutCubic(morphT))
    displayMatrixRef.current = m
    return m
  }, [cur.matrix, morphT])

  const cycleSpeed = () => setSpeed((s) => (s === 0.5 ? 1 : s === 1 ? 2 : 0.5))
  const toggleAutoPlay = () => {
    if (!autoPlay && clampedIdx >= res.steps.length - 1) {
      setStepIdx(0)
    }
    setAutoPlay((p) => !p)
  }

  useEffect(() => {
    if (!autoPlay) return
    const timer = window.setInterval(() => {
      const s = useRrefStore.getState()
      const total = computeRrefSteps(s.matrix, s.dim).steps.length
      if (s.stepIdx >= total - 1) {
        setAutoPlay(false)
      } else {
        s.setStepIdx(s.stepIdx + 1)
      }
    }, Math.max(450, Math.round(1450 / speed)))
    return () => window.clearInterval(timer)
  }, [autoPlay, speed])

  // Unique solution pin (when full rank)
  const solutionPt = useMemo((): [number, number, number] | null => {
    if (res.rank !== dim) return null
    if (dim === 2) return [res.rref[0][2], res.rref[1][2], 0]
    return [res.rref[0][3], res.rref[1][3], res.rref[2][3]]
  }, [res, dim])

  const fmtDet = (v: number) => (Math.abs(v) < 1e-9 ? '0' : Number(v.toFixed(2)).toString())

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Live Determinant & Elementary Row Op Tracker */}
      <div
        className="px-3 py-2 border-b flex flex-wrap items-center justify-between gap-2 text-[11px]"
        style={{ borderColor: '#1f1f1f', backgroundColor: '#050505' }}
      >
        <div className="flex flex-wrap items-center gap-2 font-mono-num">
          <span className="px-2 py-0.5 rounded border border-[#262626] text-[#a3a3a3]">
            det(A₀) = <strong className="text-white">{fmtDet(res.detOriginal)}</strong>
          </span>
          <span
            key={`op-${clampedIdx}`}
            className="anim-term-pop px-2 py-0.5 rounded border font-semibold"
            style={{ borderColor: `${badge.color}66`, color: badge.color, backgroundColor: `${badge.color}14` }}
          >
            {badge.label}
          </span>
          <span key={`tex-${clampedIdx}`} className="anim-term-pop px-2 py-0.5 rounded border border-[#262626]">
            <KaTeXBlock math={cur.opLatex} throttleMs={0} />
          </span>
          <span className="px-2 py-0.5 rounded border border-[#58C4DD55] text-[#8a8a8a]">
            det(A<sub>{clampedIdx}</sub>) = <strong>{fmtDet(cur.detCurrent)}</strong>
          </span>
          <span className="text-[#737373]">
            Π factor = <strong className="text-[#e5e5e5]">{fmtDet(cur.cumulativeScale)}×</strong>
          </span>
        </div>

        {/* Symbolic Step Navigation */}
        <div className="flex items-center gap-1 font-mono-num text-[10.5px]">
          <button
            type="button"
            onClick={toggleAutoPlay}
            title={autoPlay ? 'Pause elimination' : 'Auto-eliminate'}
            aria-label={autoPlay ? 'Pause elimination' : 'Auto-eliminate'}
            className="h-7 px-2 rounded border flex items-center gap-1 cursor-pointer transition-colors"
            style={{
              borderColor: autoPlay ? '#ffffff' : '#2e2e2e',
              backgroundColor: autoPlay ? '#ffffff' : '#0a0a0a',
              color: autoPlay ? '#000000' : '#e5e5e5',
            }}
          >
            {autoPlay ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span className="hidden sm:inline">{autoPlay ? 'Pause' : 'Play'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAutoPlay(false)
              setStepIdx(0)
            }}
            title="Start"
            aria-label="Start"
            className="h-7 w-7 rounded border border-[#1f1f1f] flex items-center justify-center text-[#a3a3a3] hover:text-white hover:bg-[#141414] cursor-pointer"
          >
            <ChevronsLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setAutoPlay(false)
              setStepIdx(Math.max(0, clampedIdx - 1))
            }}
            title="Previous step"
            aria-label="Previous step"
            className="h-7 w-7 rounded border border-[#2e2e2e] flex items-center justify-center text-white hover:bg-[#141414] cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <span className="px-1.5 text-[#737373]">
            {clampedIdx + 1}/{res.steps.length}
          </span>
          <button
            type="button"
            onClick={() => {
              setAutoPlay(false)
              setStepIdx(Math.min(res.steps.length - 1, clampedIdx + 1))
            }}
            className="h-7 px-2 rounded border border-[#2e2e2e] flex items-center gap-0.5 text-white hover:bg-[#141414] cursor-pointer"
          >
            <span>E<sub>k</sub></span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setAutoPlay(false)
              setStepIdx(res.steps.length - 1)
            }}
            title="Final RREF"
            className="h-7 px-2 rounded border border-[#2e2e2e] text-[#d4d4d4] hover:text-white hover:bg-[#141414] cursor-pointer flex items-center gap-0.5"
          >
            <span>RREF</span>
            <ChevronsRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Interactive Geometry Stage + Step Matrix */}
      <div className="flex-1 grid grid-cols-1 xl:grid-cols-[minmax(0,1.25fr)_minmax(260px,0.9fr)] min-h-[260px]">
        <div className="min-h-[280px] flex flex-col border-b xl:border-b-0 xl:border-r" style={{ borderColor: '#1f1f1f' }}>
          {dim === 2 && viewMode === 'space' && (
            <PlotCanvas2D
              initialScale={64}
              animation={{ playing: autoPlay, onToggle: toggleAutoPlay, speed, onCycleSpeed: cycleSpeed, label: 'Auto-step' }}
              legendItems={[
                { label: 'Unit square', style: 'dashed' },
                { label: 'r₁ vector', style: 'sky' },
                { label: 'r₂ vector', style: 'amber' },
              ]}
              hudItems={[
                { label: 'Area = det', value: fmtDet(cur.detCurrent), accent: Math.abs(cur.detCurrent) < 1e-6 ? 'rose' : cur.detCurrent > 0 ? 'sky' : 'rose' },
                { label: 'Op factor', value: `×${fmtDet(cur.detFactor)}`, accent: cur.opType === 'shear' ? 'emerald' : cur.opType === 'swap' ? 'amber' : 'sky' },
              ]}
              draw={({ ctx, toScreen }) => {
                const r1: [number, number] = [displayMatrix[0][0], displayMatrix[0][1]]
                const r2: [number, number] = [displayMatrix[1][0], displayMatrix[1][1]]
                const pr1: [number, number] = [prev.matrix[0][0], prev.matrix[0][1]]
                const pr2: [number, number] = [prev.matrix[1][0], prev.matrix[1][1]]

                const drawPoly = (a: [number, number], b: [number, number], stroke: string, fill?: string, dash?: number[]) => {
                  const [oX, oY] = toScreen(0, 0)
                  const [aX, aY] = toScreen(a[0], a[1])
                  const [bX, bY] = toScreen(b[0], b[1])
                  const [cX, cY] = toScreen(a[0] + b[0], a[1] + b[1])
                  ctx.save()
                  if (dash) ctx.setLineDash(dash)
                  ctx.beginPath()
                  ctx.moveTo(oX, oY)
                  ctx.lineTo(aX, aY)
                  ctx.lineTo(cX, cY)
                  ctx.lineTo(bX, bY)
                  ctx.closePath()
                  if (fill) {
                    ctx.fillStyle = fill
                    ctx.fill()
                  }
                  ctx.strokeStyle = stroke
                  ctx.lineWidth = fill ? 1.8 : 1.1
                  ctx.stroke()
                  ctx.restore()
                }

                // Unit square reference
                drawPoly([1, 0], [0, 1], '#3a3a3a', undefined, [4, 4])

                // Ghost previous step parallelogram
                if (clampedIdx > 0) {
                  drawPoly(pr1, pr2, '#666666', undefined, [2, 3])
                }

                // Current parallelogram colored by sign of det
                const pos = cur.detCurrent >= 0
                const zero = Math.abs(cur.detCurrent) < 1e-6
                drawPoly(
                  r1,
                  r2,
                  zero ? '#FC6255' : pos ? '#58C4DD' : '#FC6255',
                  zero ? undefined : pos ? 'rgba(88,196,221,0.18)' : 'rgba(252,98,85,0.2)',
                )

                // Vectors r1, r2
                const drawVec = (v: [number, number], color: string, label: string) => {
                  const [ox, oy] = toScreen(0, 0)
                  const [vx, vy] = toScreen(v[0], v[1])
                  ctx.save()
                  ctx.strokeStyle = color
                  ctx.fillStyle = color
                  ctx.lineWidth = 2.6
                  ctx.beginPath()
                  ctx.moveTo(ox, oy)
                  ctx.lineTo(vx, vy)
                  ctx.stroke()
                  ctx.beginPath()
                  ctx.arc(vx, vy, 3.8, 0, Math.PI * 2)
                  ctx.fill()
                  drawMathCanvasText(ctx, label, vx + 7, vy - 7, color, { fontSize: 12.5 })
                  ctx.restore()
                }

                drawVec(r1, '#58C4DD', 'r₁')
                drawVec(r2, '#F4D03F', 'r₂')
              }}
            />
          )}

          {dim === 2 && viewMode === 'rows' && (
            <PlotCanvas2D
              initialScale={56}
              animation={{ playing: autoPlay, onToggle: toggleAutoPlay, speed, onCycleSpeed: cycleSpeed, label: 'Auto-step' }}
              legendItems={[
                { label: 'Row 1 line', style: 'sky' },
                { label: 'Row 2 line', style: 'amber' },
                { label: 'Pinned solution x*', style: 'emerald' },
              ]}
              hudItems={[
                { label: 'Rank / Null', value: `${res.rank} / ${res.nullity}`, accent: 'sky' },
                { label: 'x*', value: solutionPt ? `(${solutionPt[0].toFixed(2)}, ${solutionPt[1].toFixed(2)})` : '∞ / None', accent: solutionPt ? 'emerald' : 'rose' },
              ]}
              draw={({ ctx, width, height, toScreen, toWorld }) => {
                const [xMin, yMax] = toWorld(0, 0)
                const [xMax, yMin] = toWorld(width, height)
                const drawLine = (a: number, b: number, c: number, color: string) => {
                  if (Math.abs(a) < 1e-9 && Math.abs(b) < 1e-9) return
                  ctx.save()
                  ctx.strokeStyle = color
                  ctx.lineWidth = 2.2
                  ctx.beginPath()
                  if (Math.abs(b) > Math.abs(a)) {
                    const [sx1, sy1] = toScreen(xMin, (c - a * xMin) / b)
                    const [sx2, sy2] = toScreen(xMax, (c - a * xMax) / b)
                    ctx.moveTo(sx1, sy1)
                    ctx.lineTo(sx2, sy2)
                  } else {
                    const [sx1, sy1] = toScreen((c - b * yMin) / a, yMin)
                    const [sx2, sy2] = toScreen((c - b * yMax) / a, yMax)
                    ctx.moveTo(sx1, sy1)
                    ctx.lineTo(sx2, sy2)
                  }
                  ctx.stroke()
                  ctx.restore()
                }
                drawLine(displayMatrix[0][0], displayMatrix[0][1], displayMatrix[0][2], '#58C4DD')
                drawLine(displayMatrix[1][0], displayMatrix[1][1], displayMatrix[1][2], '#F4D03F')
                if (solutionPt) {
                  const [px, py] = toScreen(solutionPt[0], solutionPt[1])
                  ctx.save()
                  ctx.beginPath()
                  ctx.arc(px, py, 6, 0, Math.PI * 2)
                  ctx.fillStyle = '#83C167'
                  ctx.fill()
                  ctx.strokeStyle = '#000000'
                  ctx.lineWidth = 2
                  ctx.stroke()
                  ctx.restore()
                }
              }}
            />
          )}

          {dim === 3 && viewMode === 'space' && (
            <InteractiveSpace3D
              cameraPosition={[5.2, 4.0, 5.2]}
              animation={{ playing: autoPlay, onToggle: toggleAutoPlay, speed, onCycleSpeed: cycleSpeed, label: 'Auto-step' }}
              hudItems={[
                { label: 'Volume = det', value: fmtDet(cur.detCurrent), accent: Math.abs(cur.detCurrent) < 1e-6 ? 'rose' : cur.detCurrent > 0 ? 'sky' : 'rose' },
                { label: 'Op factor', value: `×${fmtDet(cur.detFactor)}`, accent: cur.opType === 'shear' ? 'emerald' : cur.opType === 'swap' ? 'amber' : 'sky' },
              ]}
            >
              {clampedIdx > 0 && <Parallelepiped3D m={prev.matrix} det={prev.detCurrent} ghost />}
              <Parallelepiped3D m={displayMatrix} det={cur.detCurrent} />
            </InteractiveSpace3D>
          )}

          {dim === 3 && viewMode === 'rows' && (
            <InteractiveSpace3D
              cameraPosition={[5.4, 4.2, 5.4]}
              animation={{ playing: autoPlay, onToggle: toggleAutoPlay, speed, onCycleSpeed: cycleSpeed, label: 'Auto-step' }}
              hudItems={[
                { label: 'Rank / Null', value: `${res.rank} / ${res.nullity}`, accent: 'sky' },
                {
                  label: 'x*',
                  value: solutionPt ? `(${solutionPt[0].toFixed(1)}, ${solutionPt[1].toFixed(1)}, ${solutionPt[2].toFixed(1)})` : '∞ / None',
                  accent: solutionPt ? 'emerald' : 'rose',
                },
              ]}
            >
              <EquationPlane3D a={displayMatrix[0][0]} b={displayMatrix[0][1]} c={displayMatrix[0][2]} d={displayMatrix[0][3]} color="#58C4DD" />
              <EquationPlane3D a={displayMatrix[1][0]} b={displayMatrix[1][1]} c={displayMatrix[1][2]} d={displayMatrix[1][3]} color="#F4D03F" />
              <EquationPlane3D a={displayMatrix[2][0]} b={displayMatrix[2][1]} c={displayMatrix[2][2]} d={displayMatrix[2][3]} color="#83C167" />
              {solutionPt && (
                <mesh position={to3(solutionPt[0], solutionPt[1], solutionPt[2])}>
                  <sphereGeometry args={[0.14, 16, 16]} />
                  <meshBasicMaterial color="#ffffff" />
                </mesh>
              )}
            </InteractiveSpace3D>
          )}
        </div>

        {/* Right Side: Editable [A | b] + Live Step Matrix + Rank/Nullity */}
        <div className="p-3 flex flex-col gap-3 overflow-x-auto" style={{ backgroundColor: '#000000' }}>
          <div className="space-y-2.5">
            <div className="space-y-1">
              <div className="font-mono-num text-[10px] text-[#808080]">Input [A | b]</div>
              <div className="inline-flex border-x-2 border-[#404040] rounded-sm px-2 py-1">
                <div className={`grid gap-1 ${dim === 2 ? 'grid-cols-3' : 'grid-cols-4'}`}>
                  {matrix.map((row, r) =>
                    row.map((val, c) => (
                      <input
                        key={`${r}-${c}`}
                        type="number"
                        value={val}
                        onChange={(e) => {
                          setAutoPlay(false)
                          setCell(r, c, parseFloat(e.target.value))
                        }}
                        className={`w-10 h-7 rounded border text-center font-mono-num text-[11px] bg-black text-white outline-none focus:border-white ${
                          c === dim ? 'ml-1.5 border-[#F4D03F44]' : 'border-[#262626]'
                        }`}
                      />
                    )),
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <div className="font-mono-num text-[10px] text-[#808080]">
                Step {clampedIdx}: {cur.description}
              </div>
              <div className="inline-flex border-x-2 border-[#737373] rounded-sm px-2 py-1">
                <div className={`grid gap-1 ${dim === 2 ? 'grid-cols-3' : 'grid-cols-4'}`}>
                  {cur.matrix.map((row, r) =>
                    row.map((val, c) => {
                      const isPivot =
                        (r === cur.pivotRow && c === cur.pivotCol) ||
                        (clampedIdx === res.steps.length - 1 && res.pivotCols[r] === c)
                      const color = isPivot ? '#58C4DD' : c === dim ? '#F4D03F' : '#e5e5e5'
                      return (
                        <div
                          key={`${r}-${c}`}
                          className={`w-10 h-7 rounded border flex items-center justify-center font-mono-num text-[11px] ${
                            c === dim ? 'ml-1.5' : ''
                          }`}
                          style={{
                            borderColor: isPivot ? '#58C4DD' : '#1f1f1f',
                            backgroundColor: isPivot ? '#58C4DD1A' : '#050505',
                            color,
                          }}
                        >
                          {fmtDet(val)}
                        </div>
                      )
                    }),
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5 font-mono-num text-center max-w-[260px]">
            <div className="rounded border py-1" style={{ borderColor: '#1f1f1f' }}>
              <div className="text-[9.5px] text-[#808080]">rank</div>
              <div className="text-[13.5px] font-semibold text-[#8a8a8a]">{res.rank}</div>
            </div>
            <div className="rounded border py-1" style={{ borderColor: '#1f1f1f' }}>
              <div className="text-[9.5px] text-[#808080]">nullity</div>
              <div className="text-[13.5px] font-semibold text-[#F4D03F]">{res.nullity}</div>
            </div>
            <div className="rounded border py-1" style={{ borderColor: '#1f1f1f' }}>
              <div className="text-[9.5px] text-[#808080]">r + n</div>
              <div className="text-[13.5px] font-semibold text-[#83C167]">{res.rank}+{res.nullity}={dim}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Why Elementary Row Ops Transform det Strip */}
      <div
        className="px-3 py-1.5 border-t grid grid-cols-1 sm:grid-cols-3 gap-1.5 text-[10.5px] font-mono-num"
        style={{ borderColor: '#1f1f1f', backgroundColor: '#000000' }}
      >
        <div className="flex items-center gap-1.5 text-[#83C167]">
          <span className="w-2 h-2 rounded-full bg-[#83C167] shrink-0" />
          <span className="truncate">Shear: Rᵢ+kRⱼ → ×1 (same height)</span>
        </div>
        <div className="flex items-center gap-1.5 text-[#F4D03F]">
          <span className="w-2 h-2 rounded-full bg-[#F4D03F] shrink-0" />
          <span className="truncate">Swap: Rᵢ↔Rⱼ → ×−1 (flip orient.)</span>
        </div>
        <div className="flex items-center gap-1.5 text-[#8a8a8a]">
          <span className="w-2 h-2 rounded-full bg-[#58C4DD] shrink-0" />
          <span className="truncate">Scale: cRᵢ → ×c (stretch axis)</span>
        </div>
      </div>
    </div>
  )
}

const GaussianRrefControls: React.FC = () => {
  const { dim, viewMode, setDim, setViewMode, loadPreset } = useRrefStore()
  const presets = dim === 2 ? PRESETS_2X2 : PRESETS_3X3

  return (
    <div className="space-y-2.5">
      <div className="space-y-1.5">
        <div className="font-mono-num text-[10px] text-[#737373]">Dimension</div>
        <div className="grid grid-cols-2 gap-1.5">
          <VisualPresetButton
            compact
            active={dim === 2}
            onClick={() => setDim(2)}
            label="2×2 (ℝ²)"
            thumbnail={PresetIcons.matrix2('#58C4DD')}
          />
          <VisualPresetButton
            compact
            active={dim === 3}
            onClick={() => setDim(3)}
            label="3×3 (ℝ³)"
            thumbnail={PresetIcons.matrix3('#58C4DD')}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="font-mono-num text-[10px] text-[#737373]">Geometry View</div>
        <div className="grid grid-cols-2 gap-1.5">
          <VisualPresetButton
            compact
            active={viewMode === 'space'}
            onClick={() => setViewMode('space')}
            label="Space & det"
            thumbnail={dim === 2 ? PresetIcons.shear('#83C167') : PresetIcons.spaceBox('#58C4DD')}
            accentColor="#83C167"
          />
          <VisualPresetButton
            compact
            active={viewMode === 'rows'}
            onClick={() => setViewMode('rows')}
            label="Row Picture"
            thumbnail={PresetIcons.planes('#F4D03F')}
            accentColor="#F4D03F"
          />
        </div>
      </div>

      <div className="space-y-1.5 pt-2 border-t" style={{ borderColor: '#1f1f1f' }}>
        <div className="font-mono-num text-[10px] text-[#737373]">Presets</div>
        {presets.map((p) => (
          <VisualPresetButton
            key={p.label}
            compact
            onClick={() => loadPreset(p.m)}
            latex={p.latex}
            label={p.label}
            thumbnail={
              p.label.includes('Swap')
                ? PresetIcons.swap('#F4D03F')
                : p.label.includes('Shear')
                  ? PresetIcons.shear('#83C167')
                  : p.label.includes('Singular') || p.label.includes('Inconsistent')
                    ? PresetIcons.singular('#FC6255')
                    : PresetIcons.scale('#58C4DD')
            }
          />
        ))}
      </div>
    </div>
  )
}

export const GaussianRrefModule: MathModuleContract = {
  id: 'gaussian-rref',
  courseCode: 'MI1141E',
  title: 'Gaussian Elimination, RREF & det Geometry',
  kind: 'algebraic-lab',
  beginnerSummary:
    'RREF does NOT leave det unchanged—only shears preserve area/volume (×1). Swaps flip orientation (×−1) and row scales stretch volume (×c). Switch to Row Picture to watch lines/planes pivot around the pinned solution x*.',
  formulaAnatomy: {
    title: 'Determinant under Elementary Matrices',
    fullLatex:
      '\\det(E_k A) = \\textcolor{#83C167}{\\det(E_k)}\\,\\det(A),\\qquad \\textcolor{#58C4DD}{\\operatorname{rank}(A)} + \\textcolor{#F4D03F}{\\operatorname{nullity}(A)} = n',
    terms: [
      { id: 'rn-detE', latex: '\\det(E_k)', color: 'green', label: 'Op Multiplier', meaning: 'Shear = 1, Swap = −1, Scale row by c = c.' },
      { id: 'rn-rank', latex: '\\operatorname{rank}(A)', color: 'blue', label: 'Rank', meaning: 'Number of pivots.' },
      { id: 'rn-null', latex: '\\operatorname{nullity}(A)', color: 'yellow', label: 'Nullity', meaning: 'Number of free variables.' },
    ],
  },
  workedDerivations: [
    {
      title: 'Shear Preserves Area/Volume',
      latex: '\\det(R_i \\leftarrow R_i + kR_j) = 1 \\cdot \\det(A)',
      explanation: 'Base fixed, perpendicular height unchanged.',
    },
    {
      title: 'Swap Flips Orientation',
      latex: '\\det(R_i \\leftrightarrow R_j) = -\\det(A)',
      explanation: 'Parity flips signed area/volume.',
    },
    {
      title: 'Scale Multiplies Area/Volume',
      latex: '\\det(R_i \\leftarrow cR_i) = c\\,\\det(A)',
      explanation: 'Stretches one axis by c.',
    },
  ],
  guidedSteps: [
    { id: 'rref-1', prompt: 'Load Shear Demo (2×2) and step through E_k.', hint: 'det stays 1.00 — base unchanged, height unchanged.' },
    { id: 'rref-2', prompt: 'Load Swap Trigger and switch to Row Picture.', hint: 'Lines pivot around x* while det flips sign.' },
  ],
  glossary: [
    { term: 'Shear', plainEnglish: 'Rᵢ ← Rᵢ + kRⱼ preserves det (×1).' },
    { term: 'Swap', plainEnglish: 'Rᵢ ↔ Rⱼ flips det sign (×−1).' },
    { term: 'Scale', plainEnglish: 'Rᵢ ← cRᵢ scales det by c.' },
  ],
  theoryLatex: [
    '\\det(R_i + kR_j) = \\det(A),\\quad \\det(R_i \\leftrightarrow R_j) = -\\det(A),\\quad \\det(cR_i) = c\\det(A)',
    '\\operatorname{rank}(A) + \\operatorname{nullity}(A) = n',
  ],
  hypotheses: [
    'Elementary row operations preserve the solution set of Ax = b, NOT det(A) unless you track swaps and scales.',
  ],
  CanvasComponent: GaussianRrefCanvas,
  ControlsComponent: GaussianRrefControls,
}
