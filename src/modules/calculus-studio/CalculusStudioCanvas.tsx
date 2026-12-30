import React, { useEffect, useMemo, useRef } from 'react'
import { Html, Line } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { ChevronDown, ChevronUp, Pause, Play } from 'lucide-react'
import * as THREE from 'three'
import {
  centralDerivative,
  computeCylindricalShellMetrics,
  exprToLatex,
  polygonalChordLength,
  simpsonIntegral,
} from '../../math/calculus'
import { fmtNum } from '../../math/constants'
import { prefersReducedMotion } from '../../utils/tween'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { InteractiveSpace3D } from '../../components/primitives/InteractiveSpace3D'
import { GraphFormulaCard } from '../../components/primitives/GraphFormulaCard'
import { CALC_MODES } from './modes'
import { useCalcStudioStore, type ConstructionStage } from './store'

export interface CalcEvaluationResult {
  total: number
  riemannApprox?: number
  sliceArea?: number
  sliceR?: number
  sliceInnerR?: number
  sliceDsFactor?: number
  chordApprox?: number
  sliceCoord: number
  shellMetrics?: ReturnType<typeof computeCylindricalShellMetrics>
}

export function evaluateCalcTotal(): CalcEvaluationResult {
  const st = useCalcStudioStore.getState()
  const mode = CALC_MODES.find((m) => m.id === st.subModeId) ?? CALC_MODES[0]
  const { compiledExprs: E, a, b, sliceFrac, chordsN, stackN } = st
  const u0 = a + sliceFrac * (b - a)
  const f = E.f ?? (() => 0)
  const g = E.g ?? (() => 0)
  const xt = E.xt ?? ((t: number) => t)
  const yt = E.yt ?? (() => 0)
  const rOut = E.rOuter ?? (() => 0)
  const rIn = E.rInner ?? (() => 0)
  const activeAxis = mode.hasAxisToggle ? st.axis : (mode.defaultAxis ?? 'Ox')

  if (mode.id === 'area_fx') {
    const total = simpsonIntegral((u) => Math.abs(f(u) - g(u)), a, b)
    const N = Math.max(4, Math.round(stackN))
    const du = (b - a) / N
    let riemannApprox = 0
    for (let i = 0; i < N; i++) {
      const um = a + (i + 0.5) * du
      const v = Math.abs(f(um) - g(um))
      if (Number.isFinite(v)) riemannApprox += v * Math.abs(du)
    }
    return { total, riemannApprox, sliceCoord: u0 }
  }
  if (mode.id === 'area_polar') {
    const total = 0.5 * simpsonIntegral((th) => Math.max(0, rOut(th) ** 2 - rIn(th) ** 2), a, b)
    const N = Math.max(4, Math.round(stackN))
    const dth = (b - a) / N
    let riemannApprox = 0
    for (let i = 0; i < N; i++) {
      const thm = a + (i + 0.5) * dth
      const ro = rOut(thm)
      const ri = rIn(thm)
      if (Number.isFinite(ro) && Number.isFinite(ri)) {
        riemannApprox += 0.5 * Math.max(0, ro * ro - ri * ri) * Math.abs(dth)
      }
    }
    return { total, riemannApprox, sliceCoord: u0 }
  }
  if (mode.id === 'arc_fx') {
    const total = simpsonIntegral((x) => Math.hypot(1, centralDerivative(f, x)), a, b)
    const chord = polygonalChordLength((x) => [x, f(x)], a, b, chordsN)
    return { total, chordApprox: chord.totalLength, sliceCoord: u0 }
  }
  if (mode.id === 'arc_param') {
    const total = simpsonIntegral(
      (t) => Math.hypot(centralDerivative(xt, t), centralDerivative(yt, t)),
      a,
      b,
    )
    const chord = polygonalChordLength((t) => [xt(t), yt(t)], a, b, chordsN)
    return { total, chordApprox: chord.totalLength, sliceCoord: u0 }
  }
  if (mode.id === 'vol_disk_ox') {
    const total = Math.PI * simpsonIntegral((x) => f(x) ** 2, a, b)
    const N = Math.max(1, Math.round(stackN))
    const dx = (b - a) / N
    let riemannApprox = 0
    for (let i = 0; i < N; i++) {
      const xm = a + (i + 0.5) * dx
      const rv = f(xm)
      if (Number.isFinite(rv)) riemannApprox += Math.PI * rv * rv * Math.abs(dx)
    }
    const rawR = f(u0)
    const sliceR = Number.isFinite(rawR) ? Math.abs(rawR) : 0
    return {
      total,
      riemannApprox,
      sliceR,
      sliceInnerR: 0,
      sliceArea: Math.PI * sliceR * sliceR,
      sliceCoord: u0,
    }
  }
  if (mode.id === 'vol_washer_ox') {
    const total = Math.PI * simpsonIntegral((x) => Math.max(0, f(x) ** 2 - g(x) ** 2), a, b)
    const N = Math.max(1, Math.round(stackN))
    const dx = (b - a) / N
    let riemannApprox = 0
    for (let i = 0; i < N; i++) {
      const xm = a + (i + 0.5) * dx
      const ro = f(xm)
      const ri = g(xm)
      if (Number.isFinite(ro) && Number.isFinite(ri)) {
        riemannApprox += Math.PI * Math.max(0, ro * ro - ri * ri) * Math.abs(dx)
      }
    }
    const rawOuter = f(u0)
    const rawInner = g(u0)
    const sliceR = Number.isFinite(rawOuter) ? Math.abs(rawOuter) : 0
    const sliceInnerR = Math.min(sliceR, Number.isFinite(rawInner) ? Math.abs(rawInner) : 0)
    return {
      total,
      riemannApprox,
      sliceR,
      sliceInnerR,
      sliceArea: Math.PI * Math.max(0, sliceR * sliceR - sliceInnerR * sliceInnerR),
      sliceCoord: u0,
    }
  }
  if (mode.id === 'vol_shell_oy' || mode.id === 'vol_shell_ox') {
    const total = 2 * Math.PI * simpsonIntegral((u) => Math.abs(u) * Math.abs(f(u) - g(u)), a, b)
    const N = Math.max(4, Math.min(36, Math.round(stackN)))
    const duSum = (b - a) / N
    let riemannApprox = 0
    for (let i = 0; i < N; i++) {
      const um = a + (i + 0.5) * duSum
      const hv = Math.abs(f(um) - g(um))
      if (Number.isFinite(hv)) riemannApprox += 2 * Math.PI * Math.abs(um) * hv * Math.abs(duSum)
    }
    const h = Math.abs(f(u0) - g(u0))
    const du = Math.abs(b - a) / 24
    return {
      total,
      riemannApprox,
      sliceCoord: u0,
      shellMetrics: computeCylindricalShellMetrics(Math.abs(u0), h, du),
    }
  }
  // surf_fx
  const total =
    activeAxis === 'Ox'
      ? 2 * Math.PI * simpsonIntegral((x) => Math.abs(f(x)) * Math.hypot(1, centralDerivative(f, x)), a, b)
      : 2 * Math.PI * simpsonIntegral((x) => Math.abs(x) * Math.hypot(1, centralDerivative(f, x)), a, b)
  const N = Math.max(4, Math.min(36, Math.round(stackN)))
  const dx = (b - a) / N
  let riemannApprox = 0
  for (let i = 0; i < N; i++) {
    const xm = a + (i + 0.5) * dx
    const rho = activeAxis === 'Ox' ? Math.abs(f(xm)) : Math.abs(xm)
    const dsF = Math.hypot(1, centralDerivative(f, xm))
    if (Number.isFinite(rho) && Number.isFinite(dsF)) {
      riemannApprox += 2 * Math.PI * rho * dsF * Math.abs(dx)
    }
  }
  const sliceR = activeAxis === 'Ox' ? Math.abs(f(u0)) : Math.abs(u0)
  const sliceDsFactor = Math.hypot(1, centralDerivative(f, u0))
  return {
    total,
    riemannApprox,
    sliceR: Number.isFinite(sliceR) ? sliceR : 0,
    sliceDsFactor: Number.isFinite(sliceDsFactor) ? sliceDsFactor : 1,
    sliceCoord: u0,
  }
}

