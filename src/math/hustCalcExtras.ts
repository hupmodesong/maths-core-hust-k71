/**
 * Pure math engines for HUST MI1111E / MI1121E seminar & exam topics:
 * - Leibniz's Rule for n-th derivatives and n-th partial derivatives
 * - Implicit Function Theorem checker & marching-squares contour extractor
 * - Lagrange MVT root finder
 * - Wallis / trig reduction integral evaluator
 * - Leibniz integral rule (differentiation under the integral sign)
 */

export type LeibnizPresetId = 'exp-linear-partial' | 'quad-exp' | 'linear-sin' | 'log-linear'

export interface LeibnizTerm {
  k: number
  binom: string
  uDeriv: string
  vDeriv: string
  termLatex: string
  alive: boolean
}

export interface LeibnizEvalResult {
  fnLatex: string
  targetLatex: string
  resultLatex: string
  evalF: (x: number) => number
  evalDn: (x: number) => number
  terms: LeibnizTerm[]
  note: string
}

function factorial(k: number): number {
  let out = 1
  for (let i = 2; i <= k; i++) out *= i
  return out
}

export function evalLeibnizPreset(
  presetId: LeibnizPresetId,
  nRaw: number,
  yFixed = 0,
): LeibnizEvalResult {
  const n = Math.max(1, Math.min(20, Math.round(nRaw)))

  if (presetId === 'exp-linear-partial') {
    const eY = Math.exp(3 * yFixed)
    return {
      fnLatex: 'f(x,y) = (x+1)e^{x+3y}',
      targetLatex: `\\frac{\\partial^{${n}} f}{\\partial x^{${n}}}(x,y)`,
      resultLatex: `(x + ${n + 1})e^{x+3y}`,
      evalF: (x) => (x + 1) * Math.exp(x) * eY,
      evalDn: (x) => (x + n + 1) * Math.exp(x) * eY,
      terms: [
        { k: 0, binom: `\\binom{${n}}{0} = 1`, uDeriv: 'x+1', vDeriv: 'e^{x+3y}', termLatex: '(x+1)e^{x+3y}', alive: true },
        { k: 1, binom: `\\binom{${n}}{1} = ${n}`, uDeriv: '1', vDeriv: 'e^{x+3y}', termLatex: `${n}e^{x+3y}`, alive: true },
        { k: 2, binom: `\\binom{${n}}{2}`, uDeriv: '0', vDeriv: 'e^{x+3y}', termLatex: '0', alive: false },
      ],
      note: `Freeze y (so e^{3y} is constant). Because u(x) = x+1 is degree 1, all terms with k ≥ 2 vanish!`,
    }
  }

  if (presetId === 'quad-exp') {
    const a = 2
    const aN = Math.pow(a, n)
    const c1 = 2 * n * Math.pow(a, n - 1)
    const c0 = n >= 2 ? n * (n - 1) * Math.pow(a, n - 2) : 0
    return {
      fnLatex: 'f(x) = x^2 e^{2x}',
      targetLatex: `f^{(${n})}(x)`,
      resultLatex: `(${aN}x^2 + ${c1}x + ${c0})e^{2x}`,
      evalF: (x) => x * x * Math.exp(a * x),
      evalDn: (x) => (aN * x * x + c1 * x + c0) * Math.exp(a * x),
      terms: [
        { k: 0, binom: '1', uDeriv: 'x^2', vDeriv: `2^{${n}}e^{2x}`, termLatex: `${aN}x^2 e^{2x}`, alive: true },
        { k: 1, binom: `${n}`, uDeriv: '2x', vDeriv: `2^{${n - 1}}e^{2x}`, termLatex: `${c1}x e^{2x}`, alive: true },
        { k: 2, binom: `${(n * (n - 1)) / 2}`, uDeriv: '2', vDeriv: n >= 2 ? `2^{${n - 2}}e^{2x}` : '0', termLatex: `${c0}e^{2x}`, alive: n >= 2 },
        { k: 3, binom: `\\binom{${n}}{3}`, uDeriv: '0', vDeriv: `2^{${Math.max(0, n - 3)}}e^{2x}`, termLatex: '0', alive: false },
      ],
      note: 'Because u(x) = x² is degree 2, only k = 0, 1, 2 survive in Leibniz’s sum.',
    }
  }

  if (presetId === 'linear-sin') {
    return {
      fnLatex: 'f(x) = x\\sin x',
      targetLatex: `f^{(${n})}(x)`,
      resultLatex: `x\\sin\\!\\left(x + \\frac{${n}\\pi}{2}\\right) + ${n}\\sin\\!\\left(x + \\frac{${n - 1}\\pi}{2}\\right)`,
      evalF: (x) => x * Math.sin(x),
      evalDn: (x) => x * Math.sin(x + (n * Math.PI) / 2) + n * Math.sin(x + ((n - 1) * Math.PI) / 2),
      terms: [
        { k: 0, binom: '1', uDeriv: 'x', vDeriv: `\\sin(x + ${n}\\pi/2)`, termLatex: `x\\sin(x + ${n}\\pi/2)`, alive: true },
        { k: 1, binom: `${n}`, uDeriv: '1', vDeriv: `\\sin(x + ${n - 1}\\pi/2)`, termLatex: `${n}\\sin(x + ${n - 1}\\pi/2)`, alive: true },
        { k: 2, binom: `\\binom{${n}}{2}`, uDeriv: '0', vDeriv: `\\sin(x + ${Math.max(0, n - 2)}\\pi/2)`, termLatex: '0', alive: false },
      ],
      note: 'Each derivative of sin(x) simply advances its phase by +π/2.',
    }
  }

  // log-linear: ln(1 + x)
  const sign = (n - 1) % 2 === 0 ? 1 : -1
  const coeff = sign * factorial(Math.min(n - 1, 10))
  return {
    fnLatex: 'f(x) = \\ln(1+x)',
    targetLatex: `f^{(${n})}(x)`,
    resultLatex: `${sign < 0 ? '-' : ''}\\frac{(${n - 1})!}{(1+x)^{${n}}}`,
    evalF: (x) => (x > -0.95 ? Math.log(1 + x) : NaN),
    evalDn: (x) => (x > -0.95 ? coeff / Math.pow(1 + x, Math.min(n, 11)) : NaN),
    terms: [
      { k: 0, binom: '—', uDeriv: '\\ln(1+x)', vDeriv: '(1+x)^{-1}', termLatex: `${sign < 0 ? '-' : ''}(${n - 1})!(1+x)^{-${n}}`, alive: true },
    ],
    note: 'Classic factorial pattern directly underlying the Maclaurin series of ln(1+x).',
  }
}

