import React, { useEffect, useMemo, useRef, useState } from 'react'
import { create } from 'zustand'
import type { MathModuleContract, MathPreset } from '../../types/curriculum'
import { matVecMul, similarityTransform2x2, type Matrix } from '../../math/linearAlgebra'
import { fmtNum } from '../../math/constants'
import { PlotCanvas2D, type PlotDragHandle } from '../../components/primitives/PlotCanvas2D'
import { ParameterPanel } from '../../components/primitives/ParameterPanel'
import { MatrixEditor } from '../../components/primitives/MatrixEditor'
import { GraphFormulaCard } from '../../components/primitives/GraphFormulaCard'
import { drawArrow2D, drawCanvasTag } from '../../components/primitives/canvasAnnotations'
import { prefersReducedMotion } from '../../utils/tween'

interface BasisState {
  b1x: number
  b1y: number
  b2x: number
  b2y: number
  vxB: number
  vyB: number
  stage: number
  customA: Matrix
}

const PRESETS: MathPreset<BasisState>[] = [
  {
    id: 'cb-3b1b',
    label: '3Blue1Brown basis (b₁=[2,1], b₂=[-1,1])',
    tier: 'starter',
    description: 'Same geometric point has coordinates [v]_B in the tilted grid and P[v]_B in our standard grid.',
    state: { b1x: 2, b1y: 1, b2x: -1, b2y: 1, vxB: 1, vyB: 1, stage: 0, customA: [[0, -1], [1, 0]] },
  },
  {
    id: 'cb-diag',
    label: 'Diagonalizing Eigenbasis (A_B Becomes Diagonal!)',
    tier: 'standard',
    description: 'Choosing basis vectors along eigenvectors of A turns P⁻¹AP into pure scaling!',
    state: { b1x: 1, b1y: 1, b2x: 1, b2y: -1, vxB: 1.5, vyB: 0.8, stage: 3, customA: [[1.5, 0.5], [0.5, 1.5]] },
  },
  {
    id: 'cb-singular',
    label: 'Singular Basis (b₂ Parallel to b₁ — P⁻¹ Breaks!)',
    tier: 'edge',
    description: 'If basis vectors are linearly dependent, P is non-invertible and P⁻¹AP does not exist.',
    state: { b1x: 1.5, b1y: 0.75, b2x: -1.5, b2y: -0.75, vxB: 1, vyB: 1, stage: 0, customA: [[0, -1], [1, 0]] },
  },
]

export const useCbStore = create<
  BasisState & {
    activePresetId: string
    setVal: (k: keyof BasisState, v: number) => void
    setCustomA: (m: Matrix) => void
    applyPreset: (p: MathPreset<BasisState>) => void
  }
>((set) => ({
  ...PRESETS[0].state,
  activePresetId: PRESETS[0].id,
  setVal: (k, v) => set({ [k]: v, activePresetId: '' } as Partial<BasisState>),
  setCustomA: (customA) => set({ customA, activePresetId: '' }),
  applyPreset: (p) => set({ ...p.state, customA: p.state.customA.map((r) => [...r]), activePresetId: p.id }),
}))

