import React, { useEffect, useMemo } from 'react'
import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import {
  centralDerivative,
  computeCylindricalShellMetrics,
  exprToLatex,
  polygonalChordLength,
  simpsonIntegral,
} from '../../math/calculus'
import { fmtNum } from '../../math/constants'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { InteractiveSpace3D } from '../../components/primitives/InteractiveSpace3D'
import { GraphFormulaCard } from '../../components/primitives/GraphFormulaCard'
import { useAppStore } from '../../store/useAppStore'
import { CALC_MODES } from './modes'
import { useCalcStudioStore } from './store'

export function evaluateCalcTotal(): {
  total: number
  chordApprox?: number
  sliceCoord: number
  shellMetrics?: ReturnType<typeof computeCylindricalShellMetrics>
} {
  const st = useCalcStudioStore.getState()
  const mode = CALC_MODES.find((m) => m.id === st.subModeId) ?? CALC_MODES[0]
  const { compiledExprs: E, a, b, sliceFrac, chordsN } = st
  const u0 = a + sliceFrac * (b - a)
  const f = E.f ?? (() => 0)
  const g = E.g ?? (() => 0)
  const xt = E.xt ?? ((t: number) => t)
  const yt = E.yt ?? (() => 0)
  const rOut = E.rOuter ?? (() => 0)
  const rIn = E.rInner ?? (() => 0)
  const activeAxis = mode.hasAxisToggle ? st.axis : (mode.defaultAxis ?? 'Ox')

  if (mode.id === 'area_fx') {
    return { total: simpsonIntegral((u) => Math.abs(f(u) - g(u)), a, b), sliceCoord: u0 }
  }
  if (mode.id === 'area_polar') {
    return {
      total: 0.5 * simpsonIntegral((th) => Math.max(0, rOut(th) ** 2 - rIn(th) ** 2), a, b),
      sliceCoord: u0,
    }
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
    return { total: Math.PI * simpsonIntegral((x) => f(x) ** 2, a, b), sliceCoord: u0 }
  }
  if (mode.id === 'vol_washer_ox') {
    return {
      total: Math.PI * simpsonIntegral((x) => Math.max(0, f(x) ** 2 - g(x) ** 2), a, b),
      sliceCoord: u0,
    }
  }
  if (mode.id === 'vol_shell_oy') {
    const total = 2 * Math.PI * simpsonIntegral((u) => Math.abs(u) * Math.abs(f(u) - g(u)), a, b)
    const h = Math.abs(f(u0) - g(u0))
    const dx = Math.abs(b - a) / 24
    return {
      total,
      sliceCoord: u0,
      shellMetrics: computeCylindricalShellMetrics(Math.abs(u0), h, dx),
    }
  }
  // surf_fx
  const total =
    activeAxis === 'Ox'
      ? 2 * Math.PI * simpsonIntegral((x) => Math.abs(f(x)) * Math.hypot(1, centralDerivative(f, x)), a, b)
      : 2 * Math.PI * simpsonIntegral((x) => Math.abs(x) * Math.hypot(1, centralDerivative(f, x)), a, b)
  return { total, sliceCoord: u0 }
}

