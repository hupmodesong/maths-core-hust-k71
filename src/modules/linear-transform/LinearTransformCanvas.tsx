import React, { useEffect, useMemo } from 'react'
import { Html, Line } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import {
  columnSpaceBasis,
  determinant,
  matVecMul,
  nullspaceBasis,
  rref,
} from '../../math/linearAlgebra'
import { fmtNum } from '../../math/constants'
import { InteractiveGrid2D } from '../../components/primitives/InteractiveGrid2D'
import { InteractiveSpace3D } from '../../components/primitives/InteractiveSpace3D'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { GraphFormulaCard } from '../../components/primitives/GraphFormulaCard'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import { MathText } from '../../components/common/MathText'
import { drawMathCanvasText } from '../../components/primitives/canvasMathFont'
import { useLinearTransformStore } from './store'

const CUBE_EDGES: [[number, number, number], [number, number, number]][] = [
  [[0, 0, 0], [1, 0, 0]],
  [[0, 0, 0], [0, 1, 0]],
  [[0, 0, 0], [0, 0, 1]],
  [[1, 0, 0], [1, 1, 0]],
  [[1, 0, 0], [1, 0, 1]],
  [[0, 1, 0], [1, 1, 0]],
  [[0, 1, 0], [0, 1, 1]],
  [[0, 0, 1], [1, 0, 1]],
  [[0, 0, 1], [0, 1, 1]],
  [[1, 1, 0], [1, 1, 1]],
  [[1, 0, 1], [1, 1, 1]],
  [[0, 1, 1], [1, 1, 1]],
]

const LATTICE_POINTS: [number, number, number][] = []
for (const x of [-1, 0, 1]) {
  for (const y of [-1, 0, 1]) {
    for (const z of [-1, 0, 1]) {
      LATTICE_POINTS.push([x, y, z])
    }
  }
}

const toThree = (v: number[]): [number, number, number] => [v[0], v[2], -v[1]]

