/**
 * Pure math engines for Year 1 University Linear Algebra:
 * - Step-by-step Gaussian Elimination & RREF (records every row operation, pivots, rank, nullity)
 * - Cofactor expansion for 2×2 and 3×3 determinants
 * - Exact 2×2 Singular Value Decomposition (A = U Σ V^T)
 * - Complex number arithmetic & n-th roots of unity
 */

export type RowOpType = 'init' | 'swap' | 'scale' | 'shear'

export interface RowOpStep {
  matrix: number[][]
  description: string
  opType: RowOpType
  opLatex: string
  detFactor: number
  detCurrent: number
  cumulativeScale: number
  elemMatrix: number[][]
  pivotRow: number
  pivotCol: number
}

export interface RrefResult {
  steps: RowOpStep[]
  rref: number[][]
  pivotCols: number[]
  rank: number
  nullity: number
  detOriginal: number
}

function cloneMatrix(m: number[][]): number[][] {
  return m.map((r) => [...r])
}

function identityMatrix(n: number): number[][] {
  return Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)),
  )
}

function fmt(n: number): string {
  if (Math.abs(n) < 1e-9) return '0'
  const r = Math.round(n * 100) / 100
  return Number.isInteger(r) ? String(r) : r.toFixed(2).replace(/\.?0+$/, '')
}

export function detNxN(m: number[][]): number {
  const n = m.length
  if (n === 1) return m[0][0]
  if (n === 2) return m[0][0] * m[1][1] - m[0][1] * m[1][0]
  if (n === 3) {
    return (
      m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
      m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
      m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])
    )
  }
  const a = cloneMatrix(m)
  let det = 1
  for (let c = 0; c < n; c++) {
    let pivot = c
    for (let i = c + 1; i < n; i++) {
      if (Math.abs(a[i][c]) > Math.abs(a[pivot][c])) pivot = i
    }
    if (Math.abs(a[pivot][c]) < 1e-12) return 0
    if (pivot !== c) {
      ;[a[c], a[pivot]] = [a[pivot], a[c]]
      det = -det
    }
    det *= a[c][c]
    for (let i = c + 1; i < n; i++) {
      const f = a[i][c] / a[c][c]
      for (let j = c; j < n; j++) a[i][j] -= f * a[c][j]
    }
  }
  return det
}

function leadingSquare(m: number[][], n: number): number[][] {
  return m.slice(0, n).map((row) => row.slice(0, n))
}

export function computeRrefSteps(input: number[][], coeffCols = input[0].length - 1): RrefResult {
  const m = cloneMatrix(input)
  const rows = m.length
  const cols = m[0]?.length ?? 0
  const maxPivotCol = Math.min(cols, coeffCols)
  const sqN = Math.min(rows, maxPivotCol)
  const detOriginal = detNxN(leadingSquare(m, sqN))
  let cumulativeScale = 1

  const steps: RowOpStep[] = [
    {
      matrix: cloneMatrix(m),
      description: 'Initial [A | b]',
      opType: 'init',
      opLatex: 'A_0',
      detFactor: 1,
      detCurrent: detOriginal,
      cumulativeScale: 1,
      elemMatrix: identityMatrix(rows),
      pivotRow: -1,
      pivotCol: -1,
    },
  ]
  const pivotCols: number[] = []
  let r = 0

  for (let c = 0; c < maxPivotCol && r < rows; c++) {
    let pivot = r
    for (let i = r + 1; i < rows; i++) {
      if (Math.abs(m[i][c]) > Math.abs(m[pivot][c])) pivot = i
    }
    if (Math.abs(m[pivot][c]) < 1e-9) continue

    if (pivot !== r) {
      const tmp = m[r]
      m[r] = m[pivot]
      m[pivot] = tmp
      cumulativeScale *= -1
      const E = identityMatrix(rows)
      ;[E[r], E[pivot]] = [E[pivot], E[r]]
      steps.push({
        matrix: cloneMatrix(m),
        description: `Swap R${r + 1} ↔ R${pivot + 1}`,
        opType: 'swap',
        opLatex: `R_${r + 1} \\leftrightarrow R_${pivot + 1}`,
        detFactor: -1,
        detCurrent: detNxN(leadingSquare(m, sqN)),
        cumulativeScale,
        elemMatrix: E,
        pivotRow: r,
        pivotCol: c,
      })
    }

    const pv = m[r][c]
    if (Math.abs(pv - 1) > 1e-9) {
      const factor = 1 / pv
      for (let j = 0; j < cols; j++) {
        m[r][j] = Math.abs(m[r][j] * factor) < 1e-10 ? 0 : m[r][j] * factor
      }
      cumulativeScale *= factor
      const E = identityMatrix(rows)
      E[r][r] = factor
      steps.push({
        matrix: cloneMatrix(m),
        description: `Scale R${r + 1} ← (${fmt(factor)})·R${r + 1}`,
        opType: 'scale',
        opLatex: `R_${r + 1} \\leftarrow ${fmt(factor)}\\,R_${r + 1}`,
        detFactor: factor,
        detCurrent: detNxN(leadingSquare(m, sqN)),
        cumulativeScale,
        elemMatrix: E,
        pivotRow: r,
        pivotCol: c,
      })
    }

    for (let i = 0; i < rows; i++) {
      if (i === r) continue
      const factor = m[i][c]
      if (Math.abs(factor) < 1e-9) continue
      for (let j = 0; j < cols; j++) {
        const val = m[i][j] - factor * m[r][j]
        m[i][j] = Math.abs(val) < 1e-10 ? 0 : val
      }
      const E = identityMatrix(rows)
      E[i][r] = -factor
      const signStr = factor > 0 ? '-' : '+'
      steps.push({
        matrix: cloneMatrix(m),
        description: `R${i + 1} ← R${i + 1} ${factor > 0 ? '−' : '+'} ${fmt(Math.abs(factor))}·R${r + 1}`,
        opType: 'shear',
        opLatex: `R_${i + 1} \\leftarrow R_${i + 1} ${signStr} ${fmt(Math.abs(factor))}\\,R_${r + 1}`,
        detFactor: 1,
        detCurrent: detNxN(leadingSquare(m, sqN)),
        cumulativeScale,
        elemMatrix: E,
        pivotRow: r,
        pivotCol: c,
      })
    }

    pivotCols.push(c)
    r++
  }

  return {
    steps,
    rref: cloneMatrix(m),
    pivotCols,
    rank: pivotCols.length,
    nullity: Math.max(0, coeffCols - pivotCols.length),
    detOriginal,
  }
}

