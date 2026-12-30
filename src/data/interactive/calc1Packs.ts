import type { ModuleInteractivePack } from '../../types/curriculum'
import { centralDerivative, simpsonIntegral } from '../../math/calculus'
import { evalSequencePreset } from '../../math/hustCalcExtras'
import { evalTaylorPoly, evalTaylorTarget } from '../../math/calculusTechniques'
import { tweenStoreFields, tweenValues } from '../../utils/tween'
import { useLimStore } from '../../modules/calculus-studio/LimitsEpsilonDeltaModule'
import { useDerivStore } from '../../modules/calculus-studio/DerivativeGeometryModule'
import { useFtcStore } from '../../modules/calculus-studio/FundamentalTheoremModule'
import { useSeqStore } from '../../modules/calculus-core/SequencesCauchyModule'
import { useTaylorStore } from '../../modules/calculus-core/TaylorMaclaurinModule'
import { useMvtStore } from '../../modules/calculus-core/MvtCurveSketchingModule'
import { useInfStore } from '../../modules/calculus-core/InfinitesimalsLimitsModule'
import { useIftStore } from '../../modules/calculus-core/ImplicitFunctionTheoremModule'
import { useLeibnizStore } from '../../modules/calculus-core/LeibnizHigherDerivativesModule'
import { useCalcStudioStore } from '../../modules/calculus-studio/store'
import { CALC_MODES } from '../../modules/calculus-studio/modes'

function limPasses(): { passed: boolean; L: number; eps: number; delta: number } {
  const st = useLimStore.getState()
  const vL = st.compiledFn(st.c - 1e-4)
  const vR = st.compiledFn(st.c + 1e-4)
  const L =
    !st.autoL || !Number.isFinite(vL) || !Number.isFinite(vR)
      ? st.targetL
      : 0.5 * (vL + vR)
  for (let i = 1; i <= 100; i++) {
    const frac = i / 100
    for (const sgn of [-1, 1]) {
      const y = st.compiledFn(st.c + sgn * frac * st.delta * 0.99)
      if (Number.isFinite(y) && Math.abs(y - L) > st.eps) {
        return { passed: false, L, eps: st.eps, delta: st.delta }
      }
    }
  }
  return { passed: true, L, eps: st.eps, delta: st.delta }
}

