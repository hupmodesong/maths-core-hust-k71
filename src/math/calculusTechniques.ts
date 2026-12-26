/**
 * Pure math engines for Year 1 University Calculus I techniques:
 * - Exact Partial Fraction Decomposition (distinct linear, repeated linear, irreducible quadratic)
 * - Integration by Parts (LIATE tabular generator)
 * - Trigonometric Substitution generator
 * - L'Hôpital derivative-ratio evaluator
 * - Improper integral convergence & p-test numerical evaluator
 * - Taylor / Maclaurin polynomial & Lagrange remainder bound
 */

export type PartialFractionCase =
  | 'distinct-linear'
  | 'repeated-linear'
  | 'irreducible-quadratic'

export interface PartialFractionInput {
  caseType: PartialFractionCase
  /** Numerator coefficients P*x^2 + Q*x + R (for distinct-linear, P is ignored) */
  P: number
  Q: number
  R: number
  /** First real root r1 (factor x - r1) */
  r1: number
  /** Second real root r2 (for distinct/repeated linear) */
  r2: number
  /** Constant c > 0 in irreducible quadratic (x^2 + c^2) */
  c: number
}

export interface PartialFractionStep {
  title: string
  latex: string
  explanation: string
}

export interface PartialFractionResult {
  caseType: PartialFractionCase
  valid: boolean
  error?: string
  coefficients: { A: number; B: number; C: number }
  originalLatex: string
  decomposedLatex: string
  antiderivativeLatex: string
  steps: PartialFractionStep[]
  evalOriginal: (x: number) => number
  evalParts: { label: string; color: string; fn: (x: number) => number }[]
  asymptotes: number[]
}

function fmt(n: number): string {
  if (Math.abs(n) < 1e-9) return '0'
  const rounded = Math.round(n * 1000) / 1000
  if (Number.isInteger(rounded)) return String(rounded)
  return rounded.toFixed(3).replace(/\.?0+$/, '')
}

function fmtSigned(n: number, first = false): string {
  const s = fmt(Math.abs(n))
  if (first) return n < 0 ? `-${s}` : s
  return n < 0 ? ` - ${s}` : ` + ${s}`
}

function linearFactor(r: number): string {
  if (Math.abs(r) < 1e-9) return 'x'
  return r > 0 ? `(x - ${fmt(r)})` : `(x + ${fmt(Math.abs(r))})`
}

function linearLog(r: number): string {
  if (Math.abs(r) < 1e-9) return '\\ln|x|'
  return r > 0 ? `\\ln|x - ${fmt(r)}|` : `\\ln|x + ${fmt(Math.abs(r))}|`
}

function polyStr(P: number, Q: number, R: number): string {
  const parts: string[] = []
  if (Math.abs(P) > 1e-9) {
    parts.push(`${P === 1 ? '' : P === -1 ? '-' : fmt(P)}x^2`)
  }
  if (Math.abs(Q) > 1e-9) {
    const sign = parts.length === 0 ? (Q < 0 ? '-' : '') : Q < 0 ? ' - ' : ' + '
    const abs = Math.abs(Q)
    parts.push(`${sign}${abs === 1 ? '' : fmt(abs)}x`)
  }
  if (Math.abs(R) > 1e-9 || parts.length === 0) {
    const sign = parts.length === 0 ? (R < 0 ? '-' : '') : R < 0 ? ' - ' : ' + '
    parts.push(`${sign}${fmt(Math.abs(R))}`)
  }
  return parts.join('')
}