const Scene3DContent: React.FC = () => {
  const { matrix3, t, probe3D } = useLinearTransformStore()
  const sky = '#58c4dd'
  const rose = '#fc6255'
  const amber = '#f4d03f'
  const emerald = '#83c167'
  const ghost = '#333333'
  const badgeBg = 'rgba(0,0,0,0.92)'

  useFrame((_, delta) => {
    const st = useLinearTransformStore.getState()
    if (st.playing) {
      const next = st.t + delta * 0.4
      st.setT(next > 1 ? 0 : next)
    }
  })

  const lerpMat = useMemo(
    () => matrix3.map((row, i) => row.map((val, j) => (1 - t) * (i === j ? 1 : 0) + t * val)),
    [matrix3, t],
  )
  const ker = useMemo(() => nullspaceBasis(matrix3), [matrix3])
  const im = useMemo(() => columnSpaceBasis(matrix3), [matrix3])

  const transformedEdges = useMemo(
    () =>
      CUBE_EDGES.map(([a, b]) => [
        toThree(matVecMul(lerpMat, a)),
        toThree(matVecMul(lerpMat, b)),
      ] as [[number, number, number], [number, number, number]]),
    [lerpMat],
  )

  const latticeGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry()
    const positions = new Float32Array(LATTICE_POINTS.length * 3)
    LATTICE_POINTS.forEach((pt, idx) => {
      const moved = toThree(matVecMul(lerpMat, pt))
      positions[idx * 3] = moved[0]
      positions[idx * 3 + 1] = moved[1]
      positions[idx * 3 + 2] = moved[2]
    })
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    return geo
  }, [lerpMat])

  // Rose sample points strictly inside ker(A) that visibly collapse straight to (0,0,0)
  const kerCollapsePoints = useMemo(() => {
    if (ker.length === 0) return []
    const pts: number[][] = []
    if (ker.length === 1) {
      for (const s of [-2, -1, 1, 2]) {
        pts.push(ker[0].map((v) => v * s))
      }
    } else {
      for (const s1 of [-1.5, 1.5]) {
        for (const s2 of [-1.5, 1.5]) {
          pts.push([
            ker[0][0] * s1 + ker[1][0] * s2,
            ker[0][1] * s1 + ker[1][1] * s2,
            ker[0][2] * s1 + ker[1][2] * s2,
          ])
        }
      }
    }
    return pts
  }, [ker])

  const makeSpanPlane = (basis: number[][]) => {
    if (basis.length !== 2) return null
    const u = new THREE.Vector3(...toThree(basis[0])).normalize()
    const v = new THREE.Vector3(...toThree(basis[1])).normalize()
    const geo = new THREE.BufferGeometry()
    const s = 3.0
    const p0 = u.clone().multiplyScalar(-s).addScaledVector(v, -s)
    const p1 = u.clone().multiplyScalar(s).addScaledVector(v, -s)
    const p2 = u.clone().multiplyScalar(s).addScaledVector(v, s)
    const p3 = u.clone().multiplyScalar(-s).addScaledVector(v, s)
    geo.setAttribute(
      'position',
      new THREE.BufferAttribute(
        new Float32Array([p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, p2.x, p2.y, p2.z, p0.x, p0.y, p0.z, p2.x, p2.y, p2.z, p3.x, p3.y, p3.z]),
        3,
      ),
    )
    return geo
  }

  const imPlaneGeo = useMemo(() => makeSpanPlane(im), [im])
  const kerPlaneGeo = useMemo(() => makeSpanPlane(ker), [ker])

  useEffect(
    () => () => {
      latticeGeo.dispose()
      imPlaneGeo?.dispose()
      kerPlaneGeo?.dispose()
    },
    [latticeGeo, imPlaneGeo, kerPlaneGeo],
  )

  const movedProbe = matVecMul(lerpMat, probe3D)
  const probeInKer = Math.hypot(...matVecMul(matrix3, probe3D)) < 1e-4

  return (
    <group>
      {/* Motion trails from original lattice points to current morphed position */}
      {t > 0.03 &&
        LATTICE_POINTS.map((pt, idx) => {
          const moved = matVecMul(lerpMat, pt)
          return (
            <Line
              key={`tr-${idx}`}
              points={[toThree(pt), toThree(moved)]}
              color={sky}
              transparent
              opacity={0.22}
              lineWidth={1}
            />
          )
        })}

      <points geometry={latticeGeo}>
        <pointsMaterial color={sky} size={0.14} sizeAttenuation />
      </points>

      {transformedEdges.map((pair, idx) => (
        <Line key={idx} points={pair} color={sky} lineWidth={2} />
      ))}

      {CUBE_EDGES.map(([a, b], idx) => (
        <Line
          key={`orig-${idx}`}
          points={[toThree(a), toThree(b)]}
          color={ghost}
          dashed
          dashSize={0.12}
          gapSize={0.08}
          lineWidth={1}
        />
      ))}

      {/* Kernel ker(A): Rose line/plane + collapsing Rose dots sliding into (0,0,0) */}
      {ker.map((k, idx) => {
        const p = toThree(k)
        return (
          <Line
            key={`ker-${idx}`}
            points={[[-p[0] * 3, -p[1] * 3, -p[2] * 3], [p[0] * 3, p[1] * 3, p[2] * 3]]}
            color={rose}
            dashed
            dashSize={0.18}
            gapSize={0.12}
            lineWidth={2.6}
          />
        )
      })}
      {kerPlaneGeo && (
        <mesh geometry={kerPlaneGeo} renderOrder={1}>
          <meshBasicMaterial color={rose} transparent opacity={0.16} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      )}
      {kerCollapsePoints.map((kp, idx) => {
        const moved = matVecMul(lerpMat, kp)
        return (
          <group key={`kpt-${idx}`}>
            <Line points={[toThree(kp), toThree(moved)]} color={rose} lineWidth={2} />
            <mesh position={toThree(moved)}>
              <sphereGeometry args={[0.085, 12, 12]} />
              <meshBasicMaterial color={rose} />
            </mesh>
          </group>
        )
      })}

      {/* 3D floating anchor label on ker(A) */}
      {ker.length > 0 && (
        <Html position={toThree(ker[0].map((v) => v * 2.2))} center>
          <div
            className="px-1.5 py-0.5 rounded border text-[10px] whitespace-nowrap pointer-events-none shadow-sm"
            style={{ backgroundColor: badgeBg, borderColor: rose, color: rose }}
          >
            <KaTeXBlock math={`\\ker(A) \\to 0 \\;(\\dim ${ker.length})`} throttleMs={0} />
          </div>
        </Html>
      )}

      {/* Image Im(A): 1D solid line or 2D shaded Sky plane + 3D label */}
      {im.length === 1 && (
        <Line
          points={[
            [-toThree(im[0])[0] * 3, -toThree(im[0])[1] * 3, -toThree(im[0])[2] * 3],
            [toThree(im[0])[0] * 3, toThree(im[0])[1] * 3, toThree(im[0])[2] * 3],
          ]}
          color={sky}
          lineWidth={3.5}
        />
      )}
      {imPlaneGeo && (
        <mesh geometry={imPlaneGeo} renderOrder={2}>
          <meshBasicMaterial color={sky} transparent opacity={0.18} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      )}
      {im.length > 0 && (
        <Html position={toThree(im[0].map((v) => v * 1.9))} center>
          <div
            className="px-1.5 py-0.5 rounded border text-[10px] whitespace-nowrap pointer-events-none shadow-sm"
            style={{ backgroundColor: badgeBg, borderColor: sky, color: sky }}
          >
            <KaTeXBlock math={`\\operatorname{Im}(A) \\;(\\dim ${im.length})`} throttleMs={0} />
          </div>
        </Html>
      )}

      {/* Custom Test Vector x -> Ax */}
      <Line points={[[0, 0, 0], toThree(probe3D)]} color={amber} dashed dashSize={0.14} gapSize={0.1} lineWidth={2.4} />
      <Line points={[toThree(probe3D), toThree(movedProbe)]} color={probeInKer ? rose : emerald} dashed dashSize={0.1} gapSize={0.08} lineWidth={1.6} />
      <Line points={[[0, 0, 0], toThree(movedProbe)]} color={probeInKer ? rose : emerald} lineWidth={3.8} />
      <mesh position={toThree(movedProbe)}>
        <sphereGeometry args={[0.09, 14, 14]} />
        <meshBasicMaterial color={probeInKer ? rose : emerald} />
      </mesh>
      <Html position={toThree(probe3D)} center>
        <div
          className="px-1 rounded text-[10px] pointer-events-none shadow-sm"
          style={{ backgroundColor: badgeBg, color: amber }}
        >
          <KaTeXBlock math={'\\mathbf{x}'} throttleMs={0} />
        </div>
      </Html>
      <Html position={toThree(movedProbe)} center>
        <div
          className="px-1 rounded text-[10px] pointer-events-none shadow-sm"
          style={{ backgroundColor: badgeBg, color: probeInKer ? rose : emerald }}
        >
          <KaTeXBlock math={probeInKer ? 'A\\mathbf{x}=0' : 'A\\mathbf{x}'} throttleMs={0} />
        </div>
      </Html>
    </group>
  )
}