export function det2x2(m: number[][]): number {
  return m[0][0] * m[1][1] - m[0][1] * m[1][0]
}

export function det3x3Cofactors(m: number[][]): {
  det: number
  cofactors: [number, number, number]
  minors: [number, number, number]
} {
  const m0 = m[1][1] * m[2][2] - m[1][2] * m[2][1]
  const m1 = m[1][0] * m[2][2] - m[1][2] * m[2][0]
  const m2 = m[1][0] * m[2][1] - m[1][1] * m[2][0]
  const c0 = m0
  const c1 = -m1
  const c2 = m2
  return {
    det: m[0][0] * c0 + m[0][1] * c1 + m[0][2] * c2,
    cofactors: [c0, c1, c2],
    minors: [m0, m1, m2],
  }
}

export interface Svd2x2Result {
  U: [[number, number], [number, number]]
  S: [number, number]
  Vt: [[number, number], [number, number]]
  thetaU: number
  thetaV: number
}

/**
 * Exact real 2×2 SVD: A = U * diag(s1, s2) * Vt with s1 >= s2 >= 0
 */
export function svd2x2(
  a: number,
  b: number,
  c: number,
  d: number,
): Svd2x2Result {
  // Compute symmetric A^T A = [[p, r], [r, q]]
  const p = a * a + c * c
  const q = b * b + d * d
  const r = a * b + c * d

  const thetaV = 0.5 * Math.atan2(2 * r, p - q)
  const cv = Math.cos(thetaV)
  const sv = Math.sin(thetaV)

  let v1: [number, number] = [cv, sv]
  let v2: [number, number] = [-sv, cv]

  // Images A v1, A v2
  let av1: [number, number] = [a * v1[0] + b * v1[1], c * v1[0] + d * v1[1]]
  let av2: [number, number] = [a * v2[0] + b * v2[1], c * v2[0] + d * v2[1]]

  let s1 = Math.hypot(av1[0], av1[1])
  let s2 = Math.hypot(av2[0], av2[1])

  if (s2 > s1) {
    const tmpS = s1
    s1 = s2
    s2 = tmpS
    const tmpV = v1
    v1 = v2
    v2 = tmpV
    const tmpAV = av1
    av1 = av2
    av2 = tmpAV
  }

  let u1: [number, number]
  let u2: [number, number]

  if (s1 > 1e-10) {
    u1 = [av1[0] / s1, av1[1] / s1]
  } else {
    u1 = [1, 0]
  }

  if (s2 > 1e-10) {
    u2 = [av2[0] / s2, av2[1] / s2]
  } else {
    u2 = [-u1[1], u1[0]]
  }

  // Ensure U is clean orthogonal with u2 perpendicular to u1
  const dot = u1[0] * u2[0] + u1[1] * u2[1]
  if (Math.abs(dot) > 1e-6) {
    const sign = u1[0] * u2[1] - u1[1] * u2[0] >= 0 ? 1 : -1
    u2 = [-sign * u1[1], sign * u1[0]]
  }

  return {
    U: [
      [u1[0], u2[0]],
      [u1[1], u2[1]],
    ],
    S: [s1, s2],
    Vt: [
      [v1[0], v1[1]],
      [v2[0], v2[1]],
    ],
    thetaU: Math.atan2(u1[1], u1[0]),
    thetaV: Math.atan2(v1[1], v1[0]),
  }
}

export function complexRootsOfUnity(n: number, r = 1, phi = 0): { re: number; im: number }[] {
  const safeN = Math.max(1, Math.round(n))
  const mag = Math.pow(Math.max(0.01, r), 1 / safeN)
  const out: { re: number; im: number }[] = []
  for (let k = 0; k < safeN; k++) {
    const ang = (phi + 2 * Math.PI * k) / safeN
    out.push({ re: mag * Math.cos(ang), im: mag * Math.sin(ang) })
  }
  return out
}
