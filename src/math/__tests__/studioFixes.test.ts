import { describe, expect, it } from 'vitest'
import { computeGridStep } from '../../components/primitives/PlotCanvas2D'
import { useCalcStudioStore } from '../../modules/calculus-studio/store'
import { evaluateCalcTotal } from '../../modules/calculus-studio/CalculusStudioCanvas'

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

    // Reset back to clean default preset
    store.setSubMode('vol_disk_ox')
  })

  it('computes exact volumes for Disk (Ox), Washer (Ox), Shell (Ox) and Surface Area (Ox/Oy)', () => {
    const store = useCalcStudioStore.getState()

    // Disk (Ox): y = x on [0, 2] -> V = 8π/3
    store.setSubMode('vol_disk_ox')
    store.setExpr('f', 'x')
    store.setBounds(0, 2)
    expect(evaluateCalcTotal().total).toBeCloseTo((8 * Math.PI) / 3, 4)

    // Washer (Ox): f = 2, g = x on [0, 2] -> V = π(8 - 8/3) = 16π/3
    store.setSubMode('vol_washer_ox')
    store.setExpr('f', '2')
    store.setExpr('g', 'x')
    store.setBounds(0, 2)
    expect(evaluateCalcTotal().total).toBeCloseTo((16 * Math.PI) / 3, 4)

    // Shell (Ox): f(y) = 2y - y^2, g(y) = 0 on [0, 2] -> V = 2π∫ y(2y - y^2) dy = 8π/3
    store.setSubMode('vol_shell_ox')
    store.setExpr('f', '2*y - y^2')
    store.setExpr('g', '0')
    store.setBounds(0, 2)
    expect(evaluateCalcTotal().total).toBeCloseTo((8 * Math.PI) / 3, 4)

    // Surface Area (Ox & Oy): cone y = x on [0, 1] -> S = π√2
    store.setSubMode('surf_fx')
    store.setExpr('f', 'x')
    store.setBounds(0, 1)
    store.setAxis('Ox')
    expect(evaluateCalcTotal().total).toBeCloseTo(Math.PI * Math.SQRT2, 3)
    store.setAxis('Oy')
    expect(evaluateCalcTotal().total).toBeCloseTo(Math.PI * Math.SQRT2, 3)

    // Restore default
    store.setSubMode('vol_disk_ox')
  })

  it('supports constructionStage transitions and Riemann disk convergence', () => {
    const store = useCalcStudioStore.getState()
    store.setSubMode('vol_disk_ox')
    store.setExpr('f', 'x')
    store.setBounds(0, 2)

    store.setConstructionStage('strip')
    expect(useCalcStudioStore.getState().sweepDeg).toBe(0)

    store.setConstructionStage('stack')
    expect(useCalcStudioStore.getState().constructionStage).toBe('stack')
    expect(useCalcStudioStore.getState().sweepDeg).toBeGreaterThanOrEqual(180)

    store.setStackN(4)
    const r4 = evaluateCalcTotal()
    const err4 = Math.abs((r4.riemannApprox ?? 0) - r4.total)

    store.setStackN(36)
    const r36 = evaluateCalcTotal()
    const err36 = Math.abs((r36.riemannApprox ?? 0) - r36.total)

    expect(err36).toBeLessThan(err4)

    // Restore default
    store.setSubMode('vol_disk_ox')
  })
})
