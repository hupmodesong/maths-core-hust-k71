import React, { useMemo } from 'react'
import { eigen2x2, quadraticFormClassify } from '../../math/linearAlgebra'
import { fmtNum } from '../../math/constants'
import { ParameterPanel } from '../../components/primitives/ParameterPanel'
import { MatrixEditor } from '../../components/primitives/MatrixEditor'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import { EIGEN_QUAD_PRESETS, useEigenQuadStore } from './store'

export const EigenQuadraticControls: React.FC = () => {
  const { matrix, viewMode, thetaU, thetaV, activePresetId, setMatrix, setAngles, applyPreset } = useEigenQuadStore()

  const qf = useMemo(() => quadraticFormClassify(matrix), [matrix])
  const eigA = useMemo(() => eigen2x2(matrix), [matrix])

  const a = matrix[0][0]
  const bSym = 0.5 * (matrix[0][1] + matrix[1][0])
  const c = matrix[1][1]
  const uVec = [Math.cos(thetaU), Math.sin(thetaU)]
  const vVec = [Math.cos(thetaV), Math.sin(thetaV)]
  const bilVal =
    uVec[0] * (matrix[0][0] * vVec[0] + matrix[0][1] * vVec[1]) +
    uVec[1] * (matrix[1][0] * vVec[0] + matrix[1][1] * vVec[1])
  const quadLatex =
    viewMode === 'bilinear'
      ? `B(\\mathbf{u},\\mathbf{v}) = \\mathbf{u}^T A \\mathbf{v} = ${fmtNum(bilVal, 3)}`
      : `q(x,y) = ${fmtNum(a, 2)}x^2 ${bSym >= 0 ? '+' : '-'} ${fmtNum(Math.abs(2 * bSym), 2)}xy ${c >= 0 ? '+' : '-'} ${fmtNum(Math.abs(c), 2)}y^2`

  const setSymEntry = (nextA: number, nextB: number, nextC: number) => {
    setMatrix([
      [nextA, nextB],
      [nextB, nextC],
    ])
  }

  return (
    <div className="space-y-2.5">
      <div
        className="rounded border p-2 overflow-x-auto"
        style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-grid)' }}
      >
        <KaTeXBlock math={quadLatex} displayMode />
      </div>

      <ParameterPanel
        sliders={[
          ...(viewMode === 'bilinear'
            ? [
                {
                  id: 'eq-tu',
                  label: 'Vector u angle (rad)',
                  value: thetaU,
                  min: 0,
                  max: 6.28,
                  step: 0.05,
                  accent: 'amber' as const,
                  onChange: (tu: number) => setAngles(tu, thetaV),
                },
                {
                  id: 'eq-tv',
                  label: 'Vector v angle (rad)',
                  value: thetaV,
                  min: 0,
                  max: 6.28,
                  step: 0.05,
                  accent: 'emerald' as const,
                  onChange: (tv: number) => setAngles(thetaU, tv),
                },
              ]
            : []),
          {
            id: 'eq-a',
            label: 'Coefficient a (x² curvature)',
            value: a,
            min: -3,
            max: 3,
            step: 0.1,
            accent: 'sky',
            onChange: (na) => setSymEntry(na, bSym, c),
          },
          {
            id: 'eq-b',
            label: 'Coupling b (xy tilt)',
            value: bSym,
            min: -2.5,
            max: 2.5,
            step: 0.1,
            accent: 'amber',
            onChange: (nb) => setSymEntry(a, nb, c),
          },
          {
            id: 'eq-c',
            label: 'Coefficient c (y² curvature)',
            value: c,
            min: -3,
            max: 3,
            step: 0.1,
            accent: 'emerald',
            onChange: (nc) => setSymEntry(a, bSym, nc),
          },
        ]}
        presets={EIGEN_QUAD_PRESETS}
        activePresetId={activePresetId}
        onSelectPreset={applyPreset}
      />

      <MatrixEditor matrix={matrix} onChange={setMatrix} title="Custom Matrix A (2×2)" />

      <div
        className="rounded border p-2 space-y-1 font-mono-num text-[10px]"
        style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-grid)' }}
      >
        <div style={{ color: 'var(--hl-sky)' }}>{qf.geometryLabel}</div>
        <div>
          Eigenvalues: λ₁={fmtNum(qf.lambda1, 2)}, λ₂={fmtNum(qf.lambda2, 2)}
        </div>
        <div style={{ color: 'var(--fg-secondary)' }}>Matrix A: {eigA.summary}</div>
      </div>
    </div>
  )
}
