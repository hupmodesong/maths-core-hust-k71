import type { ModuleInteractivePack } from '../../types/curriculum'
import { tweenStoreFields, tweenValues } from '../../utils/tween'
import { useLhStore } from '../../modules/calculus-core/LHopitalModule'
import { useImpStore } from '../../modules/calculus-core/ImproperIntegralsModule'
import { useParamStore } from '../../modules/calculus-core/ParametricPolarCurvatureModule'
import { useDetStore } from '../../modules/linear-core/DeterminantsCramerModule'
import { useCxStore } from '../../modules/linear-core/ComplexNumbersModule'
import { useMvLimitStore } from '../../modules/calculus2-core/MultivariableLimitsModule'
import { useBfpStore } from '../../modules/calculus2-core/BanachFixedPointModule'
import { useNhStore } from '../../modules/calculus3-core/NonHomogeneousOdeModule'
import { useGdStore } from '../../modules/gradient-descent/GradientDescentModule'
import { useRecStore } from '../../modules/discrete-core/CombinatoricsRecurrenceModule'
import { useBayesStore } from '../../modules/probstats-core/BayesTheoremModule'
import { useMleStore } from '../../modules/probstats-core/MleConfidenceModule'
import { useHypStore } from '../../modules/probstats-core/HypothesisRegressionModule'
import { useGradStore } from '../../modules/calculus2-core/GradientTangentPlaneModule'
import { useOde2Store } from '../../modules/calculus3-core/SecondOrderOdeModule'
import { useSeriesStore } from '../../modules/calculus3-core/SeriesConvergenceModule'
import { useSysStore } from '../../modules/calculus3-core/OdeSystemsPhaseModule'