/** Appends a closed swept disk or hollow washer centered on Ox into arrays. */
function appendAnnularSlab(
  positions: number[],
  indices: number[],
  xStart: number,
  xEnd: number,
  rInnerRaw: number,
  rOuterRaw: number,
  phiMax: number,
  phiSteps: number,
) {
  const rOuter = Math.max(0.02, Math.min(6, rOuterRaw))
  const rInner = Math.max(0, Math.min(rOuter - 0.005, rInnerRaw))
  const hasHole = rInner > 0.008

  // Stage 1: flat 2D strip in the xy-plane before revolution
  if (phiMax <= 0.04) {
    const base = positions.length / 3
    const z = 0.025
    positions.push(
      xStart, rInner, z,
      xEnd, rInner, z,
      xEnd, rOuter, z,
      xStart, rOuter, z,
    )
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3)
    return
  }

  const pushQuad = (
    p0: [number, number, number],
    p1: [number, number, number],
    p2: [number, number, number],
    p3: [number, number, number],
  ) => {
    const base = positions.length / 3
    positions.push(...p0, ...p1, ...p2, ...p3)
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }

  const cylPt = (x: number, r: number, phi: number): [number, number, number] => [
    x,
    r * Math.cos(phi),
    r * Math.sin(phi),
  ]

  const outerAStart = positions.length / 3
  for (let j = 0; j <= phiSteps; j++) {
    const phi = (j / phiSteps) * phiMax
    const c = Math.cos(phi)
    const s = Math.sin(phi)
    positions.push(xStart, rOuter * c, rOuter * s, xEnd, rOuter * c, rOuter * s)
  }
  for (let j = 0; j < phiSteps; j++) {
    const b0 = outerAStart + j * 2
    const b1 = b0 + 1
    const b2 = b0 + 2
    const b3 = b0 + 3
    indices.push(b0, b2, b3, b0, b3, b1)
  }

  if (hasHole) {
    const innerStart = positions.length / 3
    for (let j = 0; j <= phiSteps; j++) {
      const phi = (j / phiSteps) * phiMax
      const c = Math.cos(phi)
      const s = Math.sin(phi)
      positions.push(xStart, rInner * c, rInner * s, xEnd, rInner * c, rInner * s)
    }
    for (let j = 0; j < phiSteps; j++) {
      const b0 = innerStart + j * 2
      const b1 = b0 + 1
      const b2 = b0 + 2
      const b3 = b0 + 3
      indices.push(b0, b3, b2, b0, b1, b3)
    }
  }

  // Front (xEnd) and back (xStart) circular/annular faces
  const backStart = positions.length / 3
  for (let j = 0; j <= phiSteps; j++) {
    const phi = (j / phiSteps) * phiMax
    const c = Math.cos(phi)
    const s = Math.sin(phi)
    positions.push(xStart, rInner * c, rInner * s, xStart, rOuter * c, rOuter * s)
  }
  for (let j = 0; j < phiSteps; j++) {
    const i0 = backStart + j * 2
    indices.push(i0, i0 + 1, i0 + 3, i0, i0 + 3, i0 + 2)
  }

  const frontStart = positions.length / 3
  for (let j = 0; j <= phiSteps; j++) {
    const phi = (j / phiSteps) * phiMax
    const c = Math.cos(phi)
    const s = Math.sin(phi)
    positions.push(xEnd, rInner * c, rInner * s, xEnd, rOuter * c, rOuter * s)
  }
  for (let j = 0; j < phiSteps; j++) {
    const i0 = frontStart + j * 2
    indices.push(i0, i0 + 3, i0 + 1, i0, i0 + 2, i0 + 3)
  }

  // Radial cut caps when sweep < 360°
  if (phiMax < Math.PI * 1.99) {
    pushQuad(
      cylPt(xStart, rInner, 0),
      cylPt(xEnd, rInner, 0),
      cylPt(xEnd, rOuter, 0),
      cylPt(xStart, rOuter, 0),
    )
    pushQuad(
      cylPt(xStart, rInner, phiMax),
      cylPt(xStart, rOuter, phiMax),
      cylPt(xEnd, rOuter, phiMax),
      cylPt(xEnd, rInner, phiMax),
    )
  }
}

function buildAnnularSlabGeometry(
  xStart: number,
  xEnd: number,
  rInner: number,
  rOuter: number,
  phiMax: number,
  phiSteps = 32,
): { geo: THREE.BufferGeometry; edgeGeo: THREE.EdgesGeometry } {
  const geo = new THREE.BufferGeometry()
  const positions: number[] = []
  const indices: number[] = []
  appendAnnularSlab(positions, indices, xStart, xEnd, rInner, rOuter, phiMax, phiSteps)
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  // EdgesGeometry(24°) draws crisp rim/cut-face silhouettes without noisy cap diagonals
  return { geo, edgeGeo: new THREE.EdgesGeometry(geo, 24) }
}

const RotationAxisIndicator3D: React.FC<{ axis: 'Ox' | 'Oy'; anchor: number }> = ({
  axis,
  anchor,
}) => {
  const color = axis === 'Ox' ? '#58c4dd' : '#83c167'
  const pos = Math.max(2.5, Math.min(3.8, anchor + 0.38))

  const { arcPts, arrowHeadPts } = useMemo(() => {
    const r = 0.36
    const pts: [number, number, number][] = []
    const steps = 28
    const startAng = 0.2
    const endAng = 0.2 + Math.PI * 1.48
    for (let i = 0; i <= steps; i++) {
      const th = startAng + (i / steps) * (endAng - startAng)
      if (axis === 'Ox') {
        pts.push([pos, r * Math.cos(th), r * Math.sin(th)])
      } else {
        pts.push([r * Math.cos(th), pos, r * Math.sin(th)])
      }
    }
    const tip = pts[pts.length - 1]
    const prev = pts[pts.length - 2]
    const tx = tip[0] - prev[0]
    const ty = tip[1] - prev[1]
    const tz = tip[2] - prev[2]
    const tLen = Math.hypot(tx, ty, tz) || 1
    const ux = tx / tLen
    const uy = ty / tLen
    const uz = tz / tLen
    const backLen = 0.14
    const head: [number, number, number][] =
      axis === 'Ox'
        ? [
            [tip[0] - ux * backLen + 0.08, tip[1] - uy * backLen, tip[2] - uz * backLen],
            tip,
            [tip[0] - ux * backLen - 0.08, tip[1] - uy * backLen, tip[2] - uz * backLen],
          ]
        : [
            [tip[0] - ux * backLen, tip[1] - uy * backLen + 0.08, tip[2] - uz * backLen],
            tip,
            [tip[0] - ux * backLen, tip[1] - uy * backLen - 0.08, tip[2] - uz * backLen],
          ]
    return { arcPts: pts, arrowHeadPts: head }
  }, [axis, pos])

  const lineStart: [number, number, number] = axis === 'Ox' ? [-4.2, 0, 0] : [0, -3.2, 0]
  const lineEnd: [number, number, number] = axis === 'Ox' ? [Math.max(4.4, pos + 0.6), 0, 0] : [0, Math.max(3.8, pos + 0.6), 0]
  const badgePos: [number, number, number] =
    axis === 'Ox' ? [pos, 0.58, 0] : [0.58, pos, 0]

  return (
    <group>
      <Line points={[lineStart, lineEnd]} color={color} lineWidth={2.4} />
      <Line points={arcPts} color={color} lineWidth={1.8} />
      <Line points={arrowHeadPts} color={color} lineWidth={1.8} />
      <Html position={badgePos} center zIndexRange={[10, 0]}>
        <div
          className="px-1.5 py-0.5 rounded border text-[10px] whitespace-nowrap pointer-events-none"
          style={{
            backgroundColor: 'rgba(0, 0, 0, 0.88)',
            borderColor: color,
            color,
          }}
        >
          <KaTeXBlock math={axis === 'Ox' ? 'Ox' : 'Oy'} throttleMs={0} />
        </div>
      </Html>
    </group>
  )
}