export type ImplicitPresetId = 'hust-arctan' | 'exp-implicit' | 'folium' | 'ellipse'

export interface ImplicitEvalResult {
  F: number
  Fx: number
  Fy: number
  dydx: number
  isNonDegenerate: boolean
}

export interface ImplicitPresetMeta {
  id: ImplicitPresetId
  label: string
  latex: string
  defaultPt: [number, number]
  fxLatex: string
  fyLatex: string
  domain: [number, number, number, number]
}

export const IMPLICIT_PRESETS: ImplicitPresetMeta[] = [
  {
    id: 'hust-arctan',
    label: 'HUST Exam: arctan(y+x+1)+x²y−4x−4=0',
    latex: '\\arctan(y+x+1) + x^2y - 4x - 4 = 0',
    defaultPt: [-1, 0],
    fxLatex: 'F_x = \\frac{1}{(y+x+1)^2+1} + 2xy - 4',
    fyLatex: 'F_y = \\frac{1}{(y+x+1)^2+1} + x^2 > 0',
    domain: [-3.5, 3.5, -3.5, 3.5],
  },
  {
    id: 'exp-implicit',
    label: 'Exponential: eʸ + xy − e = 0',
    latex: 'e^y + xy - e = 0',
    defaultPt: [0, 1],
    fxLatex: 'F_x = y',
    fyLatex: 'F_y = e^y + x',
    domain: [-3, 3.5, -2.5, 3],
  },
  {
    id: 'folium',
    label: 'Folium: x³ + y³ − 3xy = 0',
    latex: 'x^3 + y^3 - 3xy = 0',
    defaultPt: [1.5, 1.5],
    fxLatex: 'F_x = 3x^2 - 3y',
    fyLatex: 'F_y = 3y^2 - 3x',
    domain: [-2.8, 2.8, -2.8, 2.8],
  },
  {
    id: 'ellipse',
    label: 'Ellipse: x²/4 + y² − 1 = 0',
    latex: '\\frac{x^2}{4} + y^2 - 1 = 0',
    defaultPt: [1, Math.sqrt(3) / 2],
    fxLatex: 'F_x = x/2',
    fyLatex: 'F_y = 2y',
    domain: [-3, 3, -2.2, 2.2],
  },
]

