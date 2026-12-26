/**
 * Pure numerical simulation engine for all 26 upper-division HUST K71 chapters.
 * Zero DOM/React imports so every simulation is deterministic and unit-testable in Node.
 */

export interface SimParamDef {
  key: string
  label: string
  min: number
  max: number
  step: number
  defaultValue: number
}

export interface SimMetric {
  label: string
  value: string
  color?: 'blue' | 'yellow' | 'green' | 'red' | 'purple' | 'teal'
}

export interface SimLineSeries {
  label: string
  color: 'blue' | 'yellow' | 'green' | 'red' | 'purple' | 'teal'
  points: Array<[number, number]>
  dashed?: boolean
}

export interface SimBarItem {
  label: string
  value: number
  color: 'blue' | 'yellow' | 'green' | 'red' | 'purple' | 'teal'
}

export interface SimGridCell {
  r: number
  c: number
  text: string
  tone: 'neutral' | 'blue' | 'green' | 'red' | 'yellow' | 'purple'
}

export type SimVisual =
  | {
      kind: 'plot'
      xLabel: string
      yLabel: string
      xDomain: [number, number]
      yDomain: [number, number]
      series: SimLineSeries[]
      polygons?: Array<{ points: Array<[number, number]>; color: 'blue' | 'yellow' | 'green' | 'red' }>
      markers?: Array<{ x: number; y: number; label: string; color: 'blue' | 'yellow' | 'green' | 'red' | 'purple' | 'teal' }>
    }
  | {
      kind: 'bars'
      yLabel: string
      items: SimBarItem[]
    }
  | {
      kind: 'matrix'
      title: string
      size: number
      rowLabels: string[]
      colLabels: string[]
      cells: SimGridCell[]
      legend: string
    }
  | {
      kind: 'scatter'
      xLabel: string
      yLabel: string
      xDomain: [number, number]
      yDomain: [number, number]
      points: Array<{ x: number; y: number; color: 'blue' | 'green' | 'red' | 'yellow' }>
      circle?: { r: number }
    }

export interface SimOutput {
  caption: string
  metrics: SimMetric[]
  visual: SimVisual
}

export interface UpperDivSimConfig {
  id: string
  title: string
  params: SimParamDef[]
  compute: (values: Record<string, number>) => SimOutput
}

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v))
}

