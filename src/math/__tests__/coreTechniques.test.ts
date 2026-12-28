import { describe, expect, it } from 'vitest'
import katex from 'katex'
import {
  solvePartialFractions,
  evaluateImproperPIntegral,
  evalTaylorPoly,
  taylorLagrangeBound,
} from '../calculusTechniques'
import {
  complexRootsOfUnity,
  computeRrefSteps,
  det3x3Cofactors,
  svd2x2,
} from '../linearAlgebraCore'
import {
  classifyHessian,
  classifyLinearSystem2x2,
  evalParametricCurve,
  evalSurfacePartial,
  solveForcedOscillator,
} from '../multivarOde'
import {
  evalBanachCobweb,
  evalGlobalExtremaPreset,
  evalHigherPartialPreset,
  evalImplicitPreset,
  evalJordan2x2,
  evalLeibnizMix,
  evalLeibnizPreset,
  evalMultivarLimitPreset,
  evalSequencePreset,
  evalUniformConvPreset,
  evalVectorField2D,
  extractImplicitContourSegments,
  findLagrangeMvtPoint,
  leibnizIntegralNumeric,
  lineIntegral2D,
  snapPointToImplicitCurve,
  solveLeastSquaresLine,
  wallisIntegral,
} from '../hustCalcExtras'