export function evalImplicitPreset(
  presetId: ImplicitPresetId,
  x: number,
  y: number,
): ImplicitEvalResult {
  let F = 0
  let Fx = 0
  let Fy = 0

  if (presetId === 'hust-arctan') {
    const u = y + x + 1
    const d = 1 / (u * u + 1)
    F = Math.atan(u) + x * x * y - 4 * x - 4
    Fx = d + 2 * x * y - 4
    Fy = d + x * x
  } else if (presetId === 'exp-implicit') {
    const ey = Math.exp(Math.min(12, y))
    F = ey + x * y - Math.E
    Fx = y
    Fy = ey + x
  } else if (presetId === 'folium') {
    F = x * x * x + y * y * y - 3 * x * y
    Fx = 3 * x * x - 3 * y
    Fy = 3 * y * y - 3 * x
  } else {
    F = (x * x) / 4 + y * y - 1
    Fx = x / 2
    Fy = 2 * y
  }

  const isNonDegenerate = Math.abs(Fy) > 1e-4
  return {
    F,
    Fx,
    Fy,
    dydx: isNonDegenerate ? -Fx / Fy : Infinity,
    isNonDegenerate,
  }
}

/**
 * Clean marching-squares segment extractor for arbitrary implicit curves F(x, y) = 0.
 */
export function extractImplicitContourSegments(
  evalF: (x: number, y: number) => number,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
  cols = 56,
  rows = 42,
): [number, number, number, number][] {
  const dx = (xMax - xMin) / cols
  const dy = (yMax - yMin) / rows
  const grid: number[][] = []
  for (let r = 0; r <= rows; r++) {
    const row: number[] = []
    const y = yMin + r * dy
    for (let c = 0; c <= cols; c++) {
      row.push(evalF(xMin + c * dx, y))
    }
    grid.push(row)
  }

  const interp = (p1: number, p2: number, v1: number, v2: number) => {
    const denom = v2 - v1
    if (Math.abs(denom) < 1e-12) return 0.5 * (p1 + p2)
    return p1 + ((-v1) / denom) * (p2 - p1)
  }

  const segs: [number, number, number, number][] = []
  for (let r = 0; r < rows; r++) {
    const y0 = yMin + r * dy
    const y1 = y0 + dy
    for (let c = 0; c < cols; c++) {
      const x0 = xMin + c * dx
      const x1 = x0 + dx
      const v00 = grid[r][c]
      const v10 = grid[r][c + 1]
      const v11 = grid[r + 1][c + 1]
      const v01 = grid[r + 1][c]
      if (!Number.isFinite(v00 + v10 + v11 + v01)) continue

      const pts: [number, number][] = []
      if ((v00 < 0) !== (v10 < 0)) pts.push([interp(x0, x1, v00, v10), y0])
      if ((v10 < 0) !== (v11 < 0)) pts.push([x1, interp(y0, y1, v10, v11)])
      if ((v11 < 0) !== (v01 < 0)) pts.push([interp(x0, x1, v01, v11), y1])
      if ((v01 < 0) !== (v00 < 0)) pts.push([x0, interp(y0, y1, v00, v01)])

      if (pts.length === 2) {
        segs.push([pts[0][0], pts[0][1], pts[1][0], pts[1][1]])
      } else if (pts.length === 4) {
        segs.push([pts[0][0], pts[0][1], pts[1][0], pts[1][1]])
        segs.push([pts[2][0], pts[2][1], pts[3][0], pts[3][1]])
      }
    }
  }
  return segs
}