function seededRandom(seed: number): () => number {
  let s = (Math.floor(seed * 9973) + 1234567) >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

export const UPPER_DIV_SIM_CONFIGS: Record<string, UpperDivSimConfig> = {
  // MI3050E — Optimization Methods
  'opt-simplex-lp': {
    id: 'opt-simplex-lp',
    title: '2D Linear Program & Objective Sweep',
    params: [
      { key: 'c1', label: 'c₁ (weight on x)', min: 0.5, max: 5, step: 0.25, defaultValue: 3 },
      { key: 'c2', label: 'c₂ (weight on y)', min: 0.5, max: 5, step: 0.25, defaultValue: 2 },
      { key: 'rhs', label: 'Resource b (x+2y ≤ b)', min: 4, max: 10, step: 0.5, defaultValue: 8 },
    ],
    compute: ({ c1, c2, rhs }) => {
      // Feasible: x>=0, y>=0, x+2y<=rhs, 2x+y<=8
      const vertices: Array<[number, number]> = [
        [0, 0],
        [4, 0],
        [0, Math.min(rhs / 2, 8)],
      ]
      // Intersect x+2y=rhs and 2x+y=8 => x = (16 - rhs)/3, y = (2*rhs - 8)/3
      const ix = (16 - rhs) / 3
      const iy = (2 * rhs - 8) / 3
      if (ix >= 0 && iy >= 0) vertices.push([ix, iy])
      if (rhs <= 4) {
        vertices.push([rhs, 0])
      }
      // Sort vertices counter-clockwise around centroid
      const valid = vertices.filter(([x, y]) => x >= -1e-6 && y >= -1e-6 && x + 2 * y <= rhs + 1e-6 && 2 * x + y <= 8 + 1e-6)
      const cx = valid.reduce((a, p) => a + p[0], 0) / Math.max(1, valid.length)
      const cy = valid.reduce((a, p) => a + p[1], 0) / Math.max(1, valid.length)
      valid.sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx))

      let best = valid[0] ?? [0, 0]
      let bestVal = -Infinity
      for (const v of valid) {
        const val = c1 * v[0] + c2 * v[1]
        if (val > bestVal) {
          bestVal = val
          best = v
        }
      }
      const linePts: Array<[number, number]> = []
      for (let x = 0; x <= 5.5; x += 0.5) {
        const y = (bestVal - c1 * x) / Math.max(0.1, c2)
        if (y >= -0.2 && y <= 5.5) linePts.push([x, y])
      }
      return {
        caption: 'Optimal LP solution always occurs at an extreme point (vertex) touched last by the sweeping objective hyperplane.',
        metrics: [
          { label: 'Optimal x*', value: best[0].toFixed(2), color: 'blue' },
          { label: 'Optimal y*', value: best[1].toFixed(2), color: 'green' },
          { label: 'Max z = cᵀx*', value: bestVal.toFixed(2), color: 'yellow' },
          { label: 'Vertices', value: String(valid.length), color: 'purple' },
        ],
        visual: {
          kind: 'plot',
          xLabel: 'x',
          yLabel: 'y',
          xDomain: [0, 5.5],
          yDomain: [0, 5.5],
          polygons: [{ points: valid, color: 'blue' }],
          series: [
            { label: 'Optimal Level Line', color: 'yellow', points: linePts, dashed: true },
          ],
          markers: [
            { x: best[0], y: best[1], label: `(${best[0].toFixed(1)}, ${best[1].toFixed(1)})`, color: 'red' },
          ],
        },
      }
    },
  },

  'opt-duality-kkt': {
    id: 'opt-duality-kkt',
    title: 'Primal vs Lagrangian Dual & KKT Multiplier',
    params: [
      { key: 'a', label: 'Constraint bound a (x ≥ a)', min: -2, max: 3, step: 0.25, defaultValue: 1.25 },
      { key: 'lam', label: 'Dual multiplier λ ≥ 0', min: 0, max: 8, step: 0.25, defaultValue: 2.5 },
    ],
    compute: ({ a, lam }) => {
      // min x^2 s.t. a - x <= 0 (x >= a)
      const xStar = Math.max(0, a)
      const pStar = xStar * xStar
      const lamStar = Math.max(0, 2 * a)
      const dualVal = lam * a - (lam * lam) / 4
      const primalPts: Array<[number, number]> = []
      const lagPts: Array<[number, number]> = []
      for (let x = -2.5; x <= 3.5; x += 0.2) {
        primalPts.push([x, x * x])
        lagPts.push([x, x * x + lam * (a - x)])
      }
      const xMinL = lam / 2
      return {
        caption: 'Weak duality guarantees d(λ) ≤ p* for all λ ≥ 0; strong duality holds at λ* = max(0, 2a) where KKT complementary slackness vanishes.',
        metrics: [
          { label: 'Primal p*', value: pStar.toFixed(2), color: 'blue' },
          { label: 'Dual d(λ)', value: dualVal.toFixed(2), color: 'yellow' },
          { label: 'Duality Gap', value: Math.max(0, pStar - dualVal).toFixed(2), color: 'red' },
          { label: 'Optimal λ*', value: lamStar.toFixed(2), color: 'green' },
        ],
        visual: {
          kind: 'plot',
          xLabel: 'x',
          yLabel: 'Value',
          xDomain: [-2.5, 3.5],
          yDomain: [-3, 10],
          series: [
            { label: 'Primal f(x) = x²', color: 'blue', points: primalPts },
            { label: 'Lagrangian L(x, λ)', color: 'yellow', points: lagPts, dashed: true },
          ],
          markers: [
            { x: xStar, y: pStar, label: 'p*', color: 'green' },
            { x: clamp(xMinL, -2.4, 3.4), y: clamp(dualVal, -2.8, 9.5), label: 'd(λ)', color: 'red' },
          ],
        },
      }
    },
  },

  // MI2150E — Abstract Algebra
  'aa-quotient-groups': {
    id: 'aa-quotient-groups',
    title: 'Cyclic Quotient Group ℤₙ / ⟨k⟩ Cosets',
    params: [
      { key: 'n', label: 'Group order n', min: 4, max: 10, step: 1, defaultValue: 6 },
      { key: 'k', label: 'Subgroup generator k', min: 1, max: 5, step: 1, defaultValue: 2 },
    ],
    compute: ({ n, k }) => {
      const N = Math.round(n)
      const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b))
      const step = gcd(N, Math.max(1, Math.round(k)))
      const subOrder = N / step
      const quotientOrder = step
      const tones: Array<'blue' | 'green' | 'yellow' | 'purple' | 'red'> = ['blue', 'green', 'yellow', 'purple', 'red']
      const cells: SimGridCell[] = []
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          const val = (r + c) % N
          cells.push({
            r,
            c,
            text: String(val),
            tone: tones[val % Math.min(quotientOrder, tones.length)],
          })
        }
      }
      const labels = Array.from({ length: N }, (_, i) => String(i))
      return {
        caption: 'Cells sharing the same color belong to the same coset of H = ⟨k⟩, visually verifying Lagrange’s theorem |G| = |G/H|·|H|.',
        metrics: [
          { label: '|G|', value: String(N), color: 'blue' },
          { label: '|H|', value: String(subOrder), color: 'green' },
          { label: '|G/H| (cosets)', value: String(quotientOrder), color: 'yellow' },
        ],
        visual: {
          kind: 'matrix',
          title: `Cayley Addition Table mod ${N} (colored by coset)`,
          size: N,
          rowLabels: labels,
          colLabels: labels,
          cells,
          legend: `H = {${Array.from({ length: subOrder }, (_, i) => (i * step) % N).join(', ')}}`,
        },
      }
    },
  },

  'aa-rings-fields': {
    id: 'aa-rings-fields',
    title: 'Modular Multiplication Ring ℤ/nℤ',
    params: [
      { key: 'n', label: 'Modulus n', min: 3, max: 9, step: 1, defaultValue: 6 },
    ],
    compute: ({ n }) => {
      const N = Math.round(n)
      const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b))
      let isPrime = N >= 2
      for (let d = 2; d * d <= N; d++) if (N % d === 0) isPrime = false
      const units = Array.from({ length: N - 1 }, (_, i) => i + 1).filter((a) => gcd(a, N) === 1).length
      const cells: SimGridCell[] = []
      for (let r = 1; r < N; r++) {
        for (let c = 1; c < N; c++) {
          const val = (r * c) % N
          cells.push({
            r: r - 1,
            c: c - 1,
            text: String(val),
            tone: val === 0 ? 'red' : val === 1 ? 'green' : 'neutral',
          })
        }
      }
      const labels = Array.from({ length: N - 1 }, (_, i) => String(i + 1))
      return {
        caption: 'Red zeros expose zero divisors in composite moduli. When n is prime, zero divisors vanish and every nonzero element has a green inverse (field).',
        metrics: [
          { label: 'Structure', value: isPrime ? 'Field 𝔽ₙ' : 'Ring w/ Zero Div.', color: isPrime ? 'green' : 'red' },
          { label: 'Units φ(n)', value: String(units), color: 'blue' },
          { label: 'Zero Divisors', value: String(N - 1 - units), color: 'red' },
        ],
        visual: {
          kind: 'matrix',
          title: `Nonzero Multiplication Table in ℤ/${N}ℤ`,
          size: N - 1,
          rowLabels: labels,
          colLabels: labels,
          cells,
          legend: 'Green = multiplicative inverse (product 1) · Red = zero divisor (product 0)',
        },
      }
    },
  },

  // MI3041E — Numerical Analysis
  'na-conditioning': {
    id: 'na-conditioning',
    title: 'Matrix Condition Number κ(A) & Error Ellipse',
    params: [
      { key: 's1', label: 'Max singular value σ₁', min: 1, max: 10, step: 0.5, defaultValue: 4 },
      { key: 's2', label: 'Min singular value σ₂', min: 0.2, max: 3, step: 0.1, defaultValue: 0.5 },
    ],
    compute: ({ s1, s2 }) => {
      const hi = Math.max(s1, s2)
      const lo = Math.max(0.1, Math.min(s1, s2))
      const kappa = hi / lo
      const digitsLost = Math.max(0, Math.log10(kappa))
      const circle: Array<[number, number]> = []
      const ellipse: Array<[number, number]> = []
      for (let i = 0; i <= 60; i++) {
        const t = (i / 60) * Math.PI * 2
        circle.push([Math.cos(t), Math.sin(t)])
        ellipse.push([hi * Math.cos(t), lo * Math.sin(t)])
      }
      return {
        caption: 'An ill-conditioned matrix stretches the unit ball into a thin needle; rounding noise along σ₂ gets amplified by κ(A).',
        metrics: [
          { label: 'κ₂(A) = σ₁/σ₂', value: kappa.toFixed(1), color: kappa > 10 ? 'red' : 'green' },
          { label: 'Digits Lost', value: `≈ ${digitsLost.toFixed(1)}`, color: 'yellow' },
          { label: 'Relative Bound', value: `${kappa.toFixed(1)} × ‖δb‖/‖b‖`, color: 'blue' },
        ],
        visual: {
          kind: 'plot',
          xLabel: 'x₁',
          yLabel: 'x₂',
          xDomain: [-10.5, 10.5],
          yDomain: [-5, 5],
          series: [
            { label: 'Unit Circle ‖x‖=1', color: 'blue', points: circle, dashed: true },
            { label: 'Image Ellipse Ax', color: 'yellow', points: ellipse },
          ],
        },
      }
    },
  },

  'na-iterative-solvers': {
    id: 'na-iterative-solvers',
    title: 'Jacobi vs Gauss-Seidel Convergence',
    params: [
      { key: 'diag', label: 'Diagonal dominance d', min: 1.5, max: 5, step: 0.25, defaultValue: 2.5 },
      { key: 'iters', label: 'Iterations', min: 4, max: 14, step: 1, defaultValue: 10 },
    ],
    compute: ({ diag, iters }) => {
      // Solve [d, -1; -1, d] x = [d-1, d-1], true solution (1, 1)
      let jx = 0
      let jy = 0
      let gx = 0
      let gy = 0
      const jPts: Array<[number, number]> = []
      const gPts: Array<[number, number]> = []
      for (let k = 0; k <= iters; k++) {
        const jErr = Math.max(1e-6, Math.hypot(jx - 1, jy - 1))
        const gErr = Math.max(1e-6, Math.hypot(gx - 1, gy - 1))
        jPts.push([k, Math.log10(jErr)])
        gPts.push([k, Math.log10(gErr)])
        const njx = (diag - 1 + jy) / diag
        const njy = (diag - 1 + jx) / diag
        jx = njx
        jy = njy
        gx = (diag - 1 + gy) / diag
        gy = (diag - 1 + gx) / diag
      }
      const rhoJ = 1 / diag
      const rhoGS = rhoJ * rhoJ
      return {
        caption: 'Strict diagonal dominance shrinks the spectral radius ρ(G) < 1; Gauss-Seidel uses updated entries immediately, roughly doubling log convergence speed.',
        metrics: [
          { label: 'ρ(G_Jacobi)', value: rhoJ.toFixed(3), color: 'blue' },
          { label: 'ρ(G_GS)', value: rhoGS.toFixed(3), color: 'green' },
          { label: 'Status', value: rhoJ < 1 ? 'Converges' : 'Diverges', color: rhoJ < 1 ? 'green' : 'red' },
        ],
        visual: {
          kind: 'plot',
          xLabel: 'Iteration k',
          yLabel: 'log₁₀(Error)',
          xDomain: [0, iters],
          yDomain: [-6, 1],
          series: [
            { label: 'Jacobi', color: 'blue', points: jPts },
            { label: 'Gauss-Seidel', color: 'green', points: gPts },
          ],
        },
      }
    },
  },

  // MI2060E — Functional Analysis
  'fa-banach-fixed-point': {
    id: 'fa-banach-fixed-point',
    title: 'Banach Contraction Cobweb Iteration',
    params: [
      { key: 'L', label: 'Lipschitz constant L', min: 0.1, max: 0.95, step: 0.05, defaultValue: 0.6 },
      { key: 'x0', label: 'Initial guess x₀', min: 0, max: 2.5, step: 0.1, defaultValue: 0.2 },
    ],
    compute: ({ L, x0 }) => {
      // T(x) = 1 + L*(x - 1) => unique fixed point x* = 1
      const T = (x: number) => 1 + L * (x - 1)
      const line: Array<[number, number]> = [[0, 0], [2.5, 2.5]]
      const mapLine: Array<[number, number]> = [[0, T(0)], [2.5, T(2.5)]]
      const cobweb: Array<[number, number]> = [[x0, 0]]
      let x = x0
      for (let i = 0; i < 8; i++) {
        const nx = T(x)
        cobweb.push([x, nx], [nx, nx])
        x = nx
      }
      const errBound = (Math.pow(L, 8) / (1 - L)) * Math.abs(T(x0) - x0)
      return {
        caption: 'Because |T′(x)| = L < 1, every iteration contracts distance to the unique fixed point x* = 1 geometrically by L.',
        metrics: [
          { label: 'x₈ estimate', value: x.toFixed(4), color: 'green' },
          { label: 'Fixed point x*', value: '1.0000', color: 'blue' },
          { label: 'A priori bound', value: errBound.toExponential(1), color: 'yellow' },
        ],
        visual: {
          kind: 'plot',
          xLabel: 'x',
          yLabel: 'T(x)',
          xDomain: [0, 2.5],
          yDomain: [0, 2.5],
          series: [
            { label: 'y = x', color: 'blue', points: line, dashed: true },
            { label: 'T(x)', color: 'yellow', points: mapLine },
            { label: 'Cobweb Orbit', color: 'green', points: cobweb },
          ],
          markers: [{ x: 1, y: 1, label: 'x*', color: 'red' }],
        },
      }
    },
  },

  'fa-spectral-operators': {
    id: 'fa-spectral-operators',
    title: 'Lᵖ Unit Ball & Operator Norm Geometry',
    params: [
      { key: 'p', label: 'Norm exponent p', min: 0.6, max: 12, step: 0.2, defaultValue: 2 },
    ],
    compute: ({ p }) => {
      const pts: Array<[number, number]> = []
      const l2: Array<[number, number]> = []
      for (let i = 0; i <= 120; i++) {
        const t = (i / 120) * Math.PI * 2
        const cx = Math.cos(t)
        const cy = Math.sin(t)
        const normP = Math.pow(Math.pow(Math.abs(cx), p) + Math.pow(Math.abs(cy), p), 1 / p)
        pts.push([cx / normP, cy / normP])
        l2.push([cx, cy])
      }
      const convex = p >= 1
      return {
        caption: 'For p ≥ 1 the unit ball is convex (true Banach norm). As p → ∞ it approaches the square L∞ ball; for p < 1 convexity fails.',
        metrics: [
          { label: 'Exponent p', value: p.toFixed(1), color: 'blue' },
          { label: 'Convex Ball?', value: convex ? 'Yes (Norm)' : 'No (Quasi)', color: convex ? 'green' : 'red' },
          { label: 'Conjugate q', value: p > 1 ? (p / (p - 1)).toFixed(2) : '∞ / N/A', color: 'yellow' },
        ],
        visual: {
          kind: 'plot',
          xLabel: 'x₁',
          yLabel: 'x₂',
          xDomain: [-1.4, 1.4],
          yDomain: [-1.4, 1.4],
          series: [
            { label: 'L² reference', color: 'blue', points: l2, dashed: true },
            { label: `Lᵖ unit ball (p=${p.toFixed(1)})`, color: convex ? 'green' : 'red', points: pts },
          ],
        },
      }
    },
  },

  // MI3042E — Numerical Methods
  'nm-quadrature': {
    id: 'nm-quadrature',
    title: 'Trapezoidal vs Simpson Error Decay',
    params: [
      { key: 'n', label: 'Subintervals n (even)', min: 2, max: 20, step: 2, defaultValue: 6 },
    ],
    compute: ({ n }) => {
      // Integrate sin(x) on [0, pi], exact = 2
      const exact = 2
      const trapPts: Array<[number, number]> = []
      const simpPts: Array<[number, number]> = []
      for (let m = 2; m <= 20; m += 2) {
        const h = Math.PI / m
        let sT = 0
        for (let i = 1; i < m; i++) sT += Math.sin(i * h)
        const T = h * sT
        let sS = 0
        for (let i = 1; i < m; i++) sS += (i % 2 === 1 ? 4 : 2) * Math.sin(i * h)
        const S = (h / 3) * sS
        trapPts.push([m, Math.log10(Math.max(1e-10, Math.abs(T - exact)))])
        simpPts.push([m, Math.log10(Math.max(1e-10, Math.abs(S - exact)))])
      }
      const hCur = Math.PI / n
      let sT = 0
      let sS = 0
      for (let i = 1; i < n; i++) {
        const v = Math.sin(i * hCur)
        sT += v
        sS += (i % 2 === 1 ? 4 : 2) * v
      }
      const errT = Math.abs(hCur * sT - exact)
      const errS = Math.abs((hCur / 3) * sS - exact)
      return {
        caption: 'Simpson’s quadratic panels achieve O(h⁴) accuracy vs O(h²) for Trapezoidal — dropping error orders of magnitude faster.',
        metrics: [
          { label: 'Trap Error', value: errT.toExponential(2), color: 'blue' },
          { label: 'Simpson Error', value: errS.toExponential(2), color: 'green' },
          { label: 'Gain Factor', value: `${Math.round(errT / Math.max(1e-12, errS))}×`, color: 'yellow' },
        ],
        visual: {
          kind: 'plot',
          xLabel: 'Panels n',
          yLabel: 'log₁₀|Error|',
          xDomain: [2, 20],
          yDomain: [-8, 0],
          series: [
            { label: 'Trapezoidal O(h²)', color: 'blue', points: trapPts },
            { label: 'Simpson O(h⁴)', color: 'green', points: simpPts },
          ],
        },
      }
    },
  },

  'nm-stiff-odes': {
    id: 'nm-stiff-odes',
    title: 'Explicit vs Implicit Euler Stability',
    params: [
      { key: 'lam', label: 'Stiffness |λ|', min: 2, max: 15, step: 1, defaultValue: 8 },
      { key: 'h', label: 'Step size h', min: 0.05, max: 0.4, step: 0.025, defaultValue: 0.25 },
    ],
    compute: ({ lam, h }) => {
      const steps = 12
      const exact: Array<[number, number]> = []
      const expE: Array<[number, number]> = []
      const impE: Array<[number, number]> = []
      let xe = 1
      let xi = 1
      for (let k = 0; k <= steps; k++) {
        const t = k * h
        exact.push([t, Math.exp(-lam * t)])
        expE.push([t, clamp(xe, -2.5, 2.5)])
        impE.push([t, xi])
        xe = xe * (1 - lam * h)
        xi = xi / (1 + lam * h)
      }
      const stable = Math.abs(1 - lam * h) <= 1
      return {
        caption: 'Explicit Euler explodes whenever |1 − hλ| > 1. Implicit (Backward) Euler stays unconditionally A-stable for any step size h > 0.',
        metrics: [
          { label: '|1 − hλ|', value: Math.abs(1 - lam * h).toFixed(2), color: stable ? 'green' : 'red' },
          { label: 'Explicit', value: stable ? 'Stable' : 'Unstable!', color: stable ? 'green' : 'red' },
          { label: 'Implicit', value: 'A-Stable', color: 'blue' },
        ],
        visual: {
          kind: 'plot',
          xLabel: 't',
          yLabel: 'y(t)',
          xDomain: [0, steps * h],
          yDomain: [-2, 2],
          series: [
            { label: 'Exact e^{-λt}', color: 'blue', points: exact, dashed: true },
            { label: 'Explicit Euler', color: 'red', points: expE },
            { label: 'Implicit Euler', color: 'green', points: impE },
          ],
        },
      }
    },
  },

  // MI3552E — Optimal Control
  'oc-euler-lagrange': {
    id: 'oc-euler-lagrange',
    title: 'Euler-Lagrange Extremal vs Perturbed Path',
    params: [
      { key: 'eps', label: 'Variation amplitude ε', min: -1.5, max: 1.5, step: 0.1, defaultValue: 0.6 },
    ],
    compute: ({ eps }) => {
      // Minimize integral_0^1 (y')^2 dx with y(0)=0, y(1)=1 => extremal y*(x)=x
      const opt: Array<[number, number]> = []
      const pert: Array<[number, number]> = []
      let cost = 0
      const N = 50
      for (let i = 0; i <= N; i++) {
        const x = i / N
        const yP = x + eps * Math.sin(Math.PI * x)
        opt.push([x, x])
        pert.push([x, yP])
        if (i < N) {
          const yp = 1 + eps * Math.PI * Math.cos(Math.PI * (x + 0.5 / N))
          cost += yp * yp * (1 / N)
        }
      }
      return {
        caption: 'Adding any smooth variation ε·sin(πx) that vanishes at endpoints strictly increases the action functional J[y] above J[y*] = 1.',
        metrics: [
          { label: 'Optimal J[y*]', value: '1.000', color: 'green' },
          { label: 'Perturbed J[y]', value: cost.toFixed(3), color: 'yellow' },
          { label: 'Excess ΔJ', value: `+${Math.max(0, cost - 1).toFixed(3)}`, color: 'red' },
        ],
        visual: {
          kind: 'plot',
          xLabel: 'x',
          yLabel: 'y(x)',
          xDomain: [0, 1],
          yDomain: [-0.8, 1.8],
          series: [
            { label: 'Extremal y*(x)=x', color: 'green', points: opt },
            { label: 'Perturbed y*+εη', color: 'yellow', points: pert, dashed: true },
          ],
        },
      }
    },
  },

  'oc-hjb-riccati': {
    id: 'oc-hjb-riccati',
    title: 'LQR Riccati Feedback Response',
    params: [
      { key: 'Q', label: 'State penalty Q', min: 0.5, max: 10, step: 0.5, defaultValue: 4 },
      { key: 'R', label: 'Control cost R', min: 0.5, max: 10, step: 0.5, defaultValue: 1 },
    ],
    compute: ({ Q, R }) => {
      // Scalar x' = u, J = int (Qx^2 + Ru^2) dt => P = sqrt(QR), K = sqrt(Q/R)
      const P = Math.sqrt(Q * R)
      const K = Math.sqrt(Q / R)
      const xPts: Array<[number, number]> = []
      const uPts: Array<[number, number]> = []
      for (let i = 0; i <= 40; i++) {
        const t = i * 0.1
        const x = Math.exp(-K * t)
        xPts.push([t, x])
        uPts.push([t, -K * x])
      }
      return {
        caption: 'Higher state penalty Q relative to control cost R boosts the Riccati gain K = √(Q/R), driving x(t) to zero faster with larger control effort.',
        metrics: [
          { label: 'Riccati P', value: P.toFixed(2), color: 'blue' },
          { label: 'Gain K = √(Q/R)', value: K.toFixed(2), color: 'yellow' },
          { label: 'Optimal Cost J*', value: P.toFixed(2), color: 'green' },
        ],
        visual: {
          kind: 'plot',
          xLabel: 't',
          yLabel: 'Amplitude',
          xDomain: [0, 4],
          yDomain: [-3, 1.2],
          series: [
            { label: 'State x(t)', color: 'blue', points: xPts },
            { label: 'Control u(t) = -Kx', color: 'red', points: uPts, dashed: true },
          ],
        },
      }
    },
  },

  // MI3611E — Combinatorial Optimization
  'co-branch-bound': {
    id: 'co-branch-bound',
    title: 'LP Relaxation vs Integer Knapsack Bound',
    params: [
      { key: 'cap', label: 'Knapsack capacity W', min: 4, max: 14, step: 1, defaultValue: 9 },
    ],
    compute: ({ cap }) => {
      // Items: (value, weight): (10,4), (13,5), (7,3), (5,2)
      const items = [
        { v: 10, w: 4 },
        { v: 13, w: 5 },
        { v: 7, w: 3 },
        { v: 5, w: 2 },
      ]
      // LP relaxation greedy by v/w
      const sorted = [...items].sort((a, b) => b.v / b.w - a.v / a.w)
      let rem = cap
      let lpVal = 0
      for (const it of sorted) {
        if (rem >= it.w) {
          lpVal += it.v
          rem -= it.w
        } else {
          lpVal += it.v * (rem / it.w)
          rem = 0
        }
      }
      // Exact 0-1 brute force
      let intVal = 0
      for (let mask = 0; mask < 16; mask++) {
        let w = 0
        let v = 0
        for (let i = 0; i < 4; i++) {
          if ((mask >> i) & 1) {
            w += items[i].w
            v += items[i].v
          }
        }
        if (w <= cap && v > intVal) intVal = v
      }
      const gap = lpVal - intVal
      return {
        caption: 'Branch-and-Bound prunes any subtree whose fractional LP upper bound cannot beat the best integer incumbent found so far.',
        metrics: [
          { label: 'LP Upper Bound', value: lpVal.toFixed(2), color: 'yellow' },
          { label: 'Exact Integer Opt', value: String(intVal), color: 'green' },
          { label: 'Integrality Gap', value: gap.toFixed(2), color: 'red' },
        ],
        visual: {
          kind: 'bars',
          yLabel: 'Objective Value',
          items: [
            { label: 'LP Relax', value: Number(lpVal.toFixed(2)), color: 'yellow' },
            { label: '0-1 Integer', value: intVal, color: 'green' },
            { label: 'Gap', value: Number(gap.toFixed(2)), color: 'red' },
          ],
        },
      }
    },
  },

  'co-metaheuristics': {
    id: 'co-metaheuristics',
    title: 'Simulated Annealing Acceptance Probability',
    params: [
      { key: 'temp', label: 'Temperature T', min: 0.2, max: 5, step: 0.2, defaultValue: 1.5 },
    ],
    compute: ({ temp }) => {
      const pts: Array<[number, number]> = []
      for (let d = 0; d <= 10; d += 0.25) {
        pts.push([d, Math.exp(-d / temp)])
      }
      return {
        caption: 'High temperature T allows uphill escapes from local minima with probability e^(−ΔE/T); cooling T → 0 turns search greedy.',
        metrics: [
          { label: 'P(ΔE = 1)', value: (Math.exp(-1 / temp) * 100).toFixed(1) + '%', color: 'blue' },
          { label: 'P(ΔE = 3)', value: (Math.exp(-3 / temp) * 100).toFixed(1) + '%', color: 'yellow' },
          { label: 'Regime', value: temp > 2 ? 'Explore' : temp < 0.8 ? 'Exploit' : 'Balanced', color: 'green' },
        ],
        visual: {
          kind: 'plot',
          xLabel: 'Energy Jump ΔE',
          yLabel: 'Accept Prob',
          xDomain: [0, 10],
          yDomain: [0, 1.05],
          series: [{ label: `exp(-ΔE / ${temp.toFixed(1)})`, color: 'blue', points: pts }],
        },
      }
    },
  },

  // MI3070E — PDE
  'pde-classification': {
    id: 'pde-classification',
    title: '2nd-Order PDE Discriminant B² − 4AC',
    params: [
      { key: 'A', label: 'Coeff A (u_xx)', min: -2, max: 2, step: 0.25, defaultValue: 1 },
      { key: 'B', label: 'Coeff B (u_xy)', min: -4, max: 4, step: 0.25, defaultValue: 0 },
      { key: 'C', label: 'Coeff C (u_yy)', min: -2, max: 2, step: 0.25, defaultValue: -1 },
    ],
    compute: ({ A, B, C }) => {
      const disc = B * B - 4 * A * C
      const kind = disc > 1e-6 ? 'Hyperbolic (Wave)' : disc < -1e-6 ? 'Elliptic (Laplace)' : 'Parabolic (Heat)'
      const color: SimMetric['color'] = disc > 1e-6 ? 'red' : disc < -1e-6 ? 'blue' : 'yellow'
      const wave1: Array<[number, number]> = []
      const wave2: Array<[number, number]> = []
      for (let x = -3; x <= 3; x += 0.2) {
        if (Math.abs(A) > 0.05 && disc >= 0) {
          const s = Math.sqrt(Math.max(0, disc))
          wave1.push([x, ((-B + s) / (2 * A)) * x])
          wave2.push([x, ((-B - s) / (2 * A)) * x])
        } else {
          wave1.push([x, Math.exp(-x * x) * (disc < 0 ? 1 : 0.6)])
        }
      }
      return {
        caption: 'The sign of B² − 4AC controls whether real characteristic curves exist along which information propagates.',
        metrics: [
          { label: 'Δ = B² − 4AC', value: disc.toFixed(2), color },
          { label: 'PDE Type', value: kind, color },
        ],
        visual: {
          kind: 'plot',
          xLabel: 'x',
          yLabel: disc >= 0 && Math.abs(A) > 0.05 ? 'y (characteristics)' : 'profile',
          xDomain: [-3, 3],
          yDomain: [-3, 3],
          series:
            disc >= 0 && Math.abs(A) > 0.05
              ? [
                  { label: 'Characteristic +', color: 'red', points: wave1 },
                  { label: 'Characteristic −', color: 'yellow', points: wave2, dashed: true },
                ]
              : [{ label: 'Smooth Elliptic Profile', color: 'blue', points: wave1 }],
        },
      }
    },
  },

  'pde-separation-green': {
    id: 'pde-separation-green',
    title: '1D Heat Equation Fourier Decay',
    params: [
      { key: 't', label: 'Time t', min: 0, max: 1.5, step: 0.05, defaultValue: 0.25 },
      { key: 'alpha', label: 'Diffusivity α', min: 0.2, max: 2, step: 0.1, defaultValue: 1 },
    ],
    compute: ({ t, alpha }) => {
      const initPts: Array<[number, number]> = []
      const curPts: Array<[number, number]> = []
      for (let i = 0; i <= 60; i++) {
        const x = (i / 60) * Math.PI
        const u0 = Math.sin(x) + 0.5 * Math.sin(3 * x)
        const ut = Math.sin(x) * Math.exp(-alpha * t) + 0.5 * Math.sin(3 * x) * Math.exp(-9 * alpha * t)
        initPts.push([x, u0])
        curPts.push([x, ut])
      }
      return {
        caption: 'High-frequency spatial modes sin(nx) decay exponentially at rate n²α, rapidly smoothing sharp ripples into the fundamental sine mode.',
        metrics: [
          { label: 'Mode 1 Decay', value: Math.exp(-alpha * t).toFixed(3), color: 'blue' },
          { label: 'Mode 3 Decay', value: Math.exp(-9 * alpha * t).toFixed(3), color: 'red' },
        ],
        visual: {
          kind: 'plot',
          xLabel: 'x ∈ [0, π]',
          yLabel: 'u(x, t)',
          xDomain: [0, Math.PI],
          yDomain: [-0.2, 1.5],
          series: [
            { label: 'Initial u(x,0)', color: 'yellow', points: initPts, dashed: true },
            { label: `u(x, ${t.toFixed(2)})`, color: 'blue', points: curPts },
          ],
        },
      }
    },
  },

  // MI3562E — Modeling & Simulation
  'ms-phase-bifurcation': {
    id: 'ms-phase-bifurcation',
    title: 'SIR Epidemic Dynamics',
    params: [
      { key: 'beta', label: 'Transmission β', min: 0.1, max: 1.2, step: 0.05, defaultValue: 0.55 },
      { key: 'gamma', label: 'Recovery γ', min: 0.05, max: 0.6, step: 0.05, defaultValue: 0.2 },
    ],
    compute: ({ beta, gamma }) => {
      const r0 = beta / gamma
      let S = 0.99
      let I = 0.01
      let R = 0
      const dt = 0.25
      const sPts: Array<[number, number]> = []
      const iPts: Array<[number, number]> = []
      const rPts: Array<[number, number]> = []
      let peakI = I
      for (let k = 0; k <= 120; k++) {
        const t = k * dt
        sPts.push([t, S])
        iPts.push([t, I])
        rPts.push([t, R])
        if (I > peakI) peakI = I
        const dS = -beta * S * I
        const dI = beta * S * I - gamma * I
        const dR = gamma * I
        S = clamp(S + dt * dS, 0, 1)
        I = clamp(I + dt * dI, 0, 1)
        R = clamp(R + dt * dR, 0, 1)
      }
      return {
        caption: 'Basic reproduction number R₀ = β/γ triggers a threshold bifurcation: epidemics grow when R₀ > 1 and die out when R₀ < 1.',
        metrics: [
          { label: 'R₀ = β/γ', value: r0.toFixed(2), color: r0 > 1 ? 'red' : 'green' },
          { label: 'Peak Infected', value: `${(peakI * 100).toFixed(1)}%`, color: 'yellow' },
          { label: 'Regime', value: r0 > 1 ? 'Outbreak' : 'Contained', color: r0 > 1 ? 'red' : 'green' },
        ],
        visual: {
          kind: 'plot',
          xLabel: 'Time t',
          yLabel: 'Population Fraction',
          xDomain: [0, 30],
          yDomain: [0, 1.05],
          series: [
            { label: 'Susceptible S', color: 'blue', points: sPts },
            { label: 'Infected I', color: 'red', points: iPts },
            { label: 'Recovered R', color: 'green', points: rPts, dashed: true },
          ],
        },
      }
    },
  },

  'ms-des-abm': {
    id: 'ms-des-abm',
    title: 'Discrete-Event Arrival & Busy Period',
    params: [
      { key: 'rate', label: 'Arrival rate λ', min: 0.4, max: 3, step: 0.2, defaultValue: 1.4 },
    ],
    compute: ({ rate }) => {
      const rand = seededRandom(rate * 13)
      let t = 0
      const times: number[] = []
      const counts: Array<[number, number]> = [[0, 0]]
      for (let i = 1; i <= 18; i++) {
        t += -Math.log(Math.max(1e-6, rand())) / rate
        times.push(t)
        counts.push([t, i])
      }
      const avgGap = t / 18
      return {
        caption: 'Poisson discrete-event arrivals jump instantaneously by +1 with exponentially distributed inter-arrival times of mean 1/λ.',
        metrics: [
          { label: 'Empirical Mean Gap', value: avgGap.toFixed(2), color: 'blue' },
          { label: 'Theoretical 1/λ', value: (1 / rate).toFixed(2), color: 'green' },
          { label: 'Total Time T₁₈', value: t.toFixed(1), color: 'yellow' },
        ],
        visual: {
          kind: 'plot',
          xLabel: 'Event Time t',
          yLabel: 'Cumulative Arrivals N(t)',
          xDomain: [0, Math.max(2, t * 1.05)],
          yDomain: [0, 20],
          series: [{ label: 'N(t) counting process', color: 'blue', points: counts }],
        },
      }
    },
  },

  // MI4050E — Time Series
  'ts-arima': {
    id: 'ts-arima',
    title: 'AR(1) Process Path & Theoretical ACF',
    params: [
      { key: 'phi', label: 'AR(1) coeff φ₁', min: -0.9, max: 0.9, step: 0.05, defaultValue: 0.7 },
    ],
    compute: ({ phi }) => {
      const rand = seededRandom(phi * 100 + 7)
      let y = 0
      const path: Array<[number, number]> = []
      for (let t = 0; t <= 40; t++) {
        const eps = (rand() - 0.5) * 2
        y = phi * y + eps
        path.push([t, y])
      }
      const acf1 = phi
      const varTheory = 1 / (1 - phi * phi)
      return {
        caption: 'When |φ₁| < 1 the AR(1) process is covariance-stationary with geometric autocorrelation ρ(k) = φ₁ᵏ.',
        metrics: [
          { label: 'Lag-1 ACF ρ(1)', value: acf1.toFixed(2), color: 'blue' },
          { label: 'Lag-3 ACF ρ(3)', value: Math.pow(phi, 3).toFixed(2), color: 'yellow' },
          { label: 'Variance Scale', value: varTheory.toFixed(2), color: 'green' },
        ],
        visual: {
          kind: 'plot',
          xLabel: 'Time t',
          yLabel: 'Y_t',
          xDomain: [0, 40],
          yDomain: [-4, 4],
          series: [{ label: `AR(1) φ=${phi.toFixed(2)}`, color: 'blue', points: path }],
        },
      }
    },
  },

  'ts-spectral': {
    id: 'ts-spectral',
    title: 'AR(1) Power Spectral Density S(ω)',
    params: [
      { key: 'phi', label: 'AR(1) coeff φ', min: -0.85, max: 0.85, step: 0.05, defaultValue: 0.65 },
    ],
    compute: ({ phi }) => {
      const pts: Array<[number, number]> = []
      let maxS = 0
      for (let i = 0; i <= 60; i++) {
        const w = (i / 60) * Math.PI
        const s = 1 / (1 + phi * phi - 2 * phi * Math.cos(w))
        if (s > maxS) maxS = s
        pts.push([w, s])
      }
      return {
        caption: 'Positive φ concentrates power at low frequencies (smooth trend-like waves); negative φ peaks near π (rapid alternating oscillations).',
        metrics: [
          { label: 'Peak Density', value: maxS.toFixed(2), color: 'yellow' },
          { label: 'Dominant Freq', value: phi >= 0 ? 'ω = 0 (Low)' : 'ω = π (High)', color: 'blue' },
        ],
        visual: {
          kind: 'plot',
          xLabel: 'Frequency ω ∈ [0, π]',
          yLabel: 'S(ω)',
          xDomain: [0, Math.PI],
          yDomain: [0, Math.max(2, maxS * 1.15)],
          series: [{ label: 'Spectral Density S(ω)', color: 'purple', points: pts }],
        },
      }
    },
  },

  // MI4721E — Queueing Systems
  'qs-mmc': {
    id: 'qs-mmc',
    title: 'M/M/1 Queue Utilization & State Probabilities',
    params: [
      { key: 'lambda', label: 'Arrival rate λ', min: 0.5, max: 4.5, step: 0.25, defaultValue: 2.5 },
      { key: 'mu', label: 'Service rate μ', min: 1, max: 6, step: 0.25, defaultValue: 3.5 },
    ],
    compute: ({ lambda, mu }) => {
      const rho = Math.min(0.98, lambda / mu)
      const stable = lambda < mu
      const L = stable ? rho / (1 - rho) : Infinity
      const Wq = stable ? rho / (mu - lambda) : Infinity
      const items: SimBarItem[] = Array.from({ length: 8 }, (_, n) => ({
        label: `P(${n})`,
        value: Number(((1 - rho) * Math.pow(rho, n)).toFixed(3)),
        color: n === 0 ? 'green' : n < 4 ? 'blue' : 'yellow',
      }))
      return {
        caption: 'As utilization ρ = λ/μ approaches 1, expected queue length L = ρ/(1−ρ) and wait time explode nonlinearly.',
        metrics: [
          { label: 'Utilization ρ', value: (lambda / mu).toFixed(2), color: stable ? 'blue' : 'red' },
          { label: 'Expected L', value: stable ? L.toFixed(2) : '∞', color: 'yellow' },
          { label: 'Wait Wq', value: stable ? Wq.toFixed(2) : '∞', color: stable ? 'green' : 'red' },
        ],
        visual: {
          kind: 'bars',
          yLabel: 'Probability P_n',
          items,
        },
      }
    },
  },

  'qs-jackson': {
    id: 'qs-jackson',
    title: '2-Node Open Jackson Network Flow',
    params: [
      { key: 'gamma1', label: 'External arrival γ₁', min: 0.5, max: 3, step: 0.25, defaultValue: 1.5 },
      { key: 'p12', label: 'Routing prob p₁₂', min: 0.1, max: 0.8, step: 0.05, defaultValue: 0.5 },
    ],
    compute: ({ gamma1, p12 }) => {
      // Traffic eqs: λ1 = γ1 + 0.2 λ2, λ2 = p12 λ1
      const lam1 = gamma1 / (1 - 0.2 * p12)
      const lam2 = p12 * lam1
      const mu1 = 3.5
      const mu2 = 3.0
      return {
        caption: 'Solving λ = γ + Pᵀλ yields exact effective arrival rates so each node behaves as an independent M/M/1 queue.',
        metrics: [
          { label: 'Effective λ₁', value: lam1.toFixed(2), color: 'blue' },
          { label: 'Effective λ₂', value: lam2.toFixed(2), color: 'green' },
          { label: 'Node 1 ρ₁', value: (lam1 / mu1).toFixed(2), color: lam1 < mu1 ? 'yellow' : 'red' },
        ],
        visual: {
          kind: 'bars',
          yLabel: 'Throughput / Capacity',
          items: [
            { label: 'λ₁', value: Number(lam1.toFixed(2)), color: 'blue' },
            { label: 'μ₁', value: mu1, color: 'teal' },
            { label: 'λ₂', value: Number(lam2.toFixed(2)), color: 'green' },
            { label: 'μ₂', value: mu2, color: 'purple' },
          ],
        },
      }
    },
  },

  // MI4752E — Monte Carlo
  'mc-variance-reduction': {
    id: 'mc-variance-reduction',
    title: 'Monte Carlo Quarter-Circle π Estimator',
    params: [
      { key: 'samples', label: 'Samples N', min: 40, max: 400, step: 20, defaultValue: 160 },
    ],
    compute: ({ samples }) => {
      const N = Math.round(samples)
      const rand = seededRandom(N * 3)
      let inside = 0
      const pts: Array<{ x: number; y: number; color: 'green' | 'red' }> = []
      for (let i = 0; i < N; i++) {
        const x = rand()
        const y = rand()
        const ok = x * x + y * y <= 1
        if (ok) inside++
        pts.push({ x, y, color: ok ? 'green' : 'red' })
      }
      const piEst = (4 * inside) / N
      return {
        caption: 'Standard Monte Carlo error decays slowly as O(1/√N). Variance reduction methods shrink the numerator constant without adding samples.',
        metrics: [
          { label: 'π Estimate', value: piEst.toFixed(4), color: 'blue' },
          { label: '|Error|', value: Math.abs(piEst - Math.PI).toFixed(4), color: 'yellow' },
          { label: 'SE ~ 1/√N', value: (1.64 / Math.sqrt(N)).toFixed(4), color: 'green' },
        ],
        visual: {
          kind: 'scatter',
          xLabel: 'u₁',
          yLabel: 'u₂',
          xDomain: [0, 1],
          yDomain: [0, 1],
          points: pts,
          circle: { r: 1 },
        },
      }
    },
  },

  'mc-mcmc': {
    id: 'mc-mcmc',
    title: 'Metropolis-Hastings Trace (Target 𝒩(0,1))',
    params: [
      { key: 'step', label: 'Proposal width σ', min: 0.2, max: 3.5, step: 0.2, defaultValue: 1.2 },
    ],
    compute: ({ step }) => {
      const rand = seededRandom(step * 41)
      let x = -2.5
      let accepted = 0
      const trace: Array<[number, number]> = []
      const N = 80
      for (let i = 0; i < N; i++) {
        const prop = x + (rand() - 0.5) * 2 * step
        const ratio = Math.exp(-0.5 * (prop * prop - x * x))
        if (rand() < ratio) {
          x = prop
          accepted++
        }
        trace.push([i, x])
      }
      const accRate = (accepted / N) * 100
      return {
        caption: 'Too-small σ gives high acceptance but slow sticky drift; too-large σ rejects often. Optimal 1D mixing hovers near 40–50%.',
        metrics: [
          { label: 'Accept Rate', value: `${accRate.toFixed(0)}%`, color: accRate > 25 && accRate < 70 ? 'green' : 'yellow' },
          { label: 'Proposal σ', value: step.toFixed(1), color: 'blue' },
        ],
        visual: {
          kind: 'plot',
          xLabel: 'Step t',
          yLabel: 'Chain State x_t',
          xDomain: [0, N],
          yDomain: [-3.5, 3.5],
          series: [{ label: 'MH Trace', color: 'blue', points: trace }],
        },
      }
    },
  },

  // MI3080E — Complex Analysis
  'ca-cauchy-riemann': {
    id: 'ca-cauchy-riemann',
    title: 'Conformal Map w = zᵏ Polar Grid',
    params: [
      { key: 'power', label: 'Exponent k (w = zᵏ)', min: 1, max: 3, step: 0.5, defaultValue: 2 },
    ],
    compute: ({ power }) => {
      const srcArc: Array<[number, number]> = []
      const imgArc: Array<[number, number]> = []
      for (let i = 0; i <= 40; i++) {
        const th = (i / 40) * (Math.PI / 2)
        srcArc.push([Math.cos(th), Math.sin(th)])
        imgArc.push([Math.cos(power * th), Math.sin(power * th)])
      }
      const srcRay: Array<[number, number]> = [[0, 0], [1, 1]]
      const rAngle = (Math.PI / 4) * power
      const imgRay: Array<[number, number]> = [[0, 0], [Math.SQRT2 * Math.cos(rAngle), Math.SQRT2 * Math.sin(rAngle)]]
      return {
        caption: 'Holomorphic maps satisfying Cauchy-Riemann equations preserve local intersection angles while multiplying polar arguments by k.',
        metrics: [
          { label: 'Angle Stretch', value: `×${power.toFixed(1)}`, color: 'yellow' },
          { label: 'Local Angle', value: '90° Preserved', color: 'green' },
        ],
        visual: {
          kind: 'plot',
          xLabel: 'Re(z) / Re(w)',
          yLabel: 'Im(z) / Im(w)',
          xDomain: [-1.5, 1.5],
          yDomain: [-1.5, 1.5],
          series: [
            { label: 'Domain quarter-arc', color: 'blue', points: srcArc, dashed: true },
            { label: 'Mapped arc zᵏ', color: 'yellow', points: imgArc },
            { label: 'Domain ray', color: 'green', points: srcRay, dashed: true },
            { label: 'Mapped ray', color: 'red', points: imgRay },
          ],
        },
      }
    },
  },

  'ca-residues': {
    id: 'ca-residues',
    title: 'Cauchy Residue Contour Enclosure',
    params: [
      { key: 'R', label: 'Contour radius R', min: 0.4, max: 3, step: 0.1, defaultValue: 1.5 },
    ],
    compute: ({ R }) => {
      // f(z) = 1/(z-0.8) + 2/(z+1.8): poles at z=0.8 (res=1), z=-1.8 (res=2)
      const circle: Array<[number, number]> = []
      for (let i = 0; i <= 60; i++) {
        const t = (i / 60) * Math.PI * 2
        circle.push([R * Math.cos(t), R * Math.sin(t)])
      }
      const resSum = (R > 0.8 ? 1 : 0) + (R > 1.8 ? 2 : 0)
      return {
        caption: 'Only residues of poles strictly inside the closed contour C contribute to ∮ f(z) dz = 2πi Σ Res(f, zₖ).',
        metrics: [
          { label: 'Σ Res inside C', value: String(resSum), color: 'yellow' },
          { label: '∮ f(z) dz', value: `${2 * resSum}πi`, color: 'green' },
          { label: 'Enclosed Poles', value: `${(R > 0.8 ? 1 : 0) + (R > 1.8 ? 1 : 0)} / 2`, color: 'blue' },
        ],
        visual: {
          kind: 'plot',
          xLabel: 'Re(z)',
          yLabel: 'Im(z)',
          xDomain: [-3.2, 3.2],
          yDomain: [-3.2, 3.2],
          series: [{ label: `Contour |z| = ${R.toFixed(1)}`, color: 'blue', points: circle }],
          markers: [
            { x: 0.8, y: 0, label: 'z₁=0.8 (Res 1)', color: R > 0.8 ? 'green' : 'red' },
            { x: -1.8, y: 0, label: 'z₂=−1.8 (Res 2)', color: R > 1.8 ? 'green' : 'red' },
          ],
        },
      }
    },
  },
}

export function getUpperDivSimConfig(chapterId: string): UpperDivSimConfig | undefined {
  return UPPER_DIV_SIM_CONFIGS[chapterId]
}

export function getDefaultSimParams(cfg: UpperDivSimConfig): Record<string, number> {
  const out: Record<string, number> = {}
  for (const p of cfg.params) out[p.key] = p.defaultValue
  return out
}
