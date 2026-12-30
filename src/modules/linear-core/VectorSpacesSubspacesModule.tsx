import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Line } from '@react-three/drei'
import { Check, X } from 'lucide-react'
import * as THREE from 'three'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D, type PlotDragHandle } from '../../components/primitives/PlotCanvas2D'
import { InteractiveSpace3D } from '../../components/primitives/InteractiveSpace3D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { GraphFormulaCard } from '../../components/primitives/GraphFormulaCard'
import { drawArrow2D, drawCanvasTag } from '../../components/primitives/canvasAnnotations'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import { prefersReducedMotion } from '../../utils/tween'

export type SubspacePresetId = 'line-origin' | 'affine-line' | 'axes-union' | 'first-quadrant' | 'grassmann-3d'

interface VsState {
  preset: SubspacePresetId
  slope: number
  intercept: number
  ux: number
  uy: number
  vx: number
  vy: number
  scalar: number
  planeAngleDeg: number
  setField: (patch: Partial<VsState>) => void
  applyPreset: (id: SubspacePresetId) => void
}

const PRESET_DEFAULTS: Record<SubspacePresetId, Partial<VsState>> = {
  'line-origin': { slope: 0.75, intercept: 0, ux: 1.6, uy: 1.2, vx: -1.2, vy: -0.9, scalar: 1.25 },
  'affine-line': { slope: 0.6, intercept: 1.1, ux: 1.0, uy: 1.7, vx: -1.0, vy: 0.5, scalar: 1.4 },
  'axes-union': { slope: 0.75, intercept: 0, ux: 2.0, uy: 0, vx: 0, vy: 1.6, scalar: -0.8 },
  'first-quadrant': { slope: 0.75, intercept: 0, ux: 1.8, uy: 0.9, vx: 0.7, vy: 1.7, scalar: -1.0 },
  'grassmann-3d': { planeAngleDeg: 58 },
}

export const useVsStore = create<VsState>((set) => ({
  preset: 'line-origin',
  slope: 0.75,
  intercept: 0,
  ux: 1.6,
  uy: 1.2,
  vx: -1.2,
  vy: -0.9,
  scalar: 1.25,
  planeAngleDeg: 58,
  setField: (patch) => set(patch),
  applyPreset: (id) => set({ preset: id, ...PRESET_DEFAULTS[id] }),
}))

const EPS = 0.14

function inCandidateSet(x: number, y: number, st: VsState): boolean {
  switch (st.preset) {
    case 'line-origin':
      return Math.abs(y - st.slope * x) / Math.hypot(1, st.slope) <= EPS
    case 'affine-line':
      return Math.abs(y - (st.slope * x + st.intercept)) / Math.hypot(1, st.slope) <= EPS
    case 'axes-union':
      return Math.abs(x) <= EPS || Math.abs(y) <= EPS
    case 'first-quadrant':
      return x >= -0.05 && y >= -0.05
    default:
      return true
  }
}

export function evaluateSubspaceAxioms(st: VsState) {
  if (st.preset === 'grassmann-3d') {
    const dimU = 2
    const dimW = 2
    const coplanar = Math.abs(Math.sin((st.planeAngleDeg * Math.PI) / 180)) < 0.08
    const dimInter = coplanar ? 2 : 1
    const dimSum = dimU + dimW - dimInter
    return {
      hasZero: true,
      addClosed: true,
      scalarClosed: true,
      isSubspace: true,
      dimU,
      dimW,
      dimInter,
      dimSum,
      coplanar,
    }
  }
  const hasZero = inCandidateSet(0, 0, st)
  const uIn = inCandidateSet(st.ux, st.uy, st)
  const vIn = inCandidateSet(st.vx, st.vy, st)
  const sumX = st.ux + st.vx
  const sumY = st.uy + st.vy
  const scX = st.scalar * st.ux
  const scY = st.scalar * st.uy
  const sumIn = inCandidateSet(sumX, sumY, st)
  const scIn = inCandidateSet(scX, scY, st)

  const addClosed = st.preset === 'line-origin' || st.preset === 'first-quadrant' ? sumIn : uIn && vIn && sumIn && st.preset !== 'axes-union' ? true : sumIn
  const isTrueSubspace =
    st.preset === 'line-origin' || (st.preset === 'affine-line' && Math.abs(st.intercept) < 0.08)

  return {
    hasZero,
    addClosed: st.preset === 'line-origin' ? true : st.preset === 'affine-line' ? Math.abs(st.intercept) < 0.08 : addClosed,
    scalarClosed: st.preset === 'line-origin' ? true : st.preset === 'first-quadrant' ? st.scalar >= 0 && scIn : scIn,
    isSubspace: isTrueSubspace,
    sumX,
    sumY,
    scX,
    scY,
    uIn,
    vIn,
    sumIn,
    scIn,
  }
}

