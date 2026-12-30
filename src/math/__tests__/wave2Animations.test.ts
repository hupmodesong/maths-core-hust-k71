import { describe, expect, it } from 'vitest'
import katex from 'katex'
import { CALC_MODES } from '../../modules/calculus-studio/modes'
import { useCalcStudioStore } from '../../modules/calculus-studio/store'
import { evaluateCalcTotal } from '../../modules/calculus-studio/CalculusStudioCanvas'
import { interpolateMatrix } from '../../modules/linear-core/GaussianRrefModule'
import {
  bilinearUnitForm,
  collinearityResidual,
  EIGEN_QUAD_PRESETS,
} from '../../modules/eigen-quadratic/store'
import { eigen2x2, quadraticFormClassify } from '../linearAlgebra'

describe('Wave 2 animation and formula-construction invariants', () => {
  it('evaluates every CalculusStudio mode across strip/revolve/stack with valid KaTeX formulas', () => {
    const store = useCalcStudioStore.getState()
    for (const mode of CALC_MODES) {
      const formulas =
        typeof mode.formulaLatex === 'string'
          ? [mode.formulaLatex]
          : [mode.formulaLatex.Ox, mode.formulaLatex.Oy]
      for (const tex of formulas) {
        expect(() => katex.renderToString(tex, { throwOnError: true })).not.toThrow()
      }

      store.setSubMode(mode.id)
      const res = evaluateCalcTotal()
      expect(Number.isFinite(res.total)).toBe(true)
      if (mode.tab === 'area' || mode.tab === 'volume' || mode.tab === 'surface') {
        expect(Number.isFinite(res.riemannApprox)).toBe(true)
      }
      if (mode.tab === 'arc') {
        expect(Number.isFinite(res.chordApprox)).toBe(true)
      }
    }
  })

  it('interpolates Gaussian RREF matrices accurately and safely on zero/non-finite rows', () => {
    const A = [
      [1, 2, 3],
      [0, 0, 0],
    ]
    const B = [
      [3, 4, 7],
      [0, 2, 4],
    ]
    expect(interpolateMatrix(A, B, 0)).toEqual(A)
    expect(interpolateMatrix(A, B, 1)).toEqual(B)
    expect(interpolateMatrix(A, B, 0.5)).toEqual([
      [2, 3, 5],
      [0, 1, 2],
    ])
    // Clamping outside [0, 1]
    expect(interpolateMatrix(A, B, -2)).toEqual(A)
    expect(interpolateMatrix(A, B, 5)).toEqual(B)
    // Non-finite entry guard
    expect(interpolateMatrix([[NaN, 1]], [[2, 3]], 0.5)).toEqual([[1, 2]])
  })

  it('keeps unit-norm bilinear forms symmetric and vanishes collinearity residual at real eigenvectors', () => {
    const sym = EIGEN_QUAD_PRESETS[1].state.matrix // [[1.5, 0.8], [0.8, 1.5]]
    expect(bilinearUnitForm(sym, 0.4, 1.9)).toBeCloseTo(bilinearUnitForm(sym, 1.9, 0.4), 10)
    expect(bilinearUnitForm(sym, 0, Math.PI / 2)).toBeCloseTo(0.8, 10)

    for (const preset of EIGEN_QUAD_PRESETS) {
      const m = preset.state.matrix
      const qf = quadraticFormClassify(m)
      const theta1 = Math.atan2(qf.v1[1], qf.v1[0])
      const theta2 = Math.atan2(qf.v2[1], qf.v2[0])
      expect(collinearityResidual(qf.symmetricMatrix, theta1)).toBeLessThan(1e-6)
      expect(collinearityResidual(qf.symmetricMatrix, theta2)).toBeLessThan(1e-6)
      // Verify eigen2x2 real-distinct check doesn't throw
      const eig = eigen2x2(m)
      expect(typeof eig.summary).toBe('string')
    }
  })
})