export function findLagrangeMvtPoint(
  fn: (x: number) => number,
  dfn: (x: number) => number,
  a: number,
  b: number,
): number {
  const slope = (fn(b) - fn(a)) / Math.max(1e-6, b - a)
  let bestC = 0.5 * (a + b)
  let bestErr = Infinity
  for (let i = 1; i < 400; i++) {
    const x = a + (i / 400) * (b - a)
    const err = Math.abs(dfn(x) - slope)
    if (err < bestErr) {
      bestErr = err
      bestC = x
    }
  }
  return bestC
}

/** Exact Wallis integral ∫_0^(π/2) sin^n(x) dx via reduction I_n = ((n-1)/n) I_(n-2). */
export function wallisIntegral(nRaw: number): number {
  const n = Math.max(0, Math.round(nRaw))
  if (n === 0) return Math.PI / 2
  if (n === 1) return 1
  return ((n - 1) / n) * wallisIntegral(n - 2)
}

/**
 * Evaluates I(α) = ∫_0^α e^(-α x) dx and breaks down its Leibniz derivative:
 * I'(α) = f(α, α) * 1 + ∫_0^α (-x e^(-α x)) dx.
 */
export function leibnizIntegralNumeric(alpha: number): {
  value: number
  boundaryTerm: number
  interiorTerm: number
  totalDeriv: number
} {
  const a = Math.max(0.1, alpha)
  const N = 300
  const dx = a / N
  let val = 0
  let interior = 0
  for (let i = 0; i <= N; i++) {
    const w = i === 0 || i === N ? 0.5 : 1
    const x = i * dx
    const f = Math.exp(-a * x)
    val += w * f * dx
    interior += w * (-x * f) * dx
  }
  const boundary = Math.exp(-a * a)
  return {
    value: val,
    boundaryTerm: boundary,
    interiorTerm: interior,
    totalDeriv: boundary + interior,
  }
}

/* -------------------------------------------------------------------------- */
/* Higher-Order Partial Derivatives & Differentials (MI1121E)                 */
/* -------------------------------------------------------------------------- */

export type HigherPartialPresetId = 'hust-exp' | 'poly-cubic' | 'trig-wave' | 'peano'

export interface HigherPartialEvalResult {
  label: string
  latex: string
  f: number
  fx: number
  fy: number
  fxx: number
  fxy: number
  fyx: number
  fyy: number
  df: number
  d2f: number
  taylor1: number
  taylor2: number
  schwarzHolds: boolean
  evalAt: (x: number, y: number) => number
  note: string
}