const PRESET_META: Array<{ id: SubspacePresetId; label: string; tag: string }> = [
  { id: 'line-origin', label: 'Line y = mx', tag: 'Subspace' },
  { id: 'affine-line', label: 'Shifted y = mx + c', tag: 'Not subspace' },
  { id: 'axes-union', label: 'Union of axes', tag: 'Fails +' },
  { id: 'first-quadrant', label: 'First quadrant', tag: 'Fails c·u' },
  { id: 'grassmann-3d', label: 'Grassmann 3D', tag: 'dim(U+W)' },
]

const Grassmann3DScene: React.FC<{ angleDeg: number }> = ({ angleDeg }) => {
  const rad = (angleDeg * Math.PI) / 180
  const coplanar = Math.abs(Math.sin(rad)) < 0.08

  const { planeUGeo, planeWGeo } = useMemo(() => {
    const u = new THREE.PlaneGeometry(4.4, 4.4)
    u.rotateX(-Math.PI / 2)
    const w = new THREE.PlaneGeometry(4.4, 4.4)
    w.rotateX(-Math.PI / 2 + rad)
    return { planeUGeo: u, planeWGeo: w }
  }, [rad])

  useEffect(() => {
    return () => {
      planeUGeo.dispose()
      planeWGeo.dispose()
    }
  }, [planeUGeo, planeWGeo])

  return (
    <group>
      <mesh geometry={planeUGeo} renderOrder={1}>
        <meshBasicMaterial color="#58C4DD" transparent opacity={0.18} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh geometry={planeWGeo} renderOrder={2}>
        <meshBasicMaterial color="#83C167" transparent opacity={0.18} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      {/* Intersection line U ∩ W along x-axis */}
      <Line
        points={[
          [-2.8, 0, 0],
          [2.8, 0, 0],
        ]}
        color={coplanar ? '#58C4DD' : '#F4D03F'}
        lineWidth={coplanar ? 2.5 : 4}
      />
      {/* Spanning basis arrows */}
      <Line points={[[0, 0, 0], [1.9, 0, 0]]} color="#F4D03F" lineWidth={3.5} />
      <Line points={[[0, 0, 0], [0, 0, 1.8]]} color="#58C4DD" lineWidth={3} />
      <Line
        points={[
          [0, 0, 0],
          [0, Math.sin(rad) * 1.8, Math.cos(rad) * 1.8],
        ]}
        color="#83C167"
        lineWidth={3}
      />
    </group>
  )
}