export const CALC1_PACKS: Record<string, ModuleInteractivePack> = {
  'limits-epsilon-delta': {
    subscribe: (listener) => useLimStore.subscribe(listener),
    liveNarration: () => {
      const r = limPasses()
      if (r.passed) {
        return `Valid δ = ${r.delta.toFixed(2)}: every point in (c − δ, c + δ) stays trapped inside L ± ${r.eps.toFixed(2)}.`
      }
      return `δ = ${r.delta.toFixed(2)} is too wide — the curve escapes the green ε = ${r.eps.toFixed(2)} band. Shrink δ further!`
    },
    storySteps: [
      {
        id: 'lim-st-1',
        title: '1. Set the challenge ε',
        highlightTermId: 'ed-eps',
        body: 'You pick a vertical target band L ± ε. Right now δ is wide so the blue curve escapes outside the green strip.',
        applyState: () => {
          const st = useLimStore.getState()
          st.setExpr('p*x^2')
          st.setAutoL(true)
          tweenValues({
            from: { c: st.c, p: st.p, eps: st.eps, delta: st.delta },
            to: { c: 1.0, p: 0.8, eps: 0.4, delta: 0.65 },
            key: 'limits-epsilon-delta',
            onUpdate: (v) => {
              const cur = useLimStore.getState()
              cur.setVal('c', v.c)
              cur.setVal('p', v.p)
              cur.setVal('eps', v.eps)
              cur.setVal('delta', v.delta)
            },
          })
        },
      },
      {
        id: 'lim-st-2',
        title: '2. Shrink δ to win',
        highlightTermId: 'ed-del',
        body: 'By shrinking δ to 0.22, every single x in c ± δ lands inside L ± ε. The dashed box turns green!',
        applyState: () => {
          const st = useLimStore.getState()
          tweenValues({
            from: { eps: st.eps, delta: st.delta },
            to: { eps: 0.4, delta: 0.22 },
            key: 'limits-epsilon-delta',
            onUpdate: (v) => {
              const cur = useLimStore.getState()
              cur.setVal('eps', v.eps)
              cur.setVal('delta', v.delta)
            },
          })
        },
      },
      {
        id: 'lim-st-3',
        title: '3. Holes still have limits',
        highlightTermId: 'ed-L',
        body: '(x² − 1)/(x − 1) is undefined right at x = 1, yet the limit L = 2 exists because ε–δ ignores x = c.',
        applyState: () => {
          const st = useLimStore.getState()
          st.setExpr('p*(x^2 - 1)/(x - 1)')
          st.setAutoL(true)
          st.setVal('c', 1.0)
          st.setVal('p', 1.0)
          st.setVal('eps', 0.4)
          st.setVal('delta', 0.3)
        },
      },
      {
        id: 'lim-st-4',
        title: '4. When limits fail',
        highlightTermId: 'ed-eps',
        body: 'Near 0, sin(2/x) whips from −1 to +1 infinitely often. No matter how tiny δ gets, it always escapes ε = 0.5.',
        applyState: () => {
          const st = useLimStore.getState()
          st.setExpr('sin(p / x)')
          st.setTargetL(0)
          st.setVal('c', 0)
          st.setVal('p', 2)
          st.setVal('eps', 0.5)
          st.setVal('delta', 0.25)
        },
      },
    ],
    challenges: [
      {
        id: 'ch-lim-trap',
        title: 'Trap the parabola',
        goal: 'With ε = 0.24, drag the amber δ handle small enough to trap f(x) inside L ± ε.',
        hint: 'Try dragging δ below 0.14 on the graph (or use the δ slider).',
        setup: () => {
          const st = useLimStore.getState()
          st.setExpr('p*x^2')
          st.setAutoL(true)
          st.setVal('p', 0.8)
          st.setVal('c', 1.0)
          st.setVal('eps', 0.24)
          st.setVal('delta', 0.55)
        },
        check: () => {
          const r = limPasses()
          const prog = r.passed ? 1 : Math.max(0.1, Math.min(0.9, (0.55 - r.delta) / 0.42))
          return {
            passed: r.passed && r.eps <= 0.25,
            progress: prog,
            status: r.passed
              ? `Trapped cleanly with δ = ${r.delta.toFixed(2)}!`
              : `Still escaping (δ = ${r.delta.toFixed(2)}) — shrink more.`,
          }
        },
        solve: () => {
          const st = useLimStore.getState()
          tweenValues({
            from: { eps: st.eps, delta: st.delta },
            to: { eps: 0.24, delta: 0.12 },
            key: 'limits-epsilon-delta',
            onUpdate: (v) => {
              const cur = useLimStore.getState()
              cur.setVal('eps', v.eps)
              cur.setVal('delta', v.delta)
            },
          })
        },
      },
    ],
  },

  'sequences-cauchy-bw': {
    subscribe: (listener) => useSeqStore.subscribe(listener),
    liveNarration: () => {
      const { presetId, nMax, eps } = useSeqStore.getState()
      const res = evalSequencePreset(presetId, nMax, eps)
      if (!res.converges) {
        return `Tail spread is ${res.cauchyTailSpread.toFixed(3)} — the terms do not settle inside a single tiny band.`
      }
      return res.firstNInsideEps
          ? `After N(ε) = ${res.firstNInsideEps}, every term stays inside L ± ${eps.toFixed(2)}.`
          : `Increase nMax beyond ${nMax} to watch the sequence enter L ± ${eps.toFixed(2)}.`
    },
    storySteps: [
      {
        id: 'seq-st-1',
        title: '1. Oscillate to zero',
        body: '(-1)ⁿ / n jumps above and below 0, yet the jumps shrink until all terms stay inside ±ε.',
        applyState: () => tweenStoreFields(useSeqStore, { presetId: 'alt-harmonic', nMax: 24, eps: 0.15 }, { key: 'sequences-cauchy-bw' }),
      },
      {
        id: 'seq-st-2',
        title: '2. Monotone to e',
        body: '(1 + 1/n)ⁿ climbs steadily and stays bounded above — guaranteed to converge by Monotone Convergence.',
        applyState: () => tweenStoreFields(useSeqStore, { presetId: 'euler-e', nMax: 28, eps: 0.15 }, { key: 'sequences-cauchy-bw' }),
      },
      {
        id: 'seq-st-3',
        title: '3. Bounded ≠ convergent',
        body: 'sin(n) stays trapped inside [−1, 1], yet never settles down — it only has convergent subsequences (Bolzano–Weierstrass).',
        applyState: () => tweenStoreFields(useSeqStore, { presetId: 'sin-bounded', nMax: 28, eps: 0.2 }, { key: 'sequences-cauchy-bw' }),
      },
    ],
    challenges: [
      {
        id: 'ch-seq-tight',
        title: 'Capture (-1)ⁿ/n inside ε = 0.08',
        goal: 'Increase nMax until N(ε) appears for ε = 0.08.',
        hint: 'We need 1/n < 0.08, so n must be at least 13.',
        setup: () => useSeqStore.getState().setField({ presetId: 'alt-harmonic', nMax: 8, eps: 0.08 }),
        check: () => {
          const { presetId, nMax, eps } = useSeqStore.getState()
          const res = evalSequencePreset(presetId, nMax, eps)
          const ok = presetId === 'alt-harmonic' && eps <= 0.09 && res.firstNInsideEps !== null && nMax >= 15
          return {
            passed: ok,
            progress: Math.min(1, nMax / 15),
            status: ok
              ? `Found N(ε) = ${res.firstNInsideEps}!`
              : `nMax = ${nMax} — keep stepping forward.`,
          }
        },
        solve: () => tweenStoreFields(useSeqStore, { presetId: 'alt-harmonic', nMax: 20, eps: 0.08 }, { key: 'sequences-cauchy-bw' }),
      },
    ],
  },

  'derivative-geometry': {
    subscribe: (listener) => useDerivStore.subscribe(listener),
    liveNarration: () => {
      const st = useDerivStore.getState()
      if (st.tab !== 'zoom') {
        return `Geometric rule view: notice the amber strips grow linearly with dx while the rose corner scales like dx².`
      }
      const sec = (st.compiledFn(st.x0 + st.dx) - st.compiledFn(st.x0)) / Math.max(1e-4, st.dx)
      const exact = centralDerivative(st.compiledFn, st.x0)
      const gap = Math.abs(sec - exact)
      return `Secant slope ${sec.toFixed(3)} vs true f'(x₀) = ${exact.toFixed(3)} (gap ${gap.toFixed(3)}).`
    },
    storySteps: [
      {
        id: 'der-st-1',
        title: '1. Wide secant line',
        highlightTermId: 'dg-h',
        body: 'With a large step h = 1.0, the amber secant line averages change over a wide span instead of touching the curve.',
        applyState: () => {
          const st = useDerivStore.getState()
          st.setTab('zoom')
          tweenValues({
            from: { x0: st.x0, dx: st.dx },
            to: { x0: 1.0, dx: 1.0 },
            key: 'derivative-geometry',
            onUpdate: (v) => {
              const cur = useDerivStore.getState()
              cur.setVal('x0', v.x0)
              cur.setVal('dx', v.dx)
            },
          })
        },
      },
      {
        id: 'der-st-2',
        title: '2. Snap to tangent',
        highlightTermId: 'dg-fp',
        body: 'At h = 0.04, rise/run almost perfectly equals the green derivative curve f\'(x₀).',
        applyState: () => {
          const st = useDerivStore.getState()
          tweenValues({
            from: { dx: st.dx },
            to: { dx: 0.04 },
            key: 'derivative-geometry',
            onUpdate: (v) => useDerivStore.getState().setVal('dx', v.dx),
          })
        },
      },
      {
        id: 'der-st-3',
        title: '3. Why d(x²) = 2x dx',
        body: 'Expanding a square adds two amber strips (2x·dx) plus a tiny rose corner (dx)² that vanishes fastest as dx → 0.',
        applyState: () => useDerivStore.getState().setTab('power'),
      },
    ],
    challenges: [
      {
        id: 'ch-der-snap',
        title: 'Snap secant to tangent',
        goal: 'Drag the amber h handle close to x₀ until the slope error is under 0.05.',
        hint: 'Shrink h below 0.08 or press "h → 0" to watch it converge.',
        setup: () => {
          const st = useDerivStore.getState()
          st.setTab('zoom')
          st.setVal('x0', 1.0)
          st.setVal('dx', 1.1)
        },
        check: () => {
          const st = useDerivStore.getState()
          const sec = (st.compiledFn(st.x0 + st.dx) - st.compiledFn(st.x0)) / Math.max(1e-4, st.dx)
          const exact = centralDerivative(st.compiledFn, st.x0)
          const gap = Math.abs(sec - exact)
          const ok = st.tab === 'zoom' && gap < 0.05
          return {
            passed: ok,
            progress: Math.max(0, Math.min(1, 1 - gap / 0.8)),
            status: ok
              ? `Locked onto tangent! Error = ${gap.toFixed(3)}`
              : `Slope gap = ${gap.toFixed(3)} — drag h closer.`,
          }
        },
        solve: () => {
          const st = useDerivStore.getState()
          st.setTab('zoom')
          tweenValues({
            from: { dx: st.dx },
            to: { dx: 0.03 },
            key: 'derivative-geometry',
            onUpdate: (v) => useDerivStore.getState().setVal('dx', v.dx),
          })
        },
      },
    ],
  },

  'fundamental-theorem': {
    subscribe: (listener) => useFtcStore.subscribe(listener),
    liveNarration: () => {
      const st = useFtcStore.getState()
      const fVal = st.compiledFn(st.xUpper)
      const area = simpsonIntegral(st.compiledFn, 0, st.xUpper, 60)
      return `At x = ${st.xUpper.toFixed(2)}: area A(x) = ${area.toFixed(2)} and its slope is exactly f(x) = ${fVal.toFixed(2)}.`
    },
    storySteps: [
      {
        id: 'ftc-st-1',
        title: '1. Positive f grows area',
        highlightTermId: 'ftc-f',
        body: 'While blue f(t) stays above the axis, every step dx adds positive amber area, so green A(x) climbs.',
        applyState: () =>
          tweenValues({
            from: { xUpper: useFtcStore.getState().xUpper },
            to: { xUpper: 0.8 },
            key: 'fundamental-theorem',
            onUpdate: (v) => useFtcStore.getState().setVal('xUpper', v.xUpper),
          }),
      },
      {
        id: 'ftc-st-2',
        title: '2. Zero f = peak of A',
        highlightTermId: 'ftc-res',
        body: 'Near x ≈ 1.31 where cos(1.2x) crosses zero, the tangent slope on A(x) flattens to 0 — a local maximum!',
        applyState: () =>
          tweenValues({
            from: { xUpper: useFtcStore.getState().xUpper },
            to: { xUpper: 1.31 },
            key: 'fundamental-theorem',
            onUpdate: (v) => useFtcStore.getState().setVal('xUpper', v.xUpper),
          }),
      },
      {
        id: 'ftc-st-3',
        title: '3. Negative f subtracts',
        highlightTermId: 'ftc-x',
        body: 'Past the root, f(x) is negative so green A(x) bends downward with negative slope f(x).',
        applyState: () =>
          tweenValues({
            from: { xUpper: useFtcStore.getState().xUpper },
            to: { xUpper: 2.4 },
            key: 'fundamental-theorem',
            onUpdate: (v) => useFtcStore.getState().setVal('xUpper', v.xUpper),
          }),
      },
    ],
    challenges: [
      {
        id: 'ch-ftc-peak',
        title: 'Find the peak of A(x)',
        goal: 'Drag x along the axis until the slope A\'(x) = f(x) is within ±0.08 of zero (with x > 0.5).',
        hint: 'Look where the blue curve f(t) crosses the x-axis around x ≈ 1.31.',
        setup: () => useFtcStore.getState().setVal('xUpper', 0.4),
        check: () => {
          const st = useFtcStore.getState()
          const fVal = Math.abs(st.compiledFn(st.xUpper))
          const ok = st.xUpper > 0.5 && fVal < 0.08
          return {
            passed: ok,
            progress: Math.max(0, Math.min(1, 1 - fVal / 1.5)),
            status: ok
              ? `Peak found! f(${st.xUpper.toFixed(2)}) ≈ 0.`
              : `Current slope f(x) = ${st.compiledFn(st.xUpper).toFixed(2)}`,
          }
        },
        solve: () => {
          const targetX = Number((Math.PI / (2 * useFtcStore.getState().q)).toFixed(2))
          tweenValues({
            from: { xUpper: useFtcStore.getState().xUpper },
            to: { xUpper: targetX },
            key: 'fundamental-theorem',
            onUpdate: (v) => useFtcStore.getState().setVal('xUpper', v.xUpper),
          })
        },
      },
    ],
  },

  'taylor-maclaurin': {
    subscribe: (listener) => useTaylorStore.subscribe(listener),
    liveNarration: () => {
      const { target, degree, probeX } = useTaylorStore.getState()
      const err = Math.abs(evalTaylorTarget(target, probeX) - evalTaylorPoly(target, probeX, degree))
      return `Degree N = ${degree} matches the exact curve with error |Rₙ| = ${err.toExponential(2)} at x = ${probeX.toFixed(2)}.`
    },
    storySteps: [
      {
        id: 'tay-st-1',
        title: '1. Linear approximation',
        body: 'At N = 1, T₁(x) = x only matches slope at 0 — it peels away fast as |x| grows.',
        applyState: () => tweenStoreFields(useTaylorStore, { target: 'sin', degree: 1, probeX: 2.0 }, { key: 'taylor-maclaurin' }),
      },
      {
        id: 'tay-st-2',
        title: '2. Add curvature',
        body: 'Adding the cubic term bends T₃(x) back toward sin(x), cutting the error drastically.',
        applyState: () => tweenStoreFields(useTaylorStore, { target: 'sin', degree: 3, probeX: 2.0 }, { key: 'taylor-maclaurin' }),
      },
      {
        id: 'tay-st-3',
        title: '3. High-degree hug',
        body: 'By N = 9, the polynomial hugs the entire wave across [−4, 4] almost invisibly.',
        applyState: () => tweenStoreFields(useTaylorStore, { target: 'sin', degree: 9, probeX: 2.0 }, { key: 'taylor-maclaurin' }),
      },
    ],
    challenges: [
      {
        id: 'ch-tay-acc',
        title: 'Beat 0.01 error at x = 2',
        goal: 'Increase Taylor degree N until |sin(2) − Tₙ(2)| < 0.01.',
        hint: 'Step N up past 5 — or hit "Step N" to watch the curve snap on!',
        setup: () => useTaylorStore.getState().setField({ target: 'sin', degree: 1, probeX: 2.0 }),
        check: () => {
          const { target, degree, probeX } = useTaylorStore.getState()
          const err = Math.abs(evalTaylorTarget(target, probeX) - evalTaylorPoly(target, probeX, degree))
          const ok = err < 0.01
          return {
            passed: ok,
            progress: Math.max(0, Math.min(1, 1 - Math.min(1, err / 1.0))),
            status: ok
              ? `Error = ${err.toExponential(2)} (< 0.01)!`
              : `Error = ${err.toFixed(4)} — increase N.`,
          }
        },
        solve: () => tweenStoreFields(useTaylorStore, { target: 'sin', degree: 7, probeX: 2.0 }, { key: 'taylor-maclaurin' }),
      },
    ],
  },

  'mvt-curve-sketching': {
    subscribe: (listener) => useMvtStore.subscribe(listener),
    liveNarration: () => {
      const { a, b } = useMvtStore.getState()
      return `Interval [${a.toFixed(2)}, ${b.toFixed(2)}]: Lagrange guarantees a parallel tangent line inside this window.`
    },
    storySteps: [
      {
        id: 'mvt-st-1',
        title: '1. Secant = average speed',
        body: 'Drag the amber a and b handles on the curve: the green tangent always stays parallel to the amber chord.',
        applyState: () => {
          const st = useMvtStore.getState()
          st.setTab('mvt')
          st.setMvtPreset('cubic')
          tweenValues({
            from: { a: st.a, b: st.b },
            to: { a: -1, b: 2 },
            key: 'mvt-curve-sketching',
            onUpdate: (v) => {
              useMvtStore.getState().setA(v.a)
              useMvtStore.getState().setB(v.b)
            },
          })
        },
      },
      {
        id: 'mvt-st-2',
        title: '2. Rolle special case',
        body: 'When f(a) = f(b) (like sin on [0, π]), the secant is flat and the tangent hits a peak or valley!',
        applyState: () => {
          const st = useMvtStore.getState()
          st.setTab('mvt')
          st.setMvtPreset('sin')
          tweenValues({
            from: { a: st.a, b: st.b },
            to: { a: 0, b: 3.14 },
            key: 'mvt-curve-sketching',
            onUpdate: (v) => {
              useMvtStore.getState().setA(v.a)
              useMvtStore.getState().setB(v.b)
            },
          })
        },
      },
    ],
  },

  'infinitesimals-indeterminate': {
    subscribe: (listener) => useInfStore.subscribe(listener),
    storySteps: [
      {
        id: 'inf-st-1',
        title: '1. Equivalent ratios → 1',
        body: 'As u → 0, the ratio f(u)/g(u) locks onto 1, so you can swap complex functions for tiny polynomials.',
        applyState: () => {
          const st = useInfStore.getState()
          st.setMode('table')
          st.setUVal(0.15)
        },
      },
    ],
  },

  'implicit-function-theorem': {
    subscribe: (listener) => useIftStore.subscribe(listener),
    storySteps: [
      {
        id: 'ift-st-1',
        title: '1. Safe smooth point',
        body: 'When ∂F/∂y ≠ 0, zooming into F(x, y) = 0 looks like an ordinary smooth graph y = g(x).',
        applyState: () => useIftStore.getState().setPreset('circle'),
      },
    ],
  },

  'leibniz-higher-derivatives': {
    subscribe: (listener) => useLeibnizStore.subscribe(listener),
    liveNarration: () => {
      const { uId, n, builtLevel } = useLeibnizStore.getState()
      const deg = uId === 'x3' ? 3 : uId === 'x2' ? 2 : 1
      const alive = Math.min(builtLevel, deg) + 1
      return `At level ${builtLevel}/${n}: ${alive} surviving term${alive === 1 ? '' : 's'} (derivatives of u past order ${deg} vanish to 0).`
    },
    storySteps: [
      {
        id: 'lb-st-1',
        title: '1. First split (Product Rule)',
        body: 'Differentiating u·v sends one blue arrow left (u′v) and one gold arrow right (uv′).',
        applyState: () =>
          useLeibnizStore.getState().setField({
            uId: 'x2',
            vId: 'sin',
            n: 3,
            builtLevel: 1,
            animPhase: 'split',
            phaseProgress: 0,
            isPlaying: false,
            viewTab: 'construct',
            activeTermK: null,
          }),
      },
      {
        id: 'lb-st-2',
        title: '2. Path collision → Pascal 2',
        highlightTermId: 'lb-b',
        body: 'Differentiating a second time merges two routes into u′v′, creating the binomial weight 1 + 1 = 2!',
        applyState: () =>
          useLeibnizStore.getState().setField({
            uId: 'x2',
            vId: 'sin',
            n: 3,
            builtLevel: 2,
            animPhase: 'merge',
            phaseProgress: 0,
            isPlaying: false,
            viewTab: 'construct',
            activeTermK: 1,
          }),
      },
      {
        id: 'lb-st-3',
        title: '3. Polynomial truncation',
        highlightTermId: 'lb-u',
        body: 'At n = 3 for u = x², the leftmost branch hits u‴ = 0 and disappears — only 3 terms survive.',
        applyState: () =>
          useLeibnizStore.getState().setField({
            uId: 'x2',
            vId: 'sin',
            n: 3,
            builtLevel: 3,
            animPhase: 'idle',
            phaseProgress: 1,
            isPlaying: false,
            viewTab: 'construct',
            activeTermK: null,
          }),
      },
      {
        id: 'lb-st-4',
        title: '4. Concrete substitution',
        body: 'Substitute u = x² and v = sin x to read the finished expansion immediately in exact KaTeX.',
        applyState: () =>
          useLeibnizStore.getState().setField({
            showConcrete: true,
            builtLevel: 3,
            n: 3,
            viewTab: 'construct',
            animPhase: 'idle',
            phaseProgress: 1,
            isPlaying: false,
          }),
      },
    ],
    challenges: [
      {
        id: 'ch-leibniz-cubic',
        title: 'Build the cubic truncation',
        goal: 'Select u(x) = x³ and step to level n = 4 so k = 4 vanishes while 4 terms survive.',
        hint: 'Click x³ in Slot u(x), set target order n = 4, and step to level 4.',
        setup: () =>
          useLeibnizStore.getState().setField({
            uId: 'x2',
            vId: 'exp',
            n: 4,
            builtLevel: 2,
            isPlaying: false,
            animPhase: 'idle',
            phaseProgress: 1,
            viewTab: 'construct',
          }),
        check: () => {
          const st = useLeibnizStore.getState()
          const passed = st.uId === 'x3' && st.builtLevel >= 4 && st.n >= 4
          const prog = (st.uId === 'x3' ? 0.5 : 0) + Math.min(0.5, (st.builtLevel / 4) * 0.5)
          return {
            passed,
            progress: prog,
            status: passed
              ? 'Perfect! u⁽⁴⁾ = 0 cuts off the 5th term.'
              : `u = ${st.uId}, level = ${st.builtLevel}/4`,
          }
        },
        solve: () =>
          useLeibnizStore.getState().setField({
            uId: 'x3',
            vId: 'exp',
            n: 4,
            builtLevel: 4,
            animPhase: 'merge',
            phaseProgress: 0,
            isPlaying: false,
            viewTab: 'construct',
          }),
      },
    ],
  },

  'calculus-studio': {
    subscribe: (listener) => useCalcStudioStore.subscribe(listener),
    liveNarration: () => {
      const st = useCalcStudioStore.getState()
      const mode = CALC_MODES.find((m) => m.id === st.subModeId) ?? CALC_MODES[0]
      const f = st.compiledExprs.f ?? (() => 0)
      const g = st.compiledExprs.g ?? (() => 0)
      const u0 = st.a + st.sliceFrac * (st.b - st.a)

      if (mode.id === 'vol_disk_ox' || mode.id === 'vol_washer_ox') {
        const isWasher = mode.id === 'vol_washer_ox'
        const exact = isWasher
          ? Math.PI * simpsonIntegral((x) => Math.max(0, f(x) ** 2 - g(x) ** 2), st.a, st.b)
          : Math.PI * simpsonIntegral((x) => f(x) ** 2, st.a, st.b)
        if (st.constructionStage === 'strip') {
          return `Stage 1 (2D Strip): vertical slice at x₀ = ${u0.toFixed(2)} in the xy-plane before revolving around Ox.`
        }
        if (st.constructionStage === 'stack') {
          const N = Math.max(4, Math.round(st.stackN))
          const dx = (st.b - st.a) / N
          let approx = 0
          for (let i = 0; i < N; i++) {
            const xm = st.a + (i + 0.5) * dx
            const ro = f(xm)
            const ri = isWasher ? g(xm) : 0
            if (Number.isFinite(ro) && Number.isFinite(ri)) {
              approx += Math.PI * Math.max(0, ro * ro - ri * ri) * Math.abs(dx)
            }
          }
          const err = Math.abs(approx - exact)
          return `Stacking ${N} ${isWasher ? 'washers' : 'disks'} around Ox: V_${N} = ${approx.toFixed(3)} vs exact V = ${exact.toFixed(3)} (|error| = ${err.toFixed(3)}).`
        }
        return `Revolving φ = ${Math.round(st.sweepDeg)}° around Ox turns the slice at x₀ = ${u0.toFixed(2)} into a ${isWasher ? 'washer π(R² − r²)dx' : 'disk πR²dx'}. Exact V = ${exact.toFixed(3)}.`
      }

      if (mode.id === 'vol_shell_ox' || mode.id === 'vol_shell_oy') {
        const ax = mode.id === 'vol_shell_ox' ? 'Ox' : 'Oy'
        const du = ax === 'Ox' ? 'dy' : 'dx'
        const pct = Math.round(st.unrollFrac * 100)
        return `Shell around ${ax} (${pct}% unrolled): thin tube at radius ${Math.abs(u0).toFixed(2)} flattens into a 2πr × h × ${du} slab.`
      }

      if (mode.id === 'surf_fx') {
        const ax = st.axis
        const total =
          ax === 'Ox'
            ? 2 * Math.PI * simpsonIntegral((x) => Math.abs(f(x)) * Math.hypot(1, centralDerivative(f, x)), st.a, st.b)
            : 2 * Math.PI * simpsonIntegral((x) => Math.abs(x) * Math.hypot(1, centralDerivative(f, x)), st.a, st.b)
        return `Surface of revolution around ${ax}: amber frustum ribbon dS = 2π${ax === 'Ox' ? '|f(x)|' : '|x|'}ds integrates to S = ${total.toFixed(3)}.`
      }

      return `Adjust the slice slider or bounds to see how infinitesimal elements accumulate across [${st.a.toFixed(2)}, ${st.b.toFixed(2)}].`
    },
    storySteps: [
      {
        id: 'cs-st-1',
        title: '1. 2D Strip around Ox',
        highlightTermId: 'cs-disk',
        body: 'Start with a single vertical strip of height R = f(x₀) and width dx sitting in the xy-plane along the Ox axis.',
        applyState: () => {
          const st = useCalcStudioStore.getState()
          st.setSubMode('vol_disk_ox')
          st.applyPreset(0)
          st.setSliceFrac(0.55)
          st.setConstructionStage('strip')
        },
      },
      {
        id: 'cs-st-2',
        title: '2. Revolve into a Disk (Ox)',
        highlightTermId: 'cs-disk',
        body: 'Spin the strip φ = 300° around Ox. It sweeps out a circular disk of area πR² and volume dV = πR²dx.',
        applyState: () => {
          const st = useCalcStudioStore.getState()
          st.setSubMode('vol_disk_ox')
          st.applyPreset(0)
          st.setSliceFrac(0.55)
          useCalcStudioStore.setState({
            constructionStage: 'revolve',
            sweepDeg: 300,
            playingSweep: false,
            showCrossSection: true,
          })
        },
      },
      {
        id: 'cs-st-3',
        title: '3. Stack N Disks → ∫',
        highlightTermId: 'cs-disk',
        body: 'Stack N = 16 midpoint disks from a to b. Their sum V₁₆ approaches the exact integral V = π∫[f(x)]²dx as N grows.',
        applyState: () => {
          const st = useCalcStudioStore.getState()
          st.setSubMode('vol_disk_ox')
          st.applyPreset(0)
          useCalcStudioStore.setState({
            constructionStage: 'stack',
            stackN: 16,
            sweepDeg: 300,
            playingSweep: false,
            showCrossSection: true,
          })
        },
      },
      {
        id: 'cs-st-4',
        title: '4. Washer (Ox) & Shell Unroll',
        highlightTermId: 'cs-shell',
        body: 'Switch to Washer (Ox) to subtract the inner hole πr², or open Shell (Oy)/(Ox) to unroll a tube into a 2πr × h × du slab.',
        applyState: () => {
          const st = useCalcStudioStore.getState()
          st.setSubMode('vol_washer_ox')
          st.applyPreset(0)
          useCalcStudioStore.setState({
            constructionStage: 'revolve',
            sweepDeg: 290,
            playingSweep: false,
            showCrossSection: true,
          })
        },
      },
    ],
    challenges: [
      {
        id: 'ch-calc-disk-stack',
        title: 'Converge the Disk (Ox) stack',
        goal: 'In Disk (Ox) Stack stage, raise the number of disks to N ≥ 24 so V_N hugs the exact integral.',
        hint: 'Click 3. Stack N → ∫ and slide N past 24.',
        setup: () => {
          const st = useCalcStudioStore.getState()
          st.setSubMode('vol_disk_ox')
          st.applyPreset(0)
          useCalcStudioStore.setState({
            constructionStage: 'stack',
            stackN: 4,
            sweepDeg: 300,
            playingSweep: false,
          })
        },
        check: () => {
          const st = useCalcStudioStore.getState()
          const onDiskStack = st.subModeId === 'vol_disk_ox' && st.constructionStage === 'stack'
          const passed = onDiskStack && st.stackN >= 24
          const prog = onDiskStack ? Math.min(1, st.stackN / 24) : 0
          return {
            passed,
            progress: prog,
            status: passed
              ? `Converged! N = ${st.stackN} disks closely approximate V_Ox.`
              : `Current: ${st.subModeId} (${st.constructionStage}), N = ${st.stackN}/24`,
          }
        },
        solve: () => {
          const st = useCalcStudioStore.getState()
          st.setSubMode('vol_disk_ox')
          st.applyPreset(0)
          useCalcStudioStore.setState({
            constructionStage: 'stack',
            stackN: 28,
            sweepDeg: 300,
            playingSweep: false,
          })
        },
      },
      {
        id: 'ch-calc-shell-ox',
        title: 'Unroll a horizontal Ox shell',
        goal: 'Switch to Shell (Ox) + Unroll and flatten the amber tube past 85%.',
        hint: 'Click Unroll shell or drag the flatness slider past 85%.',
        setup: () => {
          const st = useCalcStudioStore.getState()
          st.setSubMode('vol_shell_ox')
          st.applyPreset(0)
          useCalcStudioStore.setState({ unrollFrac: 0, playingUnroll: false })
        },
        check: () => {
          const st = useCalcStudioStore.getState()
          const onShellOx = st.subModeId === 'vol_shell_ox'
          const passed = onShellOx && st.unrollFrac >= 0.85
          return {
            passed,
            progress: onShellOx ? Math.min(1, st.unrollFrac / 0.85) : 0,
            status: passed
              ? `Flattened (${Math.round(st.unrollFrac * 100)}%)! Slab volume is 2π|y|·h·dy.`
              : `Shell (Ox) flat: ${onShellOx ? Math.round(st.unrollFrac * 100) : 0}% / 85%`,
          }
        },
        solve: () => {
          const st = useCalcStudioStore.getState()
          st.setSubMode('vol_shell_ox')
          st.applyPreset(0)
          useCalcStudioStore.setState({ unrollFrac: 1, playingUnroll: false })
        },
      },
    ],
  },
}
