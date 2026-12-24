import React, { useMemo } from 'react'
import { create } from 'zustand'
import type { MathModuleContract, MathPreset } from '../../types/curriculum'
import { matVecMul, similarityTransform2x2, type Matrix } from '../../math/linearAlgebra'
import { fmtNum } from '../../math/constants'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ParameterPanel } from '../../components/primitives/ParameterPanel'
import { MatrixEditor } from '../../components/primitives/MatrixEditor'
import { GraphFormulaCard } from '../../components/primitives/GraphFormulaCard'
import { drawArrow2D, drawCanvasTag } from '../../components/primitives/canvasAnnotations'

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
    label: '3Blue1Brown Custom Basis (b₁=[2,1], b₂=[-1,1])',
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

const useCbStore = create<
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
  const P: Matrix = [
    [st.b1x, st.b2x],
    [st.b1y, st.b2y],
  ]
  const A = st.customA
  const AB = useMemo(() => similarityTransform2x2(A, P), [A, P])
  const vStd = matVecMul(P, [st.vxB, st.vyB])
  const AvStd = matVecMul(A, vStd)
  const AvB = AB ? matVecMul(AB, [st.vxB, st.vyB]) : null

  const bannerTex = AB
    ? `P^{-1}AP = \\begin{bmatrix}${fmtNum(AB[0][0], 2)} & ${fmtNum(AB[0][1], 2)}\\\\${fmtNum(AB[1][0], 2)} & ${fmtNum(AB[1][1], 2)}\\end{bmatrix}`
    : `\\det(P) = 0 \\implies P^{-1} \\text{ undefined!}`

  const stageLabel =
    st.stage === 0
      ? '0: Vector in Custom Grid'
      : st.stage === 1
        ? '1: Translate P[v]_B -> Std'
        : st.stage === 2
          ? '2: Apply A in Std -> A P[v]_B'
          : '3: Translate Back P⁻¹(A P[v]_B)'

  return (
    <PlotCanvas2D
      initialScale={64}
      topLeftBanner={
        <GraphFormulaCard
          latex={bannerTex}
          explanation="Similarity P⁻¹AP translates custom grid coordinates to standard (P), applies A, and translates back (P⁻¹)."
        />
      }
      hudItems={[
        { label: 'STAGE', value: stageLabel, accent: 'sky' },
        { label: '[v]_B', value: `[${fmtNum(st.vxB, 1)}, ${fmtNum(st.vyB, 1)}]`, accent: 'amber' },
        { label: 'v_std', value: `[${fmtNum(vStd[0], 2)}, ${fmtNum(vStd[1], 2)}]`, accent: 'emerald' },
        ...(AvB ? [{ label: '[Av]_B', value: `[${fmtNum(AvB[0], 2)}, ${fmtNum(AvB[1], 2)}]`, accent: 'rose' as const }] : []),
      ]}
      legendItems={[
        { label: 'Custom Basis b₁, b₂ & Grid', style: 'sky' },
        { label: 'Input Vector v', style: 'amber' },
        { label: 'Transformed A v', style: 'rose' },
      ]}
      draw={({ ctx, theme, toScreen }) => {
        // Draw custom basis grid in subtle sky
        if (AB) {
          ctx.save()
          ctx.strokeStyle = theme.sky
          ctx.globalAlpha = 0.2
          ctx.lineWidth = 1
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

        drawVec(st.b1x, st.b1y, theme.sky, 'b₁')
        drawVec(st.b2x, st.b2y, theme.sky, 'b₂')
        drawVec(vStd[0], vStd[1], theme.amber, 'v')
        if (st.stage >= 2) {
          const [vxS, vyS] = toScreen(vStd[0], vStd[1])
          const [axS, ayS] = toScreen(AvStd[0], AvStd[1])
          drawArrow2D(ctx, vxS, vyS, axS, ayS, theme.muted, 1.8, true)
          drawVec(AvStd[0], AvStd[1], theme.rose, 'Av')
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

      <MatrixEditor matrix={st.customA} onChange={st.setCustomA} title="Custom Transform A (Std)" showEigen={false} />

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
  subtitleVi: 'Chuyển cơ sở & Ma trận đồng dạng',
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
