/**
 * Pure math engines for Multivariable Partial Derivatives, Parametric Curvature,
 * Forced/Non-Homogeneous ODEs, and 2D Linear ODE Systems (x' = Ax).
 */

export type SurfacePresetId = 'paraboloid' | 'saddle' | 'wave' | 'gaussian'

export interface SurfacePartialResult {
  z: number
  fx: number
  fy: number
  fxx: number
  fxy: number
  fyx: number
  fyy: number
  hessianDet: number
}

export function evalSurfacePartial(
  presetId: SurfacePresetId,
  x: number,
  y: number,
): SurfacePartialResult {
  let z = 0
  let fx = 0
  let fy = 0
  let fxx = 0
  let fxy = 0
  let fyx = 0
  let fyy = 0

  if (presetId === 'paraboloid') {
    z = 0.35 * (x * x + y * y)
    fx = 0.7 * x
    fy = 0.7 * y
    fxx = 0.7
    fyy = 0.7
    fxy = 0
    fyx = 0
  } else if (presetId === 'saddle') {
    z = 0.35 * (x * x - y * y)
    fx = 0.7 * x
    fy = -0.7 * y
    fxx = 0.7
    fyy = -0.7
    fxy = 0
    fyx = 0
  } else if (presetId === 'wave') {
    const sx = Math.sin(x)
    const cx = Math.cos(x)
    const sy = Math.sin(y)
    const cy = Math.cos(y)
    z = 1.2 * sx * cy
    fx = 1.2 * cx * cy
    fy = -1.2 * sx * sy
    fxx = -1.2 * sx * cy
    fyy = -1.2 * sx * cy
    fxy = -1.2 * cx * sy
    fyx = -1.2 * cx * sy
  } else {
    // gaussian: 2 * exp(-(x^2 + y^2) / 2)
    const e = 2 * Math.exp(-0.5 * (x * x + y * y))
    z = e
    fx = -x * e
    fy = -y * e
    fxx = (x * x - 1) * e
    fyy = (y * y - 1) * e
    fxy = x * y * e
    fyx = x * y * e
  }

  return {
    z,
    fx,
    fy,
    fxx,
    fxy,
    fyx,
    fyy,
    hessianDet: fxx * fyy - fxy * fyx,
  }
}

export interface HessianClassification {
  det: number
  label:
    | 'Local Minimum'
    | 'Local Maximum'
    | 'Saddle Point'
    | 'Degenerate (Test Inconclusive)'
}

export function classifyHessian(
  fxx: number,
  fxy: number,
  fyy: number,
): HessianClassification {
  const det = fxx * fyy - fxy * fxy
  if (Math.abs(det) < 1e-6) {
    return { det, label: 'Degenerate (Test Inconclusive)' }
  }
  if (det < 0) {
    return { det, label: 'Saddle Point' }
  }
  if (fxx > 0) {
    return { det, label: 'Local Minimum' }
  }
  return { det, label: 'Local Maximum' }
}

export interface ForcedOscillatorResult {
  yh: number
  yp: number
  yTotal: number
  resonanceGain: number
  isNearResonance: boolean
}

/**
 * Analytic solution of y'' + 2*zeta*w0*y' + w0^2*y = F0*cos(w*t)
 * with initial conditions y(0) = 0, y'(0) = 0.
 */
export function solveForcedOscillator(
  zeta: number,
  omega0: number,
  omega: number,
  F0: number,
  t: number,
): ForcedOscillatorResult {
  const w0 = Math.max(0.2, omega0)
  const w = Math.max(0.1, omega)
  const z = Math.max(0, zeta)

  const denomReal = w0 * w0 - w * w
  const denomImag = 2 * z * w0 * w
  const denomMag = Math.hypot(denomReal, denomImag)

  const isUndampedResonance = z < 1e-3 && Math.abs(w - w0) < 1e-2

  if (isUndampedResonance) {
    // Exact resonance: y(t) = (F0 / (2*w0)) * t * sin(w0*t)
    const yp = (F0 / (2 * w0)) * t * Math.sin(w0 * t)
    return {
      yh: 0,
      yp,
      yTotal: yp,
      resonanceGain: Infinity,
      isNearResonance: true,
    }
  }

  // Particular solution yp(t) = A*cos(w*t) + B*sin(w*t)
  const denom2 = denomMag * denomMag
  const A = (F0 * denomReal) / denom2
  const B = (F0 * denomImag) / denom2
  const yp = A * Math.cos(w * t) + B * Math.sin(w * t)

  // Homogeneous transient yh(t) so y(0)=0, y'(0)=0 => yh(0) = -A, yh'(0) = -B*w
  const y0h = -A
  const v0h = -B * w
  let yh = 0

  if (z < 0.999) {
    const wd = w0 * Math.sqrt(1 - z * z)
    const c1 = y0h
    const c2 = (v0h + z * w0 * c1) / wd
    yh = Math.exp(-z * w0 * t) * (c1 * Math.cos(wd * t) + c2 * Math.sin(wd * t))
  } else if (z > 1.001) {
    const s = Math.sqrt(z * z - 1)
    const r1 = w0 * (-z + s)
    const r2 = w0 * (-z - s)
    const c1 = (v0h - r2 * y0h) / (r1 - r2)
    const c2 = y0h - c1
    yh = c1 * Math.exp(r1 * t) + c2 * Math.exp(r2 * t)
  } else {
    const c1 = y0h
    const c2 = v0h + w0 * c1
    yh = Math.exp(-w0 * t) * (c1 + c2 * t)
  }

  const staticDeflection = Math.max(1e-6, Math.abs(F0) / (w0 * w0))
  const steadyAmp = Math.hypot(A, B)
  const resonanceGain = steadyAmp / staticDeflection

  return {
    yh,
    yp,
    yTotal: yh + yp,
    resonanceGain,
    isNearResonance: Math.abs(w - w0) / w0 < 0.08 && z < 0.2,
  }
}

