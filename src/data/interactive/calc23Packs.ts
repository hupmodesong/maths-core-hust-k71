import type { ModuleInteractivePack } from '../../types/curriculum'
import { tweenStoreFields } from '../../utils/tween'
import { useJacStore } from '../../modules/calculus-studio/MultivariableJacobianModule'
import { useContourStore } from '../../modules/contour-integral/ContourIntegralModule'
import { useGradStore } from '../../modules/calculus2-core/GradientTangentPlaneModule'
import { useLagStore } from '../../modules/calculus2-core/LagrangeMultipliersModule'
import { usePcdStore } from '../../modules/calculus2-core/PotentialCurlDivModule'
import { useMultIntStore } from '../../modules/calculus2-core/MultipleIntegralsModule'
import { useVecStore } from '../../modules/calculus2-core/VectorCalculusTheoremsModule'
import { useSeriesStore } from '../../modules/calculus3-core/SeriesConvergenceModule'
import { useUcStore } from '../../modules/calculus3-core/UniformConvergenceModule'
import { useC3Store } from '../../modules/courses/Calculus3Module'
import { useOde1Store } from '../../modules/calculus3-core/FirstOrderOdeModule'
import { useOde2Store } from '../../modules/calculus3-core/SecondOrderOdeModule'
import { useSysStore } from '../../modules/calculus3-core/OdeSystemsPhaseModule'
import { useLapStore } from '../../modules/calculus3-core/LaplaceTransformModule'
import { useLirStore } from '../../modules/calculus2-core/LeibnizIntegralRuleModule'