export function solvePartialFractions(input: PartialFractionInput): PartialFractionResult {
  const { caseType, P, Q, R, r1, r2 } = input
  const c = Math.max(0.25, Math.abs(input.c))

  if (caseType === 'distinct-linear') {
    if (Math.abs(r1 - r2) < 1e-6) {
      return {
        caseType,
        valid: false,
        error: 'Roots r₁ and r₂ must be distinct for this case. Switch to Repeated Linear or change r₂.',
        coefficients: { A: 0, B: 0, C: 0 },
        originalLatex: '',
        decomposedLatex: '',
        antiderivativeLatex: '',
        steps: [],
        evalOriginal: () => NaN,
        evalParts: [],
        asymptotes: [],
      }
    }
    const A = (Q * r1 + R) / (r1 - r2)
    const B = (Q * r2 + R) / (r2 - r1)
    const numLatex = polyStr(0, Q, R)
    const f1 = linearFactor(r1)
    const f2 = linearFactor(r2)
    const originalLatex = `\\frac{${numLatex}}{${f1}${f2}}`
    const decomposedLatex = `\\frac{\\textcolor{#58C4DD}{${fmt(A)}}}{${f1}} + \\frac{\\textcolor{#F4D03F}{${fmt(B)}}}{${f2}}`
    const antiderivativeLatex = `\\textcolor{#58C4DD}{${fmt(A)}}${linearLog(r1)} ${B >= 0 ? '+' : '-'} \\textcolor{#F4D03F}{${fmt(Math.abs(B))}}${linearLog(r2)} + C`

    return {
      caseType,
      valid: true,
      coefficients: { A, B, C: 0 },
      originalLatex,
      decomposedLatex,
      antiderivativeLatex,
      steps: [
        {
          title: 'Factor Denominator & Set Up Template',
          latex: `${originalLatex} = \\frac{\\textcolor{#58C4DD}{A}}{${f1}} + \\frac{\\textcolor{#F4D03F}{B}}{${f2}}`,
          explanation: 'Each distinct linear factor contributes one constant-over-linear partial fraction.',
        },
        {
          title: 'Clear Denominators',
          latex: `${numLatex} = \\textcolor{#58C4DD}{A}${f2} + \\textcolor{#F4D03F}{B}${f1}`,
          explanation: `Multiply both sides by ${f1}${f2} to turn the rational identity into a polynomial identity.`,
        },
        {
          title: 'Heaviside Cover-Up Method',
          latex: `x = ${fmt(r1)} \\implies \\textcolor{#58C4DD}{A = ${fmt(A)}}, \\qquad x = ${fmt(r2)} \\implies \\textcolor{#F4D03F}{B = ${fmt(B)}}`,
          explanation: 'Substitute each root to zero out the opposite term and read off A and B directly.',
        },
        {
          title: 'Integrate Term-by-Term',
          latex: `\\int ${originalLatex}\\,dx = ${antiderivativeLatex}`,
          explanation: 'Each simple pole integrates directly into a natural logarithm centered at its vertical asymptote.',
        },
      ],
      evalOriginal: (x) => (Q * x + R) / ((x - r1) * (x - r2)),
      evalParts: [
        { label: `A/${f1}`, color: '#58C4DD', fn: (x) => A / (x - r1) },
        { label: `B/${f2}`, color: '#F4D03F', fn: (x) => B / (x - r2) },
      ],
      asymptotes: [r1, r2],
    }
  }

  if (caseType === 'repeated-linear') {
    if (Math.abs(r1 - r2) < 1e-6) {
      return {
        caseType,
        valid: false,
        error: 'Choose distinct r₁ and r₂ so (x - r₁)(x - r₂)² has a simple and a double pole.',
        coefficients: { A: 0, B: 0, C: 0 },
        originalLatex: '',
        decomposedLatex: '',
        antiderivativeLatex: '',
        steps: [],
        evalOriginal: () => NaN,
        evalParts: [],
        asymptotes: [],
      }
    }
    const d = r1 - r2
    const A = (P * r1 * r1 + Q * r1 + R) / (d * d)
    const C = (P * r2 * r2 + Q * r2 + R) / (r2 - r1)
    const B = P - A
    const numLatex = polyStr(P, Q, R)
    const f1 = linearFactor(r1)
    const f2 = linearFactor(r2)
    const originalLatex = `\\frac{${numLatex}}{${f1}${f2}^2}`
    const decomposedLatex = `\\frac{\\textcolor{#58C4DD}{${fmt(A)}}}{${f1}} + \\frac{\\textcolor{#F4D03F}{${fmt(B)}}}{${f2}} + \\frac{\\textcolor{#83C167}{${fmt(C)}}}{${f2}^2}`
    const antiderivativeLatex = `\\textcolor{#58C4DD}{${fmt(A)}}${linearLog(r1)} ${B >= 0 ? '+' : '-'} \\textcolor{#F4D03F}{${fmt(Math.abs(B))}}${linearLog(r2)} ${C >= 0 ? '-' : '+'} \\frac{\\textcolor{#83C167}{${fmt(Math.abs(C))}}}{${f2}} + K`

    return {
      caseType,
      valid: true,
      coefficients: { A, B, C },
      originalLatex,
      decomposedLatex,
      antiderivativeLatex,
      steps: [
        {
          title: 'Include Every Power of the Repeated Factor',
          latex: `${originalLatex} = \\frac{\\textcolor{#58C4DD}{A}}{${f1}} + \\frac{\\textcolor{#F4D03F}{B}}{${f2}} + \\frac{\\textcolor{#83C167}{C}}{${f2}^2}`,
          explanation: `A repeated factor ${f2}² requires both a first-power term and a squared term.`,
        },
        {
          title: 'Clear Denominators',
          latex: `${numLatex} = \\textcolor{#58C4DD}{A}${f2}^2 + \\textcolor{#F4D03F}{B}${f1}${f2} + \\textcolor{#83C167}{C}${f1}`,
          explanation: 'Equate numerators after multiplying through by the common denominator.',
        },
        {
          title: 'Solve via Cover-Up + x² Coefficient Matching',
          latex: `x = ${fmt(r1)} \\Rightarrow \\textcolor{#58C4DD}{A=${fmt(A)}},\\; x = ${fmt(r2)} \\Rightarrow \\textcolor{#83C167}{C=${fmt(C)}},\\; [x^2]:\\, \\textcolor{#58C4DD}{A}+\\textcolor{#F4D03F}{B}=${fmt(P)} \\Rightarrow \\textcolor{#F4D03F}{B=${fmt(B)}}`,
          explanation: 'Cover-up finds A and C immediately; comparing the x² coefficient gives B = P − A.',
        },
        {
          title: 'Integrate Term-by-Term',
          latex: `\\int ${originalLatex}\\,dx = ${antiderivativeLatex}`,
          explanation: `Notice that ∫ 1/${f2}² dx = −1/${f2} by the power rule (no logarithm for the squared term).`,
        },
      ],
      evalOriginal: (x) => (P * x * x + Q * x + R) / ((x - r1) * (x - r2) * (x - r2)),
      evalParts: [
        { label: `A/${f1}`, color: '#58C4DD', fn: (x) => A / (x - r1) },
        { label: `B/${f2}`, color: '#F4D03F', fn: (x) => B / (x - r2) },
        { label: `C/${f2}²`, color: '#83C167', fn: (x) => C / ((x - r2) * (x - r2)) },
      ],
      asymptotes: [r1, r2],
    }
  }

  // Irreducible quadratic: (P x^2 + Q x + R) / ((x - r1)(x^2 + c^2))
  const c2 = c * c
  const denomA = r1 * r1 + c2
  const A = (P * r1 * r1 + Q * r1 + R) / denomA
  const B = P - A
  const C = Q + B * r1
  const numLatex = polyStr(P, Q, R)
  const f1 = linearFactor(r1)
  const quad = `(x^2 + ${fmt(c2)})`
  const originalLatex = `\\frac{${numLatex}}{${f1}${quad}}`
  const decomposedLatex = `\\frac{\\textcolor{#58C4DD}{${fmt(A)}}}{${f1}} + \\frac{\\textcolor{#F4D03F}{${fmt(B)}}x ${fmtSigned(C)}}{${quad}}`
  const antiderivativeLatex = `\\textcolor{#58C4DD}{${fmt(A)}}${linearLog(r1)} ${B >= 0 ? '+' : '-'} \\textcolor{#F4D03F}{${fmt(Math.abs(B / 2))}}\\ln(x^2+${fmt(c2)}) ${C >= 0 ? '+' : '-'} \\textcolor{#83C167}{${fmt(Math.abs(C / c))}}\\arctan\\!\\left(\\frac{x}{${fmt(c)}}\\right) + K`

  return {
    caseType,
    valid: true,
    coefficients: { A, B, C },
    originalLatex,
    decomposedLatex,
    antiderivativeLatex,
    steps: [
      {
        title: 'Assign a Linear Numerator Over the Quadratic',
        latex: `${originalLatex} = \\frac{\\textcolor{#58C4DD}{A}}{${f1}} + \\frac{\\textcolor{#F4D03F}{B}x + \\textcolor{#83C167}{C}}{${quad}}`,
        explanation: 'An irreducible quadratic factor always takes a degree-1 numerator Bx + C.',
      },
      {
        title: 'Clear Denominators & Group Powers of x',
        latex: `${numLatex} = (\\textcolor{#58C4DD}{A}+\\textcolor{#F4D03F}{B})x^2 + (\\textcolor{#83C167}{C} ${r1 >= 0 ? '-' : '+'} ${fmt(Math.abs(r1))}\\textcolor{#F4D03F}{B})x + (${fmt(c2)}\\textcolor{#58C4DD}{A} ${r1 >= 0 ? '-' : '+'} ${fmt(Math.abs(r1))}\\textcolor{#83C167}{C})`,
        explanation: 'Expand the right-hand side and match coefficients of x², x, and the constant term.',
      },
      {
        title: 'Solve for A, B, C',
        latex: `\\textcolor{#58C4DD}{A = ${fmt(A)}}, \\qquad \\textcolor{#F4D03F}{B = ${fmt(B)}}, \\qquad \\textcolor{#83C167}{C = ${fmt(C)}}`,
        explanation: `Plug x = ${fmt(r1)} to isolate A first, then use B = P − A and C = Q + r₁B.`,
      },
      {
        title: 'Split Quadratic Integral into ln + arctan',
        latex: `\\int ${originalLatex}\\,dx = ${antiderivativeLatex}`,
        explanation: 'The Bx term integrates to a logarithm via u = x² + c², while the constant C term integrates to arctan(x/c).',
      },
    ],
    evalOriginal: (x) => (P * x * x + Q * x + R) / ((x - r1) * (x * x + c2)),
    evalParts: [
      { label: `A/${f1}`, color: '#58C4DD', fn: (x) => A / (x - r1) },
      { label: `(Bx+C)/${quad}`, color: '#F4D03F', fn: (x) => (B * x + C) / (x * x + c2) },
    ],
    asymptotes: [r1],
  }
}

