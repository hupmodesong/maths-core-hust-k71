import React, { useCallback, useMemo } from 'react'
import { Html, Line } from '@react-three/drei'
import { eigen2x2, matVecMul, quadraticFormClassify } from '../../math/linearAlgebra'
import { fmtNum } from '../../math/constants'
import {
  InteractiveSpace3D,
  MonochromeSurfaceMesh,
} from '../../components/primitives/InteractiveSpace3D'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { GraphFormulaCard } from '../../components/primitives/GraphFormulaCard'
import { drawArrow2D } from '../../components/primitives/canvasAnnotations'
import { drawMathCanvasText } from '../../components/primitives/canvasMathFont'
import { useEigenQuadStore } from './store'
import { useAppStore } from '../../store/useAppStore'

export const EigenQuadraticCanvas: React.FC = () => {
  const { matrix, viewMode, thetaU, thetaV, setViewMode } = useEigenQuadStore()
  const hoveredTermId = useAppStore((s) => s.hoveredTermId)
  const amber = '#f4d03f'
  const emerald = '#83c167'

  const qf = useMemo(() => quadraticFormClassify(matrix), [matrix])
  const eigA = useMemo(() => eigen2x2(matrix), [matrix])

  const a = qf.symmetricMatrix[0][0]
  const b = qf.symmetricMatrix[0][1]
  const c = qf.symmetricMatrix[1][1]
  // Compute B(u, v) on unit vectors (matching EigenQuadraticControls), draw arrows scaled to 1.6
  const uUnit: [number, number] = [Math.cos(thetaU), Math.sin(thetaU)]
  const vUnit: [number, number] = [Math.cos(thetaV), Math.sin(thetaV)]
  const uVec: [number, number] = [1.6 * uUnit[0], 1.6 * uUnit[1]]
  const vVec: [number, number] = [1.6 * vUnit[0], 1.6 * vUnit[1]]
  const bilVal =
    uUnit[0] * (matrix[0][0] * vUnit[0] + matrix[0][1] * vUnit[1]) +
    uUnit[1] * (matrix[1][0] * vUnit[0] + matrix[1][1] * vUnit[1])

  const evalHeight = useCallback(
    (x: number, y: number) => 0.35 * (a * x * x + 2 * b * x * y + c * y * y),
    [a, b, c],
  )

  const hudItems = [
    { label: 'λ₁', value: fmtNum(qf.lambda1, 2), accent: qf.lambda1 >= 0 ? ('sky' as const) : ('rose' as const) },
    { label: 'λ₂', value: fmtNum(qf.lambda2, 2), accent: qf.lambda2 >= 0 ? ('sky' as const) : ('rose' as const) },
    {
      label: 'Eigenvalues',
      value: eigA.kind === 'complex-conjugate' ? 'Complex' : eigA.kind === 'defective-shear' ? 'Defective' : 'Real',
      accent: eigA.kind === 'distinct-real' ? ('emerald' as const) : ('amber' as const),
    },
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

    // Show A acting on a sample vector in non-bilinear modes
    if (viewMode !== 'bilinear') {
      const [ox0, oy0] = toScreen(0, 0)
      const testProbe: [number, number] = [1.2, 0.35]
      const testOut = matVecMul(matrix, testProbe)
      const [px, py] = toScreen(testProbe[0], testProbe[1])
      const [ax, ay] = toScreen(testOut[0], testOut[1])
      drawArrow2D(ctx, ox0, oy0, px, py, theme.muted, 1.6, true)
      drawArrow2D(ctx, px, py, ax, ay, theme.rose, 1.8, true)
      drawArrow2D(ctx, ox0, oy0, ax, ay, theme.fg, 2)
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
                  ? { backgroundColor: 'var(--hl-sky)', color: 'var(--hl-on-accent)', fontWeight: 600 }
                  : { color: 'var(--fg-secondary)' }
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
              topLeftBanner={
                viewMode === 'bilinear'
                  ? <GraphFormulaCard latex={`B(\\mathbf{u},\\mathbf{v}) = \\mathbf{u}^T A\\mathbf{v} = ${fmtNum(bilVal, 2)}`} explanation="Bilinear form measures weighted inner product between u and v under matrix metric A." />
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
                  ctx.strokeStyle = theme.amber
                  ctx.lineWidth = 3
                  ctx.beginPath()
                  ctx.moveTo(ox, oy)
                  ctx.lineTo(ux, uy)
                  ctx.stroke()
                  ctx.strokeStyle = theme.emerald
                  ctx.beginPath()
                  ctx.moveTo(ox, oy)
                  ctx.lineTo(vx, vy)
                  ctx.stroke()
                  drawMathCanvasText(ctx, 'u', ux + 6, uy - 6, theme.amber, { fontSize: 12.5 })
                  drawMathCanvasText(ctx, 'v', vx + 6, vy - 6, theme.emerald, { fontSize: 12.5 })
                }
              }}
              initialScale={52}
              hudItems={
                viewMode === 'bilinear'
                  ? [...hudItems, { label: 'B(u,v)=uᵀAv', value: fmtNum(bilVal, 3), accent: Math.abs(bilVal) < 0.1 ? 'emerald' : 'amber' }]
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
