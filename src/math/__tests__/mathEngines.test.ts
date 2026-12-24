import { describe, expect, it } from 'vitest'
import { EPS } from '../constants'
import {
  crossProduct3D,
  determinant,
  dotProduct,
  eigen2x2,
  eigen3x3,
  evalBilinearForm,
  gramSchmidt,
  matVecMul,
  nullspaceBasis,
  quadraticFormClassify,
  rref,
  similarityTransform2x2,
} from '../linearAlgebra'
import {
  compileSafeExpr,
  computeCylindricalShellMetrics,
  exprToLatex,
  simpsonIntegral,
} from '../calculus'
import {
  computePathIntegral,
  runGradientDescent,
} from '../optimization'
import { solveScalarOde } from '../seriesOde'
import { simulateMM1Queue } from '../probabilityStochastic'
import { buildGroup, runDijkstra } from '../discreteAlgebra'
import { lpNorm, solveWave1D } from '../pdeComplex'

describe('linearAlgebra pure engine', () => {
  it('computes rank, nullity, and exact kernel vectors for singular matrices', () => {
    const A = [
      [1, 2, 3],
      [2, 4, 6],
      [0, 0, 0],
    ]
    const res = rref(A)
    expect(res.rank).toBe(1)
    expect(res.nullity).toBe(2)
    expect(determinant(A)).toBe(0)

    const ker = nullspaceBasis(A)
    expect(ker).toHaveLength(2)
    for (const v of ker) {
      const av = matVecMul(A, v)
      expect(Math.hypot(...av)).toBeLessThan(EPS)
    }
  })

  it('handles complex conjugate eigenvalues and defective shear matrices explicitly', () => {
    const rot90 = [
      [0, -1],
      [1, 0],
    ]
    const rotEig = eigen2x2(rot90)
    expect(rotEig.kind).toBe('complex-conjugate')
    expect(rotEig.eigenvalues[0].re).toBe(0)
    expect(Math.abs(rotEig.eigenvalues[0].im)).toBeCloseTo(1, 6)

    const shear = [
      [1, 1],
      [0, 1],
    ]
    const shearEig = eigen2x2(shear)
    expect(shearEig.kind).toBe('defective-shear')
    expect(shearEig.eigenvectors).toHaveLength(1)
  })

  it('computes 3x3 eigenvalues and classifies quadratic forms', () => {
    const eig3 = eigen3x3([
      [2, 0, 0],
      [0, 0, 0],
      [0, 0, -1],
    ])
    expect(eig3.kind).toBe('all-real')
    const vals = eig3.eigenvalues.map((e) => e.re)
    expect(vals[0]).toBeCloseTo(2, 9)
    expect(vals[1]).toBeCloseTo(0, 9)
    expect(vals[2]).toBeCloseTo(-1, 9)

    expect(
      quadraticFormClassify([
        [1, 0],
        [0, -2],
      ]).definiteness,
    ).toBe('indefinite')
    expect(
      quadraticFormClassify([
        [3, 0],
        [0, 0],
      ]).definiteness,
    ).toBe('positive-semidefinite')
  })

  it('computes cross product, similarity P^-1 A P, Gram-Schmidt QR, and bilinear forms', () => {
    const cp = crossProduct3D([1, 0, 0], [0, 1, 0])
    expect(cp).toEqual([0, 0, 1])

    const A = [
      [1.5, 0.5],
      [0.5, 1.5],
    ]
    const P = [
      [1, 1],
      [1, -1],
    ]
    const AB = similarityTransform2x2(A, P)!
    expect(AB[0][0]).toBeCloseTo(2, 6)
    expect(AB[0][1]).toBeCloseTo(0, 6)
    expect(AB[1][0]).toBeCloseTo(0, 6)
    expect(AB[1][1]).toBeCloseTo(1, 6)

    const gs = gramSchmidt([
      [2, 0],
      [1, 3],
    ])
    expect(gs.linearlyIndependent).toBe(true)
    expect(dotProduct(gs.orthonormal[0], gs.orthonormal[1])).toBeCloseTo(0, 6)
    expect(Math.hypot(...gs.orthonormal[1])).toBeCloseTo(1, 6)

    const gsDep = gramSchmidt([
      [2, 1],
      [-2, -1],
    ])
    expect(gsDep.linearlyIndependent).toBe(false)

    expect(
      evalBilinearForm(
        [1, 2],
        [
          [2, 0],
          [0, 3],
        ],
        [3, 1],
      ),
    ).toBe(12)
  })
})

