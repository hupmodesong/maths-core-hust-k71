import { EPS, isZero } from './constants'

export type Matrix = number[][]

export interface RrefResult {
  rref: Matrix
  pivotCols: number[]
  freeCols: number[]
  rank: number
  nullity: number
}

export interface Eigen2x2Result {
  kind: 'distinct-real' | 'repeated-diagonal' | 'defective-shear' | 'complex-conjugate'
  eigenvalues: { re: number; im: number }[]
  eigenvectors: number[][]
  summary: string
  rotationAngleRad?: number
  radialScale?: number
}

export interface Eigen3x3Result {
  kind: 'all-real' | 'one-real-two-complex'
  eigenvalues: { re: number; im: number }[]
  realEigenvectors: number[][]
}

export type QuadraticDefiniteness =
  | 'positive-definite'
  | 'positive-semidefinite'
  | 'indefinite'
  | 'negative-definite'
  | 'negative-semidefinite'
  | 'zero'

export interface QuadraticFormResult {
  symmetricMatrix: Matrix
  lambda1: number
  lambda2: number
  v1: [number, number]
  v2: [number, number]
  definiteness: QuadraticDefiniteness
  geometryLabel: string
}

export function cloneMatrix(A: Matrix): Matrix {
  return A.map((row) => [...row])
}

export function matVecMul(A: Matrix, v: number[]): number[] {
  return A.map((row) => row.reduce((sum, aij, j) => sum + aij * (v[j] ?? 0), 0))
}

export function matMul(A: Matrix, B: Matrix): Matrix {
  const m = A.length
  const k = A[0]?.length ?? 0
  const n = B[0]?.length ?? 0
  const C: Matrix = Array.from({ length: m }, () => Array(n).fill(0))
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      let s = 0
      for (let p = 0; p < k; p++) {
        s += A[i][p] * B[p][j]
      }
      C[i][j] = isZero(s) ? 0 : s
    }
  }
  return C
}

export function trace(A: Matrix): number {
  const n = Math.min(A.length, A[0]?.length ?? 0)
  let s = 0
  for (let i = 0; i < n; i++) s += A[i][i]
  return isZero(s) ? 0 : s
}

export function determinant(A: Matrix): number {
  const n = A.length
  if (n === 1) return A[0][0]
  if (n === 2) {
    const d = A[0][0] * A[1][1] - A[0][1] * A[1][0]
    return isZero(d) ? 0 : d
  }
  if (n === 3) {
    const d =
      A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) -
      A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) +
      A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0])
    return isZero(d) ? 0 : d
  }
  // Gaussian elimination fallback for n > 3
  const M = cloneMatrix(A)
  let det = 1
  for (let col = 0; col < n; col++) {
    let pivot = col
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(M[r][col]) > Math.abs(M[pivot][col])) pivot = r
    }
    if (isZero(M[pivot][col])) return 0
    if (pivot !== col) {
      ;[M[col], M[pivot]] = [M[pivot], M[col]]
      det *= -1
    }
    det *= M[col][col]
    for (let r = col + 1; r < n; r++) {
      const factor = M[r][col] / M[col][col]
      for (let c = col; c < n; c++) M[r][c] -= factor * M[col][c]
    }
  }
  return isZero(det) ? 0 : det
}

export function rref(A: Matrix, eps = EPS): RrefResult {
  const m = A.length
  const n = A[0]?.length ?? 0
  const M = cloneMatrix(A)
  const pivotCols: number[] = []
  let row = 0

  for (let col = 0; col < n && row < m; col++) {
    let best = row
    for (let r = row + 1; r < m; r++) {
      if (Math.abs(M[r][col]) > Math.abs(M[best][col])) best = r
    }
    if (Math.abs(M[best][col]) <= eps) continue

    ;[M[row], M[best]] = [M[best], M[row]]
    const piv = M[row][col]
    for (let c = col; c < n; c++) M[row][c] /= piv

    for (let r = 0; r < m; r++) {
      if (r === row) continue
      const factor = M[r][col]
      if (Math.abs(factor) <= eps) continue
      for (let c = col; c < n; c++) {
        M[r][c] -= factor * M[row][c]
        if (Math.abs(M[r][c]) <= eps) M[r][c] = 0
      }
    }
    pivotCols.push(col)
    row++
  }

  for (let r = 0; r < m; r++) {
    for (let c = 0; c < n; c++) {
      if (Math.abs(M[r][c]) <= eps) M[r][c] = 0
    }
  }

  const freeCols: number[] = []
  for (let c = 0; c < n; c++) {
    if (!pivotCols.includes(c)) freeCols.push(c)
  }

  return {
    rref: M,
    pivotCols,
    freeCols,
    rank: pivotCols.length,
    nullity: freeCols.length,
  }
}

