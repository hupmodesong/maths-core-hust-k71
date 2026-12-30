import { describe, expect, it } from 'vitest'
import { getModulesForCourse } from '../../modules/registry'
import { evaluateSubspaceAxioms } from '../../modules/linear-core/VectorSpacesSubspacesModule'
import { computeEucMetrics } from '../../modules/linear-core/EuclideanInnerProductModule'
import { computeProj2D } from '../../modules/linear-core/OrthogonalProjectionComplementModule'
import { eigenSym2x2 } from '../../modules/linear-core/SpectralOrthogonalDiagModule'
import { computeInertia } from '../../modules/linear-core/BilinearFormsInertiaModule'
import { computeCholesky3x3, computeLu3x3, type Mat3 } from '../../modules/linear-core/LuCholeskyDecompModule'
import {
  classifyMapping,
  computeImageInterval,
  computePreimageRoots,
} from '../../modules/linear-core/SetsMappingsBijectionsModule'

describe('Expanded Linear Algebra & relocated engines', () => {
  it('aligns MI1141E strictly to the 19-module Ch. 1–5 syllabus and relocates 4 upper-division modules', () => {
    const laIds = new Set(getModulesForCourse('MI1141E').map((m) => m.id))
    expect(laIds.size).toBe(19)
    expect(laIds.has('sets-mappings-bijections')).toBe(true)
    expect(laIds.has('lu-cholesky-decomp')).toBe(false)
    expect(laIds.has('matrix-norms-conditioning')).toBe(false)
    expect(laIds.has('dual-space-annihilator')).toBe(false)

    const naIds = new Set(getModulesForCourse('MI3041E').map((m) => m.id))
    expect(naIds.has('lu-cholesky-decomp')).toBe(true)
    expect(naIds.has('matrix-norms-conditioning')).toBe(true)

    const faIds = new Set(getModulesForCourse('MI2060E').map((m) => m.id))
    expect(faIds.has('dual-space-annihilator')).toBe(true)
    expect(faIds.has('banach-fixed-point')).toBe(true)

    const c2Ids = new Set(getModulesForCourse('MI1121E').map((m) => m.id))
    expect(c2Ids.has('banach-fixed-point')).toBe(false)
  })

  it('classifies mappings, computes image intervals, and finds preimage roots accurately', () => {
    expect(classifyMapping('bijective').bijective).toBe(true)
    expect(classifyMapping('injective-only').injective).toBe(true)
    expect(classifyMapping('injective-only').surjective).toBe(false)
    expect(classifyMapping('surjective-only').surjective).toBe(true)
    expect(classifyMapping('surjective-only').injective).toBe(false)
    expect(classifyMapping('quadratic').bijective).toBe(false)

    // Quadratic minimum at x = 1 gives -1.2 inside [0, 3]
    const [lo, hi] = computeImageInterval('quadratic', 0, 3)
    expect(lo).toBeCloseTo(-1.2, 2)
    expect(hi).toBeCloseTo(0.8, 2)

    expect(computePreimageRoots('quadratic', -2).length).toBe(0)
    expect(computePreimageRoots('quadratic', 0.5).length).toBe(2)
    expect(computePreimageRoots('bijective', 0.9).length).toBe(1)
    expect(computePreimageRoots('surjective-only', 0).length).toBe(3)
  })

  it('checks subspace axioms and 3D Grassmann formula', () => {
    const lineOk = evaluateSubspaceAxioms({
      preset: 'line-origin',
      slope: 0.75,
      intercept: 0,
      ux: 1.6,
      uy: 1.2,
      vx: -0.8,
      vy: -0.6,
      scalar: 1.5,
      planeAngleDeg: 58,
      setField: () => {},
      applyPreset: () => {},
    })
    expect(lineOk.isSubspace).toBe(true)
    expect(lineOk.hasZero).toBe(true)

    const shifted = evaluateSubspaceAxioms({
      preset: 'affine-line',
      slope: 0.5,
      intercept: 1.2,
      ux: 0,
      uy: 1.2,
      vx: 2,
      vy: 2.2,
      scalar: 1,
      planeAngleDeg: 58,
      setField: () => {},
      applyPreset: () => {},
    })
    expect(shifted.isSubspace).toBe(false)
    expect(shifted.hasZero).toBe(false)

    const gDistinct = evaluateSubspaceAxioms({
      preset: 'grassmann-3d',
      slope: 0,
      intercept: 0,
      ux: 0,
      uy: 0,
      vx: 0,
      vy: 0,
      scalar: 1,
      planeAngleDeg: 60,
      setField: () => {},
      applyPreset: () => {},
    })
    expect(gDistinct.dimInter).toBe(1)
    expect(gDistinct.dimSum).toBe(3)

    const gCoplanar = evaluateSubspaceAxioms({
      preset: 'grassmann-3d',
      slope: 0,
      intercept: 0,
      ux: 0,
      uy: 0,
      vx: 0,
      vy: 0,
      scalar: 1,
      planeAngleDeg: 0,
      setField: () => {},
      applyPreset: () => {},
    })
    expect(gCoplanar.dimInter).toBe(2)
    expect(gCoplanar.dimSum).toBe(2)
  })

  it('computes Gram inner products, Sylvester SPD check, and Parallelogram law', () => {
    const ortho = computeEucMetrics({
      mode: 'metric',
      g11: 2,
      g12: 1,
      g22: 2,
      ux: 1.4,
      uy: 0.4,
      vx: -1.1,
      vy: 1.6,
      fId: 'p1',
      gId: 'p2',
      setField: () => {},
    })
    expect(ortho.isSPD).toBe(true)
    expect(ortho.ip).toBeCloseTo(0, 8)
    expect(ortho.angleDeg).toBeCloseTo(90, 5)
    expect(ortho.lhsParallelogram).toBeCloseTo(ortho.rhsParallelogram, 8)

    const invalid = computeEucMetrics({
      mode: 'metric',
      g11: 1,
      g12: 1.5,
      g22: 1,
      ux: 1,
      uy: 0,
      vx: 0,
      vy: 1,
      fId: 'p1',
      gId: 'p2',
      setField: () => {},
    })
    expect(invalid.isSPD).toBe(false)
  })

  it('satisfies projector idempotence, symmetry, trace, Pythagoras, and Householder norm', () => {
    const r = computeProj2D(2, 1, 1.3, 2.4)
    expect(r.P[0][1]).toBeCloseTo(r.P[1][0], 10)
    expect(r.P[0][0] + r.P[1][1]).toBeCloseTo(1, 10)
    // P^2 = P
    const p00 = r.P[0][0] * r.P[0][0] + r.P[0][1] * r.P[1][0]
    expect(p00).toBeCloseTo(r.P[0][0], 10)
    // Pythagoras
    expect(r.projNorm ** 2 + r.dist ** 2).toBeCloseTo(1.3 ** 2 + 2.4 ** 2, 10)
    // Householder reflection preserves length
    expect(Math.hypot(r.rx, r.ry)).toBeCloseTo(Math.hypot(1.3, 2.4), 10)
  })

  it('computes real symmetric eigendecomposition with strict orthogonality', () => {
    const spd = eigenSym2x2(3, 1, 3)
    expect(spd.l1).toBeCloseTo(4, 10)
    expect(spd.l2).toBeCloseTo(2, 10)
    expect(spd.q1[0] * spd.q2[0] + spd.q1[1] * spd.q2[1]).toBeCloseTo(0, 10)
    expect(spd.kind).toContain('SPD')

    const saddle = eigenSym2x2(1.5, 0.8, -0.5)
    expect(saddle.kind).toContain('Indefinite')
  })

  it('preserves Sylvester inertia under invertible congruence P^T A P', () => {
    const A = [1.5, 0.8, -0.5]
    const P = [
      [1.2, 0.4],
      [-0.3, 1.1],
    ]
    const a11 = A[0] * P[0][0] + A[1] * P[1][0]
    const a12 = A[0] * P[0][1] + A[1] * P[1][1]
    const a21 = A[1] * P[0][0] + A[2] * P[1][0]
    const a22 = A[1] * P[0][1] + A[2] * P[1][1]
    const b11 = P[0][0] * a11 + P[1][0] * a21
    const b12 = P[0][0] * a12 + P[1][0] * a22
    const b22 = P[0][1] * a12 + P[1][1] * a22
    expect(computeInertia(b11, b12, b22).sig).toBe(computeInertia(A[0], A[1], A[2]).sig)
  })

  it('reconstructs LU and Cholesky accurately and guards zero pivots / non-SPD', () => {
    const spd: Mat3 = [
      [4, 2, 0],
      [2, 5, 1],
      [0, 1, 3],
    ]
    const lu = computeLu3x3(spd)
    expect(lu.ok).toBe(true)
    expect(lu.reconError).toBeLessThan(1e-10)

    const chol = computeCholesky3x3(spd)
    expect(chol.ok).toBe(true)
    expect(chol.isSPD).toBe(true)
    expect(chol.reconError).toBeLessThan(1e-10)

    const zeroPivot: Mat3 = [
      [0, 2, 1],
      [2, 1, 3],
      [4, -1, 2],
    ]
    expect(computeLu3x3(zeroPivot).ok).toBe(false)
    expect(computeCholesky3x3(zeroPivot).ok).toBe(false)
  })
})