const GeneratingRegion3D: React.FC = () => {
  const { subModeId, compiledExprs, a, b, sliceFrac } = useCalcStudioStore()
  const isShellOx = subModeId === 'vol_shell_ox'
  const hasG = subModeId === 'vol_washer_ox' || subModeId === 'vol_shell_oy' || subModeId === 'vol_shell_ox'
  const isDiskOrWasher = subModeId === 'vol_disk_ox' || subModeId === 'vol_washer_ox'

  const { fPts, gPts, fillGeo } = useMemo(() => {
    const f = compiledExprs.f ?? (() => 0)
    const g = compiledExprs.g ?? (() => 0)
    const steps = 64
    const fArr: [number, number, number][] = []
    const gArr: [number, number, number][] = []
    const positions: number[] = []
    const indices: number[] = []

    const clamp = (v: number) => (Number.isFinite(v) ? Math.max(-6, Math.min(6, v)) : 0)

    for (let i = 0; i <= steps; i++) {
      const u = a + (i / steps) * (b - a)
      const fv = clamp(f(u))
      const gv = hasG ? clamp(g(u)) : 0
      if (isShellOx) {
        fArr.push([fv, u, 0.015])
        gArr.push([gv, u, 0.015])
        positions.push(gv, u, 0.01, fv, u, 0.01)
      } else {
        fArr.push([u, fv, 0.015])
        gArr.push([u, gv, 0.015])
        positions.push(u, gv, 0.01, u, fv, 0.01)
      }
    }
    for (let i = 0; i < steps; i++) {
      const b0 = i * 2
      indices.push(b0, b0 + 1, b0 + 3, b0, b0 + 3, b0 + 2)
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    geo.setIndex(indices)
    geo.computeVertexNormals()

    return { fPts: fArr, gPts: gArr, fillGeo: geo }
  }, [compiledExprs, a, b, hasG, isShellOx])

  useEffect(() => {
    return () => {
      fillGeo.dispose()
    }
  }, [fillGeo])

  const u0 = a + sliceFrac * (b - a)
  const f0 = compiledExprs.f ? compiledExprs.f(u0) : 0
  const g0 = hasG && compiledExprs.g ? compiledExprs.g(u0) : 0
  const safeF0 = Number.isFinite(f0) ? Math.max(-6, Math.min(6, f0)) : 0
  const safeG0 = Number.isFinite(g0) ? Math.max(-6, Math.min(6, g0)) : 0

  return (
    <group>
      <mesh geometry={fillGeo} renderOrder={3}>
        <meshBasicMaterial color="#58c4dd" transparent opacity={0.16} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <Line points={fPts} color="#58c4dd" lineWidth={2.2} />
      {hasG && <Line points={gPts} color="#83c167" lineWidth={1.8} />}
      {isDiskOrWasher && (
        <group>
          <Line
            points={[
              [u0, 0, 0.035],
              [u0, safeF0, 0.035],
            ]}
            color="#58c4dd"
            lineWidth={2.6}
          />
          {subModeId === 'vol_washer_ox' && Math.abs(safeG0) > 0.02 && (
            <Line
              points={[
                [u0, 0, 0.045],
                [u0, safeG0, 0.045],
              ]}
              color="#83c167"
              lineWidth={2.8}
            />
          )}
        </group>
      )}
    </group>
  )
}

const DiskWasherSlice3D: React.FC = () => {
  const { subModeId, compiledExprs, a, b, sliceFrac, sweepDeg, constructionStage, stackN } =
    useCalcStudioStore()
  const isWasher = subModeId === 'vol_washer_ox'
  const f = compiledExprs.f ?? (() => 0)
  const g = compiledExprs.g ?? (() => 0)

  const span = b - a
  const N = Math.max(4, Math.round(stackN))
  const inStack = constructionStage === 'stack'
  const dx = inStack ? span / N : Math.max(0.08, Math.abs(span) / 18) * (span >= 0 ? 1 : -1)

  let xStart: number
  let xEnd: number
  if (inStack) {
    const idx = Math.max(0, Math.min(N - 1, Math.floor(sliceFrac * N)))
    xStart = a + idx * dx
    xEnd = xStart + dx
  } else {
    const u0 = a + sliceFrac * span
    xStart = u0 - dx * 0.5
    xEnd = u0 + dx * 0.5
  }
  const xMid = 0.5 * (xStart + xEnd)
  const rawOuter = f(xMid)
  const rawInner = isWasher ? g(xMid) : 0
  const rOuter = Number.isFinite(rawOuter) ? Math.abs(rawOuter) : 0
  const rInner = isWasher && Number.isFinite(rawInner) ? Math.min(rOuter, Math.abs(rawInner)) : 0
  const phiMax = constructionStage === 'strip' ? 0 : (Math.max(0, sweepDeg) * Math.PI) / 180

  const { geo, edgeGeo } = useMemo(() => {
    const lo = Math.min(xStart, xEnd)
    const hi = Math.max(xStart, xEnd)
    return buildAnnularSlabGeometry(lo, hi, rInner, Math.max(0.02, rOuter), phiMax, 40)
  }, [xStart, xEnd, rInner, rOuter, phiMax])

  useEffect(() => {
    return () => {
      geo.dispose()
      edgeGeo.dispose()
    }
  }, [geo, edgeGeo])

  const badgeTex = isWasher
    ? `R=${fmtNum(rOuter, 2)},\\; r=${fmtNum(rInner, 2)}`
    : `R=${fmtNum(rOuter, 2)}`

  return (
    <group>
      <mesh geometry={geo} renderOrder={5}>
        <meshBasicMaterial color="#f4d03f" transparent opacity={0.44} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <lineSegments geometry={edgeGeo} renderOrder={6}>
        <lineBasicMaterial color="#f4d03f" />
      </lineSegments>
      {rOuter > 0.05 && (
        <Html position={[xMid, Math.min(5.2, rOuter) + 0.42, 0]} center zIndexRange={[10, 0]}>
          <div
            className="px-1.5 py-0.5 rounded border text-[10px] whitespace-nowrap pointer-events-none shadow-sm"
            style={{
              backgroundColor: 'rgba(0, 0, 0, 0.9)',
              borderColor: '#f4d03f',
              color: '#f4d03f',
            }}
          >
            <KaTeXBlock math={badgeTex} throttleMs={0} />
          </div>
        </Html>
      )}
    </group>
  )
}

const RiemannDiskStack3D: React.FC = () => {
  const { subModeId, compiledExprs, a, b, sliceFrac, sweepDeg, stackN } = useCalcStudioStore()
  const isWasher = subModeId === 'vol_washer_ox'

  const { geo, edgeGeo } = useMemo(() => {
    const f = compiledExprs.f ?? (() => 0)
    const g = compiledExprs.g ?? (() => 0)
    const N = Math.max(4, Math.min(40, Math.round(stackN)))
    const span = b - a
    const dx = span / N
    const activeIdx = Math.max(0, Math.min(N - 1, Math.floor(sliceFrac * N)))
    const phiMax = (Math.max(15, sweepDeg) * Math.PI) / 180
    const phiSteps = N > 22 ? 16 : 22

    const positions: number[] = []
    const indices: number[] = []
    for (let i = 0; i < N; i++) {
      if (i === activeIdx) continue
      const x0 = a + i * dx
      const x1 = x0 + dx
      const xm = 0.5 * (x0 + x1)
      const rawOuter = f(xm)
      const rOuter = Number.isFinite(rawOuter) ? Math.abs(rawOuter) : 0
      if (rOuter < 0.015) continue
      const rawInner = isWasher ? g(xm) : 0
      const rInner = isWasher && Number.isFinite(rawInner) ? Math.min(rOuter, Math.abs(rawInner)) : 0
      const lo = Math.min(x0, x1)
      const hi = Math.max(x0, x1)
      // Tiny gap so individual Riemann disks stay readable
      const pad = Math.min(0.012, (hi - lo) * 0.08)
      appendAnnularSlab(positions, indices, lo + pad, hi - pad, rInner, rOuter, phiMax, phiSteps)
    }

    const buffer = new THREE.BufferGeometry()
    buffer.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    buffer.setIndex(indices)
    buffer.computeVertexNormals()
    return { geo: buffer, edgeGeo: new THREE.EdgesGeometry(buffer, 24) }
  }, [compiledExprs, a, b, sliceFrac, sweepDeg, stackN, isWasher])

  useEffect(() => {
    return () => {
      geo.dispose()
      edgeGeo.dispose()
    }
  }, [geo, edgeGeo])

  return (
    <group>
      <mesh geometry={geo} renderOrder={4}>
        <meshBasicMaterial color="#58c4dd" transparent opacity={0.26} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <lineSegments geometry={edgeGeo} renderOrder={5}>
        <lineBasicMaterial color="#58c4dd" transparent opacity={0.62} />
      </lineSegments>
    </group>
  )
}

const FrustumRibbon3D: React.FC<{ axis: 'Ox' | 'Oy' }> = ({ axis }) => {
  const { compiledExprs, a, b, sliceFrac, sweepDeg, constructionStage } = useCalcStudioStore()
  const isStrip = constructionStage === 'strip'

  const { geo, edgeGeo, arcSegPts } = useMemo(() => {
    const buffer = new THREE.BufferGeometry()
    const positions: number[] = []
    const indices: number[] = []
    const f = compiledExprs.f ?? (() => 0)
    const u0 = a + sliceFrac * (b - a)
    const du = Math.max(0.06, Math.abs(b - a) / 22)
    const uStart = Math.max(Math.min(a, b), u0 - du * 0.5)
    const uEnd = Math.min(Math.max(a, b), u0 + du * 0.5)
    const phiMax = (Math.max(5, sweepDeg) * Math.PI) / 180
    const phiSteps = 36

    const yStart = Number.isFinite(f(uStart)) ? Math.max(-6, Math.min(6, f(uStart))) : 0
    const yEnd = Number.isFinite(f(uEnd)) ? Math.max(-6, Math.min(6, f(uEnd))) : 0

    for (let j = 0; j <= phiSteps; j++) {
      const phi = (j / phiSteps) * phiMax
      const c = Math.cos(phi)
      const s = Math.sin(phi)
      if (axis === 'Ox') {
        positions.push(uStart, yStart * c, yStart * s, uEnd, yEnd * c, yEnd * s)
      } else {
        positions.push(uStart * c, yStart, uStart * s, uEnd * c, yEnd, uEnd * s)
      }
    }
    for (let j = 0; j < phiSteps; j++) {
      const b0 = j * 2
      indices.push(b0, b0 + 2, b0 + 3, b0, b0 + 3, b0 + 1)
    }
    buffer.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    buffer.setIndex(indices)
    buffer.computeVertexNormals()
    const seg: [number, number, number][] = [
      [uStart, yStart, 0.04],
      [uEnd, yEnd, 0.04],
    ]
    return { geo: buffer, edgeGeo: new THREE.EdgesGeometry(buffer, 24), arcSegPts: seg }
  }, [compiledExprs, a, b, sliceFrac, sweepDeg, axis])

  const { badgePos, rhoVal } = useMemo(() => {
    const f = compiledExprs.f ?? (() => 0)
    const u0 = a + sliceFrac * (b - a)
    const rho = axis === 'Ox' ? Math.abs(f(u0)) : Math.abs(u0)
    const bp: [number, number, number] =
      axis === 'Ox'
        ? [u0, Math.min(5.2, Math.abs(f(u0))) + 0.42, 0]
        : [u0, Math.min(5.2, f(u0)) + 0.42, 0]
    return {
      badgePos: bp,
      rhoVal: Number.isFinite(rho) ? rho : 0,
    }
  }, [compiledExprs, a, b, sliceFrac, axis])

  useEffect(() => {
    return () => {
      geo.dispose()
      edgeGeo.dispose()
    }
  }, [geo, edgeGeo])

  return (
    <group>
      {!isStrip && (
        <>
          <mesh geometry={geo} renderOrder={5}>
            <meshBasicMaterial color="#f4d03f" transparent opacity={0.56} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          <lineSegments geometry={edgeGeo} renderOrder={6}>
            <lineBasicMaterial color="#f4d03f" />
          </lineSegments>
        </>
      )}
      <Line points={arcSegPts} color="#f4d03f" lineWidth={4.2} />
      <Html position={badgePos} center zIndexRange={[10, 0]}>
        <div
          className="px-1.5 py-0.5 rounded border text-[10px] whitespace-nowrap pointer-events-none"
          style={{
            backgroundColor: 'rgba(0, 0, 0, 0.9)',
            borderColor: '#f4d03f',
            color: '#f4d03f',
          }}
        >
          <KaTeXBlock math={isStrip ? 'ds = \\sqrt{1+(f\')^2}\\,dx' : `\\rho = ${fmtNum(rhoVal, 2)}`} throttleMs={0} />
        </div>
      </Html>
    </group>
  )
}

const FrustumStack3D: React.FC<{ axis: 'Ox' | 'Oy' }> = ({ axis }) => {
  const { compiledExprs, a, b, sweepDeg, stackN } = useCalcStudioStore()
  const { geo, edgeGeo } = useMemo(() => {
    const f = compiledExprs.f ?? (() => 0)
    const N = Math.max(4, Math.min(36, Math.round(stackN)))
    const phiMax = (Math.max(20, sweepDeg) * Math.PI) / 180
    const phiSteps = N > 22 ? 16 : 24
    const positions: number[] = []
    const indices: number[] = []

    for (let i = 0; i < N; i++) {
      const u0 = a + (i / N) * (b - a)
      const u1 = a + ((i + 1) / N) * (b - a)
      const y0 = Number.isFinite(f(u0)) ? Math.max(-6, Math.min(6, f(u0))) : 0
      const y1 = Number.isFinite(f(u1)) ? Math.max(-6, Math.min(6, f(u1))) : 0
      const base = positions.length / 3
      for (let j = 0; j <= phiSteps; j++) {
        const phi = (j / phiSteps) * phiMax
        const c = Math.cos(phi)
        const s = Math.sin(phi)
        if (axis === 'Ox') {
          positions.push(u0, y0 * c, y0 * s, u1, y1 * c, y1 * s)
        } else {
          positions.push(u0 * c, y0, u0 * s, u1 * c, y1, u1 * s)
        }
      }
      for (let j = 0; j < phiSteps; j++) {
        const b0 = base + j * 2
        indices.push(b0, b0 + 2, b0 + 3, b0, b0 + 3, b0 + 1)
      }
    }
    const buf = new THREE.BufferGeometry()
    buf.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    buf.setIndex(indices)
    buf.computeVertexNormals()
    return { geo: buf, edgeGeo: new THREE.EdgesGeometry(buf, 18) }
  }, [compiledExprs, a, b, sweepDeg, stackN, axis])

  useEffect(() => () => { geo.dispose(); edgeGeo.dispose() }, [geo, edgeGeo])

  return (
    <group>
      <mesh geometry={geo} renderOrder={4}>
        <meshBasicMaterial color="#58c4dd" transparent opacity={0.28} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <lineSegments geometry={edgeGeo} renderOrder={5}>
        <lineBasicMaterial color="#58c4dd" transparent opacity={0.62} />
      </lineSegments>
    </group>
  )
}

const NestedShellStack3D: React.FC<{ axis: 'Ox' | 'Oy' }> = ({ axis }) => {
  const { compiledExprs, a, b, sliceFrac, sweepDeg, stackN } = useCalcStudioStore()
  const { geo, edgeGeo } = useMemo(() => {
    const f = compiledExprs.f ?? (() => 0)
    const g = compiledExprs.g ?? (() => 0)
    const N = Math.max(4, Math.min(36, Math.round(stackN)))
    const activeIdx = Math.max(0, Math.min(N - 1, Math.floor(sliceFrac * N)))
    const phiMax = (Math.max(20, sweepDeg) * Math.PI) / 180
    const phiSteps = N > 22 ? 16 : 24
    const positions: number[] = []
    const indices: number[] = []

    for (let i = 0; i < N; i++) {
      if (i === activeIdx) continue
      const u = a + ((i + 0.5) / N) * (b - a)
      const r = Math.abs(u)
      if (r < 0.04) continue
      const y0 = f(u)
      const y1 = g(u)
      if (!Number.isFinite(y0) || !Number.isFinite(y1)) continue
      const lo = Math.min(y0, y1)
      const hi = Math.max(y0, y1)
      if (hi - lo < 0.02) continue
      const base = positions.length / 3
      for (let j = 0; j <= phiSteps; j++) {
        const phi = (j / phiSteps) * phiMax
        const c = Math.cos(phi)
        const s = Math.sin(phi)
        if (axis === 'Oy') {
          positions.push(r * c, lo, r * s, r * c, hi, r * s)
        } else {
          positions.push(lo, r * c, r * s, hi, r * c, r * s)
        }
      }
      for (let j = 0; j < phiSteps; j++) {
        const b0 = base + j * 2
        indices.push(b0, b0 + 2, b0 + 3, b0, b0 + 3, b0 + 1)
      }
    }
    const buf = new THREE.BufferGeometry()
    buf.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    buf.setIndex(indices)
    buf.computeVertexNormals()
    return { geo: buf, edgeGeo: new THREE.EdgesGeometry(buf, 22) }
  }, [compiledExprs, a, b, sliceFrac, sweepDeg, stackN, axis])

  useEffect(() => () => { geo.dispose(); edgeGeo.dispose() }, [geo, edgeGeo])

  return (
    <group>
      <mesh geometry={geo} renderOrder={4}>
        <meshBasicMaterial color="#58c4dd" transparent opacity={0.22} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <lineSegments geometry={edgeGeo} renderOrder={5}>
        <lineBasicMaterial color="#58c4dd" transparent opacity={0.58} />
      </lineSegments>
    </group>
  )
}

const ShellUnroll3D: React.FC<{ r: number; h: number; baseY: number; dr: number; axis: 'Ox' | 'Oy' }> = ({
  r,
  h,
  baseY,
  dr,
  axis,
}) => {
  const unrollFrac = useCalcStudioStore((s) => s.unrollFrac)

  useFrame((_, delta) => {
    const st = useCalcStudioStore.getState()
    if (st.playingUnroll) {
      const next = prefersReducedMotion() ? 1 : st.unrollFrac + Math.min(delta, 0.05) * 0.35 * st.speed
      if (next >= 1) {
        st.setUnrollFrac(1)
        st.setPlayingUnroll(false)
      } else {
        st.setUnrollFrac(next)
      }
    }
  })

  const { geo, edgeGeo } = useMemo(() => {
    const segU = 48
    const safeR = Math.max(0.15, r)
    const safeH = Math.max(0.08, h)
    const geometry = new THREE.BufferGeometry()
    const positions: number[] = []
    const indices: number[] = []

    const mapPoint = (theta: number, yVal: number, radOffset: number): [number, number, number] => {
      const k = 1 - unrollFrac
      let px: number
      let pz: number
      if (k > 1e-3) {
        const Rcur = (safeR + radOffset) / k
        const alpha = k * theta
        px = Rcur * Math.sin(alpha)
        pz = Rcur * (1 - Math.cos(alpha)) - (safeR + radOffset) * (1 - unrollFrac)
      } else {
        px = (safeR + radOffset) * theta
        pz = radOffset
      }
      return axis === 'Oy' ? [px, yVal, pz] : [yVal, px, pz]
    }

    for (let layer = 0; layer < 2; layer++) {
      const radOff = layer === 0 ? -dr * 0.5 : dr * 0.5
      for (let i = 0; i <= segU; i++) {
        const theta = -Math.PI + (i / segU) * 2 * Math.PI
        positions.push(...mapPoint(theta, baseY, radOff), ...mapPoint(theta, baseY + safeH, radOff))
      }
    }

    const stride = (segU + 1) * 2
    for (let i = 0; i < segU; i++) {
      const b0 = i * 2
      const t0 = b0 + 1
      const b1 = b0 + 2
      const t1 = b0 + 3
      indices.push(b0, b1, t1, b0, t1, t0)
      const ob0 = stride + b0
      const ot0 = stride + t0
      const ob1 = stride + b1
      const ot1 = stride + t1
      indices.push(ob0, ot1, ob1, ob0, ot0, ot1, t0, t1, ot1, t0, ot1, ot0, b0, ob1, b1, b0, ob0, ob1)
    }

    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    const edges = new THREE.EdgesGeometry(geometry, 24)
    return { geo: geometry, edgeGeo: edges }
  }, [r, h, baseY, dr, unrollFrac, axis])

  useEffect(() => {
    return () => {
      geo.dispose()
      edgeGeo.dispose()
    }
  }, [geo, edgeGeo])

  const amber = '#f4d03f'
  const diffVar = axis === 'Ox' ? 'dy' : 'dx'
  const badgePos: [number, number, number] =
    axis === 'Ox' ? [baseY + h * 0.5, r + 0.45, 0] : [0, baseY + h + 0.38, 0]
  const badgeLatex =
    unrollFrac > 0.85
      ? `2\\pi r\\,(${fmtNum(2 * Math.PI * r, 2)}) \\times h\\,(${fmtNum(h, 2)}) \\times ${diffVar}`
      : `r=${fmtNum(r, 2)},\\; h=${fmtNum(h, 2)}`

  return (
    <group position={[0, 0, unrollFrac * 2.2]}>
      <mesh geometry={geo} renderOrder={5}>
        <meshBasicMaterial color={amber} transparent opacity={0.44} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <lineSegments geometry={edgeGeo} renderOrder={6}>
        <lineBasicMaterial color={amber} />
      </lineSegments>
      <Html position={badgePos} center zIndexRange={[10, 0]}>
        <div
          className="px-1.5 py-0.5 rounded border text-[10px] whitespace-nowrap pointer-events-none shadow-sm"
          style={{ backgroundColor: 'rgba(0,0,0,0.92)', borderColor: amber, color: amber }}
        >
          <KaTeXBlock math={badgeLatex} throttleMs={0} />
        </div>
      </Html>
    </group>
  )
}

const RevolutionSolidMesh: React.FC = () => {
  const { subModeId, axis, compiledExprs, a, b, sweepDeg, sliceFrac, constructionStage } =
    useCalcStudioStore()
  const mode = CALC_MODES.find((m) => m.id === subModeId) ?? CALC_MODES[0]
  const activeAxis = mode.hasAxisToggle ? axis : (mode.defaultAxis ?? 'Ox')
  const isShellOx = subModeId === 'vol_shell_ox'
  const isShell = Boolean(mode.supportsShellUnroll)
  const isSurface = subModeId === 'surf_fx'
  const isDiskOrWasher = subModeId === 'vol_disk_ox' || subModeId === 'vol_washer_ox'
  const inStack = constructionStage === 'stack'
  const inStrip = constructionStage === 'strip'
  const stackFloatRef = useRef(12)

  // Animate 0° → 360° revolution sweep or Stage-3 N refinement
  useFrame((_, delta) => {
    const st = useCalcStudioStore.getState()
    const dt = Math.min(delta, 0.05)
    if (st.playingSweep) {
      const next = prefersReducedMotion() ? 360 : st.sweepDeg + dt * 95 * st.speed
      if (next >= 360) {
        st.setSweepDeg(360)
        st.setPlayingSweep(false)
      } else {
        st.setSweepDeg(next)
      }
    }
    if (st.playingStack) {
      const maxN = st.subModeId === 'vol_disk_ox' || st.subModeId === 'vol_washer_ox' ? 40 : 36
      if (prefersReducedMotion()) {
        st.setStackN(maxN)
        st.setPlayingStack(false)
        return
      }
      if (Math.abs(stackFloatRef.current - st.stackN) > 1.5) stackFloatRef.current = st.stackN
      stackFloatRef.current += dt * 7.5 * st.speed
      if (stackFloatRef.current >= maxN) {
        stackFloatRef.current = maxN
        st.setStackN(maxN)
        st.setPlayingStack(false)
      } else {
        const rounded = Math.round(stackFloatRef.current)
        if (rounded !== st.stackN) st.setStackN(rounded)
      }
    }
  })

  const buildRevolutionGeo = (fn: (u: number) => number, isInner: boolean) => {
    const uSteps = 40
    const phiSteps = 32
    const phiMax = (Math.max(0, sweepDeg) * Math.PI) / 180
    const geo = new THREE.BufferGeometry()
    const verts: number[] = []
    const colors: number[] = []
    const indices: number[] = []

    const outerStart = new THREE.Color('#2b8fa8')
    const outerEnd = new THREE.Color('#78d7ee')
    const innerStart = new THREE.Color('#3a9c50')
    const innerEnd = new THREE.Color('#95d87a')
    const tmpColor = new THREE.Color()

    for (let i = 0; i <= uSteps; i++) {
      const u = a + (i / uSteps) * (b - a)
      const raw = fn(u)
      const sy = Number.isFinite(raw) ? Math.max(-6, Math.min(6, raw)) : 0
      const t = i / uSteps
      if (isInner) {
        tmpColor.lerpColors(innerStart, innerEnd, t)
      } else {
        tmpColor.lerpColors(outerStart, outerEnd, t)
      }
      for (let j = 0; j <= phiSteps; j++) {
        const phi = (j / phiSteps) * phiMax
        let vx: number
        let vy: number
        let vz: number
        if (isShellOx) {
          vx = sy
          vy = u * Math.cos(phi)
          vz = u * Math.sin(phi)
        } else if (activeAxis === 'Ox') {
          vx = u
          vy = sy * Math.cos(phi)
          vz = sy * Math.sin(phi)
        } else {
          vx = u * Math.cos(phi)
          vy = sy
          vz = u * Math.sin(phi)
        }
        verts.push(vx, vy, vz)
        colors.push(tmpColor.r, tmpColor.g, tmpColor.b)
      }
    }

    const row = phiSteps + 1
    for (let i = 0; i < uSteps; i++) {
      for (let j = 0; j < phiSteps; j++) {
        const p0 = i * row + j
        const p1 = p0 + 1
        const p2 = p0 + row
        const p3 = p2 + 1
        indices.push(p0, p2, p3, p0, p3, p1)
      }
    }

    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3))
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    const wire = new THREE.WireframeGeometry(geo)
    return { solidGeo: geo, wireGeo: wire }
  }

  const hasInnerMesh = (subModeId === 'vol_washer_ox' || subModeId === 'vol_shell_ox') && Boolean(compiledExprs.g)

  const { solidGeo, wireGeo, innerSolidGeo, innerWireGeo } = useMemo(() => {
    const f = compiledExprs.f ?? (() => 0)
    const outer = buildRevolutionGeo(f, false)
    if (hasInnerMesh && compiledExprs.g) {
      const inner = buildRevolutionGeo(compiledExprs.g, true)
      return {
        solidGeo: outer.solidGeo,
        wireGeo: outer.wireGeo,
        innerSolidGeo: inner.solidGeo,
        innerWireGeo: inner.wireGeo,
      }
    }
    return {
      solidGeo: outer.solidGeo,
      wireGeo: outer.wireGeo,
      innerSolidGeo: null,
      innerWireGeo: null,
    }
  }, [activeAxis, compiledExprs, a, b, sweepDeg, subModeId, isShellOx, hasInnerMesh])

  useEffect(() => {
    return () => {
      solidGeo.dispose()
      wireGeo.dispose()
      innerSolidGeo?.dispose()
      innerWireGeo?.dispose()
    }
  }, [solidGeo, wireGeo, innerSolidGeo, innerWireGeo])

  const u0 = a + sliceFrac * (b - a)
  const f = compiledExprs.f ?? (() => 0)
  const g = compiledExprs.g ?? (() => 0)
  const shellR = Math.abs(u0)
  const shellBase = Math.min(f(u0), g(u0))
  const shellH = Math.abs(f(u0) - g(u0))
  const axisAnchor = Math.max(Math.abs(a), Math.abs(b))

  const showSmoothSolid = !inStrip && !(isDiskOrWasher && sweepDeg <= 1)
  const outerOpacity = inStack ? 0.1 : 0.3
  const outerWireOpacity = inStack ? 0.12 : 0.32

  return (
    <group>
      <RotationAxisIndicator3D axis={activeAxis} anchor={axisAnchor} />
      <GeneratingRegion3D />

      {showSmoothSolid && (
        <group>
          <mesh geometry={solidGeo} renderOrder={1}>
            <meshBasicMaterial vertexColors transparent opacity={outerOpacity} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          <lineSegments geometry={wireGeo} renderOrder={2}>
            <lineBasicMaterial color="#58c4dd" transparent opacity={outerWireOpacity} />
          </lineSegments>

          {innerSolidGeo && innerWireGeo && (
            <group>
              <mesh geometry={innerSolidGeo} renderOrder={2}>
                <meshBasicMaterial vertexColors transparent opacity={inStack ? 0.1 : 0.28} side={THREE.DoubleSide} depthWrite={false} />
              </mesh>
              <lineSegments geometry={innerWireGeo} renderOrder={3}>
                <lineBasicMaterial color="#83c167" transparent opacity={inStack ? 0.16 : 0.45} />
              </lineSegments>
            </group>
          )}
        </group>
      )}

      {isDiskOrWasher && inStack && <RiemannDiskStack3D />}
      {isDiskOrWasher && <DiskWasherSlice3D />}
      {isSurface && inStack && <FrustumStack3D axis={activeAxis} />}
      {isSurface && !inStack && <FrustumRibbon3D axis={activeAxis} />}
      {isShell && inStack && <NestedShellStack3D axis={activeAxis} />}

      {isShell && inStrip && (
        <Line
          points={
            activeAxis === 'Ox'
              ? [[shellBase, u0, 0.04], [shellBase + shellH, u0, 0.04]]
              : [[u0, shellBase, 0.04], [u0, shellBase + shellH, 0.04]]
          }
          color="#f4d03f"
          lineWidth={5}
        />
      )}

      {mode.supportsShellUnroll && !inStrip && (
        <ShellUnroll3D
          r={shellR}
          h={shellH}
          baseY={Number.isFinite(shellBase) ? shellBase : 0}
          dr={Math.max(0.05, Math.abs(b - a) / 28)}
          axis={activeAxis}
        />
      )}
    </group>
  )
}