export function normalizeVec(v: number[]): number[] {
  const norm = Math.hypot(...v)
  if (norm <= EPS) return v.map(() => 0)
  return v.map((x) => (isZero(x / norm) ? 0 : x / norm))
}

export function nullspaceBasis(A: Matrix, eps = EPS): number[][] {
  const n = A[0]?.length ?? 0
  const { rref: R, pivotCols, freeCols } = rref(A, eps)
  return freeCols.map((freeCol) => {
    const vec = Array(n).fill(0)
    vec[freeCol] = 1
    pivotCols.forEach((pCol, pRow) => {
      vec[pCol] = -R[pRow][freeCol]
    })
    return normalizeVec(vec)
  })
}

export function columnSpaceBasis(A: Matrix, eps = EPS): number[][] {
  const { pivotCols } = rref(A, eps)
  return pivotCols.map((colIdx) => A.map((row) => row[colIdx]))
}

function eigenvectorFor2x2(A: Matrix, lambda: number): number[] {
  const a = A[0][0] - lambda
  const b = A[0][1]
  const c = A[1][0]
  const d = A[1][1] - lambda
  if (Math.hypot(a, b) >= Math.hypot(c, d)) {
    if (Math.hypot(a, b) <= EPS) return [1, 0]
    return normalizeVec([-b, a])
  }
  if (Math.hypot(c, d) <= EPS) return [0, 1]
  return normalizeVec([-d, c])
}

export function eigen2x2(A: Matrix): Eigen2x2Result {
  const a = A[0][0]
  const b = A[0][1]
  const c = A[1][0]
  const d = A[1][1]
  const tr = a + d
  const det = a * d - b * c
  const disc = tr * tr - 4 * det

  if (disc < -EPS) {
    const re = tr / 2
    const im = Math.sqrt(-disc) / 2
    const radialScale = Math.hypot(re, im)
    const rotationAngleRad = Math.atan2(c - b, a + d)
    return {
      kind: 'complex-conjugate',
      eigenvalues: [
        { re: isZero(re) ? 0 : re, im },
        { re: isZero(re) ? 0 : re, im: -im },
      ],
      eigenvectors: [],
      rotationAngleRad,
      radialScale,
      summary: 'Rotation + scaling plane (no real invariant lines)',
    }
  }

  if (Math.abs(disc) <= EPS) {
    const lam = isZero(tr / 2) ? 0 : tr / 2
    const offDiag = Math.hypot(b, c) + Math.abs(a - d)
    if (offDiag <= EPS) {
      return {
        kind: 'repeated-diagonal',
        eigenvalues: [
          { re: lam, im: 0 },
          { re: lam, im: 0 },
        ],
        eigenvectors: [
          [1, 0],
          [0, 1],
        ],
        summary: 'Isotropic scaling (2D eigenspace)',
      }
    }
    return {
      kind: 'defective-shear',
      eigenvalues: [
        { re: lam, im: 0 },
        { re: lam, im: 0 },
      ],
      eigenvectors: [eigenvectorFor2x2(A, lam)],
      summary: 'Defective shear (repeated eigenvalue, 1D eigenspace)',
    }
  }

  const sqrtDisc = Math.sqrt(disc)
  const l1 = (tr + sqrtDisc) / 2
  const l2 = (tr - sqrtDisc) / 2
  return {
    kind: 'distinct-real',
    eigenvalues: [
      { re: isZero(l1) ? 0 : l1, im: 0 },
      { re: isZero(l2) ? 0 : l2, im: 0 },
    ],
    eigenvectors: [eigenvectorFor2x2(A, l1), eigenvectorFor2x2(A, l2)],
    summary: 'Two real stretching axes',
  }
}