export function evalHigherPartialPreset(
  presetId: HigherPartialPresetId,
  x0: number,
  y0: number,
  dx: number,
  dy: number,
): HigherPartialEvalResult {
  const safeExp = (z: number) => Math.exp(Math.max(-10, Math.min(6, z)))

  if (presetId === 'hust-exp') {
    const evalAt = (x: number, y: number) => (x + 1) * safeExp(x + 3 * y)
    const e = safeExp(x0 + 3 * y0)
    const f = (x0 + 1) * e
    const fx = (x0 + 2) * e
    const fy = 3 * (x0 + 1) * e
    const fxx = (x0 + 3) * e
    const fxy = 3 * (x0 + 2) * e
    const fyx = fxy
    const fyy = 9 * (x0 + 1) * e
    const df = fx * dx + fy * dy
    const d2f = fxx * dx * dx + (fxy + fyx) * dx * dy + fyy * dy * dy
    return {
      label: 'HUST Exam: (x+1)e^(x+3y)',
      latex: 'f(x,y) = (x+1)e^{x+3y}',
      f,
      fx,
      fy,
      fxx,
      fxy,
      fyx,
      fyy,
      df,
      d2f,
      taylor1: f + df,
      taylor2: f + df + 0.5 * d2f,
      schwarzHolds: true,
      evalAt,
      note: 'Smooth C^∞ function: Schwarz’s theorem holds identically everywhere.',
    }
  }

  if (presetId === 'poly-cubic') {
    const evalAt = (x: number, y: number) => 0.25 * x * x * x * y * y + x * y
    const f = evalAt(x0, y0)
    const fx = 0.75 * x0 * x0 * y0 * y0 + y0
    const fy = 0.5 * x0 * x0 * x0 * y0 + x0
    const fxx = 1.5 * x0 * y0 * y0
    const fxy = 1.5 * x0 * x0 * y0 + 1
    const fyx = fxy
    const fyy = 0.5 * x0 * x0 * x0
    const df = fx * dx + fy * dy
    const d2f = fxx * dx * dx + (fxy + fyx) * dx * dy + fyy * dy * dy
    return {
      label: 'Polynomial: 0.25x³y² + xy',
      latex: 'f(x,y) = 0.25x^3 y^2 + xy',
      f,
      fx,
      fy,
      fxx,
      fxy,
      fyx,
      fyy,
      df,
      d2f,
      taylor1: f + df,
      taylor2: f + df + 0.5 * d2f,
      schwarzHolds: true,
      evalAt,
      note: 'All mixed partials match; third-order term ∂³f/∂x²∂y = 3xy.',
    }
  }

  if (presetId === 'trig-wave') {
    const evalAt = (x: number, y: number) => Math.sin(x) * Math.cos(y)
    const f = evalAt(x0, y0)
    const fx = Math.cos(x0) * Math.cos(y0)
    const fy = -Math.sin(x0) * Math.sin(y0)
    const fxx = -Math.sin(x0) * Math.cos(y0)
    const fxy = -Math.cos(x0) * Math.sin(y0)
    const fyx = fxy
    const fyy = -Math.sin(x0) * Math.cos(y0)
    const df = fx * dx + fy * dy
    const d2f = fxx * dx * dx + (fxy + fyx) * dx * dy + fyy * dy * dy
    return {
      label: 'Harmonic Wave: sin(x)cos(y)',
      latex: 'f(x,y) = \\sin x\\cos y',
      f,
      fx,
      fy,
      fxx,
      fxy,
      fyx,
      fyy,
      df,
      d2f,
      taylor1: f + df,
      taylor2: f + df + 0.5 * d2f,
      schwarzHolds: true,
      evalAt,
      note: 'Curvature changes sign smoothly across crests, troughs, and saddles.',
    }
  }

  // Peano counterexample: f(x,y) = xy(x^2 - y^2) / (x^2 + y^2), f(0,0) = 0
  const evalAt = (x: number, y: number) => {
    const r2 = x * x + y * y
    return r2 < 1e-10 ? 0 : (x * y * (x * x - y * y)) / r2
  }

  if (x0 * x0 + y0 * y0 < 1e-6) {
    return {
      label: 'Peano Counterexample (f_xy ≠ f_yx)',
      latex: 'f(x,y) = \\frac{xy(x^2-y^2)}{x^2+y^2}',
      f: 0,
      fx: 0,
      fy: 0,
      fxx: 0,
      fxy: -1,
      fyx: 1,
      fyy: 0,
      df: 0,
      d2f: 0,
      taylor1: 0,
      taylor2: 0,
      schwarzHolds: false,
      evalAt,
      note: 'At (0,0), mixed partials exist but are discontinuous: f_xy(0,0) = −1 ≠ +1 = f_yx(0,0).',
    }
  }

  const h = 1e-4
  const f = evalAt(x0, y0)
  const fx = (evalAt(x0 + h, y0) - evalAt(x0 - h, y0)) / (2 * h)
  const fy = (evalAt(x0, y0 + h) - evalAt(x0, y0 - h)) / (2 * h)
  const fxx = (evalAt(x0 + h, y0) - 2 * f + evalAt(x0 - h, y0)) / (h * h)
  const fyy = (evalAt(x0, y0 + h) - 2 * f + evalAt(x0, y0 - h)) / (h * h)
  const fxy =
    (evalAt(x0 + h, y0 + h) - evalAt(x0 + h, y0 - h) - evalAt(x0 - h, y0 + h) + evalAt(x0 - h, y0 - h)) /
    (4 * h * h)
  const fyx = fxy
  const df = fx * dx + fy * dy
  const d2f = fxx * dx * dx + (fxy + fyx) * dx * dy + fyy * dy * dy

  return {
    label: 'Peano Counterexample (f_xy ≠ f_yx)',
    latex: 'f(x,y) = \\frac{xy(x^2-y^2)}{x^2+y^2}',
    f,
    fx,
    fy,
    fxx,
    fxy,
    fyx,
    fyy,
    df,
    d2f,
    taylor1: f + df,
    taylor2: f + df + 0.5 * d2f,
    schwarzHolds: Math.abs(fxy - fyx) < 1e-3,
    evalAt,
    note: 'Away from (0,0), Peano’s function is C^∞ so Schwarz holds; return to (0,0) to see the jump.',
  }
}