export interface ImproperPIntegralResult {
  converges: boolean
  value: number
  partialArea: (upper: number) => number
  tailError: (upper: number) => number
}

/** Evaluates ∫_1^b x^(-p) dx and its convergence as b -> ∞ */
export function evaluateImproperPIntegral(p: number, _bound: number, type: 'type1' | 'type2' = 'type1'): ImproperPIntegralResult {
  const safeP = Math.max(0.05, Math.min(4, p))
  if (type === 'type1') {
    const converges = safeP > 1
    const partialArea = (upper: number) => {
      const u = Math.max(1, upper)
      if (Math.abs(safeP - 1) < 1e-6) return Math.log(u)
      return (Math.pow(u, 1 - safeP) - 1) / (1 - safeP)
    }
    const exact = converges ? 1 / (safeP - 1) : Infinity
    return {
      converges,
      value: exact,
      partialArea,
      tailError: (upper: number) => (converges ? Math.max(0, exact - partialArea(upper)) : Infinity),
    }
  }
  // Type II: ∫_ε^1 x^(-p) dx as ε -> 0+
  const converges = safeP < 1
  const partialArea = (eps: number) => {
    const e = Math.max(1e-4, Math.min(1, eps))
    if (Math.abs(safeP - 1) < 1e-6) return -Math.log(e)
    return (1 - Math.pow(e, 1 - safeP)) / (1 - safeP)
  }
  const exact = converges ? 1 / (1 - safeP) : Infinity
  return {
    converges,
    value: exact,
    partialArea,
    tailError: (eps: number) => (converges ? Math.max(0, exact - partialArea(eps)) : Infinity),
  }
}

