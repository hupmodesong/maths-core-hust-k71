import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Html, Line } from '@react-three/drei'
import { eigen2x2, matVecMul, quadraticFormClassify, type Matrix } from '../../math/linearAlgebra'
import { fmtNum } from '../../math/constants'
import { easeInOutCubic, prefersReducedMotion } from '../../utils/tween'
import {
  InteractiveSpace3D,
  MonochromeSurfaceMesh,
} from '../../components/primitives/InteractiveSpace3D'
import { PlotCanvas2D, type PlotDragHandle } from '../../components/primitives/PlotCanvas2D'
import { GraphFormulaCard } from '../../components/primitives/GraphFormulaCard'
import { drawArrow2D } from '../../components/primitives/canvasAnnotations'
import { drawMathCanvasText } from '../../components/primitives/canvasMathFont'
import { bilinearUnitForm, collinearityResidual, useEigenQuadStore } from './store'
import { useAppStore } from '../../store/useAppStore'

export const EigenQuadraticCanvas: React.FC = () => {
  const {
    matrix,
    viewMode,
    thetaU,
    thetaV,
    probeTheta,
    playing,
    speed,
    setViewMode,
    setAngles,
    setPlaying,
    cycleSpeed,
    togglePlaying,
  } = useEigenQuadStore()
  const hoveredTermId = useAppStore((s) => s.hoveredTermId)
  const amber = '#f4d03f'
  const emerald = '#83c167'

  // Smooth matrix preset morphing (Cup -> Trough -> Saddle)
  const [morphT, setMorphT] = useState(1)
  const fromMatRef = useRef<Matrix>(matrix)
  const dispMatRef = useRef<Matrix>(matrix)
  const matKey = `${matrix[0][0]},${matrix[0][1]},${matrix[1][0]},${matrix[1][1]}`
  const prevKeyRef = useRef(matKey)

  useEffect(() => {
    if (matKey === prevKeyRef.current) return
    prevKeyRef.current = matKey
    if (prefersReducedMotion()) {
      fromMatRef.current = matrix
      dispMatRef.current = matrix
      setMorphT(1)
      return
    }
    fromMatRef.current = dispMatRef.current.map((r) => [...r])
    setMorphT(0)
    let rafId = 0
    let elapsed = 0
    let last = performance.now()
    const duration = 0.45
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      elapsed += dt
      const u = Math.min(1, elapsed / duration)
      setMorphT(u)
      if (u < 1) rafId = window.requestAnimationFrame(tick)
    }
    rafId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(rafId)
  }, [matKey, matrix])

  const displayMatrix = useMemo<Matrix>(() => {
    const t = easeInOutCubic(morphT)
    const f = fromMatRef.current
    const m: Matrix = [
      [f[0][0] + (matrix[0][0] - f[0][0]) * t, f[0][1] + (matrix[0][1] - f[0][1]) * t],
      [f[1][0] + (matrix[1][0] - f[1][0]) * t, f[1][1] + (matrix[1][1] - f[1][1]) * t],
    ]
    dispMatRef.current = m
    return m
  }, [matrix, morphT])

  // Continuous sweep animation for x(theta) on S^1 or v(theta) in bilinear mode
  useEffect(() => {
    if (!playing || prefersReducedMotion()) return
    let rafId = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const st = useEigenQuadStore.getState()
      if (st.viewMode === 'bilinear') {
        st.setAngles(st.thetaU, (st.thetaV + dt * 1.15 * st.speed) % (Math.PI * 2))
      } else {
        st.setProbeTheta((st.probeTheta + dt * 1.05 * st.speed) % (Math.PI * 2))
      }
      rafId = window.requestAnimationFrame(tick)
    }
    rafId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(rafId)
  }, [playing])

  const qf = useMemo(() => quadraticFormClassify(displayMatrix), [displayMatrix])
  const eigA = useMemo(() => eigen2x2(displayMatrix), [displayMatrix])

  const a = qf.symmetricMatrix[0][0]
  const b = qf.symmetricMatrix[0][1]
  const c = qf.symmetricMatrix[1][1]
  // Compute B(u, v) on unit vectors (matching EigenQuadraticControls), draw arrows scaled to 1.6
  const uVec: [number, number] = [1.6 * Math.cos(thetaU), 1.6 * Math.sin(thetaU)]
  const vVec: [number, number] = [1.6 * Math.cos(thetaV), 1.6 * Math.sin(thetaV)]
  const bilVal = bilinearUnitForm(displayMatrix, thetaU, thetaV)
  const isAOrth = Math.abs(bilVal) < 0.05
  const colRes = collinearityResidual(displayMatrix, probeTheta)
  const isEigenHit = eigA.kind !== 'complex-conjugate' && colRes < 0.06

  const bilinearHandles = useMemo<PlotDragHandle[]>(
    () =>
      viewMode === 'bilinear'
        ? [
            {
              id: 'bil-u',
              x: uVec[0],
              y: uVec[1],
              color: 'amber',
              label: 'u',
              onDrag: (wx, wy) => {
                setPlaying(false)
                setAngles(((Math.atan2(wy, wx) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2), thetaV)
              },
            },
            {
              id: 'bil-v',
              x: vVec[0],
              y: vVec[1],
              color: isAOrth ? 'emerald' : 'emerald',
              label: 'v',
              onDrag: (wx, wy) => {
                setPlaying(false)
                setAngles(thetaU, ((Math.atan2(wy, wx) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2))
              },
            },
          ]
        : [],
    [viewMode, uVec[0], uVec[1], vVec[0], vVec[1], thetaU, thetaV, isAOrth, setAngles, setPlaying],
  )

  const evalHeight = useCallback(
    (x: number, y: number) => 0.35 * (a * x * x + 2 * b * x * y + c * y * y),
    [a, b, c],
  )

  const hudItems = [
    { label: 'λ₁', value: fmtNum(qf.lambda1, 2), accent: qf.lambda1 >= 0 ? ('sky' as const) : ('rose' as const) },
    { label: 'λ₂', value: fmtNum(qf.lambda2, 2), accent: qf.lambda2 >= 0 ? ('sky' as const) : ('rose' as const) },
    ...(isEigenHit && viewMode !== 'bilinear'
      ? [{ label: 'Ax ∥ x', value: 'Eigenvector!', accent: 'emerald' as const }]
      : [
          {
            label: 'Eigenvalues',
            value: eigA.kind === 'complex-conjugate' ? 'Complex' : eigA.kind === 'defective-shear' ? 'Defective' : 'Real',
            accent: eigA.kind === 'distinct-real' ? ('emerald' as const) : ('amber' as const),
          },
        ]),
    ...(hoveredTermId === 'eq-v'
      ? [{ label: 'Highlight', value: 'Eigenvectors vᵢ', accent: 'sky' as const }]
      : hoveredTermId === 'eq-lam'
        ? [{ label: 'Highlight', value: 'Eigenvalues λᵢ', accent: 'amber' as const }]
        : []),
  ]

  const drawContours = ({
    ctx,
    width,
    height,
    theme,
    toScreen,
    toWorld,
  }: Parameters<React.ComponentProps<typeof PlotCanvas2D>['draw']>[0]) => {
    const [wxMin, wyMax] = toWorld(0, 0)
    const [wxMax, wyMin] = toWorld(width, height)
    const levels = [-3, -2, -1, -0.4, 0.4, 1, 2, 3]
    const cols = 64
    const rows = 64
    const dx = (wxMax - wxMin) / cols
    const dy = (wyMax - wyMin) / rows
    const val = (x: number, y: number) => a * x * x + 2 * b * x * y + c * y * y

    for (const lvl of levels) {
      ctx.save()
      ctx.strokeStyle = lvl < 0 ? theme.rose : theme.sky
      ctx.lineWidth = Math.abs(lvl) === 1 ? 1.8 : 1.1
      if (lvl < 0) ctx.setLineDash([4, 3])
      ctx.beginPath()

      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          const x0 = wxMin + i * dx
          const x1 = x0 + dx
          const y0 = wyMin + j * dy
          const y1 = y0 + dy
          const f00 = val(x0, y0) - lvl
          const f10 = val(x1, y0) - lvl
          const f11 = val(x1, y1) - lvl
          const f01 = val(x0, y1) - lvl
          const pts: [number, number][] = []
          const interp = (xa: number, ya: number, fa: number, xb: number, yb: number, fb: number) => {
            if ((fa <= 0 && fb > 0) || (fa > 0 && fb <= 0)) {
              const t = fa / (fa - fb)
              pts.push([xa + t * (xb - xa), ya + t * (yb - ya)])
            }
          }
          interp(x0, y0, f00, x1, y0, f10)
          interp(x1, y0, f10, x1, y1, f11)
          interp(x1, y1, f11, x0, y1, f01)
          interp(x0, y1, f01, x0, y0, f00)
          if (pts.length >= 2) {
            const [sx0, sy0] = toScreen(pts[0][0], pts[0][1])
            const [sx1, sy1] = toScreen(pts[1][0], pts[1][1])
            ctx.moveTo(sx0, sy0)
            ctx.lineTo(sx1, sy1)
          }
        }
      }
      ctx.stroke()
      ctx.restore()
    }

    const drawAxis = (v: [number, number], label: string, color: string) => {
      const [sx1, sy1] = toScreen(-v[0] * 3.5, -v[1] * 3.5)
      const [sx2, sy2] = toScreen(v[0] * 3.5, v[1] * 3.5)
      ctx.strokeStyle = color
      ctx.lineWidth = 2.2
      ctx.beginPath()
      ctx.moveTo(sx1, sy1)
      ctx.lineTo(sx2, sy2)
      ctx.stroke()
      const [lx, ly] = toScreen(v[0] * 2.0, v[1] * 2.0)
      drawMathCanvasText(ctx, label, lx + 4, ly - 6, color, { fontSize: 12 })
    }

    drawAxis(qf.v1, `v₁ (${fmtNum(qf.lambda1, 2)})`, theme.amber)
    drawAxis(qf.v2, `v₂ (${fmtNum(qf.lambda2, 2)})`, theme.emerald)

    // Show rotating unit circle S^1, image ellipse A(S^1), and x(θ) -> Ax(θ) alignment halo
    if (viewMode !== 'bilinear') {
      const [ox0, oy0] = toScreen(0, 0)
      // Unit circle S^1
      ctx.save()
      ctx.setLineDash([4, 4])
      ctx.strokeStyle = '#404040'
      ctx.lineWidth = 1.2
      ctx.beginPath()
      for (let i = 0; i <= 72; i++) {
        const th = (i / 72) * Math.PI * 2
        const [sx, sy] = toScreen(Math.cos(th), Math.sin(th))
        if (i === 0) ctx.moveTo(sx, sy)
        else ctx.lineTo(sx, sy)
      }
      ctx.stroke()
      ctx.setLineDash([])

      // Image ellipse A(S^1)
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)'
      ctx.lineWidth = 1.4
      ctx.beginPath()
      for (let i = 0; i <= 72; i++) {
        const th = (i / 72) * Math.PI * 2
        const img = matVecMul(displayMatrix, [Math.cos(th), Math.sin(th)])
        const [sx, sy] = toScreen(img[0], img[1])
        if (i === 0) ctx.moveTo(sx, sy)
        else ctx.lineTo(sx, sy)
      }
      ctx.stroke()

      const testProbe: [number, number] = [Math.cos(probeTheta), Math.sin(probeTheta)]
      const testOut = matVecMul(displayMatrix, testProbe)
      const [px, py] = toScreen(testProbe[0], testProbe[1])
      const [ax, ay] = toScreen(testOut[0], testOut[1])

      if (isEigenHit) {
        ctx.strokeStyle = 'rgba(131, 193, 103, 0.38)'
        ctx.lineWidth = 10
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(ox0, oy0)
        ctx.lineTo(ax, ay)
        ctx.stroke()
      }

      drawArrow2D(ctx, ox0, oy0, px, py, isEigenHit ? theme.emerald : '#d4d4d4', 2.0)
      drawArrow2D(ctx, ox0, oy0, ax, ay, isEigenHit ? theme.emerald : theme.sky, 2.4)
      drawMathCanvasText(ctx, 'x', px + 5, py - 5, isEigenHit ? theme.emerald : '#d4d4d4', { fontSize: 11.5 })
      drawMathCanvasText(ctx, 'Ax', ax + 6, ay - 6, isEigenHit ? theme.emerald : theme.sky, { fontSize: 11.5 })
      ctx.restore()
    }
  }

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden">
      <div
        className="px-3 py-1.5 border-b flex items-center justify-between gap-2 shrink-0"
        style={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-grid)' }}
      >
        <span className="font-mono-num text-[11px]" style={{ color: 'var(--hl-sky)' }}>
          {qf.geometryLabel}
        </span>
        <div className="flex rounded border p-0.5 font-mono-num text-[10px]" style={{ borderColor: 'var(--border-grid)' }}>
          {(['split', '3d', '2d', 'bilinear'] as const).map((m) => (
            <button
              key={m}
              onClick={() => setViewMode(m)}
              className="px-2 py-0.5 rounded cursor-pointer"
              style={
                viewMode === m
                  ? { backgroundColor: '#ffffff', color: '#000000', fontWeight: 600 }
                  : { color: '#a3a3a3' }
              }
            >
              {m === 'split' ? '3D + 2D' : m === 'bilinear' ? 'Bilinear' : m === '3d' ? '3D' : '2D'}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
        {(viewMode === 'split' || viewMode === '3d') && (
          <div
            className={`flex-1 min-h-[240px] flex flex-col ${viewMode === 'split' ? 'border-b md:border-b-0 md:border-r' : ''}`}
            style={{ borderColor: 'var(--border-grid)' }}
          >
            <InteractiveSpace3D
              animation={
                viewMode === '3d'
                  ? { playing, onToggle: togglePlaying, speed, onCycleSpeed: cycleSpeed, label: 'Orbit x(θ)' }
                  : undefined
              }
              topLeftBanner={
                <GraphFormulaCard
                  latex={`q(x,y) = \\mathbf{x}^T A_{\\text{sym}}\\mathbf{x} = \\lambda_1 u_1^2 + \\lambda_2 u_2^2`}
                  explanation="Eigenvectors v₁, v₂ align with principal curvature axes; eigenvalue signs set cup, trough, or saddle shape."
                />
              }
              hudItems={viewMode === '3d' ? hudItems : undefined}
            >
              <MonochromeSurfaceMesh evalHeight={evalHeight} range={2.8} segments={42} showGroundProjection={false} />
              <Line
                points={[[-qf.v1[0] * 3, 0.03, qf.v1[1] * 3], [qf.v1[0] * 3, 0.03, -qf.v1[1] * 3]]}
                color={amber}
                lineWidth={2.5}
              />
              <Line
                points={[[-qf.v2[0] * 3, 0.03, qf.v2[1] * 3], [qf.v2[0] * 3, 0.03, -qf.v2[1] * 3]]}
                color={emerald}
                lineWidth={2.5}
              />
              <Html position={[qf.v1[0] * 2.2, 0.25, -qf.v1[1] * 2.2]} center zIndexRange={[10, 0]}>
                <div
                  className="px-1.5 py-0.5 rounded border font-mono-num text-[9px] pointer-events-none shadow-sm"
                  style={{
                    backgroundColor: 'rgba(0,0,0,0.92)',
                    borderColor: amber,
                    color: amber,
                  }}
                >
                  v₁ (λ={fmtNum(qf.lambda1, 2)})
                </div>
              </Html>
              <Html position={[qf.v2[0] * 2.2, 0.25, -qf.v2[1] * 2.2]} center zIndexRange={[10, 0]}>
                <div
                  className="px-1.5 py-0.5 rounded border font-mono-num text-[9px] pointer-events-none shadow-sm"
                  style={{
                    backgroundColor: 'rgba(0,0,0,0.92)',
                    borderColor: emerald,
                    color: emerald,
                  }}
                >
                  v₂ (λ={fmtNum(qf.lambda2, 2)})
                </div>
              </Html>
            </InteractiveSpace3D>
          </div>
        )}

        {(viewMode === 'split' || viewMode === '2d' || viewMode === 'bilinear') && (
          <div className="flex-1 min-h-[240px] flex flex-col">
            <PlotCanvas2D
              dragHandles={bilinearHandles}
              animation={{
                playing,
                onToggle: togglePlaying,
                speed,
                onCycleSpeed: cycleSpeed,
                label: viewMode === 'bilinear' ? 'Sweep v(θ)' : 'Sweep x(θ)',
              }}
              topLeftBanner={
                viewMode === 'bilinear'
                  ? <GraphFormulaCard latex={`B(\\mathbf{u},\\mathbf{v}) = \\mathbf{u}^T A\\mathbf{v} = ${fmtNum(bilVal, 2)}`} explanation="Bilinear form measures weighted inner product between unit vectors u and v under metric A." />
                  : viewMode === '2d'
                    ? <GraphFormulaCard latex={`\\lambda_1=${fmtNum(qf.lambda1, 2)},\\; \\lambda_2=${fmtNum(qf.lambda2, 2)}`} explanation="Level curves slice the 3D surface along principal eigenvector axes v₁, v₂." />
                    : undefined
              }
              draw={(rc) => {
                drawContours(rc)
                if (viewMode === 'bilinear') {
                  const { ctx, theme, toScreen } = rc
                  const [ox, oy] = toScreen(0, 0)
                  const [ux, uy] = toScreen(uVec[0], uVec[1])
                  const [vx, vy] = toScreen(vVec[0], vVec[1])

                  // Reference circle for unit-norm drag handles
                  ctx.save()
                  ctx.setLineDash([4, 4])
                  ctx.strokeStyle = '#333333'
                  ctx.lineWidth = 1.2
                  ctx.beginPath()
                  for (let i = 0; i <= 72; i++) {
                    const th = (i / 72) * Math.PI * 2
                    const [sx, sy] = toScreen(1.6 * Math.cos(th), 1.6 * Math.sin(th))
                    if (i === 0) ctx.moveTo(sx, sy)
                    else ctx.lineTo(sx, sy)
                  }
                  ctx.stroke()
                  ctx.setLineDash([])

                  // A-orthogonal line { w : u^T A w = 0 }
                  const n0 = Math.cos(thetaU) * displayMatrix[0][0] + Math.sin(thetaU) * displayMatrix[1][0]
                  const n1 = Math.cos(thetaU) * displayMatrix[0][1] + Math.sin(thetaU) * displayMatrix[1][1]
                  const nLen = Math.hypot(n0, n1)
                  if (nLen > 1e-4) {
                    const tx = -n1 / nLen
                    const ty = n0 / nLen
                    const [l1x, l1y] = toScreen(-tx * 4.5, -ty * 4.5)
                    const [l2x, l2y] = toScreen(tx * 4.5, ty * 4.5)
                    ctx.strokeStyle = isAOrth ? '#83c167' : 'rgba(131, 193, 103, 0.35)'
                    ctx.lineWidth = isAOrth ? 2.8 : 1.3
                    ctx.setLineDash(isAOrth ? [] : [5, 4])
                    ctx.beginPath()
                    ctx.moveTo(l1x, l1y)
                    ctx.lineTo(l2x, l2y)
                    ctx.stroke()
                    ctx.setLineDash([])
                  }

                  ctx.strokeStyle = theme.amber
                  ctx.lineWidth = 3
                  ctx.beginPath()
                  ctx.moveTo(ox, oy)
                  ctx.lineTo(ux, uy)
                  ctx.stroke()

                  if (isAOrth) {
                    ctx.fillStyle = 'rgba(131, 193, 103, 0.32)'
                    ctx.beginPath()
                    ctx.arc(vx, vy, 16, 0, Math.PI * 2)
                    ctx.fill()
                  }
                  ctx.strokeStyle = theme.emerald
                  ctx.lineWidth = 3
                  ctx.beginPath()
                  ctx.moveTo(ox, oy)
                  ctx.lineTo(vx, vy)
                  ctx.stroke()
                  drawMathCanvasText(ctx, 'u', ux + 8, uy - 8, theme.amber, { fontSize: 12.5 })
                  drawMathCanvasText(ctx, 'v', vx + 8, vy - 8, theme.emerald, { fontSize: 12.5 })
                  ctx.restore()
                }
              }}
              initialScale={52}
              hudItems={
                viewMode === 'bilinear'
                  ? [...hudItems, { label: isAOrth ? 'A-orthogonal!' : 'B(u,v)=uᵀAv', value: fmtNum(bilVal, 3), accent: isAOrth ? 'emerald' : 'amber' }]
                  : hudItems
              }
              legendItems={[
                { label: 'q(x) > 0', style: 'sky' },
                { label: 'q(x) < 0', style: 'rose' },
                { label: viewMode === 'bilinear' ? 'Vector u' : 'Eigenvector v₁', style: 'amber' },
                { label: viewMode === 'bilinear' ? 'Vector v' : 'Eigenvector v₂', style: 'emerald' },
              ]}
            />
          </div>
        )}
      </div>
    </div>
  )
}
