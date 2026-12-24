import { clampFinite } from './constants'

export function evalTaylorSin(x: number, degree: number): number {
  let sum = 0
  let term = x
  for (let k = 0; 2 * k + 1 <= degree; k++) {
    if (k > 0) {
      term *= (-x * x) / ((2 * k) * (2 * k + 1))
    }
    sum += term
  }
  return sum
}

export function evalTaylorCos(x: number, degree: number): number {
  let sum = 0
  let term = 1
  for (let k = 0; 2 * k <= degree; k++) {
    if (k > 0) {
      term *= (-x * x) / ((2 * k - 1) * (2 * k))
    }
    sum += term
  }
  return sum
}

export function evalTaylorExp(x: number, degree: number): number {
  let sum = 1
  let term = 1
  for (let k = 1; k <= degree; k++) {
    term *= x / k
    sum += term
  }
  return clampFinite(sum, 1e4, 0)
}

/** Taylor series 1/(1-x) = sum x^k (illustrates radius of convergence |x| < 1). */
export function evalTaylorGeom(x: number, degree: number): number {
  let sum = 0
  let pow = 1
  for (let k = 0; k <= degree; k++) {
    sum += pow
    pow *= x
  }
  return clampFinite(sum, 1e3, 0)
}

export function evalFourierSquare(x: number, harmonics: number): number {
  let sum = 0
  for (let k = 1; k <= harmonics; k++) {
    const n = 2 * k - 1
    sum += Math.sin(n * x) / n
  }
  return (4 / Math.PI) * sum
}

export function evalFourierSawtooth(x: number, harmonics: number): number {
  let sum = 0
  for (let k = 1; k <= harmonics; k++) {
    sum += (Math.pow(-1, k + 1) * Math.sin(k * x)) / k
  }
  return 2 * sum
}

export type OdeStepMethod = 'euler' | 'midpoint' | 'rk4'

export interface OdePoint {
  t: number
  y: number
}

export function solveScalarOde(
  rhs: (t: number, y: number) => number,
  t0: number,
  y0: number,
  h: number,
  tEnd: number,
  method: OdeStepMethod,
): OdePoint[] {
  const points: OdePoint[] = [{ t: t0, y: y0 }]
  let t = t0
  let y = y0
  const maxSteps = Math.min(400, Math.max(1, Math.ceil((tEnd - t0) / Math.max(1e-3, h))))

  for (let i = 0; i < maxSteps; i++) {
    const dt = Math.min(h, tEnd - t)
    if (dt <= 1e-9) break
    let nextY = y
    if (method === 'euler') {
      nextY = y + dt * rhs(t, y)
    } else if (method === 'midpoint') {
      const k1 = rhs(t, y)
      const k2 = rhs(t + dt / 2, y + (dt / 2) * k1)
      nextY = y + dt * k2
    } else {
      const k1 = rhs(t, y)
      const k2 = rhs(t + dt / 2, y + (dt / 2) * k1)
      const k3 = rhs(t + dt / 2, y + (dt / 2) * k2)
      const k4 = rhs(t + dt, y + dt * k3)
      nextY = y + (dt / 6) * (k1 + 2 * k2 + 2 * k3 + k4)
    }
    t += dt
    y = clampFinite(nextY, 1e3, 1e3)
    points.push({ t, y })
    if (Math.abs(y) >= 1e3) break
  }
  return points
}

export interface DynamicalPoint {
  t: number
  x: number
  y: number
  z?: number
}

export function simulateLotkaVolterra(
  alpha: number,
  beta: number,
  delta: number,
  gamma: number,
  x0: number,
  y0: number,
  tMax = 30,
  dt = 0.05,
): DynamicalPoint[] {
  const pts: DynamicalPoint[] = [{ t: 0, x: x0, y: y0 }]
  let x = x0
  let y = y0
  const steps = Math.round(tMax / dt)
  const f = (px: number, py: number): [number, number] => [
    alpha * px - beta * px * py,
    delta * px * py - gamma * py,
  ]
  for (let i = 1; i <= steps; i++) {
    const [k1x, k1y] = f(x, y)
    const [k2x, k2y] = f(x + 0.5 * dt * k1x, y + 0.5 * dt * k1y)
    const [k3x, k3y] = f(x + 0.5 * dt * k2x, y + 0.5 * dt * k2y)
    const [k4x, k4y] = f(x + dt * k3x, y + dt * k3y)
    x = Math.max(0, clampFinite(x + (dt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x), 1e3, 0))
    y = Math.max(0, clampFinite(y + (dt / 6) * (k1y + 2 * k2y + 2 * k3y + k4y), 1e3, 0))
    pts.push({ t: i * dt, x, y })
  }
  return pts
}

export function simulateSirModel(
  beta: number,
  gamma: number,
  s0: number,
  i0: number,
  tMax = 60,
  dt = 0.25,
): DynamicalPoint[] {
  const pts: DynamicalPoint[] = [{ t: 0, x: s0, y: i0, z: Math.max(0, 1 - s0 - i0) }]
  let s = s0
  let inf = i0
  let r = Math.max(0, 1 - s0 - i0)
  const steps = Math.round(tMax / dt)
  for (let step = 1; step <= steps; step++) {
    const ds = -beta * s * inf
    const di = beta * s * inf - gamma * inf
    const dr = gamma * inf
    s = Math.max(0, s + dt * ds)
    inf = Math.max(0, inf + dt * di)
    r = Math.min(1, Math.max(0, r + dt * dr))
    pts.push({ t: step * dt, x: s, y: inf, z: r })
  }
  return pts
}

export interface ControlPoint {
  t: number
  pos: number
  vel: number
  u: number
}

/** Double integrator x'' = u with |u| <= uMax: Bang-Bang time-optimal vs LQR clamped control. */
export function simulateDoubleIntegratorControl(
  x0: number,
  v0: number,
  uMax: number,
  mode: 'bang-bang' | 'lqr',
  gainK = 1.5,
  dt = 0.02,
  steps = 250,
): ControlPoint[] {
  const out: ControlPoint[] = []
  let pos = x0
  let vel = v0
  for (let i = 0; i <= steps; i++) {
    let u = 0
    if (mode === 'bang-bang') {
      // Switching curve: pos + (vel*|vel|)/(2*uMax) = 0
      const sw = pos + (vel * Math.abs(vel)) / (2 * Math.max(0.1, uMax))
      if (Math.abs(pos) < 0.03 && Math.abs(vel) < 0.04) {
        u = 0
        pos = 0
        vel = 0
      } else if (Math.abs(sw) < 1e-3) {
        u = vel > 0 ? -uMax : uMax
      } else {
        u = sw > 0 ? -uMax : uMax
      }
    } else {
      const raw = -gainK * pos - Math.sqrt(2 * gainK) * vel
      u = Math.max(-uMax, Math.min(uMax, raw))
    }
    out.push({ t: i * dt, pos, vel, u })
    pos += dt * vel + 0.5 * dt * dt * u
    vel += dt * u
  }
  return out
}
