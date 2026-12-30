import { compile } from 'mathjs'

export function normalizeSandboxExpr(raw: string): string {
  return raw
    .trim()
    .replace(/\bln\s*\(/g, 'log(')
    .replace(/π/g, 'pi')
    .replace(/√/g, 'sqrt')
    .replace(/θ/g, 'theta')
    .replace(/−/g, '-')
    .replace(/×/g, '*')
    .replace(/·/g, '*')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
}

export function compileSandboxExpr1D(
  expr: string,
  variable: 'x' | 't' | 'theta' = 'x',
): { ok: true; fn: (v: number) => number } | { ok: false; error: string } {
  const cleaned = normalizeSandboxExpr(expr)
  if (!cleaned) return { ok: false, error: 'Empty expression' }
  try {
    const compiled = compile(cleaned)
    const testVal = compiled.evaluate({ [variable]: 1.1 })
    if (typeof testVal !== 'number' && typeof testVal !== 'bigint') {
      if (typeof testVal === 'object' && testVal !== null && 're' in testVal) {
        // Allow complex evaluation returning NaN when non-real
      } else {
        return { ok: false, error: 'Expression must evaluate to a real number' }
      }
    }
    const fn = (v: number): number => {
      try {
        const res = compiled.evaluate({ [variable]: v })
        if (typeof res === 'number' && Number.isFinite(res)) return res
        if (typeof res === 'object' && res !== null && 'im' in res && 're' in res) {
          const im = Number((res as { im: number }).im)
          const re = Number((res as { re: number }).re)
          return Math.abs(im) < 1e-7 && Number.isFinite(re) ? re : Number.NaN
        }
        return Number.NaN
      } catch {
        return Number.NaN
      }
    }
    return { ok: true, fn }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Syntax error' }
  }
}

export function compileSandboxExpr2D(
  expr: string,
): { ok: true; fn: (x: number, y: number) => number } | { ok: false; error: string } {
  const cleaned = normalizeSandboxExpr(expr)
  if (!cleaned) return { ok: false, error: 'Empty expression' }
  try {
    const compiled = compile(cleaned)
    const testVal = compiled.evaluate({ x: 0.7, y: 0.5 })
    if (typeof testVal !== 'number' && typeof testVal !== 'bigint') {
      return { ok: false, error: 'Expression must evaluate to a real number' }
    }
    const fn = (x: number, y: number): number => {
      try {
        const res = compiled.evaluate({ x, y })
        return typeof res === 'number' && Number.isFinite(res) ? res : Number.NaN
      } catch {
        return Number.NaN
      }
    }
    return { ok: true, fn }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Syntax error' }
  }
}

export function numericDerivative(
  fn: (x: number) => number,
  x: number,
  h = 1e-4,
): number {
  const fPlus = fn(x + h)
  const fMinus = fn(x - h)
  if (!Number.isFinite(fPlus) || !Number.isFinite(fMinus)) return Number.NaN
  return (fPlus - fMinus) / (2 * h)
}

export function simpsonIntegral(
  fn: (x: number) => number,
  a: number,
  b: number,
  n = 120,
): number {
  if (!Number.isFinite(a) || !Number.isFinite(b) || Math.abs(b - a) < 1e-12) return 0
  const evenN = n % 2 === 0 ? n : n + 1
  const sign = b >= a ? 1 : -1
  const lo = Math.min(a, b)
  const hi = Math.max(a, b)
  const h = (hi - lo) / evenN
  let sum = 0
  for (let i = 0; i <= evenN; i++) {
    const x = lo + i * h
    const y = fn(x)
    if (!Number.isFinite(y)) return Number.NaN
    const w = i === 0 || i === evenN ? 1 : i % 2 === 1 ? 4 : 2
    sum += w * y
  }
  return sign * (h / 3) * sum
}

export function evalFieldDiagnostics(
  pFn: (x: number, y: number) => number,
  qFn: (x: number, y: number) => number,
  x: number,
  y: number,
  h = 1e-4,
): { p: number; q: number; mag: number; div: number; curl: number } {
  const p = pFn(x, y)
  const q = qFn(x, y)
  const mag = Math.hypot(p, q)
  const dpdx = (pFn(x + h, y) - pFn(x - h, y)) / (2 * h)
  const dpdy = (pFn(x, y + h) - pFn(x, y - h)) / (2 * h)
  const dqdx = (qFn(x + h, y) - qFn(x - h, y)) / (2 * h)
  const dqdy = (qFn(x, y + h) - qFn(x, y - h)) / (2 * h)
  return { p, q, mag, div: dpdx + dqdy, curl: dqdx - dpdy }
}