export function eigen3x3(A: Matrix): Eigen3x3Result {
  // Characteristic polynomial: -lam^3 + c2*lam^2 - c1*lam + c0 = 0
  // Equivalently lam^3 - tr*lam^2 + p1*lam - det = 0
  const tr = trace(A)
  const det = determinant(A)
  const m11 = A[1][1] * A[2][2] - A[1][2] * A[2][1]
  const m00 = A[0][0] * A[2][2] - A[0][2] * A[2][0]
  const m22 = A[0][0] * A[1][1] - A[0][1] * A[1][0]
  const p1 = m11 + m00 + m22

  // Depressed cubic t^3 + p*t + q = 0 via lam = t + tr/3
  const p = p1 - (tr * tr) / 3
  const q = (-2 * tr * tr * tr) / 27 + (tr * p1) / 3 - det
  const disc = (q * q) / 4 + (p * p * p) / 27

  const roots: { re: number; im: number }[] = []
  if (disc <= EPS) {
    if (Math.abs(p) <= EPS && Math.abs(q) <= EPS) {
      const r = isZero(tr / 3) ? 0 : tr / 3
      roots.push({ re: r, im: 0 }, { re: r, im: 0 }, { re: r, im: 0 })
    } else {
      const rho = 2 * Math.sqrt(Math.max(0, -p / 3))
      const cosArg = Math.max(-1, Math.min(1, (3 * q) / (p * rho)))
      const phi = Math.acos(cosArg) / 3
      for (let k = 0; k < 3; k++) {
        const val = rho * Math.cos(phi - (2 * Math.PI * k) / 3) + tr / 3
        roots.push({ re: isZero(val) ? 0 : val, im: 0 })
      }
      roots.sort((u, v) => v.re - u.re)
    }
  } else {
    const sqrtD = Math.sqrt(disc)
    const u = Math.cbrt(-q / 2 + sqrtD)
    const v = Math.cbrt(-q / 2 - sqrtD)
    const realRoot = u + v + tr / 3
    const rePart = -(u + v) / 2 + tr / 3
    const imPart = (Math.sqrt(3) / 2) * Math.abs(u - v)
    roots.push(
      { re: isZero(realRoot) ? 0 : realRoot, im: 0 },
      { re: isZero(rePart) ? 0 : rePart, im: imPart },
      { re: isZero(rePart) ? 0 : rePart, im: -imPart },
    )
  }

  const realRoots = roots.filter((r) => isZero(r.im, 1e-6)).map((r) => r.re)
  const uniqueReal: number[] = []
  for (const r of realRoots) {
    if (!uniqueReal.some((u) => Math.abs(u - r) < 1e-5)) uniqueReal.push(r)
  }

  const realEigenvectors: number[][] = []
  for (const lam of uniqueReal) {
    const shifted = A.map((row, i) =>
      row.map((val, j) => (i === j ? val - lam : val)),
    )
    const basis = nullspaceBasis(shifted, 1e-5)
    for (const vec of basis) realEigenvectors.push(vec)
  }

  return {
    kind: disc <= EPS ? 'all-real' : 'one-real-two-complex',
    eigenvalues: roots,
    realEigenvectors,
  }
}