export const CALC23_PACKS: Record<string, ModuleInteractivePack> = {
  'multivariable-jacobian': {
    subscribe: (listener) => useJacStore.subscribe(listener),
    storySteps: [
      {
        id: 'jac-st-1',
        title: '1. Local area stretch',
        body: 'The Jacobian determinant |det J| tells you how much an infinitesimal (du, dv) tile stretches after mapping to (x, y).',
      },
    ],
  },

  'multiple-integrals': {
    subscribe: (listener) => useMultIntStore.subscribe(listener),
    storySteps: [
      {
        id: 'mi-st-1',
        title: '1. Polar Jacobian factor r',
        body: 'Notice polar slices grow wider further from the origin — that is exactly why dx dy becomes r dr dθ!',
        applyState: () => tweenStoreFields(useMultIntStore, { rMax: 2.2, thetaMaxDeg: 90 }, { key: 'multiple-integrals' }),
      },
    ],
  },

  'contour-integral': {
    subscribe: (listener) => useContourStore.subscribe(listener),
    storySteps: [
      {
        id: 'ci-st-1',
        title: '1. Work along a path',
        body: 'Slide t along the loop to watch F(x,y) push with (+work) or against (−work) the tangent vector dr.',
      },
    ],
  },

  'gradient-tangent-plane': {
    subscribe: (listener) => useGradStore.subscribe(listener),
    storySteps: [
      {
        id: 'grad-st-1',
        title: '1. Steepest ascent',
        body: 'The directional derivative peaks when your unit direction angle lines up right on top of the gradient vector ∇f.',
        applyState: () => tweenStoreFields(useGradStore, { px: 1.0, py: 0.7, angleDeg: 54 }, { key: 'gradient-tangent-plane' }),
      },
    ],
  },

  'lagrange-multipliers': {
    subscribe: (listener) => useLagStore.subscribe(listener),
    liveNarration: () => {
      const { thetaDeg, radius } = useLagStore.getState()
      const rad = (thetaDeg * Math.PI) / 180
      const x = radius * Math.cos(rad)
      const y = radius * Math.sin(rad)
      const cross = Math.abs(y * (2 * y) - x * (2 * x))
      const opt = cross < 0.18
      return opt
        ? `Optimal! θ = ${thetaDeg}° makes f_x g_y − f_y g_x ≈ 0 so the contour kisses the circle at f(x,y) = ${(x * y).toFixed(2)}.`
        : `θ = ${thetaDeg}°: |f_x g_y − f_y g_x| = ${cross.toFixed(2)}. Slide until the two tangent lines align.`
    },
    storySteps: [
      {
        id: 'lag-st-1',
        title: '1. Crossing contours',
        body: 'At θ = 15° the blue level curve crosses the amber circle, meaning you can still slide higher along the constraint!',
        applyState: () => tweenStoreFields(useLagStore, { thetaDeg: 15, radius: 1.8 }, { key: 'lagrange-multipliers' }),
      },
      {
        id: 'lag-st-2',
        title: '2. Tangency: L_x = L_y = 0',
        body: 'At θ = 45° both tangent lines coincide — f_x g_y − f_y g_x = 0 and the level curve kisses the circle at maximum f(x, y) = xy.',
        applyState: () => tweenStoreFields(useLagStore, { thetaDeg: 45, radius: 1.8 }, { key: 'lagrange-multipliers' }),
      },
    ],
    challenges: [
      {
        id: 'ch-lag-opt',
        title: 'Align the tangent lines',
        goal: 'Drag the dot around the constraint circle until |f_x g_y − f_y g_x| < 0.18.',
        hint: 'Try θ = 45°, 135°, 225°, or 315°.',
        setup: () => useLagStore.getState().setField({ thetaDeg: 10, radius: 1.8 }),
        check: () => {
          const { thetaDeg, radius } = useLagStore.getState()
          const rad = (thetaDeg * Math.PI) / 180
          const x = radius * Math.cos(rad)
          const y = radius * Math.sin(rad)
          const cross = Math.abs(y * (2 * y) - x * (2 * x))
          const ok = cross < 0.18
          return {
            passed: ok,
            progress: Math.max(0, Math.min(1, 1 - cross / 6)),
            status: ok
              ? `Shared tangent at θ = ${thetaDeg}°!`
              : `|f_x g_y − f_y g_x| = ${cross.toFixed(2)} — keep dragging.`,
          }
        },
        solve: () => tweenStoreFields(useLagStore, { thetaDeg: 45, radius: 1.8 }, { key: 'lagrange-multipliers' }),
      },
    ],
  },

  'potential-curl-div': {
    subscribe: (listener) => usePcdStore.subscribe(listener),
    storySteps: [
      {
        id: 'pcd-st-1',
        title: '1. Conservative = path-independent',
        body: 'When curl = 0 on a simply connected domain, both paths C₁ and C₂ give the exact same line integral.',
        applyState: () => usePcdStore.getState().setPreset('conservative-poly'),
      },
    ],
  },

  'vector-calculus-theorems': {
    subscribe: (listener) => useVecStore.subscribe(listener),
    storySteps: [
      {
        id: 'vc-st-1',
        title: '1. Circulation = total curl',
        body: 'In curl mode, summing tiny interior spins equals the circulation around the outer boundary.',
        applyState: () => tweenStoreFields(useVecStore, { mode: 'curl', radius: 1.8 }, { key: 'vector-calculus-theorems' }),
      },
      {
        id: 'vc-st-2',
        title: '2. Flux = total divergence',
        body: 'In divergence mode, summing interior sources equals total outward flux across the boundary.',
        applyState: () => tweenStoreFields(useVecStore, { mode: 'div', radius: 1.8 }, { key: 'vector-calculus-theorems' }),
      },
    ],
  },

  'series-convergence': {
    subscribe: (listener) => useSeriesStore.subscribe(listener),
    storySteps: [
      {
        id: 'ser-st-1',
        title: '1. Watch partial sums',
        body: 'Compare p = 1 (harmonic diverges slowly) with p = 1.5 (settles cleanly onto a finite limit).',
        applyState: () => tweenStoreFields(useSeriesStore, { id: 'pseries', p: 1.5, N: 30 }, { key: 'series-convergence' }),
      },
    ],
  },

  'uniform-convergence': {
    subscribe: (listener) => useUcStore.subscribe(listener),
    storySteps: [
      {
        id: 'uc-st-1',
        title: '1. Pointwise ≠ uniform',
        body: 'xⁿ → 0 at every x < 1, yet stays stuck at 1 right at x = 1. The sup-error ‖fₙ − f‖∞ refuses to shrink!',
        applyState: () => tweenStoreFields(useUcStore, { presetId: 'xn-power', n: 8, eps: 0.25 }, { key: 'uniform-convergence' }),
      },
      {
        id: 'uc-st-2',
        title: '2. Uniform ε-tube capture',
        body: 'sin(nπx)/n shrinks everywhere at the same rate 1/n, fitting completely inside the green ε-tube.',
        applyState: () => tweenStoreFields(useUcStore, { presetId: 'sin-over-n', n: 8, eps: 0.25 }, { key: 'uniform-convergence' }),
      },
    ],
  },

  'calculus-3-series': {
    subscribe: (listener) => useC3Store.subscribe(listener),
    storySteps: [
      {
        id: 'c3-st-1',
        title: '1. Building a wave from sines',
        body: 'Adding more Fourier harmonics sharpens corners, while a tiny Gibbs overshoot (~9%) persists at jump edges.',
        applyState: () => useC3Store.getState().setTerms(9),
      },
    ],
  },

  'first-order-ode': {
    subscribe: (listener) => useOde1Store.subscribe(listener),
    liveNarration: () => {
      const { y0, k } = useOde1Store.getState()
      return `y(0) = ${y0.toFixed(2)}, damping k = ${k.toFixed(1)}: drag the green dot vertically to see every curve merge onto the same wave.`
    },
    storySteps: [
      {
        id: 'ode1-st-1',
        title: '1. Ride the slope arrows',
        body: 'The solution curve starts at green y(0) and follows the local tangent direction at every single point.',
        applyState: () => tweenStoreFields(useOde1Store, { y0: 1.6, k: 1.0 }, { key: 'first-order-ode' }),
      },
      {
        id: 'ode1-st-2',
        title: '2. Stronger damping forgets y(0)',
        body: 'Raising k kills the transient term e^(−kx) faster so initial position washes out almost immediately.',
        applyState: () => tweenStoreFields(useOde1Store, { y0: -1.8, k: 2.2 }, { key: 'first-order-ode' }),
      },
    ],
  },

  'second-order-ode': {
    subscribe: (listener) => useOde2Store.subscribe(listener),
    liveNarration: () => {
      const { zeta } = useOde2Store.getState()
      return zeta < 0.99
          ? `ζ = ${zeta.toFixed(2)} < 1: underdamped — complex roots cause decaying oscillations.`
          : zeta > 1.01
            ? `ζ = ${zeta.toFixed(2)} > 1: overdamped — sluggish exponential return with no bounce.`
            : `ζ ≈ 1.00: critically damped — fastest return to 0 without overshooting!`
    },
    storySteps: [
      {
        id: 'ode2-st-1',
        title: '1. Underdamped bounce',
        body: 'With ζ = 0.25, the spring rings back and forth several times before settling.',
        applyState: () => tweenStoreFields(useOde2Store, { zeta: 0.25, omega0: 2.0 }, { key: 'second-order-ode' }),
      },
      {
        id: 'ode2-st-2',
        title: '2. Critical sweet spot',
        body: 'At ζ = 1.0, repeated real roots return straight to equilibrium as fast as possible.',
        applyState: () => tweenStoreFields(useOde2Store, { zeta: 1.0, omega0: 2.0 }, { key: 'second-order-ode' }),
      },
    ],
  },

  'ode-systems-phase': {
    subscribe: (listener) => useSysStore.subscribe(listener),
    storySteps: [
      {
        id: 'sys-st-1',
        title: '1. Stable spiral',
        body: 'Negative trace τ < 0 and Δ > τ²/4 pull all trajectories spiralling into the origin.',
        applyState: () => tweenStoreFields(useSysStore, { a: -0.4, b: -1.2, c: 1.2, d: -0.4 }, { key: 'ode-systems-phase' }),
      },
      {
        id: 'sys-st-2',
        title: '2. Saddle instability',
        body: 'With Δ < 0, trajectories approach along one eigenvector line and shoot away along the other.',
        applyState: () => tweenStoreFields(useSysStore, { a: 0.8, b: 0.4, c: 0.4, d: -0.8 }, { key: 'ode-systems-phase' }),
      },
    ],
  },

  'laplace-transform': {
    subscribe: (listener) => useLapStore.subscribe(listener),
    storySteps: [
      {
        id: 'lap-st-1',
        title: '1. Pole location = stability',
        body: 'When a > 0 the pole lies in the left half-plane so the time signal decays cleanly to 0.',
        applyState: () => tweenStoreFields(useLapStore, { a: 0.6, w: 2.5 }, { key: 'laplace-transform' }),
      },
    ],
  },

  'leibniz-integral-rule': {
    subscribe: (listener) => useLirStore.subscribe(listener),
    liveNarration: () => {
      const { alpha, delta, movingLower, stage } = useLirStore.getState()
      return `Stage ${stage + 1}/4 at α = ${alpha.toFixed(2)}, Δα = ${delta.toFixed(2)}${movingLower ? ' (both bounds moving)' : ''}.`
    },
    storySteps: [
      {
        id: 'lir-st-1',
        title: '1. Base integral area',
        body: 'Start with the shaded region under f(x, α) between a(α) and b(α).',
        applyState: () => useLirStore.getState().setStage(0),
      },
      {
        id: 'lir-st-2',
        title: '2. Nudge α outward',
        body: 'Increasing α pulls the curve down AND pushes the right boundary outward.',
        applyState: () => useLirStore.getState().setStage(1),
      },
      {
        id: 'lir-st-3',
        title: '3. Split ΔI into pieces',
        highlightTermId: 'lir-i',
        body: 'The total change equals the green boundary sliver plus the negative red interior drop.',
        applyState: () => useLirStore.getState().setStage(2),
      },
      {
        id: 'lir-st-4',
        title: '4. Take Δα → 0',
        highlightTermId: 'lir-b',
        body: 'Divide by Δα and shrink Δα → 0 to recover the exact Leibniz Integral Rule.',
        applyState: () => useLirStore.getState().setStage(3),
      },
    ],
    challenges: [
      {
        id: 'ch-lir-both-bounds',
        title: 'Reveal the lower bound term',
        goal: 'Turn on Moving lower bound a(α) = 0.35α and inspect Stage 3 (Split ΔI).',
        hint: 'Check the Moving lower bound box in the controls rail and select Step 3.',
        setup: () => useLirStore.getState().setField({ movingLower: false, stage: 1, alpha: 1.4, delta: 0.28, isPlaying: false, animProgress: 1 }),
        check: () => {
          const { movingLower, stage } = useLirStore.getState()
          const passed = movingLower && stage >= 2
          const prog = (movingLower ? 0.5 : 0) + (stage >= 2 ? 0.5 : 0.1)
          return {
            passed,
            progress: prog,
            status: passed
              ? 'All 3 terms visible: upper (+), lower (−), interior!'
              : 'Enable a(α) = 0.35α and view Stage 3.',
          }
        },
        solve: () =>
          useLirStore.getState().setField({
            movingLower: true,
            stage: 2,
            alpha: 1.4,
            delta: 0.28,
            isPlaying: false,
            animProgress: 1,
          }),
      },
    ],
  },
}
