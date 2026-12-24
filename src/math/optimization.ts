import { compile, type EvalFunction } from 'mathjs'
import { clampFinite } from './constants'

export type Field2DFn = (x: number, y: number) => number

export interface Compiled2DResult {
  fn: Field2DFn | null
  error: string | null
}

export function compileSafe2DExpr(
  exprStr: string,
  extraParams: Record<string, number> = {},
): Compiled2DResult {
  const trimmed = exprStr.trim()
  if (!trimmed) return { fn: null, error: 'Expression is empty' }
  try {
    const compiled: EvalFunction = compile(trimmed)
    const probe = compiled.evaluate({
      ...extraParams,
      x: 0.5,
      y: 0.5,
      pi: Math.PI,
      e: Math.E,
    })
    if (typeof probe !== 'number') {
      return { fn: null, error: 'Must evaluate to a number' }
    }
    const fn: Field2DFn = (x: number, y: number) => {
      try {
        const val = compiled.evaluate({
          ...extraParams,
          x,
          y,
          pi: Math.PI,
          e: Math.E,
        })
        return typeof val === 'number' && Number.isFinite(val)
          ? val
          : Number.NaN
      } catch {
        return Number.NaN
      }
    }
    return { fn, error: null }
  } catch (err) {
    return {
      fn: null,
      error: err instanceof Error ? err.message : 'Syntax error',
    }
  }
}

export function numericalGradient2D(
  f: Field2DFn,
  x: number,
  y: number,
  h = 1e-4,
): [number, number] {
  const fx = (f(x + h, y) - f(x - h, y)) / (2 * h)
  const fy = (f(x, y + h) - f(x, y - h)) / (2 * h)
  return [clampFinite(fx, 1e4, 0), clampFinite(fy, 1e4, 0)]
}

export interface GradientStepPoint {
  iter: number
  x: number
  y: number
  loss: number
  gradNorm: number
}

export interface GradientRunResult {
  points: GradientStepPoint[]
  status: 'converged' | 'oscillating' | 'saddle-stagnation' | 'diverged' | 'running'
}

export function runGradientDescent(
  f: Field2DFn,
  x0: number,
  y0: number,
  alpha: number,
  maxSteps = 40,
  momentum = 0,
): GradientRunResult {
  let x = x0
  let y = y0
  let vx = 0
  let vy = 0
  const points: GradientStepPoint[] = []

  const firstLoss = clampFinite(f(x, y), 1e5, 1e5)
  const [g0x, g0y] = numericalGradient2D(f, x, y)
  points.push({
    iter: 0,
    x,
    y,
    loss: firstLoss,
    gradNorm: Math.hypot(g0x, g0y),
  })

  let status: GradientRunResult['status'] = 'running'

  for (let k = 1; k <= maxSteps; k++) {
    const [gx, gy] = numericalGradient2D(f, x, y)
    const gNorm = Math.hypot(gx, gy)

    if (gNorm < 1e-4) {
      // Distinguish minimum vs saddle by checking Hessian curvature probe
      const f0 = f(x, y)
      const eps = 0.05
      const dirs = [
        f(x + eps, y) - f0,
        f(x - eps, y) - f0,
        f(x, y + eps) - f0,
        f(x, y - eps) - f0,
      ]
      const hasDrop = dirs.some((d) => d < -1e-6)
      status = hasDrop ? 'saddle-stagnation' : 'converged'
      break
    }

    vx = momentum * vx - alpha * gx
    vy = momentum * vy - alpha * gy
    x += vx
    y += vy

    const loss = f(x, y)
    if (!Number.isFinite(loss) || Math.hypot(x, y) > 25 || Math.abs(loss) > 1e4) {
      points.push({
        iter: k,
        x: clampFinite(x, 25, 0),
        y: clampFinite(y, 25, 0),
        loss: clampFinite(loss, 1e4, 1e4),
        gradNorm: gNorm,
      })
      status = 'diverged'
      break
    }

    const [ngx, ngy] = numericalGradient2D(f, x, y)
    points.push({
      iter: k,
      x,
      y,
      loss,
      gradNorm: Math.hypot(ngx, ngy),
    })
  }

  if (status === 'running' && points.length >= 6) {
    const tail = points.slice(-4)
    const maxLoss = Math.max(...tail.map((p) => p.loss))
    if (maxLoss > points[0].loss * 1.1) {
      status = 'oscillating'
    } else if (tail[tail.length - 1].gradNorm < 0.02) {
      status = 'converged'
    } else {
      status = 'oscillating'
    }
  }

  return { points, status }
}

export interface PathIntegralResult {
  lineWork: number
  scalarIntegral: number
  samples: { t: number; x: number; y: number; accumWork: number; accumScalar: number }[]
}

export function computePathIntegral(
  xFn: (t: number) => number,
  yFn: (t: number) => number,
  pFn: Field2DFn,
  qFn: Field2DFn,
  scalarFn: Field2DFn,
  tMin: number,
  tMax: number,
  steps = 160,
): PathIntegralResult {
  const dt = (tMax - tMin) / steps
  const h = 1e-4
  let accumWork = 0
  let accumScalar = 0
  const samples: PathIntegralResult['samples'] = []

  for (let i = 0; i <= steps; i++) {
    const t = tMin + i * dt
    const x = xFn(t)
    const y = yFn(t)
    const dx = (xFn(t + h) - xFn(t - h)) / (2 * h)
    const dy = (yFn(t + h) - yFn(t - h)) / (2 * h)

    if (i > 0) {
      const p = pFn(x, y)
      const q = qFn(x, y)
      const fVal = scalarFn(x, y)
      if (Number.isFinite(p) && Number.isFinite(q)) {
        accumWork += (p * dx + q * dy) * dt
      }
      if (Number.isFinite(fVal)) {
        accumScalar += fVal * Math.hypot(dx, dy) * dt
      }
    }
    samples.push({ t, x, y, accumWork, accumScalar })
  }

  return {
    lineWork: accumWork,
    scalarIntegral: accumScalar,
    samples,
  }
}

export function tourLength(cities: [number, number][], order: number[]): number {
  let dist = 0
  for (let i = 0; i < order.length; i++) {
    const a = cities[order[i]]
    const b = cities[order[(i + 1) % order.length]]
    dist += Math.hypot(a[0] - b[0], a[1] - b[1])
  }
  return dist
}