export type TaylorTargetId = 'sin' | 'cos' | 'exp' | 'ln1px'

export function evalTaylorTarget(id: TaylorTargetId, x: number): number {
  if (id === 'sin') return Math.sin(x)
  if (id === 'cos') return Math.cos(x)
  if (id === 'exp') return Math.exp(x)
  return x > -1 ? Math.log(1 + x) : NaN
}

function factorial(n: number): number {
  let out = 1
  for (let i = 2; i <= n; i++) out *= i
  return out
}

export function evalTaylorPoly(id: TaylorTargetId, x: number, degree: number): number {
  let sum = 0
  for (let k = 0; k <= degree; k++) {
    if (id === 'sin') {
      if (k % 2 === 1) {
        const sign = ((k - 1) / 2) % 2 === 0 ? 1 : -1
        sum += (sign * Math.pow(x, k)) / factorial(k)
      }
    } else if (id === 'cos') {
      if (k % 2 === 0) {
        const sign = (k / 2) % 2 === 0 ? 1 : -1
        sum += (sign * Math.pow(x, k)) / factorial(k)
      }
    } else if (id === 'exp') {
      sum += Math.pow(x, k) / factorial(k)
    } else if (k >= 1) {
      const sign = (k - 1) % 2 === 0 ? 1 : -1
      sum += (sign * Math.pow(x, k)) / k
    }
  }
  return sum
}

export function taylorLagrangeBound(id: TaylorTargetId, x: number, degree: number): number {
  const n1 = degree + 1
  const absX = Math.abs(x)
  if (id === 'sin' || id === 'cos') {
    return Math.pow(absX, n1) / factorial(n1)
  }
  if (id === 'exp') {
    const M = x > 0 ? Math.exp(x) : 1
    return (M * Math.pow(absX, n1)) / factorial(n1)
  }
  if (x <= -0.95) return Infinity
  const M = x >= 0 ? 1 : 1 / Math.pow(1 + x, n1)
  return (M * Math.pow(absX, n1)) / n1
}

export function numericDerivative(fn: (x: number) => number, x: number, h = 1e-5): number {
  return (fn(x + h) - fn(x - h)) / (2 * h)
}