export const SEM34_AND_EXTENDED_PACKS: Record<string, ModuleInteractivePack> = {
  'lhopital-rule': {
    subscribe: (listener) => useLhStore.subscribe(listener),
    liveNarration: () => {
      const id = useLhStore.getState().id
      return `Comparing derivative speeds for preset "${id}" instead of stagnant 0/0 or ∞/∞ values.`
    },
    storySteps: [
      {
        id: 'lh-1',
        title: 'Indeterminate ratio',
        body: 'When numerator and denominator vanish together, evaluate the ratio of their slopes near the target point.',
        applyState: () => useLhStore.getState().setId('sinc'),
      },
      {
        id: 'lh-2',
        title: 'Repeated rule',
        body: 'If f′/g′ is still indeterminate, differentiate again as long as hypotheses hold.',
        applyState: () => useLhStore.getState().setId('cos-gap'),
      },
    ],
  },

  'improper-integrals': {
    subscribe: (listener) => useImpStore.subscribe(listener),
    liveNarration: () => {
      const { type, p, bound } = useImpStore.getState()
      const conv = type === 'type1' ? p > 1 : p < 1
      return `${type === 'type1' ? 'Type I [1, b]' : 'Type II [a, 1]'} with p = ${p.toFixed(2)}, bound = ${bound.toFixed(2)} — ${conv ? 'converges to a finite area.' : 'diverges to +∞.'}`
    },
    storySteps: [
      {
        id: 'imp-1',
        title: 'Finite tail (p > 1)',
        body: 'For 1/xᵖ on [1, ∞), exponents p > 1 decay fast enough that the infinite area stays finite.',
        applyState: () => tweenStoreFields(useImpStore, { type: 'type1', p: 2.0, bound: 10 }, { key: 'improper-integrals' }),
      },
      {
        id: 'imp-2',
        title: 'Harmonic border (p = 1)',
        body: 'At p = 1, the antiderivative ln(b) grows slowly forever — the integral diverges.',
        applyState: () => tweenStoreFields(useImpStore, { type: 'type1', p: 1.0, bound: 14 }, { key: 'improper-integrals' }),
      },
      {
        id: 'imp-3',
        title: 'Reversed Type II rule',
        body: 'Near x = 0 on (0, 1], the condition flips: 1/xᵖ converges only when p < 1.',
        applyState: () => tweenStoreFields(useImpStore, { type: 'type2', p: 0.5, bound: 0.05 }, { key: 'improper-integrals' }),
      },
    ],
    challenges: [
      {
        id: 'ch-imp-type1-conv',
        title: 'Convergent tail',
        goal: 'In Type I mode, set p ≥ 1.8 and drag b ≥ 10 to see the area level off.',
        hint: 'Increase p past 1 and drag the amber b dot rightward on the x-axis.',
        setup: () => useImpStore.getState().setField({ type: 'type1', p: 0.8, bound: 4 }),
        solve: () => tweenStoreFields(useImpStore, { type: 'type1', p: 2.0, bound: 12 }, { key: 'improper-integrals' }),
        check: () => {
          const { type, p, bound } = useImpStore.getState()
          const passed = type === 'type1' && p >= 1.8 && bound >= 10
          const progress = type === 'type1' ? Math.min(1, (Math.min(p / 1.8, 1) + Math.min(bound / 10, 1)) / 2) : 0
          return {
            passed,
            progress,
            status: passed ? 'Tail converges cleanly!' : `p=${p.toFixed(2)}, b=${bound.toFixed(1)}`,
          }
        },
      },
      {
        id: 'ch-imp-type2-conv',
        title: 'Tame the vertical spike',
        goal: 'Switch to Type II and set p ≤ 0.6 so the integral on (0, 1] converges.',
        hint: 'Remember near zero, smaller exponents blow up slowly enough to remain integrable.',
        setup: () => useImpStore.getState().setField({ type: 'type2', p: 1.4, bound: 0.2 }),
        solve: () => tweenStoreFields(useImpStore, { type: 'type2', p: 0.5, bound: 0.1 }, { key: 'improper-integrals' }),
        check: () => {
          const { type, p } = useImpStore.getState()
          const passed = type === 'type2' && p <= 0.6
          return {
            passed,
            progress: type === 'type2' ? Math.min(1, Math.max(0, (1.5 - p) / 0.9)) : 0.1,
            status: passed ? 'Convergent Type II!' : `type=${type}, p=${p.toFixed(2)}`,
          }
        },
      },
    ],
  },

  'parametric-polar-curvature': {
    subscribe: (listener) => useParamStore.subscribe(listener),
    liveNarration: () => {
      const { preset, t, k } = useParamStore.getState()
      return `Tracing ${preset} (k = ${k}) at t = ${t.toFixed(2)} — tighter turns shrink the osculating circle radius R = 1/κ.`
    },
    storySteps: [
      {
        id: 'par-1',
        title: 'Rose petals',
        body: 'Play t to watch the osculating circle tighten sharply at the petal tips where curvature κ peaks.',
        applyState: () => useParamStore.getState().setField({ preset: 'rose', k: 3, t: 0.1 }),
      },
      {
        id: 'par-2',
        title: 'Cycloid cusps',
        body: 'A rolling wheel momentarily stops at each cusp where speed ||r′|| hits zero.',
        applyState: () => useParamStore.getState().setField({ preset: 'cycloid', t: 0.8 }),
      },
    ],
  },

  'determinants-cramer': {
    subscribe: (listener) => useDetStore.subscribe(listener),
    liveNarration: () => {
      const m = useDetStore.getState().m
      const det =
        m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
        m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
        m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])
      return `Current 3×3 volume scaling factor det(A) = ${det.toFixed(2)} (${Math.abs(det) < 1e-6 ? 'singular — space collapses!' : 'invertible'}).`
    },
    storySteps: [
      {
        id: 'det-1',
        title: 'Volume scaling',
        body: 'The determinant measures the signed volume of the parallelepiped spanned by the matrix columns.',
      },
      {
        id: 'det-2',
        title: 'Zero determinant collapse',
        body: 'When rows become linearly dependent, det(A) = 0 and Cramer’s rule no longer applies.',
        applyState: () =>
          useDetStore.getState().preset([
            [1, 2, 3],
            [2, 4, 6],
            [0, 1, 2],
          ]),
      },
    ],
    challenges: [
      {
        id: 'ch-det-singular',
        title: 'Collapse to zero volume',
        goal: 'Adjust matrix entries so det(A) = 0 (linearly dependent rows or columns).',
        hint: 'Make row 2 a scalar multiple of row 1, or set an entire row to 0.',
        setup: () =>
          useDetStore.getState().preset([
            [2, 1, 0],
            [1, 3, -1],
            [0, 2, 1],
          ]),
        solve: () =>
          useDetStore.getState().preset([
            [2, 1, 0],
            [4, 2, 0],
            [0, 2, 1],
          ]),
        check: () => {
          const m = useDetStore.getState().m
          const det =
            m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
            m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
            m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])
          const passed = Math.abs(det) < 1e-4
          return {
            passed,
            progress: passed ? 1 : Math.max(0.1, 1 / (1 + Math.abs(det))),
            status: passed ? 'Singular matrix achieved (det = 0)!' : `det(A) = ${det.toFixed(2)}`,
          }
        },
      },
    ],
  },

  'complex-roots-unity': {
    subscribe: (listener) => useCxStore.subscribe(listener),
    liveNarration: () => {
      const { n, r, phiDeg } = useCxStore.getState()
      return `Showing ${n} evenly spaced roots of w = ${r.toFixed(2)}·e^(i·${phiDeg}°) forming a regular ${n}-gon.`
    },
    storySteps: [
      {
        id: 'cx-1',
        title: 'Symmetric polygon',
        body: 'All n-th roots share radius r^(1/n) and sit spaced by 360°/n around the origin.',
        applyState: () => tweenStoreFields(useCxStore, { n: 6, r: 1.5, phiDeg: 0 }, { key: 'complex-roots-unity' }),
      },
      {
        id: 'cx-2',
        title: 'Rotate target w',
        body: 'Drag the amber dot w around the circle — every root rotates by φ/n.',
        applyState: () => tweenStoreFields(useCxStore, { n: 5, r: 1.8, phiDeg: 90 }, { key: 'complex-roots-unity' }),
      },
    ],
    challenges: [
      {
        id: 'ch-cx-octagon',
        title: 'Unit octagon roots',
        goal: 'Set n = 8 and drag w onto the unit circle (|r − 1| ≤ 0.1).',
        hint: 'Set n = 8 in controls, then drag the amber handle until r ≈ 1.0.',
        setup: () => useCxStore.getState().setField({ n: 4, r: 2.0, phiDeg: 30 }),
        solve: () => tweenStoreFields(useCxStore, { n: 8, r: 1.0, phiDeg: 0 }, { key: 'complex-roots-unity' }),
        check: () => {
          const { n, r } = useCxStore.getState()
          const passed = n === 8 && Math.abs(r - 1) <= 0.1
          const progress = ((n === 8 ? 0.5 : Math.max(0, 0.5 - Math.abs(n - 8) * 0.1)) + Math.max(0, 0.5 - Math.abs(r - 1) * 0.4))
          return {
            passed,
            progress,
            status: passed ? '8-th roots of unity formed!' : `n=${n}, r=${r.toFixed(2)}`,
          }
        },
      },
    ],
  },

  'multivariable-limits-diff': {
    subscribe: (listener) => useMvLimitStore.subscribe(listener),
    liveNarration: () => {
      const { presetId, pathKind, slope } = useMvLimitStore.getState()
      return `Approaching (0, 0) along ${pathKind}${pathKind === 'line' ? ` (slope m = ${slope.toFixed(1)})` : ''} on "${presetId}".`
    },
    storySteps: [
      {
        id: 'mvl-1',
        title: 'Path dependence',
        body: 'Vary the approach slope m: if two paths produce different heights at (0,0), the 2D limit does not exist.',
        applyState: () => useMvLimitStore.getState().setField({ pathKind: 'line', slope: 1 }),
      },
      {
        id: 'mvl-2',
        title: 'Parabolic trap',
        body: 'Even if all straight lines agree, a curved path y = kx² can still reveal a hidden mismatch.',
        applyState: () => useMvLimitStore.getState().setField({ pathKind: 'parabola', parabK: 1 }),
      },
    ],
  },

  'banach-fixed-point': {
    subscribe: (listener) => useBfpStore.subscribe(listener),
    liveNarration: () => {
      const { presetId, x0, steps } = useBfpStore.getState()
      return `Cobwebbing ${presetId} from x₀ = ${x0.toFixed(2)} for ${steps} contraction steps.`
    },
    storySteps: [
      {
        id: 'bfp-1',
        title: 'Contraction spiral',
        body: 'When |g′(x)| ≤ q < 1, each cobweb bounce shrinks strictly closer to the unique fixed point.',
        applyState: () => useBfpStore.getState().setField({ presetId: 'cos-fixed', x0: 0.1, steps: 10 }),
      },
    ],
  },

  'ode-nonhomogeneous': {
    subscribe: (listener) => useNhStore.subscribe(listener),
    liveNarration: () => {
      const { omega, omega0, zeta } = useNhStore.getState()
      const ratio = omega / omega0
      return `Driving ω = ${omega.toFixed(2)} vs natural ω₀ = ${omega0.toFixed(2)} (ratio ${ratio.toFixed(2)}, ζ = ${zeta.toFixed(2)}).`
    },
    storySteps: [
      {
        id: 'nh-1',
        title: 'Near resonance',
        body: 'Match driving frequency ω to natural frequency ω₀ with small damping ζ to trigger resonance amplification.',
        applyState: () => tweenStoreFields(useNhStore, { omega: 2.0, omega0: 2.0, zeta: 0.08 }, { key: 'ode-nonhomogeneous' }),
      },
    ],
    challenges: [
      {
        id: 'ch-nh-resonance',
        title: 'Trigger resonance',
        goal: 'Tune |ω − ω₀| ≤ 0.1 with light damping ζ ≤ 0.15.',
        hint: 'Set ω equal to ω₀ (e.g. 2.0) and lower ζ below 0.15.',
        setup: () => useNhStore.getState().setField({ omega: 0.8, omega0: 2.0, zeta: 0.4 }),
        solve: () => tweenStoreFields(useNhStore, { omega: 2.0, omega0: 2.0, zeta: 0.08 }, { key: 'ode-nonhomogeneous' }),
        check: () => {
          const { omega, omega0, zeta } = useNhStore.getState()
          const freqOk = Math.abs(omega - omega0) <= 0.1
          const dampOk = zeta <= 0.15
          const passed = freqOk && dampOk
          const progress =
            (freqOk ? 0.5 : Math.max(0, 0.5 - Math.abs(omega - omega0) * 0.35)) +
            (dampOk ? 0.5 : Math.max(0, 0.5 - (zeta - 0.15)))
          return {
            passed,
            progress,
            status: passed ? 'Resonance locked!' : `|ω−ω₀|=${Math.abs(omega - omega0).toFixed(2)}, ζ=${zeta.toFixed(2)}`,
          }
        },
      },
    ],
  },

  'gradient-descent': {
    subscribe: (listener) => useGdStore.subscribe(listener),
    liveNarration: () => {
      const { alpha, momentum, x0, y0 } = useGdStore.getState()
      return `Start (${x0.toFixed(1)}, ${y0.toFixed(1)}) · learning rate α = ${alpha.toFixed(2)} · momentum β = ${momentum.toFixed(2)}.`
    },
    storySteps: [
      {
        id: 'gd-1',
        title: 'Smooth convergence',
        body: 'On a symmetric bowl with moderate α, each step goes straight toward the minimum.',
        applyState: () => {
          const st = useGdStore.getState()
          st.setPQ(0.4, 0.4)
          st.setAlpha(0.35)
          st.setMomentum(0)
          st.setStart(2.2, 1.8)
        },
      },
      {
        id: 'gd-2',
        title: 'Narrow canyon zig-zag',
        body: 'When curvature differs sharply (q ≫ p), plain GD bounces across the valley; momentum calms the oscillation.',
        applyState: () => {
          const st = useGdStore.getState()
          st.setPQ(0.15, 1.4)
          st.setAlpha(0.6)
          st.setMomentum(0)
          st.setStart(2.4, 1.4)
        },
      },
    ],
    challenges: [
      {
        id: 'ch-gd-momentum',
        title: 'Add momentum damping',
        goal: 'Enable momentum β ≥ 0.6 while keeping α ≤ 0.45 for steady descent.',
        hint: 'Raise the momentum slider to at least 0.6 and reduce α below 0.45.',
        setup: () => {
          const st = useGdStore.getState()
          st.setAlpha(0.75)
          st.setMomentum(0)
        },
        solve: () => {
          const st = useGdStore.getState()
          tweenValues({
            from: { alpha: st.alpha, momentum: st.momentum },
            to: { alpha: 0.3, momentum: 0.7 },
            key: 'gradient-descent',
            onUpdate: (v) => {
              useGdStore.getState().setAlpha(v.alpha)
              useGdStore.getState().setMomentum(v.momentum)
            },
          })
        },
        check: () => {
          const { alpha, momentum } = useGdStore.getState()
          const passed = momentum >= 0.6 && alpha <= 0.45
          const progress = (Math.min(1, momentum / 0.6) * 0.5) + (alpha <= 0.45 ? 0.5 : Math.max(0, 0.5 - (alpha - 0.45)))
          return {
            passed,
            progress,
            status: passed ? 'Damped descent configured!' : `α=${alpha.toFixed(2)}, β=${momentum.toFixed(2)}`,
          }
        },
      },
    ],
  },

  'combinatorics-recurrence': {
    subscribe: (listener) => useRecStore.subscribe(listener),
    liveNarration: () => {
      const { c1, c2 } = useRecStore.getState()
      const disc = c1 * c1 + 4 * c2
      return `Recurrence aₙ = ${c1}·aₙ₋₁ + ${c2}·aₙ₋₂ (discriminant Δ = ${disc.toFixed(1)}).`
    },
    storySteps: [
      {
        id: 'rec-1',
        title: 'Fibonacci growth',
        body: 'With c₁ = 1, c₂ = 1, the ratio of consecutive terms converges to the golden ratio φ ≈ 1.618.',
        applyState: () => useRecStore.getState().setField({ c1: 1, c2: 1 }),
      },
      {
        id: 'rec-2',
        title: 'Oscillatory roots',
        body: 'When Δ = c₁² + 4c₂ < 0, complex roots make the sequence alternate in sign.',
        applyState: () => useRecStore.getState().setField({ c1: 1, c2: -2 }),
      },
    ],
  },

  'bayes-theorem': {
    subscribe: (listener) => useBayesStore.subscribe(listener),
    liveNarration: () => {
      const { prior, sensitivity, fpr } = useBayesStore.getState()
      const post = (prior * sensitivity) / (prior * sensitivity + (1 - prior) * fpr || 1)
      return `Base rate ${(prior * 100).toFixed(1)}% → posterior P(D|+) = ${(post * 100).toFixed(1)}% after a positive test.`
    },
    storySteps: [
      {
        id: 'bay-1',
        title: 'Base-rate fallacy',
        body: 'Even a 92% accurate test gives mostly false positives when the disease is very rare.',
        applyState: () => tweenStoreFields(useBayesStore, { prior: 0.01, sensitivity: 0.92, fpr: 0.08 }, { key: 'bayes-theorem' }),
      },
      {
        id: 'bay-2',
        title: 'Higher prior lifts posterior',
        body: 'Raise the prior to 30% and watch true positives dominate the posterior.',
        applyState: () => tweenStoreFields(useBayesStore, { prior: 0.3, sensitivity: 0.92, fpr: 0.08 }, { key: 'bayes-theorem' }),
      },
    ],
    challenges: [
      {
        id: 'ch-bayes-90',
        title: 'Reach 90% posterior confidence',
        goal: 'Adjust prior, sensitivity, or FPR so P(D|+) ≥ 0.90.',
        hint: 'Lower the false positive rate (FPR) below 0.02 or raise the prior.',
        setup: () => useBayesStore.getState().setField({ prior: 0.05, sensitivity: 0.9, fpr: 0.1 }),
        solve: () => tweenStoreFields(useBayesStore, { prior: 0.25, sensitivity: 0.96, fpr: 0.02 }, { key: 'bayes-theorem' }),
        check: () => {
          const { prior, sensitivity, fpr } = useBayesStore.getState()
          const post = (prior * sensitivity) / (prior * sensitivity + (1 - prior) * fpr || 1)
          const passed = post >= 0.9
          return {
            passed,
            progress: Math.min(1, post / 0.9),
            status: passed ? `Posterior ${(post * 100).toFixed(1)}% achieved!` : `P(D|+) = ${(post * 100).toFixed(1)}%`,
          }
        },
      },
    ],
  },

  'mle-confidence': {
    subscribe: (listener) => useMleStore.subscribe(listener),
    liveNarration: () => {
      const { n, k } = useMleStore.getState()
      const pHat = Math.min(n, Math.max(0, k)) / n
      return `${k}/${n} successes → MLE p̂ = ${pHat.toFixed(3)}; larger n narrows the 95% confidence interval.`
    },
    storySteps: [
      {
        id: 'mle-1',
        title: 'Likelihood peak',
        body: 'The binomial likelihood peaks sharply at the sample proportion p̂ = k/n.',
        applyState: () => tweenStoreFields(useMleStore, { n: 20, k: 13 }, { key: 'mle-confidence' }),
      },
      {
        id: 'mle-2',
        title: 'More data sharpens estimate',
        body: 'Quadrupling n cuts the standard error in half, tightening the log-likelihood peak.',
        applyState: () => tweenStoreFields(useMleStore, { n: 80, k: 52 }, { key: 'mle-confidence' }),
      },
    ],
    challenges: [
      {
        id: 'ch-mle-narrow',
        title: 'Sharpen the CI below ±0.10',
        goal: 'Increase sample size n until the 95% half-width 1.96·SE ≤ 0.10.',
        hint: 'Try raising n past 90 while keeping k near n/2.',
        setup: () => useMleStore.getState().setField({ n: 20, k: 10 }),
        solve: () => tweenStoreFields(useMleStore, { n: 100, k: 50 }, { key: 'mle-confidence' }),
        check: () => {
          const { n, k } = useMleStore.getState()
          const pHat = Math.min(n, Math.max(0, k)) / n
          const half = 1.96 * Math.sqrt((pHat * (1 - pHat)) / n)
          const passed = half <= 0.1
          return {
            passed,
            progress: passed ? 1 : Math.min(1, 0.1 / Math.max(0.01, half)),
            status: passed ? `Narrow CI (±${half.toFixed(3)})!` : `Half-width = ±${half.toFixed(3)}`,
          }
        },
      },
    ],
  },

  'hypothesis-regression': {
    subscribe: (listener) => useHypStore.subscribe(listener),
    liveNarration: () => {
      const { zStat, alpha } = useHypStore.getState()
      const zCrit = alpha <= 0.01 ? 2.576 : alpha <= 0.05 ? 1.96 : 1.645
      const reject = Math.abs(zStat) >= zCrit
      return `|z| = ${Math.abs(zStat).toFixed(2)} vs critical ±${zCrit.toFixed(2)} → ${reject ? 'reject H₀' : 'fail to reject H₀'}.`
    },
    storySteps: [
      {
        id: 'hyp-1',
        title: 'Rejection tails',
        body: 'Any observed z landing inside the shaded outer tails triggers rejection of H₀ at level α.',
        applyState: () => tweenStoreFields(useHypStore, { zStat: 2.3, alpha: 0.05 }, { key: 'hypothesis-regression' }),
      },
    ],
    challenges: [
      {
        id: 'ch-hyp-reject01',
        title: 'Reject at α = 0.01',
        goal: 'Set α ≤ 0.01 and push |z| past the strict critical value 2.58.',
        hint: 'Lower α to 0.01, then raise |zStat| to 2.7 or higher.',
        setup: () => useHypStore.getState().setField({ zStat: 1.5, alpha: 0.05 }),
        solve: () => tweenStoreFields(useHypStore, { zStat: 2.8, alpha: 0.01 }, { key: 'hypothesis-regression' }),
        check: () => {
          const { zStat, alpha } = useHypStore.getState()
          const passed = alpha <= 0.0101 && Math.abs(zStat) >= 2.58
          const progress = (alpha <= 0.0101 ? 0.5 : 0.15) + Math.min(0.5, (Math.abs(zStat) / 2.58) * 0.5)
          return {
            passed,
            progress,
            status: passed ? 'Rejected H₀ at 1% level!' : `α=${alpha}, |z|=${Math.abs(zStat).toFixed(2)}`,
          }
        },
      },
    ],
  },
}