const ChangeBasisCanvas: React.FC = () => {
  const st = useCbStore()
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [animT, setAnimT] = useState(st.stage)
  const trailRef = useRef<[number, number][]>([])

  useEffect(() => {
    if (!playing) {
      setAnimT(st.stage)
    }
  }, [st.stage, playing])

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
      setAnimT((prev) => {
        const next = prev + dt * 0.72 * speed
        if (next >= 3.4) {
          trailRef.current = []
          st.setVal('stage', 0)
          return 0
        }
        const clamped = Math.min(3, next)
        const stageRound = Math.round(clamped)
        if (useCbStore.getState().stage !== stageRound) {
          useCbStore.getState().setVal('stage', stageRound)
        }
        return clamped
      })
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, speed])

  const P: Matrix = [
    [st.b1x, st.b2x],
    [st.b1y, st.b2y],
  ]
  const A = st.customA
  const AB = useMemo(() => similarityTransform2x2(A, P), [A, P])
  const vStd = matVecMul(P, [st.vxB, st.vyB])
  const AvStd = matVecMul(A, vStd)
  const AvB = AB ? matVecMul(AB, [st.vxB, st.vyB]) : null

  const t = Math.max(0, Math.min(3, animT))
  const t1 = Math.max(0, Math.min(1, t))
  const t2 = Math.max(0, Math.min(1, t - 1))
  const t3 = Math.max(0, Math.min(1, t - 2))

  const dragHandles = useMemo<PlotDragHandle[]>(
    () => [
      {
        id: 'cb-b1',
        x: st.b1x,
        y: st.b1y,
        color: 'sky',
        label: 'b₁',
        onDrag: (wx, wy) => {
          setPlaying(false)
          st.setVal('b1x', Number(wx.toFixed(2)))
          st.setVal('b1y', Number(wy.toFixed(2)))
        },
      },
      {
        id: 'cb-b2',
        x: st.b2x,
        y: st.b2y,
        color: 'sky',
        label: 'b₂',
        onDrag: (wx, wy) => {
          setPlaying(false)
          st.setVal('b2x', Number(wx.toFixed(2)))
          st.setVal('b2y', Number(wy.toFixed(2)))
        },
      },
    ],
    [st.b1x, st.b1y, st.b2x, st.b2y],
  )

  const bannerTex = AB
    ? `P^{-1}AP = \\begin{bmatrix}${fmtNum(AB[0][0], 2)} & ${fmtNum(AB[0][1], 2)}\\\\${fmtNum(AB[1][0], 2)} & ${fmtNum(AB[1][1], 2)}\\end{bmatrix}`
    : `\\det(P) = 0 \\implies P^{-1} \\text{ undefined!}`

  const stageLabel =
    st.stage === 0
      ? '0: Vector in new basis grid'
      : st.stage === 1
        ? '1: Translate P[v]_B -> Std'
        : st.stage === 2
          ? '2: Apply A in Std -> A P[v]_B'
          : '3: Translate Back P⁻¹(A P[v]_B)'

  return (
    <PlotCanvas2D
      initialScale={64}
      dragHandles={dragHandles}
      animation={{
        playing,
        onToggle: () => {
          if (!playing && animT >= 2.95) {
            trailRef.current = []
            setAnimT(0)
            st.setVal('stage', 0)
          }
          setPlaying((p) => !p)
        },
        speed,
        onCycleSpeed: () => setSpeed((v) => (v === 0.5 ? 1 : v === 1 ? 2 : 0.5)),
        label: 'Play P⁻¹AP',
      }}
      topLeftBanner={
        <GraphFormulaCard
          latex={bannerTex}
          explanation="Similarity P⁻¹AP translates custom grid coordinates to standard (P), applies A, and translates back (P⁻¹)."
        />
      }
      hudItems={[
        { label: 'Stage', value: stageLabel, accent: 'sky' },
        { label: '[v]_B', value: `[${fmtNum(st.vxB, 1)}, ${fmtNum(st.vyB, 1)}]`, accent: 'amber' },
        { label: 'v_std', value: `[${fmtNum(vStd[0], 2)}, ${fmtNum(vStd[1], 2)}]`, accent: 'emerald' },
        ...(AvB ? [{ label: '[Av]_B', value: `[${fmtNum(AvB[0], 2)}, ${fmtNum(AvB[1], 2)}]`, accent: 'rose' as const }] : []),
      ]}
      legendItems={[
        { label: 'Basis b₁, b₂ & grid', style: 'sky' },
        { label: 'Input Vector v', style: 'amber' },
        { label: 'Transformed A v', style: 'rose' },
      ]}
      draw={({ ctx, theme, toScreen }) => {
        // Draw custom basis grid in subtle sky (pulses gently during P and P^-1 steps)
        if (AB) {
          const gridAlpha = t < 1 ? 0.34 - 0.14 * t1 : t > 2 ? 0.18 + 0.18 * t3 : 0.12
          ctx.save()
          ctx.strokeStyle = theme.sky
          ctx.globalAlpha = gridAlpha
          ctx.lineWidth = 1.1
          for (let k = -5; k <= 5; k++) {
            const [p1x, p1y] = toScreen(k * st.b1x - 5 * st.b2x, k * st.b1y - 5 * st.b2y)
            const [p2x, p2y] = toScreen(k * st.b1x + 5 * st.b2x, k * st.b1y + 5 * st.b2y)
            const [q1x, q1y] = toScreen(-5 * st.b1x + k * st.b2x, -5 * st.b1y + k * st.b2y)
            const [q2x, q2y] = toScreen(5 * st.b1x + k * st.b2x, 5 * st.b1y + k * st.b2y)
            ctx.beginPath()
            ctx.moveTo(p1x, p1y)
            ctx.lineTo(p2x, p2y)
            ctx.moveTo(q1x, q1y)
            ctx.lineTo(q2x, q2y)
            ctx.stroke()
          }
          ctx.restore()
        }

        const drawVec = (tx: number, ty: number, color: string, label: string) => {
          const [ox, oy] = toScreen(0, 0)
          const [sx, sy] = toScreen(tx, ty)
          drawArrow2D(ctx, ox, oy, sx, sy, color, 2.6)
          drawCanvasTag(ctx, sx + 6, sy - 6, label, theme.bg, color, color)
        }

        // Animated morphing vector (P -> A -> P^-1)
        const curV: [number, number] = [
          vStd[0] + (AvStd[0] - vStd[0]) * t2,
          vStd[1] + (AvStd[1] - vStd[1]) * t2,
        ]
        if (t > 1 && t < 2.05) {
          trailRef.current.push(curV)
          if (trailRef.current.length > 36) trailRef.current.shift()
        } else if (t < 0.05) {
          trailRef.current = []
        }

        // Draw motion trail during A action
        if (trailRef.current.length > 1) {
          ctx.save()
          ctx.strokeStyle = 'rgba(252, 98, 85, 0.55)'
          ctx.lineWidth = 2.2
          ctx.beginPath()
          trailRef.current.forEach(([px, py], i) => {
            const [sx, sy] = toScreen(px, py)
            if (i === 0) ctx.moveTo(sx, sy)
            else ctx.lineTo(sx, sy)
          })
          ctx.stroke()
          ctx.restore()
        }

        drawVec(st.b1x, st.b1y, theme.sky, 'b₁')
        drawVec(st.b2x, st.b2y, theme.sky, 'b₂')
        drawVec(vStd[0], vStd[1], theme.amber, t < 1 ? 'v = P[v]_B' : 'v')
        if (t2 > 0.02) {
          const [vxS, vyS] = toScreen(vStd[0], vStd[1])
          const [axS, ayS] = toScreen(curV[0], curV[1])
          drawArrow2D(ctx, vxS, vyS, axS, ayS, theme.muted, 1.8, true)
          drawVec(curV[0], curV[1], theme.rose, t3 > 0.4 && AvB ? `[Av]_B` : 'Av')
        }

        // Highlight [Av]_B grid decomposition lines in stage 3
        if (t3 > 0.05 && AvB) {
          const [ox, oy] = toScreen(0, 0)
          const [px, py] = toScreen(AvB[0] * st.b1x * t3, AvB[0] * st.b1y * t3)
          const [ex, ey] = toScreen(
            AvB[0] * st.b1x * t3 + AvB[1] * st.b2x * t3,
            AvB[0] * st.b1y * t3 + AvB[1] * st.b2y * t3,
          )
          ctx.save()
          ctx.setLineDash([4, 3])
          ctx.strokeStyle = '#83C167'
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.moveTo(ox, oy)
          ctx.lineTo(px, py)
          ctx.lineTo(ex, ey)
          ctx.stroke()
          ctx.restore()
        }
      }}
    />
  )
}

