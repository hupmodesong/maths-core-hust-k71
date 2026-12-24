import React, { useMemo } from 'react'
import { create } from 'zustand'
import type { MathModuleContract, MathPreset } from '../../types/curriculum'
import { lpUnitBallPoints } from '../../math/pdeComplex'
import { fmtNum } from '../../math/constants'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ParameterPanel } from '../../components/primitives/ParameterPanel'
import { GraphFormulaCard } from '../../components/primitives/GraphFormulaCard'
import { drawCanvasTag, drawRightAngleMarker } from '../../components/primitives/canvasAnnotations'

interface FaState {
  p: number
  projAngleDeg: number
  targetX: number
  targetY: number
}

const PRESETS: MathPreset<FaState>[] = [
  {
    id: 'fa-l2',
    label: 'Hilbert L² Euclidean Ball (p = 2, Inner Product)',
    tier: 'starter',
    description: 'Smooth circle with orthogonal projection minimizing distance to subspace.',
    state: { p: 2, projAngleDeg: 32, targetX: 1.3, targetY: 1.9 },
  },
  {
    id: 'fa-l1',
    label: 'L¹ Manhattan Diamond (p = 1, Sparse Corners)',
    tier: 'standard',
    description: 'Sharp corners on axes explain why L¹ regularization produces sparse solutions!',
    state: { p: 1, projAngleDeg: 32, targetX: 1.3, targetY: 1.9 },
  },
  {
    id: 'fa-linf',
    label: 'L∞ Chebyshev Square (p = 50)',
    tier: 'standard',
    description: 'Unit ball max(|x|, |y|) <= 1 expands into an axis-aligned square.',
    state: { p: 50, projAngleDeg: 32, targetX: 1.3, targetY: 1.9 },
  },
  {
    id: 'fa-nonconvex',
    label: 'Quasi-Norm p = 0.45 (Non-Convex Triangle Failure!)',
    tier: 'edge',
    description: 'For p < 1, the unit ball caves inward and violates the triangle inequality ||x+y|| <= ||x|| + ||y||.',
    state: { p: 0.45, projAngleDeg: 32, targetX: 1.3, targetY: 1.9 },
  },
]

const useFaStore = create<
  FaState & {
    activePresetId: string
    setP: (p: number) => void
    setProjAngleDeg: (a: number) => void
    setTarget: (x: number, y: number) => void
    applyPreset: (p: MathPreset<FaState>) => void
  }
>((set) => ({
  ...PRESETS[0].state,
  activePresetId: PRESETS[0].id,
  setP: (p) => set({ p, activePresetId: '' }),
  setProjAngleDeg: (projAngleDeg) => set({ projAngleDeg }),
  setTarget: (targetX, targetY) => set({ targetX, targetY }),
  applyPreset: (p) => set({ ...p.state, activePresetId: p.id }),
}))

