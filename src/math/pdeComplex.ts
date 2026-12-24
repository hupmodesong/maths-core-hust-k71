import { clampFinite } from './constants'

export function lpNorm(x: number, y: number, p: number): number {
  if (p >= 50) return Math.max(Math.abs(x), Math.abs(y))
  return Math.pow(Math.pow(Math.abs(x), p) + Math.pow(Math.abs(y), p), 1 / p)
}

export function lpUnitBallPoints(p: number, samples = 240): [number, number][] {
  const pts: [number, number][] = []
  for (let i = 0; i <= samples; i++) {
    const theta = (i / samples) * 2 * Math.PI
    const c = Math.cos(theta)
    const s = Math.sin(theta)
    const norm = lpNorm(c, s, p)
    const r = norm > 1e-9 ? 1 / norm : 0
    pts.push([c * r, s * r])
  }
  return pts
}

export function solveHeat1D(
  nx: number,
  steps: number,
  r: number,
  boundary: 'dirichlet' | 'neumann',
): number[][] {
  // u_t = alpha u_xx -> u_i^{n+1} = u_i^n + r (u_{i+1}^n - 2u_i^n + u_{i-1}^n)
  // Stable iff r <= 0.5
  let u = Array.from({ length: nx }, (_, i) => {
    const x = i / (nx - 1)
    return Math.exp(-60 * (x - 0.5) ** 2) + 0.4 * Math.sin(3 * Math.PI * x)
  })
  if (boundary === 'dirichlet') {
    u[0] = 0
    u[nx - 1] = 0
  }
  const history: number[][] = [u]
  for (let n = 0; n < steps; n++) {
    const next = [...u]
    for (let i = 1; i < nx - 1; i++) {
      next[i] = clampFinite(u[i] + r * (u[i + 1] - 2 * u[i] + u[i - 1]), 50, 0)
    }
    if (boundary === 'dirichlet') {
      next[0] = 0
      next[nx - 1] = 0
    } else {
      next[0] = next[1]
      next[nx - 1] = next[nx - 2]
    }
    u = next
    history.push(u)
  }
  return history
}

export function solveWave1D(
  nx: number,
  steps: number,
  cfl: number,
): number[][] {
  // u_tt = c^2 u_xx -> stable iff cfl <= 1.0
  let uPrev = Array.from({ length: nx }, (_, i) => {
    const x = i / (nx - 1)
    return Math.exp(-80 * (x - 0.35) ** 2)
  })
  uPrev[0] = 0
  uPrev[nx - 1] = 0

  let uCurr = [...uPrev]
  const history: number[][] = [uPrev, uCurr]
  const c2 = cfl * cfl

  for (let n = 1; n < steps; n++) {
    const uNext = Array(nx).fill(0)
    for (let i = 1; i < nx - 1; i++) {
      uNext[i] = clampFinite(
        2 * uCurr[i] - uPrev[i] + c2 * (uCurr[i + 1] - 2 * uCurr[i] + uCurr[i - 1]),
        50,
        0,
      )
    }
    uPrev = uCurr
    uCurr = uNext
    history.push(uCurr)
  }
  return history
}

export type ConformalMapKind = 'square' | 'exp' | 'reciprocal' | 'joukowsky'

export function evalConformalMap(
  x: number,
  y: number,
  kind: ConformalMapKind,
): [number, number] {
  if (kind === 'square') {
    return [x * x - y * y, 2 * x * y]
  }
  if (kind === 'exp') {
    const ex = Math.exp(Math.max(-5, Math.min(3, x)))
    return [ex * Math.cos(y), ex * Math.sin(y)]
  }
  if (kind === 'reciprocal') {
    const r2 = x * x + y * y
    if (r2 < 0.04) return [Number.NaN, Number.NaN]
    return [x / r2, -y / r2]
  }
  // Joukowsky z + 1/z
  const r2 = x * x + y * y
  if (r2 < 0.04) return [Number.NaN, Number.NaN]
  return [x + x / r2, y - y / r2]
}