export interface LinearSystem2x2Analysis {
  trace: number
  det: number
  disc: number
  classification:
    | 'Saddle Point (Unstable)'
    | 'Stable Node'
    | 'Unstable Node'
    | 'Stable Spiral'
    | 'Unstable Spiral'
    | 'Center (Neutrally Stable)'
    | 'Degenerate / Line of Equilibria'
  realEigenvalues: number[]
  realEigenvectors: [number, number][]
}

export function classifyLinearSystem2x2(
  a: number,
  b: number,
  c: number,
  d: number,
): LinearSystem2x2Analysis {
  const trace = a + d
  const det = a * d - b * c
  const disc = trace * trace - 4 * det

  let classification: LinearSystem2x2Analysis['classification']
  if (Math.abs(det) < 1e-6) {
    classification = 'Degenerate / Line of Equilibria'
  } else if (det < 0) {
    classification = 'Saddle Point (Unstable)'
  } else if (disc < -1e-6) {
    if (Math.abs(trace) < 1e-5) classification = 'Center (Neutrally Stable)'
    else if (trace < 0) classification = 'Stable Spiral'
    else classification = 'Unstable Spiral'
  } else {
    classification = trace < 0 ? 'Stable Node' : 'Unstable Node'
  }

  const realEigenvalues: number[] = []
  const realEigenvectors: [number, number][] = []
  if (disc >= 0) {
    const s = Math.sqrt(disc)
    const lambdas = s < 1e-6 ? [trace / 2] : [(trace + s) / 2, (trace - s) / 2]
    for (const lam of lambdas) {
      realEigenvalues.push(lam)
      // (A - lam I) v = 0
      const r00 = a - lam
      const r01 = b
      const r10 = c
      const r11 = d - lam
      let vx = 1
      let vy = 0
      if (Math.hypot(r00, r01) >= Math.hypot(r10, r11) && Math.hypot(r00, r01) > 1e-8) {
        vx = -r01
        vy = r00
      } else if (Math.hypot(r10, r11) > 1e-8) {
        vx = -r11
        vy = r10
      }
      const norm = Math.hypot(vx, vy) || 1
      realEigenvectors.push([vx / norm, vy / norm])
    }
  }

  return { trace, det, disc, classification, realEigenvalues, realEigenvectors }
}

export function rk4Trajectory2D(
  a: number,
  b: number,
  c: number,
  d: number,
  x0: number,
  y0: number,
  dt: number,
  steps: number,
): [number, number][] {
  const pts: [number, number][] = [[x0, y0]]
  let x = x0
  let y = y0

  for (let i = 0; i < steps; i++) {
    const k1x = a * x + b * y
    const k1y = c * x + d * y

    const x2 = x + 0.5 * dt * k1x
    const y2 = y + 0.5 * dt * k1y
    const k2x = a * x2 + b * y2
    const k2y = c * x2 + d * y2

    const x3 = x + 0.5 * dt * k2x
    const y3 = y + 0.5 * dt * k2y
    const k3x = a * x3 + b * y3
    const k3y = c * x3 + d * y3

    const x4 = x + dt * k3x
    const y4 = y + dt * k3y
    const k4x = a * x4 + b * y4
    const k4y = c * x4 + d * y4

    x += (dt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x)
    y += (dt / 6) * (k1y + 2 * k2y + 2 * k3y + k4y)

    if (!Number.isFinite(x) || !Number.isFinite(y) || Math.hypot(x, y) > 12) {
      break
    }
    pts.push([x, y])
  }
  return pts
}

export type ParametricPresetId = 'circle' | 'cycloid' | 'lissajous' | 'cardioid' | 'rose'

export interface ParametricSample {
  x: number
  y: number
  dx: number
  dy: number
  ddx: number
  ddy: number
  speed: number
  curvature: number
}

export function evalParametricCurve(
  presetId: ParametricPresetId,
  t: number,
  k = 2,
): ParametricSample {
  const pos = (u: number): [number, number] => {
    if (presetId === 'circle') {
      return [k * Math.cos(u), k * Math.sin(u)]
    }
    if (presetId === 'cycloid') {
      const r = 0.85
      return [r * (u - Math.sin(u)) - 2.6, r * (1 - Math.cos(u)) - 0.5]
    }
    if (presetId === 'lissajous') {
      return [2.2 * Math.sin(k * u), 2.0 * Math.sin(u)]
    }
    if (presetId === 'cardioid') {
      const rad = 1.2 * (1 + Math.cos(u))
      return [rad * Math.cos(u), rad * Math.sin(u)]
    }
    // rose: r = 2.2 * cos(k * u)
    const rad = 2.2 * Math.cos(k * u)
    return [rad * Math.cos(u), rad * Math.sin(u)]
  }

  const h = 1e-4
  const [x, y] = pos(t)
  const [xp, yp] = pos(t + h)
  const [xm, ym] = pos(t - h)
  const dx = (xp - xm) / (2 * h)
  const dy = (yp - ym) / (2 * h)
  const ddx = (xp - 2 * x + xm) / (h * h)
  const ddy = (yp - 2 * y + ym) / (h * h)
  const speed = Math.hypot(dx, dy)
  const cross = Math.abs(dx * ddy - dy * ddx)
  const curvature = speed > 1e-6 ? cross / (speed * speed * speed) : 0

  return { x, y, dx, dy, ddx, ddy, speed, curvature }
}