const FaCanvas: React.FC = () => {
  const st = useFaStore()
  const ballPts = useMemo(() => lpUnitBallPoints(st.p, 240), [st.p])
  const rad = (st.projAngleDeg * Math.PI) / 180
  const ux = Math.cos(rad)
  const uy = Math.sin(rad)
  const dot = st.targetX * ux + st.targetY * uy
  const px = dot * ux
  const py = dot * uy
  const isConvex = st.p >= 1

  return (
    <PlotCanvas2D
      initialScale={88}
      topLeftBanner={
        <GraphFormulaCard
          latex={`\\|x\\|_{${st.p >= 49 ? '\\infty' : fmtNum(st.p, 2)}} = \\left(|x_1|^p + |x_2|^p\\right)^{1/p} \\le 1`}
          explanation={
            isConvex
              ? 'Shows all points with unit norm alongside the orthogonal projection Px onto the subspace.'
              : 'For p < 1, the unit ball curves inward so midpoints escape (triangle inequality fails).'
          }
        />
      }
      onWorldClick={(wx, wy) => st.setTarget(Number(wx.toFixed(2)), Number(wy.toFixed(2)))}
      hudItems={[
        { label: 'NORM p', value: st.p >= 49 ? '∞' : fmtNum(st.p, 2), accent: 'sky' },
        { label: 'CONVEX', value: isConvex ? 'YES (VALID NORM)' : 'NO (QUASI-NORM)', accent: isConvex ? 'emerald' : 'rose' },
        { label: '||x - Px||₂', value: fmtNum(Math.hypot(st.targetX - px, st.targetY - py), 3), accent: 'amber' },
      ]}
      legendItems={[
        { label: 'L^p Unit Ball', style: isConvex ? 'sky' : 'rose' },
        { label: 'Orthogonal Error', style: 'amber' },
      ]}
      draw={({ ctx, theme, toScreen }) => {
        const ballColor = isConvex ? theme.sky : theme.rose
        ctx.fillStyle = ballColor
        ctx.globalAlpha = 0.16
        ctx.beginPath()
        ballPts.forEach(([x, y], i) => {
          const [sx, sy] = toScreen(x, y)
          if (i === 0) ctx.moveTo(sx, sy)
          else ctx.lineTo(sx, sy)
        })
        ctx.closePath()
        ctx.fill()
        ctx.globalAlpha = 1

        ctx.strokeStyle = ballColor
        ctx.lineWidth = 2.5
        ctx.beginPath()
        ballPts.forEach(([x, y], i) => {
          const [sx, sy] = toScreen(x, y)
          if (i === 0) ctx.moveTo(sx, sy)
          else ctx.lineTo(sx, sy)
        })
        ctx.closePath()
        ctx.stroke()

        // Subspace line M
        const [m1x, m1y] = toScreen(-ux * 4, -uy * 4)
        const [m2x, m2y] = toScreen(ux * 4, uy * 4)
        ctx.strokeStyle = theme.axis
        ctx.lineWidth = 1.6
        ctx.beginPath()
        ctx.moveTo(m1x, m1y)
        ctx.lineTo(m2x, m2y)
        ctx.stroke()

        // Vector x and projection Px
        const [ox, oy] = toScreen(0, 0)
        const [tx, ty] = toScreen(st.targetX, st.targetY)
        const [prx, pry] = toScreen(px, py)

        ctx.strokeStyle = theme.amber
        ctx.lineWidth = 2.2
        ctx.beginPath()
        ctx.moveTo(ox, oy)
        ctx.lineTo(tx, ty)
        ctx.stroke()

        ctx.strokeStyle = theme.emerald
        ctx.beginPath()
        ctx.moveTo(ox, oy)
        ctx.lineTo(prx, pry)
        ctx.stroke()

        ctx.save()
        ctx.strokeStyle = theme.amber
        ctx.setLineDash([4, 4])
        ctx.beginPath()
        ctx.moveTo(tx, ty)
        ctx.lineTo(prx, pry)
        ctx.stroke()
        ctx.restore()

        ctx.fillStyle = theme.emerald
        ctx.beginPath()
        ctx.arc(prx, pry, 4.5, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = theme.amber
        ctx.beginPath()
        ctx.arc(tx, ty, 4.5, 0, Math.PI * 2)
        ctx.fill()

        // Orthogonal 90° marker at projection Px
        drawRightAngleMarker(ctx, prx, pry, tx - prx, ty - pry, ox - prx, oy - pry, theme.emerald, 11)
        drawCanvasTag(ctx, tx + 6, ty - 6, 'x', theme.bg, theme.amber)
        drawCanvasTag(ctx, prx + 6, pry + 12, 'Px (closest)', theme.bg, theme.emerald)

        // When p < 1, show midpoint of (1,0) and (0,1) escaping outside the ball!
        if (!isConvex) {
          const [a1x, a1y] = toScreen(1, 0)
          const [b1x, b1y] = toScreen(0, 1)
          const [mx, my] = toScreen(0.5, 0.5)
          ctx.save()
          ctx.strokeStyle = theme.rose
          ctx.setLineDash([4, 3])
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.moveTo(a1x, a1y)
          ctx.lineTo(b1x, b1y)
          ctx.stroke()
          ctx.restore()
          ctx.fillStyle = theme.rose
          ctx.beginPath()
          ctx.arc(mx, my, 4.5, 0, Math.PI * 2)
          ctx.fill()
          drawCanvasTag(ctx, mx + 6, my - 8, 'Midpoint escapes! (non-convex)', theme.bg, theme.rose, theme.rose)
        }
      }}
    />
  )
}

const FaControls: React.FC = () => {
  const st = useFaStore()
  return (
    <ParameterPanel
      sliders={[
        {
          id: 'fa-p',
          label: 'Norm Exponent p (50 = ∞)',
          value: st.p,
          min: 0.3,
          max: 50,
          step: 0.05,
          onChange: st.setP,
        },
        {
          id: 'fa-ang',
          label: 'Subspace Angle (°)',
          value: st.projAngleDeg,
          min: -80,
          max: 80,
          step: 1,
          precision: 0,
          onChange: st.setProjAngleDeg,
        },
      ]}
      presets={PRESETS}
      activePresetId={st.activePresetId}
      onSelectPreset={st.applyPreset}
    />
  )
}

export const FunctionalAnalysisModule: MathModuleContract = {
  id: 'functional-lp',
  courseCode: 'MI2060E',
  title: 'L^p Unit Balls & Hilbert Orthogonal Projection',
  subtitleVi: 'Không gian định chuẩn L^p & Hình chiếu trực giao',
  beginnerSummary:
    'Different norms measure "length = 1" differently: L² gives a round circle, L¹ gives a tilted diamond, and L∞ gives a square. Slide p below 1 and watch the ball cave inward — breaking convexity!',
  guidedSteps: [
    {
      id: 'fa-s1',
      prompt: 'Load "Quasi-Norm p = 0.45" and notice the inward-curving star shape.',
      hint: 'Pick two points on the vertical and horizontal tips: their midpoint lies OUTSIDE the ball! Triangle inequality fails for p < 1.',
    },
  ],
  glossary: [
    {
      term: 'L^p Norm',
      symbol: '\\|x\\|_p = (|x_1|^p + |x_2|^p)^{1/p}',
      plainEnglish: 'A family of distance rules generalizing Euclidean length (p=2).',
    },
  ],
  theoryLatex: [
    '\\|x + y\\|_p \\le \\|x\\|_p + \\|y\\|_p \\iff p \\ge 1 \\quad \\text{(Minkowski Inequality)}',
  ],
  hypotheses: [
    'Orthogonal projection with unique closest point requires completeness (Hilbert/Banach) and convexity (p >= 1).',
  ],
  CanvasComponent: FaCanvas,
  ControlsComponent: FaControls,
}