const CrossSectionInsetCard: React.FC<{
  modeId: string
  activeAxis: 'Ox' | 'Oy'
  evalInfo: CalcEvaluationResult
}> = ({ modeId, activeAxis, evalInfo }) => {
  const show = useCalcStudioStore((s) => s.showCrossSection)
  const setShow = useCalcStudioStore((s) => s.setShowCrossSection)

  if (!show) {
    return (
      <button
        type="button"
        onClick={() => setShow(true)}
        className="glass-panel h-7.5 px-2.5 rounded border flex items-center gap-1.5 text-[12px] text-[#d4d4d4] hover:text-white hover:bg-[#1a1a1a] cursor-pointer transition-colors"
        style={{ borderColor: 'var(--border-grid)' }}
      >
        <span>Cross-section</span>
        <ChevronUp className="w-3 h-3" />
      </button>
    )
  }

  const isDisk = modeId === 'vol_disk_ox'
  const isWasher = modeId === 'vol_washer_ox'
  const isShell = modeId === 'vol_shell_oy' || modeId === 'vol_shell_ox'
  const rOut = evalInfo.sliceR ?? 0
  const rIn = evalInfo.sliceInnerR ?? 0
  const maxR = Math.max(0.5, rOut)
  const pxOuter = Math.max(12, Math.min(30, (rOut / maxR) * 28))
  const pxInner = isWasher ? Math.max(0, Math.min(pxOuter - 2, (rIn / maxR) * 28)) : 0

  return (
    <div
      className="glass-panel rounded border px-1.5 py-1 sm:px-2 sm:py-1.5 flex items-center gap-2 max-w-[260px]"
      style={{ borderColor: 'var(--border-grid)' }}
    >
      <svg viewBox="0 0 72 72" className="w-10 h-10 sm:w-14 sm:h-14 shrink-0" aria-hidden="true">
        {isDisk || isWasher ? (
          <>
            <line x1="6" y1="36" x2="66" y2="36" stroke="#262626" strokeWidth="1" />
            <line x1="36" y1="6" x2="36" y2="66" stroke="#262626" strokeWidth="1" />
            <circle
              cx="36"
              cy="36"
              r={pxOuter}
              fill="rgba(88, 196, 221, 0.22)"
              stroke="#58c4dd"
              strokeWidth="1.6"
            />
            {isWasher && pxInner > 1 && (
              <circle
                cx="36"
                cy="36"
                r={pxInner}
                fill="#000000"
                stroke="#83c167"
                strokeWidth="1.6"
              />
            )}
            <line x1="36" y1="36" x2={36 + pxOuter} y2="36" stroke="#f4d03f" strokeWidth="1.8" />
            {isWasher && pxInner > 1 && (
              <line x1="36" y1="36" x2="36" y2={36 - pxInner} stroke="#83c167" strokeWidth="1.8" />
            )}
            <circle cx="36" cy="36" r="2" fill="#f4d03f" />
          </>
        ) : isShell ? (
          <>
            <rect
              x="8"
              y="22"
              width="56"
              height="28"
              rx="2"
              fill="rgba(244, 208, 63, 0.22)"
              stroke="#f4d03f"
              strokeWidth="1.5"
            />
            <line x1="8" y1="15" x2="64" y2="15" stroke="#58c4dd" strokeWidth="1.2" />
            <text
              x="36"
              y="12"
              fill="#58c4dd"
              fontSize="8.5"
              textAnchor="middle"
              fontFamily="KaTeX_Main, 'STIX Two Text', serif"
            >
              2πr
            </text>
            <text
              x="36"
              y="40"
              fill="#f4d03f"
              fontSize="9"
              textAnchor="middle"
              fontFamily="KaTeX_Main, 'STIX Two Text', serif"
            >
              2πr·h
            </text>
          </>
        ) : (
          <>
            <ellipse
              cx="36"
              cy="20"
              rx="22"
              ry="7"
              fill="rgba(244, 208, 63, 0.14)"
              stroke="#f4d03f"
              strokeWidth="1.3"
            />
            <path
              d="M 14 20 L 20 52 A 16 6 0 0 0 52 52 L 58 20"
              fill="rgba(244, 208, 63, 0.24)"
              stroke="#f4d03f"
              strokeWidth="1.5"
            />
            <line x1="36" y1="20" x2="58" y2="20" stroke="#58c4dd" strokeWidth="1.4" />
          </>
        )}
      </svg>

      <div className="min-w-0 flex-1 space-y-0.5 text-[11.5px] leading-tight">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[#a3a3a3]">
            {isDisk
              ? 'Disk face'
              : isWasher
                ? 'Washer face'
                : isShell
                  ? 'Unrolled slab'
                  : 'Frustum ribbon'}
          </span>
          <button
            type="button"
            onClick={() => setShow(false)}
            aria-label="Hide cross-section inset"
            className="text-[#737373] hover:text-white cursor-pointer"
          >
            <ChevronDown className="w-3 h-3" />
          </button>
        </div>

        {(isDisk || isWasher) && (
          <>
            <div style={{ color: '#58c4dd' }}>
              <KaTeXBlock
                math={isWasher ? `R=${fmtNum(rOut, 2)},\\; r=${fmtNum(rIn, 2)}` : `R=${fmtNum(rOut, 2)}`}
                throttleMs={0}
              />
            </div>
            <div style={{ color: '#f4d03f' }}>
              <KaTeXBlock
                math={
                  isWasher
                    ? `A=\\pi(R^2-r^2)=${fmtNum(evalInfo.sliceArea ?? 0, 2)}`
                    : `A=\\pi R^2=${fmtNum(evalInfo.sliceArea ?? 0, 2)}`
                }
                throttleMs={0}
              />
            </div>
          </>
        )}

        {isShell && evalInfo.shellMetrics && (
          <>
            <div style={{ color: '#58c4dd' }}>
              <KaTeXBlock math={`2\\pi r = ${fmtNum(evalInfo.shellMetrics.circumference, 2)}`} throttleMs={0} />
            </div>
            <div style={{ color: '#f4d03f' }}>
              <KaTeXBlock
                math={`dV = ${fmtNum(evalInfo.shellMetrics.dV, 3)}`}
                throttleMs={0}
              />
            </div>
          </>
        )}

        {!isDisk && !isWasher && !isShell && (
          <>
            <div style={{ color: '#58c4dd' }}>
              <KaTeXBlock
                math={`\\rho = ${activeAxis === 'Ox' ? '|f(x_0)|' : '|x_0|'} = ${fmtNum(rOut, 2)}`}
                throttleMs={0}
              />
            </div>
            <div style={{ color: '#f4d03f' }}>
              <KaTeXBlock
                math={`dS = 2\\pi\\rho\\,ds`}
                throttleMs={0}
              />
            </div>
          </>
        )}
      </div>
    </div>
  )
}

const STAGE_OPTIONS_3D: { id: ConstructionStage; label: string }[] = [
  { id: 'strip', label: '1. 2D Strip' },
  { id: 'revolve', label: '2. Revolve φ' },
  { id: 'stack', label: '3. Stack N → ∫' },
]

const STAGE_OPTIONS_SURFACE: { id: ConstructionStage; label: string }[] = [
  { id: 'strip', label: '1. Arc ds' },
  { id: 'revolve', label: '2. Ribbon φ' },
  { id: 'stack', label: '3. Stack N → ∫' },
]

const STAGE_OPTIONS_AREA: { id: ConstructionStage; label: string }[] = [
  { id: 'strip', label: '1. Strip' },
  { id: 'revolve', label: '2. N Slices' },
  { id: 'stack', label: '3. Refine N → ∫' },
]

export const CalculusStudioCanvas: React.FC = () => {
  const st = useCalcStudioStore()
  const mode = CALC_MODES.find((m) => m.id === st.subModeId) ?? CALC_MODES[0]
  const activeAxis = mode.hasAxisToggle ? st.axis : (mode.defaultAxis ?? 'Ox')
  const modeNote = typeof mode.note === 'string' ? mode.note : mode.note[activeAxis]
  const modeFormula = typeof mode.formulaLatex === 'string' ? mode.formulaLatex : mode.formulaLatex[activeAxis]
  const isArea2D = mode.id === 'area_fx' || mode.id === 'area_polar'
  const isArc2D = mode.id === 'arc_fx' || mode.id === 'arc_param'

  // 2D continuous animation loop for Area (sweep sliceFrac / refine N) and Arc (refine chordsN)
  const animFloatRef = useRef(4)
  useEffect(() => {
    if (mode.is3D || !st.playing2D || prefersReducedMotion()) return
    let rafId = 0
    let last = performance.now()
    let dir = 1
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const cur = useCalcStudioStore.getState()
      if (cur.subModeId === 'arc_fx' || cur.subModeId === 'arc_param') {
        if (Math.abs(animFloatRef.current - cur.chordsN) > 2) animFloatRef.current = cur.chordsN
        animFloatRef.current += dt * 11 * cur.speed
        if (animFloatRef.current >= 60) {
          animFloatRef.current = 2
          cur.setChordsN(2)
        } else {
          const r = Math.round(animFloatRef.current)
          if (r !== cur.chordsN) cur.setChordsN(r)
        }
        cur.setSliceFrac(((cur.sliceFrac + dt * 0.25 * cur.speed) % 0.94) + 0.02)
      } else if (cur.constructionStage === 'stack') {
        if (Math.abs(animFloatRef.current - cur.stackN) > 2) animFloatRef.current = cur.stackN
        animFloatRef.current += dt * 8 * cur.speed
        if (animFloatRef.current >= 40) {
          animFloatRef.current = 40
          cur.setStackN(40)
          cur.setPlaying2D(false)
        } else {
          const r = Math.round(animFloatRef.current)
          if (r !== cur.stackN) cur.setStackN(r)
        }
      } else {
        let nextF = cur.sliceFrac + dir * dt * 0.34 * cur.speed
        if (nextF >= 0.96) { nextF = 0.96; dir = -1 }
        else if (nextF <= 0.04) { nextF = 0.04; dir = 1 }
        cur.setSliceFrac(Number(nextF.toFixed(3)))
      }
      rafId = window.requestAnimationFrame(tick)
    }
    rafId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(rafId)
  }, [mode.is3D, st.playing2D])

  const evalInfo = useMemo(() => evaluateCalcTotal(), [
    st.subModeId,
    st.axis,
    st.compiledExprs,
    st.a,
    st.b,
    st.sliceFrac,
    st.chordsN,
    st.stackN,
  ])

  const customExprsLatex = mode.inputs
    .map((inp) => {
      const prefix =
        inp.key === 'f'
          ? mode.id === 'vol_shell_ox' ? 'f(y)' : 'f(x)'
          : inp.key === 'g'
            ? mode.id === 'vol_shell_ox' ? 'g(y)' : 'g(x)'
            : inp.key === 'rOuter'
              ? 'r_{\\text{out}}(\\theta)'
              : inp.key === 'rInner'
                ? 'r_{\\text{in}}(\\theta)'
                : inp.key === 'xt'
                  ? 'x(t)'
                  : 'y(t)'
      return `${prefix} = ${exprToLatex(st.rawExprs[inp.key] ?? '0')}`
    })
    .join(',\\; ')

  const liveEq = `${modeFormula},\\quad ${customExprsLatex}`
  const isDiskOrWasher = mode.id === 'vol_disk_ox' || mode.id === 'vol_washer_ox'

  const hudItems: {
    label: string
    latex?: string
    value: string
    accent?: 'sky' | 'amber' | 'emerald'
  }[] = [
    {
      label: mode.tab === 'area' ? 'Area' : mode.tab === 'arc' ? 'Length' : mode.tab === 'volume' ? 'Volume' : 'Surface',
      latex:
        mode.tab === 'area'
          ? 'A'
          : mode.tab === 'arc'
            ? 'L'
            : mode.tab === 'volume'
              ? activeAxis === 'Ox'
                ? 'V_{Ox}'
                : 'V_{Oy}'
              : activeAxis === 'Ox'
                ? 'S_{Ox}'
                : 'S_{Oy}',
      value: fmtNum(evalInfo.total, 4),
      accent: 'sky',
    },
    ...(st.constructionStage === 'stack' && evalInfo.riemannApprox !== undefined
      ? [
          {
            label: `${mode.tab === 'area' ? 'A' : mode.tab === 'surface' ? 'S' : 'V'}_${st.stackN}`,
            latex: `${mode.tab === 'area' ? 'A' : mode.tab === 'surface' ? 'S' : 'V'}_{${st.stackN}}`,
            value: fmtNum(evalInfo.riemannApprox, 4),
            accent: 'amber' as const,
          },
        ]
      : isArea2D && st.constructionStage === 'revolve' && evalInfo.riemannApprox !== undefined
        ? [
            {
              label: `A_${st.stackN}`,
              latex: `A_{${st.stackN}}`,
              value: fmtNum(evalInfo.riemannApprox, 4),
              accent: 'amber' as const,
            },
          ]
        : []),
    ...(isDiskOrWasher && evalInfo.sliceArea !== undefined
      ? [
          {
            label: 'A(x₀)',
            latex: 'A(x_0)',
            value: fmtNum(evalInfo.sliceArea, 3),
            accent: 'emerald' as const,
          },
        ]
      : []),
    ...(evalInfo.chordApprox !== undefined
      ? [{ label: `Chords (${st.chordsN})`, latex: `L_{${st.chordsN}}`, value: fmtNum(evalInfo.chordApprox, 4), accent: 'amber' as const }]
      : []),
    ...(evalInfo.shellMetrics
      ? [
          { label: 'Shell 2πr', latex: '2\\pi r', value: fmtNum(evalInfo.shellMetrics.circumference, 3), accent: 'amber' as const },
          {
            label: 'dV',
            latex: mode.id === 'vol_shell_ox' ? '2\\pi r h\\,dy' : '2\\pi r h\\,dx',
            value: fmtNum(evalInfo.shellMetrics.dV, 4),
            accent: 'emerald' as const,
          },
        ]
      : [
          {
            label: `${mode.varName}₀`,
            latex: mode.varName === 'theta' ? '\\theta_0' : `${mode.varName}_0`,
            value: fmtNum(evalInfo.sliceCoord, 3),
            accent: 'amber' as const,
          },
        ]),
  ]

  const toggleSweepPlay = () => {
    if (st.constructionStage === 'stack') {
      if (st.playingStack) {
        st.setPlayingStack(false)
        return
      }
      const maxN = isDiskOrWasher ? 40 : 36
      if (prefersReducedMotion()) {
        st.setStackN(maxN)
        return
      }
      if (st.stackN >= maxN - 1) st.setStackN(4)
      st.setPlayingStack(true)
      return
    }
    if (st.playingSweep) {
      st.setPlayingSweep(false)
      return
    }
    if (prefersReducedMotion()) {
      st.setSweepDeg(360)
      return
    }
    if (st.sweepDeg >= 355 || st.constructionStage === 'strip') {
      st.setSweepDeg(0)
      if (st.constructionStage === 'strip') st.setConstructionStage('revolve')
    }
    st.setPlayingSweep(true)
  }

  const toggle2DPlay = () => {
    if (st.playing2D) {
      st.setPlaying2D(false)
      return
    }
    if (prefersReducedMotion()) {
      if (isArc2D) st.setChordsN(60)
      else if (st.constructionStage === 'stack') st.setStackN(40)
      return
    }
    if (isArea2D && st.constructionStage === 'stack' && st.stackN >= 39) st.setStackN(4)
    st.setPlaying2D(true)
  }

  if (mode.is3D) {
    const stageOptions = mode.id === 'surf_fx' ? STAGE_OPTIONS_SURFACE : STAGE_OPTIONS_3D
    const maxStackN = isDiskOrWasher ? 40 : 36
    return (
      <InteractiveSpace3D
        mathUpAxis="z"
        topLeftBanner={<GraphFormulaCard latex={liveEq} explanation={modeNote} />}
        hudItems={hudItems}
        animation={{
          playing: st.constructionStage === 'stack' ? st.playingStack : st.playingSweep,
          onToggle: toggleSweepPlay,
          speed: st.speed,
          onCycleSpeed: st.cycleSpeed,
          label: st.constructionStage === 'stack' ? 'Refine N → ∫' : 'Play φ',
        }}
        bottomBar={
          <div className="flex flex-wrap items-center gap-1.5">
            <CrossSectionInsetCard
              modeId={mode.id}
              activeAxis={activeAxis}
              evalInfo={evalInfo}
            />

            <div
              className="glass-panel rounded border px-1.5 py-1 flex flex-wrap items-center gap-1"
              style={{ borderColor: 'var(--border-grid)' }}
            >
              {stageOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => st.setConstructionStage(opt.id)}
                  className="h-7 px-2 rounded text-[11.5px] font-medium cursor-pointer transition-colors"
                  style={
                    st.constructionStage === opt.id
                      ? { backgroundColor: '#ffffff', color: '#000000' }
                      : { color: '#a3a3a3' }
                  }
                >
                  {opt.label}
                </button>
              ))}
              {st.constructionStage === 'stack' && (
                <div className="flex items-center gap-1.5 pl-1 pr-0.5">
                  <span className="text-[11.5px] text-[#a3a3a3]">
                    <KaTeXBlock math="N" throttleMs={0} />
                  </span>
                  <input
                    type="range"
                    min={4}
                    max={maxStackN}
                    step={1}
                    value={Math.min(maxStackN, st.stackN)}
                    onChange={(e) => {
                      st.setPlayingStack(false)
                      st.setStackN(Number(e.target.value))
                    }}
                    className="w-20"
                  />
                  <span className="font-mono-num text-[11.5px] text-white w-6 text-right">
                    {Math.min(maxStackN, st.stackN)}
                  </span>
                </div>
              )}
            </div>

            {mode.supportsShellUnroll && st.constructionStage !== 'strip' && (
              <div
                className="glass-panel rounded border px-2 py-1 flex flex-wrap items-center gap-2"
                style={{ borderColor: 'var(--border-grid)' }}
              >
                <button
                  type="button"
                  onClick={() => {
                    if (st.unrollFrac >= 0.99) st.setUnrollFrac(0)
                    st.setPlayingUnroll(!st.playingUnroll)
                  }}
                  className="h-7 text-[11.5px] px-2.5 rounded font-semibold cursor-pointer flex items-center gap-1"
                  style={{
                    backgroundColor: '#ffffff',
                    color: '#000000',
                  }}
                >
                  {st.playingUnroll ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                  <span>{st.playingUnroll ? 'Pause unroll' : 'Unroll shell'}</span>
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={st.unrollFrac}
                  onChange={(e) => {
                    st.setPlayingUnroll(false)
                    st.setUnrollFrac(Number(e.target.value))
                  }}
                  className="w-20"
                />
                <span className="font-mono-num text-[11.5px] text-[#d4d4d4]">
                  {Math.round(st.unrollFrac * 100)}%
                </span>
              </div>
            )}
          </div>
        }
      >
        <RevolutionSolidMesh />
      </InteractiveSpace3D>
    )
  }

  return (
    <PlotCanvas2D
      polarGrid={mode.id.endsWith('polar')}
      topLeftBanner={<GraphFormulaCard latex={liveEq} explanation={modeNote} />}
      hudItems={hudItems}
      animation={{
        playing: st.playing2D,
        onToggle: toggle2DPlay,
        speed: st.speed,
        onCycleSpeed: st.cycleSpeed,
        label: isArc2D
          ? 'Refine N → ∫'
          : st.constructionStage === 'stack'
            ? 'Refine N → ∫'
            : mode.id === 'area_polar'
              ? 'Sweep θ₀'
              : 'Sweep x₀',
      }}
      bottomBar={
        isArea2D ? (
          <div
            className="glass-panel rounded border px-1.5 py-1 flex flex-wrap items-center gap-1"
            style={{ borderColor: 'var(--border-grid)' }}
          >
            {STAGE_OPTIONS_AREA.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => st.setConstructionStage(opt.id)}
                className="h-7 px-2 rounded text-[11.5px] font-medium cursor-pointer transition-colors"
                style={
                  st.constructionStage === opt.id
                    ? { backgroundColor: '#ffffff', color: '#000000' }
                    : { color: '#a3a3a3' }
                }
              >
                {opt.label}
              </button>
            ))}
            {st.constructionStage !== 'strip' && (
              <div className="flex items-center gap-1.5 pl-1 pr-0.5">
                <span className="text-[11.5px] text-[#a3a3a3]">
                  <KaTeXBlock math="N" throttleMs={0} />
                </span>
                <input
                  type="range"
                  min={4}
                  max={40}
                  step={1}
                  value={st.stackN}
                  onChange={(e) => {
                    st.setPlaying2D(false)
                    st.setStackN(Number(e.target.value))
                  }}
                  className="w-20"
                />
                <span className="font-mono-num text-[11.5px] text-white w-6 text-right">
                  {st.stackN}
                </span>
              </div>
            )}
          </div>
        ) : undefined
      }
      legendItems={[
        {
          label: 'Primary',
          latex: mode.id.endsWith('polar') ? 'r_{\\text{out}}' : mode.id === 'arc_param' ? 'x(t), y(t)' : 'f(x)',
          style: 'sky',
        },
        ...(mode.id === 'area_fx' || mode.id === 'area_polar'
          ? [
              {
                label: 'Secondary',
                latex: mode.id.endsWith('polar') ? 'r_{\\text{in}}' : 'g(x)',
                style: 'emerald' as const,
              },
            ]
          : []),
        { label: mode.tab === 'arc' ? 'Chords' : 'Slice', style: 'amber' },
      ]}
      draw={({ ctx, theme, toScreen }) => {
        const { compiledExprs: E, a, b, sliceFrac, chordsN } = st
        const f = E.f ?? (() => 0)
        const g = E.g ?? (() => 0)
        const xt = E.xt ?? ((t: number) => t)
        const yt = E.yt ?? (() => 0)
        const rOut = E.rOuter ?? (() => 0)
        const rIn = E.rInner ?? (() => 0)

        const steps = 180
        const u0 = a + sliceFrac * (b - a)

        if (mode.id === 'area_fx') {
          ctx.fillStyle = theme.sky
          ctx.globalAlpha = 0.14
          ctx.beginPath()
          const validPts: { u: number; fy: number; gy: number }[] = []
          for (let i = 0; i <= steps; i++) {
            const u = a + (i / steps) * (b - a)
            const fy = f(u)
            const gy = g(u)
            if (Number.isFinite(fy) && Number.isFinite(gy)) {
              validPts.push({ u, fy, gy })
            }
          }
          if (validPts.length >= 2) {
            validPts.forEach((pt, idx) => {
              const [sx, sy] = toScreen(pt.u, pt.fy)
              if (idx === 0) ctx.moveTo(sx, sy)
              else ctx.lineTo(sx, sy)
            })
            for (let i = validPts.length - 1; i >= 0; i--) {
              const [sx, sy] = toScreen(validPts[i].u, validPts[i].gy)
              ctx.lineTo(sx, sy)
            }
            ctx.closePath()
            ctx.fill()
          }
          ctx.globalAlpha = 1

          const plotCurve = (fn: (u: number) => number, color: string) => {
            ctx.strokeStyle = color
            ctx.lineWidth = 2.5
            ctx.beginPath()
            let started = false
            for (let i = 0; i <= steps; i++) {
              const u = a + (i / steps) * (b - a)
              const val = fn(u)
              if (!Number.isFinite(val)) {
                started = false
                continue
              }
              const [sx, sy] = toScreen(u, val)
              if (!started) {
                ctx.moveTo(sx, sy)
                started = true
              } else ctx.lineTo(sx, sy)
            }
            ctx.stroke()
          }

          // Stage 2 & 3: draw N Riemann rectangles between f and g
          if (st.constructionStage !== 'strip') {
            const N = Math.max(4, Math.min(40, Math.round(st.stackN)))
            const dx = (b - a) / N
            const activeIdx = Math.max(0, Math.min(N - 1, Math.floor(sliceFrac * N)))
            for (let i = 0; i < N; i++) {
              const x0 = a + i * dx
              const xm = x0 + dx * 0.5
              const fy = f(xm)
              const gy = g(xm)
              if (!Number.isFinite(fy) || !Number.isFinite(gy)) continue
              const [sx0, syTop] = toScreen(x0, Math.max(fy, gy))
              const [sx1, syBot] = toScreen(x0 + dx, Math.min(fy, gy))
              const isActive = i === activeIdx
              ctx.fillStyle = isActive ? 'rgba(244, 208, 63, 0.52)' : 'rgba(88, 196, 221, 0.2)'
              ctx.strokeStyle = isActive ? '#f4d03f' : 'rgba(88, 196, 221, 0.55)'
              ctx.lineWidth = isActive ? 1.8 : 0.9
              const rx = Math.min(sx0, sx1)
              const ry = Math.min(syTop, syBot)
              const rw = Math.max(1, Math.abs(sx1 - sx0))
              const rh = Math.max(1, Math.abs(syBot - syTop))
              ctx.fillRect(rx, ry, rw, rh)
              ctx.strokeRect(rx, ry, rw, rh)
            }
          }

          plotCurve(f, theme.sky)
          plotCurve(g, theme.emerald)

          if (st.constructionStage === 'strip') {
            const fu0 = f(u0)
            const gu0 = g(u0)
            if (Number.isFinite(fu0) && Number.isFinite(gu0)) {
              const du = (b - a) * 0.025
              const pA = toScreen(u0 - du, fu0)
              const pB = toScreen(u0 + du, gu0)
              ctx.fillStyle = theme.amber
              ctx.globalAlpha = 0.72
              ctx.fillRect(
                Math.min(pA[0], pB[0]),
                Math.min(pA[1], pB[1]),
                Math.max(4, Math.abs(pB[0] - pA[0])),
                Math.max(3, Math.abs(pB[1] - pA[1])),
              )
              ctx.globalAlpha = 1
            }
          }
          return
        }

        if (mode.id === 'area_polar') {
          ctx.fillStyle = theme.sky
          ctx.globalAlpha = 0.16
          ctx.beginPath()
          const polarPts: { th: number; ro: number; ri: number }[] = []
          for (let i = 0; i <= steps; i++) {
            const th = a + (i / steps) * (b - a)
            const ro = rOut(th)
            const ri = rIn(th)
            if (Number.isFinite(ro) && Number.isFinite(ri)) {
              polarPts.push({ th, ro, ri })
            }
          }
          if (polarPts.length >= 2) {
            polarPts.forEach((pt, idx) => {
              const [sx, sy] = toScreen(pt.ro * Math.cos(pt.th), pt.ro * Math.sin(pt.th))
              if (idx === 0) ctx.moveTo(sx, sy)
              else ctx.lineTo(sx, sy)
            })
            for (let i = polarPts.length - 1; i >= 0; i--) {
              const pt = polarPts[i]
              const [sx, sy] = toScreen(pt.ri * Math.cos(pt.th), pt.ri * Math.sin(pt.th))
              ctx.lineTo(sx, sy)
            }
            ctx.closePath()
            ctx.fill()
          }
          ctx.globalAlpha = 1

          const drawPolarCurve = (fn: (th: number) => number, color: string) => {
            ctx.strokeStyle = color
            ctx.lineWidth = 2.4
            ctx.beginPath()
            let started = false
            for (let i = 0; i <= steps; i++) {
              const th = a + (i / steps) * (b - a)
              const r = fn(th)
              if (!Number.isFinite(r)) {
                started = false
                continue
              }
              const [sx, sy] = toScreen(r * Math.cos(th), r * Math.sin(th))
              if (!started) {
                ctx.moveTo(sx, sy)
                started = true
              } else ctx.lineTo(sx, sy)
            }
            ctx.stroke()
          }
          // Stage 2 & 3: draw N polar fan sectors
          if (st.constructionStage !== 'strip') {
            const N = Math.max(4, Math.min(40, Math.round(st.stackN)))
            const dth = (b - a) / N
            const activeIdx = Math.max(0, Math.min(N - 1, Math.floor(sliceFrac * N)))
            for (let i = 0; i < N; i++) {
              const th0 = a + i * dth
              const th1 = th0 + dth
              const thm = 0.5 * (th0 + th1)
              const ro = rOut(thm)
              const ri = rIn(thm)
              if (!Number.isFinite(ro) || !Number.isFinite(ri) || ro <= ri) continue
              const isAct = i === activeIdx
              ctx.beginPath()
              for (let k = 0; k <= 8; k++) {
                const th = th0 + (k / 8) * (th1 - th0)
                const [sx, sy] = toScreen(ro * Math.cos(th), ro * Math.sin(th))
                if (k === 0) ctx.moveTo(sx, sy)
                else ctx.lineTo(sx, sy)
              }
              for (let k = 8; k >= 0; k--) {
                const th = th0 + (k / 8) * (th1 - th0)
                const [sx, sy] = toScreen(ri * Math.cos(th), ri * Math.sin(th))
                ctx.lineTo(sx, sy)
              }
              ctx.closePath()
              ctx.fillStyle = isAct ? 'rgba(244, 208, 63, 0.48)' : 'rgba(88, 196, 221, 0.14)'
              ctx.strokeStyle = isAct ? '#f4d03f' : 'rgba(88, 196, 221, 0.45)'
              ctx.lineWidth = isAct ? 1.8 : 0.9
              ctx.fill()
              ctx.stroke()
            }
          }

          drawPolarCurve(rOut, theme.sky)
          drawPolarCurve(rIn, theme.emerald)

          // Highlight differential polar sector wedge dA = 1/2 (r_out^2 - r_in^2) dθ
          if (st.constructionStage === 'strip') {
            const halfDth = Math.max(0.06, Math.abs(b - a) * 0.03)
            const ro = rOut(u0)
            const ri = rIn(u0)
            if (Number.isFinite(ro) && Number.isFinite(ri)) {
              ctx.save()
              ctx.beginPath()
              for (let k = 0; k <= 12; k++) {
                const th = u0 - halfDth + (k / 12) * 2 * halfDth
                const [sx, sy] = toScreen(ro * Math.cos(th), ro * Math.sin(th))
                if (k === 0) ctx.moveTo(sx, sy)
                else ctx.lineTo(sx, sy)
              }
              for (let k = 12; k >= 0; k--) {
                const th = u0 - halfDth + (k / 12) * 2 * halfDth
                const [sx, sy] = toScreen(ri * Math.cos(th), ri * Math.sin(th))
                ctx.lineTo(sx, sy)
              }
              ctx.closePath()
              ctx.fillStyle = 'rgba(244, 208, 63, 0.42)'
              ctx.strokeStyle = theme.amber
              ctx.lineWidth = 2
              ctx.fill()
              ctx.stroke()
              ctx.restore()
            }
          }
          return
        }

        // Arc Length
        const pt = (u: number): [number, number] =>
          mode.id === 'arc_fx' ? [u, f(u)] : [xt(u), yt(u)]

        ctx.strokeStyle = theme.sky
        ctx.lineWidth = 2.5
        ctx.beginPath()
        let arcStarted = false
        for (let i = 0; i <= steps; i++) {
          const u = a + (i / steps) * (b - a)
          const [wx, wy] = pt(u)
          if (!Number.isFinite(wx) || !Number.isFinite(wy)) {
            arcStarted = false
            continue
          }
          const [sx, sy] = toScreen(wx, wy)
          if (!arcStarted) {
            ctx.moveTo(sx, sy)
            arcStarted = true
          } else ctx.lineTo(sx, sy)
        }
        ctx.stroke()

        const chord = polygonalChordLength(pt, a, b, chordsN)
        ctx.strokeStyle = theme.amber
        ctx.lineWidth = 2
        ctx.beginPath()
        chord.points.forEach(([wx, wy], i) => {
          const [sx, sy] = toScreen(wx, wy)
          if (i === 0) ctx.moveTo(sx, sy)
          else ctx.lineTo(sx, sy)
        })
        ctx.stroke()

        // Highlight active chord segment driven by sliceFrac slider
        if (chord.points.length >= 2) {
          const segIdx = Math.min(
            chord.points.length - 2,
            Math.max(0, Math.floor(sliceFrac * (chord.points.length - 1))),
          )
          const [wx1, wy1] = chord.points[segIdx]
          const [wx2, wy2] = chord.points[segIdx + 1]
          const [sx1, sy1] = toScreen(wx1, wy1)
          const [sx2, sy2] = toScreen(wx2, wy2)
          // Pythagorean dx / dy legs
          ctx.save()
          ctx.setLineDash([4, 3])
          ctx.strokeStyle = '#58c4dd'
          ctx.lineWidth = 1.6
          ctx.beginPath()
          ctx.moveTo(sx1, sy1)
          ctx.lineTo(sx2, sy1)
          ctx.stroke()
          ctx.strokeStyle = '#83c167'
          ctx.beginPath()
          ctx.moveTo(sx2, sy1)
          ctx.lineTo(sx2, sy2)
          ctx.stroke()
          ctx.setLineDash([])
          ctx.strokeStyle = '#f4d03f'
          ctx.lineWidth = 3.2
          ctx.beginPath()
          ctx.moveTo(sx1, sy1)
          ctx.lineTo(sx2, sy2)
          ctx.stroke()

          // Parametric tangent velocity vector (x'(t), y'(t)) at sliceFrac
          if (mode.id === 'arc_param') {
            const vx = centralDerivative(xt, u0)
            const vy = centralDerivative(yt, u0)
            const vMag = Math.hypot(vx, vy)
            if (Number.isFinite(vMag) && vMag > 1e-4) {
              const [ox, oy] = pt(u0)
              const [psx, psy] = toScreen(ox, oy)
              const scale = Math.min(1.2, 0.65 / Math.max(0.4, vMag * 0.4))
              const [tsx, tsy] = toScreen(ox + vx * scale, oy + vy * scale)
              ctx.strokeStyle = '#ffffff'
              ctx.lineWidth = 2.2
              ctx.beginPath()
              ctx.moveTo(psx, psy)
              ctx.lineTo(tsx, tsy)
              ctx.stroke()
              ctx.fillStyle = '#ffffff'
              ctx.beginPath()
              ctx.arc(tsx, tsy, 3.8, 0, Math.PI * 2)
              ctx.fill()
            }
          }
          ctx.restore()
        }
      }}
    />
  )
}