/* -------------------------------------------------------------------------- */
/* Conservative Vector Fields, Potentials, Curl & Divergence (MI1121E)        */
/* -------------------------------------------------------------------------- */

export type VectorField2DPresetId = 'conservative-poly' | 'radial-source' | 'vortex' | 'shear-saddle'

export interface VectorField2DEval {
  P: number
  Q: number
  div: number
  curl: number
  conservative: boolean
  phi: number | null
}

export function evalVectorField2D(
  id: VectorField2DPresetId,
  x: number,
  y: number,
): VectorField2DEval {
  if (id === 'conservative-poly') {
    // F = (2xy + 1, x^2 + 3y^2), phi = x^2 y + x + y^3
    return {
      P: 2 * x * y + 1,
      Q: x * x + 3 * y * y,
      div: 2 * y + 6 * y,
      curl: 0,
      conservative: true,
      phi: x * x * y + x + y * y * y,
    }
  }
  if (id === 'radial-source') {
    // F = (x, y), phi = 0.5(x^2 + y^2)
    return {
      P: x,
      Q: y,
      div: 2,
      curl: 0,
      conservative: true,
      phi: 0.5 * (x * x + y * y),
    }
  }
  if (id === 'vortex') {
    // F = (-y, x), div = 0, curl = 2
    return {
      P: -y,
      Q: x,
      div: 0,
      curl: 2,
      conservative: false,
      phi: null,
    }
  }
  // shear-saddle: F = (y, 0), div = 0, curl = -1
  return {
    P: y,
    Q: 0,
    div: 0,
    curl: -1,
    conservative: false,
    phi: null,
  }
}

export function lineIntegral2D(
  id: VectorField2DPresetId,
  pathFn: (t: number) => [number, number],
  steps = 200,
): number {
  const dt = 1 / steps
  let sum = 0
  for (let i = 0; i < steps; i++) {
    const t0 = i * dt
    const t1 = (i + 1) * dt
    const [x0, y0] = pathFn(t0)
    const [x1, y1] = pathFn(t1)
    const xm = 0.5 * (x0 + x1)
    const ym = 0.5 * (y0 + y1)
    const { P, Q } = evalVectorField2D(id, xm, ym)
    sum += P * (x1 - x0) + Q * (y1 - y0)
  }
  return sum
}

/* -------------------------------------------------------------------------- */
/* Least Squares Normal Equations (MI1141E)                                   */
/* -------------------------------------------------------------------------- */

export interface LeastSquaresResult {
  c0: number
  c1: number
  residuals: number[]
  rss: number
  orthoDot0: number
  orthoDot1: number
}

export function solveLeastSquaresLine(points: [number, number][]): LeastSquaresResult {
  const n = points.length
  let s1 = 0
  let sx = 0
  let sxx = 0
  let sy = 0
  let sxy = 0
  for (const [x, y] of points) {
    s1 += 1
    sx += x
    sxx += x * x
    sy += y
    sxy += x * y
  }
  const det = s1 * sxx - sx * sx
  const c0 = Math.abs(det) < 1e-12 ? (n > 0 ? sy / n : 0) : (sxx * sy - sx * sxy) / det
  const c1 = Math.abs(det) < 1e-12 ? 0 : (s1 * sxy - sx * sy) / det

  const residuals: number[] = []
  let rss = 0
  let orthoDot0 = 0
  let orthoDot1 = 0
  for (const [x, y] of points) {
    const e = y - (c0 + c1 * x)
    residuals.push(e)
    rss += e * e
    orthoDot0 += e
    orthoDot1 += x * e
  }
  return { c0, c1, residuals, rss, orthoDot0, orthoDot1 }
}