const VectorSpacesCanvas: React.FC = () => {
  const st = useVsStore()
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [animPhase, setAnimPhase] = useState(0)
  const angleDirRef = useRef(-1)
  const axioms = evaluateSubspaceAxioms(st)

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
      const cur = useVsStore.getState()
      if (cur.preset === 'grassmann-3d') {
        let next = cur.planeAngleDeg + angleDirRef.current * dt * 36 * speed
        if (next <= 0) {
          next = 0
          angleDirRef.current = 1
        } else if (next >= 85) {
          next = 85
          angleDirRef.current = -1
        }
        cur.setField({ planeAngleDeg: Number(next.toFixed(1)) })
      } else {
        setAnimPhase((prev) => {
          const next = (prev + dt * 0.68 * speed) % 3
          if (next >= 1 && next < 2) {
            const s = 1.5 - 2.9 * (next - 1)
            cur.setField({ scalar: Number(s.toFixed(2)) })
          }
          return next
        })
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, speed])

  const snapToSet = (wx: number, wy: number): [number, number] => {
    if (st.preset === 'line-origin') {
      const lenSq = 1 + st.slope * st.slope
      const t = (wx + st.slope * wy) / lenSq
      return [Number(t.toFixed(2)), Number((st.slope * t).toFixed(2))]
    }
    if (st.preset === 'affine-line') {
      const lenSq = 1 + st.slope * st.slope
      const t = (wx + st.slope * (wy - st.intercept)) / lenSq
      return [Number(t.toFixed(2)), Number((st.slope * t + st.intercept).toFixed(2))]
    }
    if (st.preset === 'axes-union') {
      return Math.abs(wx) >= Math.abs(wy)
        ? [Number(wx.toFixed(2)), 0]
        : [0, Number(wy.toFixed(2))]
    }
    return [Number(Math.max(0, wx).toFixed(2)), Number(Math.max(0, wy).toFixed(2))]
  }

  const dragHandles = useMemo<PlotDragHandle[]>(
    () =>
      st.preset === 'grassmann-3d'
        ? []
        : [
            {
              id: 'vs-u',
              x: st.ux,
              y: st.uy,
              color: 'sky',
              label: 'u',
              onDrag: (wx, wy) => {
                setPlaying(false)
                const [sx, sy] = snapToSet(wx, wy)
                st.setField({ ux: sx, uy: sy })
              },
            },
            {
              id: 'vs-v',
              x: st.vx,
              y: st.vy,
              color: 'amber',
              label: 'v',
              onDrag: (wx, wy) => {
                setPlaying(false)
                const [sx, sy] = snapToSet(wx, wy)
                st.setField({ vx: sx, vy: sy })
              },
            },
          ],
    [st.preset, st.slope, st.intercept, st.ux, st.uy, st.vx, st.vy],
  )

  if (st.preset === 'grassmann-3d') {
    const dimInter = axioms.dimInter ?? 1
    const dimSum = axioms.dimSum ?? 3
    return (
      <InteractiveSpace3D
        cameraPosition={[5.5, 4.1, 5.6]}
        animation={{
          playing,
          onToggle: () => setPlaying((p) => !p),
          speed,
          onCycleSpeed: () => setSpeed((v) => (v === 0.5 ? 1 : v === 1 ? 2 : 0.5)),
          label: 'Sweep ∠(U, W)',
        }}
        topLeftBanner={
          <GraphFormulaCard
            latex={`\\dim(U+W) = \\dim U + \\dim W - \\dim(U\\cap W) = 2 + 2 - ${dimInter} = ${dimSum}`}
            explanation={
              axioms.coplanar
                ? 'Planes coincide (U = W): intersection is 2D, so U + W stays 2D.'
                : 'Two distinct planes through the origin intersect in a 1D line (gold), spanning all of ℝ³.'
            }
          />
        }
        hudItems={[
          { label: 'dim U', value: '2', accent: 'sky' },
          { label: 'dim W', value: '2', accent: 'emerald' },
          { label: 'dim(U ∩ W)', value: String(dimInter), accent: 'amber' },
          { label: 'dim(U + W)', value: String(dimSum), accent: dimSum === 3 ? 'emerald' : 'sky' },
        ]}
      >
        <Grassmann3DScene angleDeg={st.planeAngleDeg} />
      </InteractiveSpace3D>
    )
  }

  const sumX = st.ux + st.vx
  const sumY = st.uy + st.vy
  const scX = st.scalar * st.ux
  const scY = st.scalar * st.uy
  const sumOk = inCandidateSet(sumX, sumY, st)
  const scOk = inCandidateSet(scX, scY, st)

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="px-4 py-2 border-b border-[#1a1a1a] bg-[#050505] flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { label: '0 ∈ W', ok: axioms.hasZero },
            { label: 'u + v ∈ W', ok: sumOk },
            { label: 'c·u ∈ W', ok: scOk },
          ].map((chk) => (
            <span
              key={chk.label}
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded border font-mono-num text-[12px]"
              style={{
                borderColor: chk.ok ? '#83C16766' : '#FC625566',
                backgroundColor: chk.ok ? '#83C16714' : '#FC625514',
                color: chk.ok ? '#83C167' : '#FC6255',
              }}
            >
              {chk.ok ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
              {chk.label}
            </span>
          ))}
        </div>
        <span
          className="font-mono-num text-[12px] font-semibold"
          style={{ color: axioms.isSubspace ? '#83C167' : '#FC6255' }}
        >
          {axioms.isSubspace ? 'Valid subspace' : 'Not a subspace'}
        </span>
      </div>

      <div className="flex-1 min-h-[300px]">
        <PlotCanvas2D
          initialScale={64}
          dragHandles={dragHandles}
          animation={{
            playing,
            onToggle: () => {
              if (!playing) setAnimPhase(0)
              setPlaying((p) => !p)
            },
            speed,
            onCycleSpeed: () => setSpeed((v) => (v === 0.5 ? 1 : v === 1 ? 2 : 0.5)),
            label: 'Closure Proof',
          }}
          topLeftBanner={
            <GraphFormulaCard
              latex={
                st.preset === 'line-origin'
                  ? `W = \\{(x,y) : y = ${st.slope.toFixed(2)}x\\}`
                  : st.preset === 'affine-line'
                    ? `S = \\{(x,y) : y = ${st.slope.toFixed(2)}x ${st.intercept >= 0 ? '+' : '-'} ${Math.abs(st.intercept).toFixed(2)}\\}`
                    : st.preset === 'axes-union'
                      ? 'S = \\{(x,y) : xy = 0\\}'
                      : 'S = \\{(x,y) : x \\ge 0,\\; y \\ge 0\\}'
              }
              explanation="Drag u (sky) and v (gold) inside the set. Green arrows stay inside; red arrows escape and disprove closure."
            />
          }
          hudItems={[
            { label: 'u + v', value: `(${sumX.toFixed(2)}, ${sumY.toFixed(2)})`, accent: sumOk ? 'emerald' : 'rose' },
            { label: `${st.scalar.toFixed(2)}u`, value: `(${scX.toFixed(2)}, ${scY.toFixed(2)})`, accent: scOk ? 'emerald' : 'rose' },
          ]}
          legendItems={[
            { label: 'Candidate set W / S', style: 'sky' },
            { label: 'u, v ∈ S', style: 'amber' },
            { label: 'Closed result', style: 'emerald' },
            { label: 'Escaped (fails axiom)', style: 'rose' },
          ]}
          draw={({ ctx, width, height, toScreen, toWorld }) => {
            const [wxMin] = toWorld(0, height)
            const [wxMax] = toWorld(width, 0)
            const [, wyMin] = toWorld(0, height)
            const [, wyMax] = toWorld(0, 0)

            // Draw candidate set region
            ctx.save()
            if (st.preset === 'first-quadrant') {
              const [ox, oy] = toScreen(0, 0)
              const [rx, ty] = toScreen(wxMax + 1, wyMax + 1)
              ctx.fillStyle = 'rgba(88, 196, 221, 0.14)'
              ctx.fillRect(ox, ty, rx - ox, oy - ty)
              ctx.strokeStyle = '#58C4DD'
              ctx.lineWidth = 2
              ctx.beginPath()
              ctx.moveTo(ox, ty)
              ctx.lineTo(ox, oy)
              ctx.lineTo(rx, oy)
              ctx.stroke()
            } else if (st.preset === 'axes-union') {
              const [x1, y0] = toScreen(wxMin, 0)
              const [x2] = toScreen(wxMax, 0)
              const [x0, y1] = toScreen(0, wyMin)
              const [, y2] = toScreen(0, wyMax)
              ctx.strokeStyle = '#58C4DD'
              ctx.lineWidth = 3
              ctx.beginPath()
              ctx.moveTo(x1, y0)
              ctx.lineTo(x2, y0)
              ctx.moveTo(x0, y1)
              ctx.lineTo(x0, y2)
              ctx.stroke()
            } else {
              const c = st.preset === 'affine-line' ? st.intercept : 0
              const [lx1, ly1] = toScreen(wxMin, st.slope * wxMin + c)
              const [lx2, ly2] = toScreen(wxMax, st.slope * wxMax + c)
              ctx.strokeStyle = axioms.hasZero ? '#58C4DD' : '#9A72AC'
              ctx.lineWidth = 2.8
              ctx.beginPath()
              ctx.moveTo(lx1, ly1)
              ctx.lineTo(lx2, ly2)
              ctx.stroke()
            }
            ctx.restore()

            // Origin dot showing 0 ∈ W status
            const [ox, oy] = toScreen(0, 0)
            ctx.beginPath()
            ctx.arc(ox, oy, 5.5, 0, Math.PI * 2)
            ctx.fillStyle = axioms.hasZero ? '#83C167' : '#FC6255'
            ctx.fill()
            ctx.strokeStyle = '#000000'
            ctx.lineWidth = 1.8
            ctx.stroke()

            // Vector addition parallelogram dashed guide + animated ghost v slide
            const [uxS, uyS] = toScreen(st.ux, st.uy)
            const [vxS, vyS] = toScreen(st.vx, st.vy)
            const [sxS, syS] = toScreen(sumX, sumY)
            ctx.save()
            ctx.setLineDash([4, 4])
            ctx.strokeStyle = '#404040'
            ctx.lineWidth = 1.2
            ctx.beginPath()
            ctx.moveTo(uxS, uyS)
            ctx.lineTo(sxS, syS)
            ctx.lineTo(vxS, vyS)
            ctx.stroke()
            ctx.restore()

            if (playing && animPhase < 1) {
              const slideT = Math.min(1, animPhase)
              const [gx1, gy1] = toScreen(st.ux * slideT, st.uy * slideT)
              const [gx2, gy2] = toScreen(st.ux * slideT + st.vx, st.uy * slideT + st.vy)
              drawArrow2D(ctx, gx1, gy1, gx2, gy2, 'rgba(244, 208, 63, 0.72)', 2.4, true)
            }

            // Draw u, v, u+v, c·u
            const [cxS, cyS] = toScreen(scX, scY)
            drawArrow2D(ctx, ox, oy, uxS, uyS, '#58C4DD', 2.6)
            drawArrow2D(ctx, ox, oy, vxS, vyS, '#F4D03F', 2.6)
            drawArrow2D(ctx, ox, oy, sxS, syS, sumOk ? '#83C167' : '#FC6255', 2.8)
            drawArrow2D(ctx, ox, oy, cxS, cyS, scOk ? '#5CD0B3' : '#FC6255', 2.2)

            // Pulsing escape/pass ring around tip of u + v
            if (playing && animPhase > 0.7 && animPhase < 1.35) {
              const rad = 10 + (animPhase - 0.7) * 26
              ctx.save()
              ctx.strokeStyle = sumOk ? 'rgba(131,193,103,0.7)' : 'rgba(252,98,85,0.85)'
              ctx.lineWidth = 2.2
              ctx.beginPath()
              ctx.arc(sxS, syS, rad, 0, Math.PI * 2)
              ctx.stroke()
              ctx.restore()
            }

            const sumCol = sumOk ? '#83C167' : '#FC6255'
            const scCol = scOk ? '#5CD0B3' : '#FC6255'
            drawCanvasTag(ctx, sxS + 10, syS - 6, sumOk ? 'u+v ∈ W' : 'Escaped W!', '#000000', sumCol, sumCol)
            drawCanvasTag(ctx, cxS + 10, cyS + 12, `${st.scalar.toFixed(1)}u`, '#000000', scCol, scCol)
          }}
        />
      </div>
    </div>
  )
}

