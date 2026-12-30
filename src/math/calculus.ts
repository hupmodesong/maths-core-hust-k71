import { compile, parse, type EvalFunction, type MathNode } from 'mathjs'
import { clampFinite } from './constants'

export type ScalarFn = (u: number) => number

export interface CompiledExprResult {
  fn: ScalarFn | null
  error: string | null
}

/** Safe mathjs expression parser: never uses eval(), handles incomplete syntax cleanly. */
export function compileSafeExpr(
  exprStr: string,
  varName: string,
  extraParams: Record<string, number> = {},
): CompiledExprResult {
  const trimmed = exprStr.trim()
  if (!trimmed) {
    return { fn: null, error: 'Expression is empty' }
  }
  try {
    const compiled: EvalFunction = compile(trimmed)
    // Probe once to catch undefined symbols early
    const testScope: Record<string, number> = {
      ...extraParams,
      [varName]: 1,
      pi: Math.PI,
      e: Math.E,
    }
    const probe = compiled.evaluate(testScope)
    if (typeof probe !== 'number' && typeof probe !== 'object') {
      return { fn: null, error: 'Expression must evaluate to a real number' }
    }
    const fn: ScalarFn = (u: number) => {
      try {
        const res = compiled.evaluate({
          ...extraParams,
          [varName]: u,
          pi: Math.PI,
          e: Math.E,
        })
        if (typeof res !== 'number' || !Number.isFinite(res)) return Number.NaN
        return res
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

export function centralDerivative(
  fn: ScalarFn,
  u: number,
  h = 1e-5,
): number {
  const fp = fn(u + h)
  const fm = fn(u - h)
  if (!Number.isFinite(fp) || !Number.isFinite(fm)) {
    const f0 = fn(u)
    if (Number.isFinite(fp) && Number.isFinite(f0)) return (fp - f0) / h
    if (Number.isFinite(f0) && Number.isFinite(fm)) return (f0 - fm) / h
    return 0
  }
  return clampFinite((fp - fm) / (2 * h), 1e5, 0)
}

/** Composite Simpson quadrature with domain/NaN guarding. */
export function simpsonIntegral(
  integrandFn: ScalarFn,
  a: number,
  b: number,
  n = 400,
): number {
  if (!Number.isFinite(a) || !Number.isFinite(b) || Math.abs(b - a) < 1e-12) {
    return 0
  }
  const steps = n % 2 === 0 ? n : n + 1
  const h = (b - a) / steps
  const safeVal = (x: number) => {
    const y = integrandFn(x)
    return Number.isFinite(y) ? clampFinite(y, 1e6, 0) : 0
  }
  let sum = safeVal(a) + safeVal(b)
  for (let i = 1; i < steps; i++) {
    const x = a + i * h
    sum += (i % 2 === 0 ? 2 : 4) * safeVal(x)
  }
  return (sum * h) / 3
}

export function polygonalChordLength(
  ptFn: (u: number) => [number, number],
  a: number,
  b: number,
  N: number,
): { totalLength: number; points: [number, number][] } {
  const count = Math.max(1, Math.round(N))
  const points: [number, number][] = []
  for (let i = 0; i <= count; i++) {
    const u = a + (i / count) * (b - a)
    const [x, y] = ptFn(u)
    if (Number.isFinite(x) && Number.isFinite(y)) {
      points.push([x, y])
    }
  }
  let totalLength = 0
  for (let i = 1; i < points.length; i++) {
    totalLength += Math.hypot(
      points[i][0] - points[i - 1][0],
      points[i][1] - points[i - 1][1],
    )
  }
  return { totalLength, points }
}

export interface CylindricalShellMetrics {
  r: number
  h: number
  dx: number
  circumference: number
  dV: number
}

export function computeCylindricalShellMetrics(
  r: number,
  h: number,
  dx: number,
): CylindricalShellMetrics {
  const safeR = Math.max(0, Number.isFinite(r) ? r : 0)
  const safeH = Math.max(0, Number.isFinite(h) ? h : 0)
  const safeDx = Math.max(1e-4, Number.isFinite(dx) ? dx : 0.05)
  const circumference = 2 * Math.PI * safeR
  return {
    r: safeR,
    h: safeH,
    dx: safeDx,
    circumference,
    dV: circumference * safeH * safeDx,
  }
}

function stripDomainGuard(node: MathNode): MathNode {
  return node.transform((child) => {
    if (
      child.type === 'FunctionNode' &&
      'fn' in child &&
      (child as unknown as { fn: { name: string }; args: MathNode[] }).fn.name === 'max'
    ) {
      const args = (child as unknown as { args: MathNode[] }).args
      if (args.length === 2 && args[0].type === 'ConstantNode') {
        return args[1]
      }
    }
    return child
  })
}

function replaceBalancedExpLeftRight(tex: string): string {
  const marker = '\\exp\\left('
  let out = ''
  let i = 0
  while (i < tex.length) {
    const idx = tex.indexOf(marker, i)
    if (idx === -1) {
      out += tex.slice(i)
      break
    }
    out += tex.slice(i, idx)
    let j = idx + marker.length
    let depth = 1
    while (j < tex.length && depth > 0) {
      if (tex.startsWith('\\left(', j)) {
        depth++
        j += '\\left('.length
      } else if (tex.startsWith('\\right)', j)) {
        depth--
        if (depth === 0) break
        j += '\\right)'.length
      } else {
        j++
      }
    }
    if (depth === 0) {
      const inner = replaceBalancedExpLeftRight(tex.slice(idx + marker.length, j))
      out += `e^{${inner.trim()}}`
      i = j + '\\right)'.length
    } else {
      out += marker
      i = idx + marker.length
    }
  }
  return out
}

/** Converts a mathjs expression into clean textbook LaTeX (no raw `*` or `sqrt()`). */
export function exprToLatex(exprStr: string): string {
  const trimmed = exprStr.trim()
  if (!trimmed) return '\\text{—}'
  try {
    const ast = stripDomainGuard(parse(trimmed))
    let tex = ast.toTex({ parenthesis: 'auto', implicit: 'hide' })
    tex = replaceBalancedExpLeftRight(tex)
    tex = tex
      .replace(/\\cdot\s*(?=[a-zA-Z\\(])/g, ' ')
      .replace(/\\mathrm\{([^}]+)\}/g, '\\text{$1}')
      .replace(/\{\s+/g, '{')
      .replace(/\s+\}/g, '}')
      .replace(/\s+/g, ' ')
      .trim()
    return tex
  } catch {
    return trimmed
      .replace(/\*/g, ' \\cdot ')
      .replace(/sqrt\(([^)]+)\)/g, '\\sqrt{$1}')
  }
}