describe('calculus safe parser and Simpson quadrature', () => {
  it('handles incomplete expressions safely without throwing', () => {
    const bad = compileSafeExpr('sin(', 'x')
    expect(bad.fn).toBeNull()
    expect(bad.error).toBeTruthy()
  })

  it('integrates planar area and cylindrical shell volume accurately', () => {
    const f = compileSafeExpr('3*x - x^2', 'x').fn!
    const g = compileSafeExpr('x', 'x').fn!
    const area = simpsonIntegral((x) => Math.abs(f(x) - g(x)), 0, 2, 400)
    expect(area).toBeCloseTo(4 / 3, 5)

    const shell = computeCylindricalShellMetrics(1, 2, 0.1)
    expect(shell.dV).toBeCloseTo(2 * Math.PI * 1 * 2 * 0.1, 6)

    expect(exprToLatex('3*x - x^2')).toContain('3 x')
    expect(exprToLatex('p*sqrt(max(0, x))')).toContain('\\sqrt{x}')
    expect(exprToLatex('p*sqrt(max(0, x))')).not.toContain('max')
  })
})

describe('optimization, series/ODE, probability, discrete, and PDE engines', () => {
  it('detects gradient descent convergence, saddle stagnation, and divergence', () => {
    const bowl = (x: number, y: number) => x * x + y * y
    expect(runGradientDescent(bowl, 2, 2, 0.2, 40).status).toBe('converged')
    expect(runGradientDescent(bowl, 2, 2, 1.5, 40).status).toBe('diverged')

    const saddle = (x: number, y: number) => x * x - y * y
    expect(runGradientDescent(saddle, 0, 0, 0.2, 20).status).toBe(
      'saddle-stagnation',
    )
  })

  it('distinguishes conservative vs rotational closed-loop path integrals', () => {
    const xFn = (t: number) => Math.cos(t)
    const yFn = (t: number) => Math.sin(t)
    const cons = computePathIntegral(
      xFn,
      yFn,
      (x) => x,
      (_x, y) => y,
      () => 1,
      0,
      2 * Math.PI,
    )
    expect(Math.abs(cons.lineWork)).toBeLessThan(1e-3)

    const vortex = computePathIntegral(
      xFn,
      yFn,
      (_x, y) => -y,
      (x) => x,
      () => 1,
      0,
      2 * Math.PI,
    )
    expect(vortex.lineWork).toBeCloseTo(2 * Math.PI, 2)
  })

  it('verifies RK4 accuracy, M/M/1 explosion, Dihedral non-abelian, Dijkstra, Lp, and Wave CFL', () => {
    const rk4 = solveScalarOde((_t, y) => -y, 0, 1, 0.1, 1, 'rk4')
    expect(rk4[rk4.length - 1].y).toBeCloseTo(Math.exp(-1), 5)

    expect(simulateMM1Queue(1.2, 1.0, 40).theoreticalL).toBeNull()
    expect(buildGroup('D', 3).isAbelian).toBe(false)
    expect(buildGroup('Z', 5).isAbelian).toBe(true)

    const sp = runDijkstra(4, [
      { u: 0, v: 1, w: 1 },
      { u: 1, v: 2, w: 2 },
      { u: 0, v: 2, w: 10 },
      { u: 2, v: 3, w: 1 },
    ])
    expect(sp.distances[3]).toBe(4)

    expect(lpNorm(1, 1, 1)).toBeCloseTo(2, 6)
    const unstableWave = solveWave1D(40, 30, 1.25)
    expect(Math.max(...unstableWave[unstableWave.length - 1].map(Math.abs))).toBeGreaterThan(2)
  })
})