const VectorSpacesControls: React.FC = () => {
  const st = useVsStore()

  return (
    <div className="space-y-3.5">
      <div className="space-y-1.5">
        <div className="text-[12px] font-medium text-[#a3a3a3]">Subspace test case</div>
        <div className="space-y-1">
          {PRESET_META.map((p) => {
            const active = st.preset === p.id
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => st.applyPreset(p.id)}
                className="w-full px-2.5 py-2 rounded border text-left flex items-center justify-between gap-2 text-[12.5px] cursor-pointer transition-colors"
                style={{
                  borderColor: active ? '#58C4DD66' : '#222222',
                  backgroundColor: active ? '#58C4DD14' : '#080808',
                  color: active ? '#ffffff' : '#b3b3b3',
                }}
              >
                <span className="font-medium truncate">{p.label}</span>
                <span className="font-mono-num text-[11px] text-[#8a8a8a] shrink-0">{p.tag}</span>
              </button>
            )
          })}
        </div>
      </div>

      {st.preset === 'grassmann-3d' ? (
        <ScrubbableNumberInput
          latexLabel={'\\angle(U, W)^\\circ'}
          value={st.planeAngleDeg}
          onChange={(v) => st.setField({ planeAngleDeg: Math.max(0, Math.min(90, v)) })}
          step={1}
          min={0}
          max={90}
          precision={0}
        />
      ) : (
        <div className="space-y-2.5 pt-2 border-t border-[#1a1a1a]">
          <ScrubbableNumberInput
            latexLabel={'\\text{Scalar } c'}
            value={st.scalar}
            onChange={(v) => st.setField({ scalar: Math.max(-2.5, Math.min(2.5, v)) })}
            step={0.1}
            min={-2.5}
            max={2.5}
            precision={2}
          />
          {(st.preset === 'line-origin' || st.preset === 'affine-line') && (
            <ScrubbableNumberInput
              latexLabel={'\\text{Slope } m'}
              value={st.slope}
              onChange={(v) => st.setField({ slope: Math.max(-3, Math.min(3, v)) })}
              step={0.1}
              min={-3}
              max={3}
              precision={2}
            />
          )}
          {st.preset === 'affine-line' && (
            <ScrubbableNumberInput
              latexLabel={'\\text{Shift } c_0'}
              value={st.intercept}
              onChange={(v) => st.setField({ intercept: Math.max(-2.5, Math.min(2.5, v)) })}
              step={0.1}
              min={-2.5}
              max={2.5}
              precision={2}
            />
          )}
        </div>
      )}

      <div className="p-3 rounded border border-[#1f1f1f] bg-[#060606] space-y-1.5 text-[12px] text-[#a3a3a3]">
        <div className="font-medium text-white">Subspace criterion</div>
        <div className="overflow-x-auto">
          <KaTeXBlock math={'W \\le V \\iff 0\\in W,\\; \\alpha\\mathbf{u}+\\beta\\mathbf{v}\\in W'} throttleMs={0} />
        </div>
        <p className="leading-snug">
          A single escaped vector disproves closure. Try setting c = 0 on an affine line or c &lt; 0 in the first quadrant.
        </p>
      </div>
    </div>
  )
}

