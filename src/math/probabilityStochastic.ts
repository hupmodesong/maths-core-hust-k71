import { createRng } from './constants'

export function normalPdf(x: number, mu: number, sigma: number): number {
  const s = Math.max(1e-4, sigma)
  const z = (x - mu) / s
  return Math.exp(-0.5 * z * z) / (s * Math.sqrt(2 * Math.PI))
}

export function exponentialPdf(x: number, lambda: number): number {
  if (x < 0) return 0
  return lambda * Math.exp(-lambda * x)
}

export function factorial(n: number): number {
  let r = 1
  for (let i = 2; i <= n; i++) r *= i
  return r
}

export function binomialPmf(k: number, n: number, p: number): number {
  if (k < 0 || k > n) return 0
  let logC = 0
  for (let i = 1; i <= k; i++) {
    logC += Math.log(n - k + i) - Math.log(i)
  }
  const safeP = Math.max(1e-9, Math.min(1 - 1e-9, p))
  return Math.exp(logC + k * Math.log(safeP) + (n - k) * Math.log(1 - safeP))
}

export function poissonPmf(k: number, lambda: number): number {
  if (k < 0) return 0
  let logF = 0
  for (let i = 2; i <= k; i++) logF += Math.log(i)
  return Math.exp(-lambda + k * Math.log(Math.max(1e-9, lambda)) - logF)
}

export type CltPopulation = 'uniform' | 'exponential' | 'bimodal' | 'cauchy'

export function sampleCltMeans(
  population: CltPopulation,
  sampleSize: number,
  trials: number,
  seed = 42,
): number[] {
  const rng = createRng(seed)
  const means: number[] = []
  for (let t = 0; t < trials; t++) {
    let sum = 0
    for (let i = 0; i < sampleSize; i++) {
      const u = rng()
      if (population === 'uniform') {
        sum += (u - 0.5) * 3.464
      } else if (population === 'exponential') {
        sum += -Math.log(Math.max(1e-9, 1 - u)) - 1
      } else if (population === 'bimodal') {
        const sign = rng() < 0.5 ? -1 : 1
        sum += sign * 1.2 + (rng() - 0.5) * 0.6
      } else {
        // Cauchy has undefined mean/variance — CLT breaks!
        const val = Math.tan(Math.PI * (u - 0.5))
        sum += Math.max(-20, Math.min(20, val))
      }
    }
    means.push(sum / sampleSize)
  }
  return means
}

export interface MonteCarloPiSample {
  n: number
  estimate: number
  error: number
}

export function simulateMonteCarloPi(
  totalPoints: number,
  seed = 71,
): {
  points: { x: number; y: number; inside: boolean }[]
  history: MonteCarloPiSample[]
  estimate: number
} {
  const rng = createRng(seed)
  const points: { x: number; y: number; inside: boolean }[] = []
  const history: MonteCarloPiSample[] = []
  let insideCount = 0
  const stride = Math.max(1, Math.floor(totalPoints / 60))

  for (let i = 1; i <= totalPoints; i++) {
    const x = rng() * 2 - 1
    const y = rng() * 2 - 1
    const inside = x * x + y * y <= 1
    if (inside) insideCount++
    if (i <= 1200) points.push({ x, y, inside })
    if (i % stride === 0 || i === totalPoints) {
      const est = (4 * insideCount) / i
      history.push({ n: i, estimate: est, error: Math.abs(est - Math.PI) })
    }
  }
  return { points, history, estimate: (4 * insideCount) / totalPoints }
}

export function simulateAr1(
  phi: number,
  sigma: number,
  length = 120,
  seed = 101,
): { series: number[]; acf: number[] } {
  const rng = createRng(seed)
  const gauss = () => {
    const u1 = Math.max(1e-9, rng())
    const u2 = rng()
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2)
  }

  const series: number[] = [0]
  for (let t = 1; t < length; t++) {
    const val = phi * series[t - 1] + sigma * gauss()
    series.push(Math.max(-50, Math.min(50, val)))
  }

  const mean = series.reduce((a, b) => a + b, 0) / series.length
  const denom = series.reduce((s, v) => s + (v - mean) ** 2, 0) || 1
  const maxLag = 15
  const acf: number[] = []
  for (let lag = 0; lag <= maxLag; lag++) {
    let num = 0
    for (let t = lag; t < series.length; t++) {
      num += (series[t] - mean) * (series[t - lag] - mean)
    }
    acf.push(num / denom)
  }
  return { series, acf }
}

export interface QueueEventSample {
  time: number
  inSystem: number
}

export function simulateMM1Queue(
  lambda: number,
  mu: number,
  horizon = 60,
  seed = 303,
): {
  timeline: QueueEventSample[]
  empiricalAvgL: number
  theoreticalL: number | null
  rho: number
} {
  const rng = createRng(seed)
  const expSample = (rate: number) => -Math.log(Math.max(1e-9, rng())) / Math.max(1e-4, rate)

  let t = 0
  let n = 0
  let nextArrival = expSample(lambda)
  let nextDeparture = Number.POSITIVE_INFINITY
  let areaN = 0
  const timeline: QueueEventSample[] = [{ time: 0, inSystem: 0 }]

  while (t < horizon && timeline.length < 1500) {
    const nextT = Math.min(nextArrival, nextDeparture, horizon)
    areaN += n * (nextT - t)
    t = nextT
    if (t >= horizon) break

    if (nextArrival <= nextDeparture) {
      n++
      nextArrival = t + expSample(lambda)
      if (n === 1) nextDeparture = t + expSample(mu)
    } else {
      n = Math.max(0, n - 1)
      nextDeparture = n > 0 ? t + expSample(mu) : Number.POSITIVE_INFINITY
    }
    timeline.push({ time: t, inSystem: n })
  }

  const rho = lambda / Math.max(1e-4, mu)
  return {
    timeline,
    empiricalAvgL: areaN / horizon,
    theoreticalL: rho < 1 ? rho / (1 - rho) : null,
    rho,
  }
}