export function quadraticFormClassify(A: Matrix): QuadraticFormResult {
  const a = A[0][0]
  const b = 0.5 * (A[0][1] + A[1][0])
  const c = A[1][1]
  const sym: Matrix = [
    [a, b],
    [b, c],
  ]
  const eig = eigen2x2(sym)
  const l1 = eig.eigenvalues[0].re
  const l2 = eig.eigenvalues[1].re
  const v1: [number, number] = [
    eig.eigenvectors[0]?.[0] ?? 1,
    eig.eigenvectors[0]?.[1] ?? 0,
  ]
  const v2: [number, number] = [-v1[1], v1[0]]

  let definiteness: QuadraticDefiniteness
  let geometryLabel: string
  if (isZero(l1) && isZero(l2)) {
    definiteness = 'zero'
    geometryLabel = 'Flat Plane (z = 0)'
  } else if (l1 > EPS && l2 > EPS) {
    definiteness = 'positive-definite'
    geometryLabel = 'Elliptic Paraboloid Cup (Unique Minimum)'
  } else if (l1 < -EPS && l2 < -EPS) {
    definiteness = 'negative-definite'
    geometryLabel = 'Inverted Cup (Unique Maximum)'
  } else if ((l1 > EPS && isZero(l2)) || (isZero(l1) && l2 > EPS)) {
    definiteness = 'positive-semidefinite'
    geometryLabel = 'Parabolic Trough (Degenerate Valley)'
  } else if ((l1 < -EPS && isZero(l2)) || (isZero(l1) && l2 < -EPS)) {
    definiteness = 'negative-semidefinite'
    geometryLabel = 'Inverted Trough (Degenerate Ridge)'
  } else {
    definiteness = 'indefinite'
    geometryLabel = 'Hyperbolic Saddle (Mixed Curvature)'
  }

  return {
    symmetricMatrix: sym,
    lambda1: l1,
    lambda2: l2,
    v1,
    v2,
    definiteness,
    geometryLabel,
  }
}

export function dotProduct(u: number[], v: number[]): number {
  let sum = 0
  const n = Math.min(u.length, v.length)
  for (let i = 0; i < n; i++) sum += u[i] * v[i]
  return isZero(sum) ? 0 : sum
}

export function crossProduct3D(
  u: [number, number, number],
  v: [number, number, number],
): [number, number, number] {
  const cx = u[1] * v[2] - u[2] * v[1]
  const cy = u[2] * v[0] - u[0] * v[2]
  const cz = u[0] * v[1] - u[1] * v[0]
  return [isZero(cx) ? 0 : cx, isZero(cy) ? 0 : cy, isZero(cz) ? 0 : cz]
}

export function inverse2x2(P: Matrix): Matrix | null {
  const det = determinant(P)
  if (Math.abs(det) <= EPS) return null
  return [
    [P[1][1] / det, -P[0][1] / det],
    [-P[1][0] / det, P[0][0] / det],
  ]
}

/** Expresses standard transform A in custom basis P: A_B = P^{-1} A P. */
export function similarityTransform2x2(A: Matrix, P: Matrix): Matrix | null {
  const Pinv = inverse2x2(P)
  if (!Pinv) return null
  return matMul(Pinv, matMul(A, P))
}

export interface GramSchmidtResult {
  orthogonal: number[][]
  orthonormal: number[][]
  R: Matrix
  projections: number[][]
  linearlyIndependent: boolean
}

/** Step-by-step Gram-Schmidt orthonormalization producing Q and upper-triangular R (A = QR). */
export function gramSchmidt(vectors: number[][]): GramSchmidtResult {
  const k = vectors.length
  const dim = vectors[0]?.length ?? 0
  const orthogonal: number[][] = []
  const orthonormal: number[][] = []
  const projections: number[][] = []
  const R: Matrix = Array.from({ length: k }, () => Array(k).fill(0))
  let linearlyIndependent = true

  for (let i = 0; i < k; i++) {
    let u = [...vectors[i]]
    const totalProj = Array(dim).fill(0)
    for (let j = 0; j < i; j++) {
      const e = orthonormal[j]
      const eNorm = Math.hypot(...e)
      if (eNorm <= EPS) continue
      const rij = dotProduct(vectors[i], e)
      R[j][i] = isZero(rij) ? 0 : rij
      for (let d = 0; d < dim; d++) {
        const p = rij * e[d]
        u[d] -= p
        totalProj[d] += p
      }
    }
    const normU = Math.hypot(...u)
    R[i][i] = isZero(normU) ? 0 : normU
    orthogonal.push(u.map((x) => (isZero(x) ? 0 : x)))
    projections.push(totalProj)
    if (normU <= 1e-6) {
      linearlyIndependent = false
      orthonormal.push(Array(dim).fill(0))
    } else {
      orthonormal.push(u.map((x) => (isZero(x / normU) ? 0 : x / normU)))
    }
  }

  return { orthogonal, orthonormal, R, projections, linearlyIndependent }
}

/** General Bilinear Form B(u, v) = u^T A v. */
export function evalBilinearForm(u: number[], A: Matrix, v: number[]): number {
  const av = matVecMul(A, v)
  return dotProduct(u, av)
}