export const LinearTransformCanvas: React.FC = () => {
  const { dim, matrix2, matrix3, t, playing, pictureMode, probe2D, probe3D, setMatrix2, setT, setPlaying } =
    useLinearTransformStore()

  useEffect(() => {
    if (dim !== 2 || !playing) return
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      const cur = useLinearTransformStore.getState().t
      const next = cur + dt * 0.45
      useLinearTransformStore.getState().setT(next > 1 ? 0 : next)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [dim, playing])

  const activeMat = dim === 2 ? matrix2 : matrix3
  const rrefRes = useMemo(() => rref(activeMat), [activeMat])
  const det = useMemo(() => determinant(activeMat), [activeMat])
  const ker = useMemo(() => nullspaceBasis(activeMat), [activeMat])
  const im = useMemo(() => columnSpaceBasis(activeMat), [activeMat])

  const ax3 = useMemo(() => matVecMul(matrix3, probe3D), [matrix3, probe3D])
  const ax3Norm = Math.hypot(...ax3)

  const hudItems = [
    { label: 'RANK Im(A)', value: `${rrefRes.rank} / ${dim}`, accent: 'sky' as const },
    { label: 'DIM ker(A)', value: `${rrefRes.nullity}`, accent: rrefRes.nullity > 0 ? ('rose' as const) : ('emerald' as const) },
    { label: 'DET(A)', value: fmtNum(det, 3), accent: Math.abs(det) < 1e-6 ? ('rose' as const) : ('sky' as const) },
    ...(dim === 3
      ? [{ label: '||Ax||', value: fmtNum(ax3Norm, 3), accent: ax3Norm < 1e-4 ? ('rose' as const) : ('emerald' as const) }]
      : []),
  ]

  if (dim === 3) {
    return (
      <InteractiveSpace3D
        topLeftBanner={
          <GraphFormulaCard
            latex={`\\dim\\ker(A) + \\dim\\text{Im}(A) = 3 \\quad (${rrefRes.nullity} + ${rrefRes.rank} = 3)`}
            explanation="Rose points in ker(A) collapse straight to 0; all other points flatten onto the surviving Sky space Im(A)."
          />
        }
        hudItems={hudItems}
        bottomBar={
          <div
            className="flex flex-wrap items-center gap-2 rounded border px-2.5 py-1"
            style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-grid)' }}
          >
            <button
              onClick={() => {
                if (t >= 0.99) setT(0)
                setPlaying(!playing)
              }}
              className="font-mono-num text-[10px] px-2 py-0.5 rounded font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--hl-sky)', color: 'var(--hl-on-accent)' }}
            >
              {playing ? 'Pause' : 'Animate I → A'}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={t}
              onChange={(e) => {
                setPlaying(false)
                setT(Number(e.target.value))
              }}
              className="w-24"
            />
            <span className="text-[10.5px]" style={{ color: 'var(--fg-secondary)' }}>
              <MathText text="Trails:" />{' '}
              <span style={{ color: 'var(--hl-rose)' }}><KaTeXBlock math={'\\ker(A) \\to 0'} throttleMs={0} /></span> ·{' '}
              <span style={{ color: 'var(--hl-sky)' }}><KaTeXBlock math={'\\operatorname{Im}(A)'} throttleMs={0} /></span>
            </span>
          </div>
        }
      >
        <Scene3DContent />
      </InteractiveSpace3D>
    )
  }

  if (pictureMode === 'row') {
    const [a11, a12] = matrix2[0]
    const [a21, a22] = matrix2[1]
    const [b1, b2] = probe2D
    return (
      <PlotCanvas2D
        topLeftBanner={
          <GraphFormulaCard
            latex={`\\begin{cases}${fmtNum(a11, 1)}x ${a12 >= 0 ? '+' : '-'} ${fmtNum(Math.abs(a12), 1)}y = ${fmtNum(b1, 1)} \\\\ ${fmtNum(a21, 1)}x ${a22 >= 0 ? '+' : '-'} ${fmtNum(Math.abs(a22), 1)}y = ${fmtNum(b2, 1)}\\end{cases}`}
            explanation="Row picture: each row of Ax = b is a line; their intersection is the unique solution when det(A) ≠ 0."
          />
        }
        hudItems={[...hudItems, { label: 'Mode', value: 'Row (Ax = b)', accent: 'amber' }]}
        legendItems={[
          { label: 'Row 1: a₁₁x + a₁₂y = b₁', style: 'sky' },
          { label: 'Row 2: a₂₁x + a₂₂y = b₂', style: 'amber' },
          { label: 'Intersection Solution', style: 'emerald' },
        ]}
        draw={({ ctx, theme, toScreen }) => {
          const drawLine = (c1: number, c2: number, rhs: number, color: string) => {
            ctx.strokeStyle = color
            ctx.lineWidth = 2.5
            ctx.beginPath()
            if (Math.abs(c2) > 1e-6) {
              const [sx1, sy1] = toScreen(-10, (rhs - c1 * -10) / c2)
              const [sx2, sy2] = toScreen(10, (rhs - c1 * 10) / c2)
              ctx.moveTo(sx1, sy1)
              ctx.lineTo(sx2, sy2)
            } else if (Math.abs(c1) > 1e-6) {
              const x0 = rhs / c1
              const [sx1, sy1] = toScreen(x0, -10)
              const [sx2, sy2] = toScreen(x0, 10)
              ctx.moveTo(sx1, sy1)
              ctx.lineTo(sx2, sy2)
            }
            ctx.stroke()
          }
          drawLine(a11, a12, b1, theme.sky)
          drawLine(a21, a22, b2, theme.amber)

          if (Math.abs(det) > 1e-6) {
            const xSol = (b1 * a22 - a12 * b2) / det
            const ySol = (a11 * b2 - b1 * a21) / det
            const [sx, sy] = toScreen(xSol, ySol)
            ctx.fillStyle = theme.emerald
            ctx.beginPath()
            ctx.arc(sx, sy, 5.5, 0, Math.PI * 2)
            ctx.fill()
            drawMathCanvasText(
              ctx,
              `(${fmtNum(xSol, 2)}, ${fmtNum(ySol, 2)})`,
              sx + 8,
              sy - 10,
              theme.emerald,
              { fontSize: 11.5 },
            )
          }
        }}
      />
    )
  }

  const e1: [number, number] = [(1 - t) * 1 + t * matrix2[0][0], (1 - t) * 0 + t * matrix2[1][0]]
  const e2: [number, number] = [(1 - t) * 0 + t * matrix2[0][1], (1 - t) * 1 + t * matrix2[1][1]]
  const sampleTransformed: [number, number] = [
    e1[0] * probe2D[0] + e2[0] * probe2D[1],
    e1[1] * probe2D[0] + e2[1] * probe2D[1],
  ]

  return (
    <div className="relative flex-1 flex flex-col h-full">
      <InteractiveGrid2D
        e1={e1}
        e2={e2}
        onChangeE1={(next) => {
          setPlaying(false)
          setT(1)
          setMatrix2([
            [Number(next[0].toFixed(2)), matrix2[0][1]],
            [Number(next[1].toFixed(2)), matrix2[1][1]],
          ])
        }}
        onChangeE2={(next) => {
          setPlaying(false)
          setT(1)
          setMatrix2([
            [matrix2[0][0], Number(next[0].toFixed(2))],
            [matrix2[1][0], Number(next[1].toFixed(2))],
          ])
        }}
        kernelVectors={ker}
        imageVectors={im}
        extraVectors={[
          { tail: [0, 0], tip: probe2D, dashed: true },
          { tail: [0, 0], tip: sampleTransformed, dashed: false },
          { tail: probe2D, tip: sampleTransformed, dashed: true, color: '#94a3b8' },
        ]}
        topLeftBanner={
          <GraphFormulaCard
            latex={`T(\\mathbf{x}) = x_1\\mathbf{a}_1 + x_2\\mathbf{a}_2,\\quad \\det(A) = ${fmtNum(det, 2)}`}
            explanation="Column vectors T(e₁), T(e₂) warp the grid; when det(A)=0, Rose ker(A) crushes to 0 while Sky Im(A) survives."
          />
        }
        hudItems={hudItems}
      />
      <div
        className="px-3 py-1.5 border-t flex flex-wrap items-center justify-between gap-2"
        style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-grid)' }}
      >
        <button
          onClick={() => {
            if (t >= 0.99) setT(0)
            setPlaying(!playing)
          }}
          className="font-mono-num text-[10px] px-2 py-0.5 rounded font-semibold cursor-pointer"
          style={{ backgroundColor: 'var(--hl-sky)', color: 'var(--hl-on-accent)' }}
        >
          {playing ? 'Pause' : 'Animate I → A'}
        </button>
        <span className="text-[10.5px]" style={{ color: 'var(--fg-secondary)' }}>
          <span style={{ color: 'var(--hl-sky)' }}><MathText text="T(e₁) / Im(A)" /></span> ·{' '}
          <span style={{ color: 'var(--hl-amber)' }}><MathText text="T(e₂) / x" /></span> ·{' '}
          <span style={{ color: 'var(--hl-rose)' }}><MathText text="ker(A) → 0" /></span> ·{' '}
          <span style={{ color: 'var(--hl-emerald)' }}><KaTeXBlock math={'A\\mathbf{x}'} throttleMs={0} /></span>
        </span>
      </div>
    </div>
  )
}