const ChangeBasisControls: React.FC = () => {
  const st = useCbStore()
  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-3 rounded border p-0.5" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-grid)' }}>
        {(
          [
            ['90° Rot', [[0, -1], [1, 0]]],
            ['Stretch', [[1.5, 0.5], [0.5, 1.5]]],
            ['Shear', [[1, 1], [0, 1]]],
          ] as const
        ).map(([lbl, mat]) => (
          <button
            key={lbl}
            onClick={() => st.setCustomA(mat.map((r) => [...r]))}
            className="py-1 rounded font-mono-num text-[10px] cursor-pointer"
            style={{ color: 'var(--fg-secondary)' }}
          >
            {lbl}
          </button>
        ))}
      </div>

      <MatrixEditor matrix={st.customA} onChange={st.setCustomA} title="Transform A" showEigen={false} />

      <ParameterPanel
        sliders={[
          { id: 'cb-stage', label: 'P⁻¹AP Pipeline Stage', value: st.stage, min: 0, max: 3, step: 1, precision: 0, accent: 'sky', onChange: (v) => st.setVal('stage', v) },
          { id: 'cb-vx', label: 'Coord [v]_B (1)', value: st.vxB, min: -2.5, max: 2.5, step: 0.1, accent: 'amber', onChange: (v) => st.setVal('vxB', v) },
          { id: 'cb-vy', label: 'Coord [v]_B (2)', value: st.vyB, min: -2.5, max: 2.5, step: 0.1, accent: 'amber', onChange: (v) => st.setVal('vyB', v) },
          { id: 'cb-b1x', label: 'b₁ₓ', value: st.b1x, min: -3, max: 3, step: 0.1, accent: 'sky', onChange: (v) => st.setVal('b1x', v) },
          { id: 'cb-b1y', label: 'b₁ᵧ', value: st.b1y, min: -3, max: 3, step: 0.1, accent: 'sky', onChange: (v) => st.setVal('b1y', v) },
          { id: 'cb-b2x', label: 'b₂ₓ', value: st.b2x, min: -3, max: 3, step: 0.1, accent: 'sky', onChange: (v) => st.setVal('b2x', v) },
          { id: 'cb-b2y', label: 'b₂ᵧ', value: st.b2y, min: -3, max: 3, step: 0.1, accent: 'sky', onChange: (v) => st.setVal('b2y', v) },
        ]}
        presets={PRESETS}
        activePresetId={st.activePresetId}
        onSelectPreset={st.applyPreset}
      />
    </div>
  )
}