describe('Year 1-2 core math engines', () => {
  it('solves distinct linear partial fractions accurately and reconstructs original rational value', () => {
    const res = solvePartialFractions({
      caseType: 'distinct-linear',
      P: 0,
      Q: 5,
      R: 1,
      r1: 1,
      r2: -2,
      c: 1,
    })
    expect(res.valid).toBe(true)
    expect(res.coefficients.A).toBeCloseTo(2, 6)
    expect(res.coefficients.B).toBeCloseTo(3, 6)

    for (const x of [-4, -0.5, 0, 2.5, 5]) {
      const sum = res.evalParts.reduce((acc, p) => acc + p.fn(x), 0)
      expect(sum).toBeCloseTo(res.evalOriginal(x), 6)
    }
    expect(() => katex.renderToString(res.decomposedLatex, { throwOnError: true, strict: false })).not.toThrow()
    expect(() => katex.renderToString(res.antiderivativeLatex, { throwOnError: true, strict: false })).not.toThrow()
  })

  it('solves repeated linear partial fractions accurately', () => {
    const res = solvePartialFractions({
      caseType: 'repeated-linear',
      P: 1,
      Q: 2,
      R: 3,
      r1: 1,
      r2: -1,
      c: 1,
    })
    expect(res.valid).toBe(true)
    for (const x of [-3, 0, 2, 4]) {
      const sum = res.evalParts.reduce((acc, p) => acc + p.fn(x), 0)
      expect(sum).toBeCloseTo(res.evalOriginal(x), 6)
    }
  })

  it('solves irreducible quadratic partial fractions accurately', () => {
    const res = solvePartialFractions({
      caseType: 'irreducible-quadratic',
      P: 2,
      Q: -1,
      R: 4,
      r1: 1,
      r2: 0,
      c: 2,
    })
    expect(res.valid).toBe(true)
    for (const x of [-2, 0, 2.5, 4]) {
      const sum = res.evalParts.reduce((acc, p) => acc + p.fn(x), 0)
      expect(sum).toBeCloseTo(res.evalOriginal(x), 6)
    }
  })

  it('evaluates improper p-integral convergence thresholds correctly', () => {
    expect(evaluateImproperPIntegral(2, 10, 'type1').converges).toBe(true)
    expect(evaluateImproperPIntegral(2, 10, 'type1').value).toBeCloseTo(1, 6)
    expect(evaluateImproperPIntegral(1, 10, 'type1').converges).toBe(false)
    expect(evaluateImproperPIntegral(0.5, 0.01, 'type2').converges).toBe(true)
    expect(evaluateImproperPIntegral(0.5, 0.01, 'type2').value).toBeCloseTo(2, 6)
    expect(evaluateImproperPIntegral(1.5, 0.01, 'type2').converges).toBe(false)
  })

  it('computes accurate Taylor polynomials and valid Lagrange bounds', () => {
    const approx = evalTaylorPoly('sin', 0.5, 7)
    expect(Math.abs(Math.sin(0.5) - approx)).toBeLessThanOrEqual(taylorLagrangeBound('sin', 0.5, 7))
  })

  it('computes RREF steps, rank, and nullity correctly', () => {
    const unique = computeRrefSteps([
      [2, 1, -1, 8],
      [-3, -1, 2, -11],
      [-2, 1, 2, -3],
    ], 3)
    expect(unique.rank).toBe(3)
    expect(unique.nullity).toBe(0)
    expect(unique.rref[0][3]).toBeCloseTo(2, 5)
    expect(unique.rref[1][3]).toBeCloseTo(3, 5)
    expect(unique.rref[2][3]).toBeCloseTo(-1, 5)

    const dep = computeRrefSteps([
      [1, 2, 1, 4],
      [2, 4, 3, 9],
      [3, 6, 4, 13],
    ], 3)
    expect(dep.rank).toBe(2)
    expect(dep.nullity).toBe(1)
  })

  it('computes 3x3 cofactor determinant accurately', () => {
    const singular = det3x3Cofactors([
      [1, 2, 3],
      [4, 5, 6],
      [7, 8, 9],
    ])
    expect(singular.det).toBeCloseTo(0, 6)

    const diag = det3x3Cofactors([
      [2, 0, 0],
      [0, -3, 0],
      [0, 0, 4],
    ])
    expect(diag.det).toBeCloseTo(-24, 6)
  })

  it('reconstructs arbitrary 2x2 matrices from SVD factors U Σ V^T', () => {
    const A = [
      [1.8, 0.7],
      [0.4, 1.1],
    ]
    const { U, S, Vt } = svd2x2(A[0][0], A[0][1], A[1][0], A[1][1])
    expect(S[0]).toBeGreaterThanOrEqual(S[1])

    const recon = [
      [
        U[0][0] * S[0] * Vt[0][0] + U[0][1] * S[1] * Vt[1][0],
        U[0][0] * S[0] * Vt[0][1] + U[0][1] * S[1] * Vt[1][1],
      ],
      [
        U[1][0] * S[0] * Vt[0][0] + U[1][1] * S[1] * Vt[1][0],
        U[1][0] * S[0] * Vt[0][1] + U[1][1] * S[1] * Vt[1][1],
      ],
    ]
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 2; c++) {
        expect(recon[r][c]).toBeCloseTo(A[r][c], 5)
      }
    }
  })

  it('computes n-th roots of unity summing to zero', () => {
    const roots = complexRootsOfUnity(5, 1, 0)
    expect(roots).toHaveLength(5)
    const sumRe = roots.reduce((a, r) => a + r.re, 0)
    const sumIm = roots.reduce((a, r) => a + r.im, 0)
    expect(sumRe).toBeCloseTo(0, 6)
    expect(sumIm).toBeCloseTo(0, 6)
  })

  it('computes symmetric mixed partial derivatives, Hessian tests, resonance, ODE systems, and circle curvature', () => {
    const w = evalSurfacePartial('wave', 0.7, 1.1)
    expect(w.fxy).toBeCloseTo(w.fyx, 8)

    expect(classifyHessian(2, 0, 2).label).toBe('Local Minimum')
    expect(classifyHessian(-2, 0, -2).label).toBe('Local Maximum')
    expect(classifyHessian(1, 2, 1).label).toBe('Saddle Point')
    expect(classifyHessian(1, 1, 1).label).toBe('Degenerate (Test Inconclusive)')

    const resAtT10 = solveForcedOscillator(0, 2, 2, 2, 10.2)
    expect(resAtT10.isNearResonance).toBe(true)
    expect(resAtT10.resonanceGain).toBe(Infinity)

    expect(classifyLinearSystem2x2(1, 0, 0, -1).classification).toBe('Saddle Point (Unstable)')
    expect(classifyLinearSystem2x2(0, -1, 1, 0).classification).toBe('Center (Neutrally Stable)')
    expect(classifyLinearSystem2x2(-0.5, -1, 1, -0.5).classification).toBe('Stable Spiral')

    const c = evalParametricCurve('circle', 0.8, 2)
    expect(c.curvature).toBeCloseTo(0.5, 4)
  })

  it('verifies HUST MI1111E / MI1121E exam engines (Leibniz, IFT, MVT, Wallis, Leibniz integral rule)', () => {
    const lb = evalLeibnizPreset('exp-linear-partial', 10, 0)
    expect(lb.evalDn(0)).toBeCloseTo(11, 6)
    expect(lb.evalDn(1)).toBeCloseTo(12 * Math.E, 6)

    const ift = evalImplicitPreset('hust-arctan', -1, 0)
    expect(ift.F).toBeCloseTo(0, 6)
    expect(ift.Fx).toBeCloseTo(-3, 6)
    expect(ift.Fy).toBeCloseTo(2, 6)
    expect(ift.dydx).toBeCloseTo(1.5, 6)
    expect(ift.isNonDegenerate).toBe(true)

    const segs = extractImplicitContourSegments(
      (x, y) => evalImplicitPreset('hust-arctan', x, y).F,
      -3,
      3,
      -3,
      3,
    )
    expect(segs.length).toBeGreaterThan(10)

    const c = findLagrangeMvtPoint((x) => x * x, (x) => 2 * x, 0, 2)
    expect(c).toBeCloseTo(1, 2)

    expect(wallisIntegral(4)).toBeCloseTo((3 * Math.PI) / 16, 6)
    expect(wallisIntegral(3)).toBeCloseTo(2 / 3, 6)

    const h = 1e-4
    const numDeriv = (leibnizIntegralNumeric(1.2 + h).value - leibnizIntegralNumeric(1.2 - h).value) / (2 * h)
    expect(leibnizIntegralNumeric(1.2).totalDeriv).toBeCloseTo(numDeriv, 3)
  })

  it('verifies Higher-Order Partials, Peano counterexample, Taylor1/2, Conservative Curl/Line Integrals, and Least Squares', () => {
    const wave = evalHigherPartialPreset('trig-wave', 0.4, 0.3, 0.2, 0.1)
    expect(wave.fxy).toBeCloseTo(wave.fyx, 8)
    expect(wave.schwarzHolds).toBe(true)
    expect(wave.evalTaylor1(0.4, 0.3)).toBeCloseTo(wave.f, 8)
    expect(wave.evalTaylor2(0.6, 0.4)).toBeCloseTo(wave.taylor2, 6)

    const bump = evalHigherPartialPreset('gaussian-bump', 0, 0, 0.1, 0.1)
    expect(bump.f).toBeCloseTo(2, 6)
    expect(bump.fxx).toBeCloseTo(-2, 6)
    expect(bump.fyy).toBeCloseTo(-2, 6)

    const peano = evalHigherPartialPreset('peano', 0, 0, 0.1, 0.1)
    expect(peano.fxy).toBe(-1)
    expect(peano.fyx).toBe(1)
    expect(peano.schwarzHolds).toBe(false)

    // Path independence for conservative-poly from (0,0) to (1,1): φ(1,1) - φ(0,0) = 3
    const c1 = lineIntegral2D('conservative-poly', (t) => [t, t], 200)
    const c2 = lineIntegral2D('conservative-poly', (t) => [t, t * t], 200)
    expect(c1).toBeCloseTo(3, 3)
    expect(c2).toBeCloseTo(3, 3)
    expect(evalVectorField2D('vortex', 0, 0).curl).toBe(2)

    const v1 = lineIntegral2D('vortex', (t) => [t, t], 200)
    const v2 = lineIntegral2D('vortex', (t) => [t, t * t], 200)
    expect(Math.abs(v1 - v2)).toBeGreaterThan(0.1)

    const fit = solveLeastSquaresLine([
      [-1.5, 0.2],
      [-0.5, 0.9],
      [0.5, 1.8],
      [1.5, 2.2],
    ])
    expect(fit.orthoDot0).toBeCloseTo(0, 8)
    expect(fit.orthoDot1).toBeCloseTo(0, 8)
  })

  it('verifies German Analysis 1-2 & Lineare Algebra 2 engines (Sequences, Uniform Conv, Banach, Jordan/CH)', () => {
    const alt = evalSequencePreset('alt-harmonic', 20, 0.1)
    expect(alt.converges).toBe(true)
    expect(alt.firstNInsideEps).toBe(11)

    const harm = evalSequencePreset('harmonic-div', 20, 0.1)
    expect(harm.converges).toBe(false)

    const xn = evalUniformConvPreset('xn-power', 10)
    expect(xn.uniform).toBe(false)
    expect(xn.supError).toBe(1)

    const sn = evalUniformConvPreset('sin-over-n', 10)
    expect(sn.uniform).toBe(true)
    expect(sn.supError).toBeCloseTo(0.1, 6)

    const bfp = evalBanachCobweb('linear-contraction', 0, 12, 0.5)
    expect(bfp.fixedPoint).toBeCloseTo(2, 6)
    expect(bfp.actualError!).toBeLessThanOrEqual(bfp.aPrioriBound! + 1e-9)

    const j = evalJordan2x2(2, 2, 1, 3)
    expect(j.isDefective).toBe(true)
    expect(j.chResidualNorm).toBeCloseTo(0, 8)
    expect(j.Ak[0][1]).toBeCloseTo(12, 6)
  })

  it('verifies Leibniz 2-slot mixer, multivariable limits, global extrema, curve snapping, and RREF det tracking', () => {
    // (x^2 * e^x)^(3) = x^2 e^x + 6x e^x + 6 e^x at x=0 -> 6
    const mix = evalLeibnizMix('x2', 'exp', 3)
    expect(mix.evalDn(0)).toBeCloseTo(6, 6)
    expect(mix.terms.filter((t) => t.alive)).toHaveLength(3)
    expect(mix.terms[3].alive).toBe(false)

    // (x * sin x)^(2) = -x sin x + 2 cos x at x=0 -> 2
    const xsin = evalLeibnizMix('x', 'sin', 2)
    expect(xsin.evalDn(0)).toBeCloseTo(2, 6)
    expect(xsin.terms.filter((t) => t.alive)).toHaveLength(2)

    // Multivariable limits & differentiability
    const sr = evalMultivarLimitPreset('saddle-ratio')
    expect(sr.limitExists).toBe(false)
    expect(sr.limitAlongLine(1)).toBeCloseTo(0.5, 6)
    expect(sr.limitAlongLine(-1)).toBeCloseTo(-0.5, 6)

    const pt = evalMultivarLimitPreset('parabola-trap')
    expect(pt.limitExists).toBe(false)
    expect(pt.limitAlongLine(5)).toBe(0)
    expect(pt.limitAlongParabola(1)).toBeCloseTo(0.5, 6)

    const sq = evalMultivarLimitPreset('squeeze-cont')
    expect(sq.limitExists).toBe(true)
    expect(sq.continuousAtOrigin).toBe(true)

    const pnd = evalMultivarLimitPreset('partials-not-diff')
    expect(pnd.partialsExistAtOrigin).toBe(true)
    expect(pnd.differentiableAtOrigin).toBe(false)

    // Global extrema on closed bounded domains
    const tri = evalGlobalExtremaPreset('triangle-cubic')
    expect(tri.globalMax.z).toBeGreaterThan(tri.globalMin.z)
    expect(tri.globalMax.kind).toBe('interior')

    // Implicit curve Newton snapping
    for (const preset of ['circle', 'tilted-ellipse', 'folium', 'hust-arctan'] as const) {
      const start: [number, number] =
        preset === 'circle' ? [1.2, 1.3] : preset === 'tilted-ellipse' ? [1.2, 0.9] : preset === 'folium' ? [1.3, 1.6] : [-0.9, 0.1]
      const [sx, sy] = snapPointToImplicitCurve(preset, start[0], start[1])
      expect(Math.abs(evalImplicitPreset(preset, sx, sy).F)).toBeLessThan(1e-4)
    }

    // RREF determinant tracking: detCurrent == cumulativeScale * detOriginal at every step
    const r2 = computeRrefSteps(
      [
        [0, 2, 4],
        [2, 1, 5],
      ],
      2,
    )
    expect(r2.detOriginal).toBeCloseTo(-4, 6)
    for (const st of r2.steps) {
      expect(st.detCurrent).toBeCloseTo(st.cumulativeScale * r2.detOriginal, 5)
    }
    expect(r2.steps.some((s) => s.opType === 'swap' && s.detFactor === -1)).toBe(true)
    expect(r2.steps.some((s) => s.opType === 'scale')).toBe(true)

    const r3 = computeRrefSteps(
      [
        [2, 1, -1, 8],
        [-3, -1, 2, -11],
        [-2, 1, 2, -3],
      ],
      3,
    )
    for (const st of r3.steps) {
      expect(st.detCurrent).toBeCloseTo(st.cumulativeScale * r3.detOriginal, 4)
    }
    expect(r3.steps.some((s) => s.opType === 'shear' && s.detFactor === 1)).toBe(true)
  })
})
