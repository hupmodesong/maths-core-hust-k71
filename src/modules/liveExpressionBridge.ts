import { compileSafeExpr } from '../math/calculus'
import { compileSafe2DExpr } from '../math/optimization'
import { useLimStore } from './calculus-studio/LimitsEpsilonDeltaModule'
import { useDerivStore } from './calculus-studio/DerivativeGeometryModule'
import { useFtcStore } from './calculus-studio/FundamentalTheoremModule'
import { useCalcStudioStore } from './calculus-studio/store'
import { CALC_MODES } from './calculus-studio/modes'
import { useGdStore } from './gradient-descent/GradientDescentModule'
import { useNaStore } from './courses/NumericalAnalysisModule'

export interface LiveExpressionSuggestion {
  label: string
  expr: string
}

export interface LiveExpressionConfig {
  label: string
  latexPrefix: string
  varHint: string
  suggestions: LiveExpressionSuggestion[]
  getCurrentExpr: () => string
  applyExpr: (expr: string) => { ok: boolean; error?: string }
}

export function getLiveExpressionConfig(
  moduleId: string,
): LiveExpressionConfig | undefined {
  if (moduleId === 'limits-epsilon-delta') {
    return {
      label: 'Test Your Own Limit Curve f(x)',
      latexPrefix: 'f(x)',
      varHint: 'vars: x, p',
      suggestions: [
        { label: 'p·x + 0.5', expr: 'p*x + 0.5' },
        { label: 'sin(p*x)/x', expr: 'sin(p*x)/x' },
        { label: 'x^2 - 1', expr: 'x^2 - 1' },
      ],
      getCurrentExpr: () => useLimStore.getState().expr,
      applyExpr: (expr) => {
        const st = useLimStore.getState()
        const check = compileSafeExpr(expr, 'x', { p: st.p })
        if (!check.fn) return { ok: false, error: check.error ?? 'Invalid syntax' }
        st.setExpr(expr)
        return { ok: true }
      },
    }
  }

  if (moduleId === 'derivative-geometry') {
    return {
      label: 'Test Your Own Differentiable Curve f(x)',
      latexPrefix: 'f(x)',
      varHint: 'vars: x, p, q',
      suggestions: [
        { label: '0.5*x^3 - x', expr: '0.5*x^3 - x' },
        { label: 'sin(p*x) + 0.2*x^2', expr: 'sin(p*x) + 0.2*x^2' },
        { label: 'abs(x)', expr: 'abs(x)' },
      ],
      getCurrentExpr: () => useDerivStore.getState().expr,
      applyExpr: (expr) => {
        const st = useDerivStore.getState()
        const check = compileSafeExpr(expr, 'x', { p: st.p, q: st.q })
        if (!check.fn) return { ok: false, error: check.error ?? 'Invalid syntax' }
        st.setTab('zoom')
        st.setExpr(expr)
        return { ok: true }
      },
    }
  }

  if (moduleId === 'fundamental-theorem') {
    return {
      label: 'Test Your Own Integrand f(t)',
      latexPrefix: 'f(t)',
      varHint: 'vars: t, p, q',
      suggestions: [
        { label: 'p*sin(q*t) + 1', expr: 'p*sin(q*t) + 1' },
        { label: '0.4*t^2', expr: '0.4*t^2' },
        { label: 'p*exp(-q*t^2)', expr: 'p*exp(-q*t^2)' },
      ],
      getCurrentExpr: () => useFtcStore.getState().expr,
      applyExpr: (expr) => {
        const st = useFtcStore.getState()
        const check = compileSafeExpr(expr, 't', { p: st.p, q: st.q })
        if (!check.fn) return { ok: false, error: check.error ?? 'Invalid syntax' }
        st.setExpr(expr)
        return { ok: true }
      },
    }
  }

  if (moduleId === 'calculus-studio') {
    const getActiveMode = () => {
      const st = useCalcStudioStore.getState()
      return CALC_MODES.find((m) => m.id === st.subModeId) ?? CALC_MODES[0]
    }
    const mode = getActiveMode()
    const primaryInput = mode.inputs[0]
    const prefix =
      primaryInput.key === 'rOuter'
        ? 'r_{\\text{out}}(\\theta)'
        : primaryInput.key === 'xt'
          ? 'x(t)'
          : mode.varName === 'y'
            ? 'f(y)'
            : 'f(x)'

    return {
      label: `Test Your Own ${primaryInput.label}`,
      latexPrefix: prefix,
      varHint: `vars: ${mode.varName}, p, q`,
      suggestions:
        mode.varName === 'theta'
          ? [
              { label: 'p*(1 + q*cos(theta))', expr: 'p*(1 + q*cos(theta))' },
              { label: 'p*cos(2*theta)', expr: 'p*cos(2*theta)' },
            ]
          : mode.varName === 't'
            ? [
                { label: 'p*cos(t)', expr: 'p*cos(t)' },
                { label: 'p*cos(2*t)', expr: 'p*cos(2*t)' },
              ]
            : mode.varName === 'y'
              ? [
                  { label: 'p*sqrt(max(0, y))', expr: 'p*sqrt(max(0, y))' },
                  { label: 'p*y - q*y^2', expr: 'p*y - q*y^2' },
                  { label: 'p*sin(q*y) + 1.5', expr: 'p*sin(q*y) + 1.5' },
                ]
              : [
                  { label: 'p*x - q*x^2', expr: 'p*x - q*x^2' },
                  { label: 'p*sin(q*x) + 1.5', expr: 'p*sin(q*x) + 1.5' },
                  { label: 'p*exp(-q*x^2)', expr: 'p*exp(-q*x^2)' },
                ],
      getCurrentExpr: () => {
        const st = useCalcStudioStore.getState()
        const m = getActiveMode()
        return st.rawExprs[m.inputs[0].key] ?? '0'
      },
      applyExpr: (expr) => {
        const st = useCalcStudioStore.getState()
        const m = getActiveMode()
        const check = compileSafeExpr(expr, m.varName, { p: st.p, q: st.q })
        if (!check.fn) return { ok: false, error: check.error ?? 'Invalid syntax' }
        st.setExpr(m.inputs[0].key, expr)
        return { ok: true }
      },
    }
  }

  if (moduleId === 'gradient-descent') {
    return {
      label: 'Test Your Own Loss Surface f(x, y)',
      latexPrefix: 'f(x,y)',
      varHint: 'vars: x, y, p, q',
      suggestions: [
        { label: 'p*x^2 + q*y^2', expr: 'p*x^2 + q*y^2' },
        { label: 'p*x^2 - q*y^2 (Saddle)', expr: 'p*x^2 - q*y^2' },
        { label: '0.3*x^2 + 0.5*sin(y)^2', expr: '0.3*x^2 + 0.5*sin(y)^2' },
      ],
      getCurrentExpr: () => useGdStore.getState().expr,
      applyExpr: (expr) => {
        const st = useGdStore.getState()
        const check = compileSafe2DExpr(expr, { p: st.p, q: st.q })
        if (!check.fn) return { ok: false, error: check.error ?? 'Invalid syntax' }
        st.setExpr(expr)
        return { ok: true }
      },
    }
  }

  if (moduleId === 'numerical-analysis') {
    return {
      label: 'Test Your Own Root / Runge Curve f(x)',
      latexPrefix: 'f(x)',
      varHint: 'var: x',
      suggestions: [
        { label: 'x^3 - x - 1', expr: 'x^3 - x - 1' },
        { label: 'cos(x) - x', expr: 'cos(x) - x' },
        { label: '1 / (1 + 25*x^2)', expr: '1 / (1 + 25*x^2)' },
      ],
      getCurrentExpr: () => useNaStore.getState().expr,
      applyExpr: (expr) => {
        const check = compileSafeExpr(expr, 'x')
        if (!check.fn) return { ok: false, error: check.error ?? 'Invalid syntax' }
        useNaStore.getState().setExpr(expr)
        return { ok: true }
      },
    }
  }

  return undefined
}