const ShellUnroll3D: React.FC<{ r: number; h: number; baseY: number; dr: number; axis: 'Ox' | 'Oy' }> = ({
  r,
  h,
  baseY,
  dr,
  axis,
}) => {
  const unrollFrac = useCalcStudioStore((s) => s.unrollFrac)
  const theme = useAppStore((s) => s.theme)
  const isLight = theme === 'light'

  useFrame((_, delta) => {
    const st = useCalcStudioStore.getState()
    if (st.playingUnroll) {
      const next = st.unrollFrac + delta * 0.35
      if (next >= 1) {
        st.setUnrollFrac(1)
        st.setPlayingUnroll(false)
      } else {
        st.setUnrollFrac(next)
      }
    }
  })

  const { geo, wireGeo } = useMemo(() => {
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
    const wire = new THREE.WireframeGeometry(geometry)
    return { geo: geometry, wireGeo: wire }
  }, [r, h, baseY, dr, unrollFrac, axis])

  useEffect(() => {
    return () => {
      geo.dispose()
      wireGeo.dispose()
    }
  }, [geo, wireGeo])

  const amber = isLight ? '#d97706' : '#f59e0b'
  const badgeBg = isLight ? 'rgba(248,250,252,0.94)' : 'rgba(13,17,25,0.92)'
  return (
    <group position={[0, 0, unrollFrac * 2.2]}>
      <mesh geometry={geo}>
        <meshBasicMaterial color={amber} transparent opacity={0.48} side={THREE.DoubleSide} />
      </mesh>
      <lineSegments geometry={wireGeo}>
        <lineBasicMaterial color={amber} />
      </lineSegments>
      <Html position={[0, baseY + h + 0.35, 0]} center>
        <div
          className="px-1.5 py-0.5 rounded border font-mono-num text-[9px] whitespace-nowrap pointer-events-none shadow-sm"
          style={{ backgroundColor: badgeBg, borderColor: amber, color: amber }}
        >
          {unrollFrac > 0.85
            ? `Unrolled Slab: 2πr(${fmtNum(2 * Math.PI * r, 2)}) × h(${fmtNum(h, 2)}) × dx`
            : `Shell r=${fmtNum(r, 2)}, h=${fmtNum(h, 2)}`}
        </div>
      </Html>
    </group>
  )
}