// Supplemental auto-verified visual challenges for Sem 1-2 modules already in CALC23_PACKS
export const SUPPLEMENTAL_CHALLENGES = {
  'gradient-tangent-plane': {
    id: 'ch-grad-zero-dir',
    title: 'Walk along the level curve',
    goal: 'Rotate angle θ so directional derivative D_u f ≈ 0 (|D_u f| ≤ 0.12).',
    hint: 'Point u perpendicular to the sky-blue gradient vector ∇f.',
    setup: () => useGradStore.getState().setField({ px: 1.0, py: 0.5, angleDeg: 45 }),
    solve: () => tweenStoreFields(useGradStore, { px: 1.0, py: 0.5, angleDeg: -45 }, { key: 'gradient-tangent-plane' }),
    check: () => {
      const { px, py, angleDeg } = useGradStore.getState()
      const rad = (angleDeg * Math.PI) / 180
      const dir = px * Math.cos(rad) + 2 * py * Math.sin(rad)
      const passed = Math.abs(dir) <= 0.12
      return {
        passed,
        progress: passed ? 1 : Math.max(0, 1 - Math.abs(dir) / 1.8),
        status: passed ? 'Tangent to level curve (D_u f ≈ 0)!' : `D_u f = ${dir.toFixed(3)}`,
      }
    },
  },
  'second-order-ode': {
    id: 'ch-ode2-critical',
    title: 'Critical damping',
    goal: 'Tune damping ratio ζ close to 1.0 (|ζ − 1| ≤ 0.06) to stop oscillation fastest.',
    hint: 'Slide or scrub ζ to exactly 1.00.',
    setup: () => useOde2Store.getState().setField({ zeta: 0.25 }),
    solve: () => tweenStoreFields(useOde2Store, { zeta: 1.0 }, { key: 'second-order-ode' }),
    check: () => {
      const { zeta } = useOde2Store.getState()
      const passed = Math.abs(zeta - 1) <= 0.06
      return {
        passed,
        progress: passed ? 1 : Math.max(0, 1 - Math.abs(zeta - 1)),
        status: passed ? 'Critically damped!' : `ζ = ${zeta.toFixed(2)}`,
      }
    },
  },
  'series-convergence': {
    id: 'ch-ser-converge',
    title: 'Make the p-series converge',
    goal: 'Switch to p-series and raise p ≥ 2.0 with N ≥ 30 terms.',
    hint: 'Set id = pseries, increase p past 2, and drag or play N past 30.',
    setup: () => useSeriesStore.getState().setField({ id: 'pseries', p: 0.8, N: 12 }),
    solve: () => tweenStoreFields(useSeriesStore, { id: 'pseries', p: 2.0, N: 32 }, { key: 'series-convergence' }),
    check: () => {
      const { id, p, N } = useSeriesStore.getState()
      const passed = id === 'pseries' && p >= 2.0 && N >= 30
      return {
        passed,
        progress: id === 'pseries' ? (Math.min(1, p / 2) + Math.min(1, N / 30)) / 2 : 0,
        status: passed ? 'Fast p-series convergence!' : `p=${p.toFixed(2)}, N=${N}`,
      }
    },
  },
  'ode-systems-phase': {
    id: 'ch-sys-saddle',
    title: 'Create a saddle point',
    goal: 'Adjust matrix entries so determinant Δ = ad − bc < 0 (unstable saddle).',
    hint: 'Make a and d opposite signs with small b, c, or click the Saddle Point preset.',
    setup: () => useSysStore.getState().setField({ a: -0.4, b: -1.2, c: 1.2, d: -0.4 }),
    solve: () => tweenStoreFields(useSysStore, { a: 0.8, b: 0.4, c: 0.4, d: -0.8 }, { key: 'ode-systems-phase' }),
    check: () => {
      const { a, b, c, d } = useSysStore.getState()
      const det = a * d - b * c
      const passed = det < -0.05
      return {
        passed,
        progress: passed ? 1 : Math.max(0.1, 1 / (1 + Math.max(0, det))),
        status: passed ? `Saddle achieved (Δ=${det.toFixed(2)})!` : `Δ = ${det.toFixed(2)} (need < 0)`,
      }
    },
  },
}