export const ChangeOfBasisModule: MathModuleContract = {
  id: 'change-of-basis',
  courseCode: 'MI1141E',
  title: 'Change of Basis & Similarity (P⁻¹AP)',
  beginnerSummary:
    'Two people looking at the same geometric arrow write down different coordinate numbers if they use different grid axes (bases). P⁻¹AP is a 3-step translator: convert custom coordinates to standard (P), apply A, then convert back (P⁻¹)!',
  guidedSteps: [
    {
      id: 'cb-s1',
      prompt: 'Load "Diagonalizing Eigenbasis" and inspect the live P⁻¹AP matrix.',
      hint: 'Because b₁ and b₂ point along A’s eigenvectors, off-diagonal entries vanish in the custom basis!',
    },
  ],
  glossary: [
    { term: 'Change-of-Basis Matrix P', symbol: '\\mathbf{v}_{\\text{std}} = P[\\mathbf{v}]_B', plainEnglish: 'Columns of P are the custom basis vectors written in standard coordinates.' },
  ],
  theoryLatex: [
    'A_B = P^{-1} A P, \\qquad [A\\mathbf{v}]_B = P^{-1} A P [\\mathbf{v}]_B',
  ],
  hypotheses: ['P must be invertible (det(P) ≠ 0, meaning b₁ and b₂ are linearly independent).'],
  CanvasComponent: ChangeBasisCanvas,
  ControlsComponent: ChangeBasisControls,
}