const RevolutionSolidMesh: React.FC = () => {
  const { subModeId, axis, compiledExprs, a, b, sweepDeg, sliceFrac } = useCalcStudioStore()
  const theme = useAppStore((s) => s.theme)
  const isLight = theme === 'light'
  const mode = CALC_MODES.find((m) => m.id === subModeId) ?? CALC_MODES[0]
  const activeAxis = mode.hasAxisToggle ? axis : (mode.defaultAxis ?? 'Ox')

  const buildRevolutionGeo = (
    fn: (u: number) => number,
    isInner: boolean,
  ) => {
    const uSteps = 40
    const phiSteps = 32
    const phiMax = (sweepDeg * Math.PI) / 180
    const geo = new THREE.BufferGeometry()
    const verts: number[] = []
    const colors: number[] = []
    const indices: number[] = []

    for (let i = 0; i <= uSteps; i++) {
      const u = a + (i / uSteps) * (b - a)
      const raw = fn(u)
      const sy = Number.isFinite(raw) ? Math.max(-6, Math.min(6, raw)) : 0
      for (let j = 0; j <= phiSteps; j++) {
        const phi = (j / phiSteps) * phiMax
        const vx = activeAxis === 'Ox' ? u : u * Math.cos(phi)
        const vy = activeAxis === 'Ox' ? sy * Math.cos(phi) : sy
        const vz = activeAxis === 'Ox' ? sy * Math.sin(phi) : u * Math.sin(phi)
        verts.push(vx, vy, vz)
        const t = i / uSteps
        if (isInner) {
          colors.push(isLight ? 0.05 : 0.06, isLight ? 0.58 : 0.65 + 0.15 * t, isLight ? 0.4 : 0.5)
        } else {
          colors.push(isLight ? 0.12 : 0.18 + 0.1 * t, isLight ? 0.55 : 0.55 + 0.2 * t, isLight ? 0.8 : 0.85)
        }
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

  const { solidGeo, wireGeo, innerSolidGeo, innerWireGeo } = useMemo(() => {
    const f = compiledExprs.f ?? (() => 0)
    const outer = buildRevolutionGeo(f, false)
    if (subModeId === 'vol_washer_ox' && compiledExprs.g) {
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
  }, [activeAxis, compiledExprs, a, b, sweepDeg, isLight, subModeId])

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

  return (
    <group>
      <mesh geometry={solidGeo}>
        <meshBasicMaterial vertexColors transparent opacity={0.32} side={THREE.DoubleSide} />
      </mesh>
      <lineSegments geometry={wireGeo}>
        <lineBasicMaterial color={isLight ? '#0284c7' : '#38bdf8'} transparent opacity={0.35} />
      </lineSegments>

      {innerSolidGeo && innerWireGeo && (
        <group>
          <mesh geometry={innerSolidGeo}>
            <meshBasicMaterial vertexColors transparent opacity={0.28} side={THREE.DoubleSide} />
          </mesh>
          <lineSegments geometry={innerWireGeo}>
            <lineBasicMaterial color={isLight ? '#059669' : '#10b981'} transparent opacity={0.45} />
          </lineSegments>
        </group>
      )}

      {mode.supportsShellUnroll && (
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

export const CalculusStudioCanvas: React.FC = () => {
  const st = useCalcStudioStore()
  const mode = CALC_MODES.find((m) => m.id === st.subModeId) ?? CALC_MODES[0]
  const activeAxis = mode.hasAxisToggle ? st.axis : (mode.defaultAxis ?? 'Ox')
  const modeNote = typeof mode.note === 'string' ? mode.note : mode.note[activeAxis]
  const modeFormula = typeof mode.formulaLatex === 'string' ? mode.formulaLatex : mode.formulaLatex[activeAxis]

  const evalInfo = useMemo(() => evaluateCalcTotal(), [
    st.subModeId,
    st.axis,
    st.compiledExprs,
    st.a,
    st.b,
    st.sliceFrac,
    st.chordsN,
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

  const hudItems: { label: string; value: string; accent?: 'sky' | 'amber' | 'emerald' }[] = [
    {
      label: mode.tab === 'area' ? 'AREA A' : mode.tab === 'arc' ? 'LENGTH L' : mode.tab === 'volume' ? 'VOLUME V' : 'SURFACE S',
      value: fmtNum(evalInfo.total, 4),
      accent: 'sky',
    },
    ...(evalInfo.chordApprox !== undefined
      ? [{ label: `CHORDS (${st.chordsN})`, value: fmtNum(evalInfo.chordApprox, 4), accent: 'amber' as const }]
      : []),
    ...(evalInfo.shellMetrics
      ? [
          { label: 'SHELL 2πr', value: fmtNum(evalInfo.shellMetrics.circumference, 3), accent: 'amber' as const },
          { label: 'dV = 2πrh dx', value: fmtNum(evalInfo.shellMetrics.dV, 4), accent: 'emerald' as const },
        ]
      : [{ label: `${mode.varName}₀`, value: fmtNum(evalInfo.sliceCoord, 3), accent: 'amber' as const }]),
  ]

  if (mode.is3D) {
    return (
      <InteractiveSpace3D
        topLeftBanner={<GraphFormulaCard latex={liveEq} explanation={modeNote} />}
        hudItems={hudItems}
        bottomBar={
          mode.supportsShellUnroll ? (
            <div
              className="rounded border px-2.5 py-1.5 flex flex-wrap items-center gap-2"
              style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-grid)' }}
            >
              <button
                onClick={() => {
                  if (st.unrollFrac >= 0.99) st.setUnrollFrac(0)
                  st.setPlayingUnroll(!st.playingUnroll)
                }}
                className="font-mono-num text-[10px] px-2 py-0.5 rounded font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--hl-amber)',
                  color: 'var(--hl-on-accent)',
                }}
              >
                {st.playingUnroll ? 'PAUSE UNROLL' : 'UNROLL SHELL (2πr·h·dr)'}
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
                className="w-28"
              />
              <span className="font-mono-num text-[10px]" style={{ color: 'var(--hl-amber)' }}>
                {Math.round(st.unrollFrac * 100)}% flat
              </span>
            </div>
          ) : undefined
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
      legendItems={[
        { label: 'Primary f(x) / r_out', style: 'sky' },
        { label: 'Secondary g(x) / r_in', style: 'emerald' },
        { label: 'Differential Slice / Chords', style: 'amber' },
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
          plotCurve(f, theme.sky)
          plotCurve(g, theme.emerald)

          // Amber differential strip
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
          drawPolarCurve(rOut, theme.sky)
          drawPolarCurve(rIn, theme.emerald)

          const rSlice = rOut(u0)
          if (Number.isFinite(rSlice)) {
            const [ox, oy] = toScreen(0, 0)
            const [rx, ry] = toScreen(rSlice * Math.cos(u0), rSlice * Math.sin(u0))
            ctx.strokeStyle = theme.amber
            ctx.lineWidth = 2.5
            ctx.beginPath()
            ctx.moveTo(ox, oy)
            ctx.lineTo(rx, ry)
            ctx.stroke()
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
      }}
    />
  )
}
