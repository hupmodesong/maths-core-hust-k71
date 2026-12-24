import { describe, expect, it } from 'vitest'
import { computeGridStep } from '../../components/primitives/PlotCanvas2D'
import { useCalcStudioStore } from '../../modules/calculus-studio/store'

describe('Studio bug fixes & regressions', () => {
  it('computeGridStep handles all zoom scales without unreachable branches', () => {
    expect(computeGridStep(200)).toBe(0.5)
    expect(computeGridStep(151)).toBe(0.5)
    expect(computeGridStep(150)).toBe(1)
    expect(computeGridStep(64)).toBe(1)
    expect(computeGridStep(32)).toBe(1)
    expect(computeGridStep(31)).toBe(2)
    expect(computeGridStep(16)).toBe(2)
    expect(computeGridStep(15)).toBe(5)
    expect(computeGridStep(10)).toBe(5)
  })

  it('useCalcStudioStore.setParams preserves last valid compiled f(x) when syntax error is pending', () => {
    const store = useCalcStudioStore.getState()
    store.setSubMode('area_fx')
    // Valid baseline expression: p*x - q*x^2 at p=3, q=1
    store.setExpr('f', 'p*x')
    const validFn = useCalcStudioStore.getState().compiledExprs.f
    expect(validFn(2)).toBeCloseTo(6, 6)

    // Enter broken syntax on f
    store.setExpr('f', 'p*x + (')
    expect(useCalcStudioStore.getState().syntaxError).not.toBeNull()

    // Adjusting params p, q must preserve the last valid compiled function instead of resetting to () => 0
    store.setParams(4, 1)
    const afterParams = useCalcStudioStore.getState()
    expect(afterParams.syntaxError).not.toBeNull()
    expect(afterParams.compiledExprs.f(2)).toBeCloseTo(6, 6)

    // Reset back to clean preset
    store.setSubMode('vol_shell_oy')
  })
})