export const VectorSpacesSubspacesModule: MathModuleContract = {
  id: 'vector-spaces-subspaces',
  courseCode: 'MI1141E',
  title: 'Vector Spaces, Subspaces & Grassmann Formula',
  kind: 'visual',
  beginnerSummary:
    'A subset W of a vector space V is a subspace only if it contains the zero vector and traps both u + v and c·u inside itself. Switch between valid lines, failing counterexamples, and intersecting 3D planes to see Grassmann’s dimension formula live.',
  formulaAnatomy: {
    title: 'Subspace Test & Grassmann Formula',
    fullLatex: '\\dim(U + W) = \\dim U + \\dim W - \\dim(U \\cap W)',
    terms: [
      { id: 'vs-u', latex: 'U,\\,W', color: 'blue', label: 'Subspaces', meaning: 'Non-empty subsets closed under linear combinations.' },
      { id: 'vs-sum', latex: 'U + W', color: 'green', label: 'Sum subspace', meaning: 'Smallest subspace containing both U and W.' },
      { id: 'vs-inter', latex: 'U \\cap W', color: 'yellow', label: 'Intersection', meaning: 'Always a subspace; double-counted if not subtracted.' },
    ],
  },
  workedDerivations: [
    {
      title: 'Why y = mx + b (b ≠ 0) fails all three checks',
      latex: '\\mathbf{0} = (0,0) \\notin S \\quad\\text{and}\\quad (x_1,y_1)+(x_2,y_2) \\text{ has intercept } 2b \\ne b',
      explanation: 'Shifting a subspace off the origin produces an affine flat, never a linear subspace.',
    },
    {
      title: 'Deriving Grassmann’s identity from a shared basis',
      latex: '\\mathcal{B}_{U\\cap W} \\text{ extends to } \\mathcal{B}_U \\text{ and } \\mathcal{B}_W \\implies |\\mathcal{B}_{U+W}| = \\dim U + \\dim W - \\dim(U\\cap W)',
      explanation: 'Counting the intersection basis once prevents double-counting shared directions.',
    },
  ],
  guidedSteps: [
    { id: 'vs-g1', prompt: 'Compare Line y = mx with Shifted y = mx + c.', hint: 'Watch the origin dot switch from green to red.' },
    { id: 'vs-g2', prompt: 'Select First quadrant and drag scalar c below 0.', hint: 'Scalar multiplication flips u into the third quadrant.' },
    { id: 'vs-g3', prompt: 'Open Grassmann 3D and rotate plane angle to 0°.', hint: 'The intersection expands from 1D line to 2D plane.' },
  ],
  glossary: [
    { term: 'Subspace', symbol: 'W \\le V', plainEnglish: 'A subset of V that is itself a vector space under the same operations.' },
    { term: 'Closure', symbol: '\\alpha u + \\beta v \\in W', plainEnglish: 'Combining elements inside W never leaves W.' },
    { term: 'Sum space', symbol: 'U + W', plainEnglish: 'All sums u + w with u ∈ U and w ∈ W.' },
    { term: 'Grassmann formula', symbol: '\\dim(U+W)', plainEnglish: 'Relates dimensions of two subspaces, their sum, and their intersection.' },
  ],
  theoryLatex: [
    'W \\le V \\iff \\mathbf{0}\\in W \\;\\land\\; \\forall\\mathbf{u},\\mathbf{v}\\in W,\\;\\forall\\alpha,\\beta\\in\\mathbb{R}:\\; \\alpha\\mathbf{u}+\\beta\\mathbf{v}\\in W',
    '\\dim(U + W) + \\dim(U \\cap W) = \\dim U + \\dim W',
  ],
  hypotheses: [
    'Union U ∪ W is a subspace if and only if U ⊆ W or W ⊆ U.',
    'Intersection U ∩ W of any family of subspaces is always a subspace.',
    'U ⊕ W is a direct sum when U ∩ W = {0}, giving dim(U ⊕ W) = dim U + dim W.',
  ],
  CanvasComponent: VectorSpacesCanvas,
  ControlsComponent: VectorSpacesControls,
}
