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
      return {
        en: `Comparing derivative speeds for preset "${id}" instead of stagnant 0/0 or ∞/∞ values.`,
        vi: `Đang so sánh tốc độ thay đổi f'(x)/g'(x) cho ví dụ "${id}" thay vì dạng vô định 0/0 hoặc ∞/∞.`,
      }
    },
    storySteps: [
      {
        id: 'lh-1',
        title: { en: 'Indeterminate ratio', vi: 'Dạng vô định' },
        body: {
          en: 'When numerator and denominator vanish together, evaluate the ratio of their slopes near the target point.',
          vi: 'Khi tử và mẫu cùng tiến về 0, ta so sánh tỉ số độ dốc của chúng sát điểm cần xét.',
        },
        applyState: () => useLhStore.getState().setId('sinc'),
      },
      {
        id: 'lh-2',
        title: { en: 'Repeated rule', vi: 'Áp dụng lặp lại' },
        body: {
          en: 'If f′/g′ is still indeterminate, differentiate again as long as hypotheses hold.',
          vi: 'Nếu f′/g′ vẫn còn vô định, tiếp tục áp dụng quy tắc khi các điều kiện đạo hàm thỏa mãn.',
        },
        applyState: () => useLhStore.getState().setId('cos-gap'),
      },
    ],
  },

  'improper-integrals': {
    subscribe: (listener) => useImpStore.subscribe(listener),
    liveNarration: () => {
      const { type, p, bound } = useImpStore.getState()
      const conv = type === 'type1' ? p > 1 : p < 1
      return {
        en: `${type === 'type1' ? 'Type I [1, b]' : 'Type II [a, 1]'} with p = ${p.toFixed(2)}, bound = ${bound.toFixed(2)} — ${conv ? 'converges to a finite area.' : 'diverges to +∞.'}`,
        vi: `${type === 'type1' ? 'Loại I [1, b]' : 'Loại II [a, 1]'} với p = ${p.toFixed(2)}, cận = ${bound.toFixed(2)} — ${conv ? 'hội tụ về diện tích hữu hạn.' : 'phân kỳ ra +∞.'}`,
      }
    },
    storySteps: [
      {
        id: 'imp-1',
        title: { en: 'Finite tail (p > 1)', vi: 'Đuôi hữu hạn (p > 1)' },
        body: {
          en: 'For 1/xᵖ on [1, ∞), exponents p > 1 decay fast enough that the infinite area stays finite.',
          vi: 'Với 1/xᵖ trên [1, ∞), mũ p > 1 giảm đủ nhanh để tổng diện tích vô hạn vẫn hữu hạn.',
        },
        applyState: () => tweenStoreFields(useImpStore, { type: 'type1', p: 2.0, bound: 10 }, { key: 'improper-integrals' }),
      },
      {
        id: 'imp-2',
        title: { en: 'Harmonic border (p = 1)', vi: 'Ranh giới điều hòa (p = 1)' },
        body: {
          en: 'At p = 1, the antiderivative ln(b) grows slowly forever — the integral diverges.',
          vi: 'Tại p = 1, nguyên hàm ln(b) tăng chậm nhưng mãi mãi không bị chặn — tích phân phân kỳ.',
        },
        applyState: () => tweenStoreFields(useImpStore, { type: 'type1', p: 1.0, bound: 14 }, { key: 'improper-integrals' }),
      },
      {
        id: 'imp-3',
        title: { en: 'Reversed Type II rule', vi: 'Đảo chiều ở loại II' },
        body: {
          en: 'Near x = 0 on (0, 1], the condition flips: 1/xᵖ converges only when p < 1.',
          vi: 'Gần x = 0 trên (0, 1], điều kiện đảo ngược: 1/xᵖ chỉ hội tụ khi p < 1.',
        },
        applyState: () => tweenStoreFields(useImpStore, { type: 'type2', p: 0.5, bound: 0.05 }, { key: 'improper-integrals' }),
      },
    ],
    challenges: [
      {
        id: 'ch-imp-type1-conv',
        title: { en: 'Convergent tail', vi: 'Đuôi hội tụ' },
        goal: {
          en: 'In Type I mode, set p ≥ 1.8 and drag b ≥ 10 to see the area level off.',
          vi: 'Ở Loại I, chọn p ≥ 1.8 và kéo cận b ≥ 10 để thấy diện tích bão hòa.',
        },
        hint: {
          en: 'Increase p past 1 and drag the amber b dot rightward on the x-axis.',
          vi: 'Tăng p lớn hơn 1 và kéo điểm vàng b sang phải trên trục x.',
        },
        setup: () => useImpStore.getState().setField({ type: 'type1', p: 0.8, bound: 4 }),
        solve: () => tweenStoreFields(useImpStore, { type: 'type1', p: 2.0, bound: 12 }, { key: 'improper-integrals' }),
        check: () => {
          const { type, p, bound } = useImpStore.getState()
          const passed = type === 'type1' && p >= 1.8 && bound >= 10
          const progress = type === 'type1' ? Math.min(1, (Math.min(p / 1.8, 1) + Math.min(bound / 10, 1)) / 2) : 0
          return {
            passed,
            progress,
            status: {
              en: passed ? 'Tail converges cleanly!' : `p=${p.toFixed(2)}, b=${bound.toFixed(1)}`,
              vi: passed ? 'Đuôi tích phân đã hội tụ đẹp!' : `p=${p.toFixed(2)}, b=${bound.toFixed(1)}`,
            },
          }
        },
      },
      {
        id: 'ch-imp-type2-conv',
        title: { en: 'Tame the vertical spike', vi: 'Thuần hóa tiệm cận đứng' },
        goal: {
          en: 'Switch to Type II and set p ≤ 0.6 so the integral on (0, 1] converges.',
          vi: 'Chuyển sang Loại II và chọn p ≤ 0.6 để tích phân trên (0, 1] hội tụ.',
        },
        hint: {
          en: 'Remember near zero, smaller exponents blow up slowly enough to remain integrable.',
          vi: 'Gần gốc 0, số mũ nhỏ hơn khiến đồ thị phình chậm đủ để khả tích.',
        },
        setup: () => useImpStore.getState().setField({ type: 'type2', p: 1.4, bound: 0.2 }),
        solve: () => tweenStoreFields(useImpStore, { type: 'type2', p: 0.5, bound: 0.1 }, { key: 'improper-integrals' }),
        check: () => {
          const { type, p } = useImpStore.getState()
          const passed = type === 'type2' && p <= 0.6
          return {
            passed,
            progress: type === 'type2' ? Math.min(1, Math.max(0, (1.5 - p) / 0.9)) : 0.1,
            status: {
              en: passed ? 'Convergent Type II!' : `type=${type}, p=${p.toFixed(2)}`,
              vi: passed ? 'Tích phân loại II hội tụ!' : `loại=${type}, p=${p.toFixed(2)}`,
            },
          }
        },
      },
    ],
  },

  'parametric-polar-curvature': {
    subscribe: (listener) => useParamStore.subscribe(listener),
    liveNarration: () => {
      const { preset, t, k } = useParamStore.getState()
      return {
        en: `Tracing ${preset} (k = ${k}) at t = ${t.toFixed(2)} — tighter turns shrink the osculating circle radius R = 1/κ.`,
        vi: `Đang duyệt đường ${preset} (k = ${k}) tại t = ${t.toFixed(2)} — khúc cua càng gắt thì bán kính đường tròn mật tiếp R = 1/κ càng nhỏ.`,
      }
    },
    storySteps: [
      {
        id: 'par-1',
        title: { en: 'Rose petals', vi: 'Cánh hoa cực' },
        body: {
          en: 'Play t to watch the osculating circle tighten sharply at the petal tips where curvature κ peaks.',
          vi: 'Chạy tham số t để thấy đường tròn mật tiếp thu nhỏ tại đỉnh cánh hoa nơi độ cong κ đạt cực đại.',
        },
        applyState: () => useParamStore.getState().setField({ preset: 'rose', k: 3, t: 0.1 }),
      },
      {
        id: 'par-2',
        title: { en: 'Cycloid cusps', vi: 'Điểm nhọn cycloid' },
        body: {
          en: 'A rolling wheel momentarily stops at each cusp where speed ||r′|| hits zero.',
          vi: 'Điểm trên bánh xe lăn tạm đứng yên tại mỗi đỉnh nhọn nơi tốc độ ||r′|| bằng 0.',
        },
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
      return {
        en: `Current 3×3 volume scaling factor det(A) = ${det.toFixed(2)} (${Math.abs(det) < 1e-6 ? 'singular — space collapses!' : 'invertible'}).`,
        vi: `Hệ số thể tích 3×3 hiện tại det(A) = ${det.toFixed(2)} (${Math.abs(det) < 1e-6 ? 'suy biến — không gian bị ép xẹp!' : 'khả nghịch'}).`,
      }
    },
    storySteps: [
      {
        id: 'det-1',
        title: { en: 'Volume scaling', vi: 'Phóng đại thể tích' },
        body: {
          en: 'The determinant measures the signed volume of the parallelepiped spanned by the matrix columns.',
          vi: 'Định thức đo thể tích có dấu của hình hộp nghiêng tạo bởi ba cột ma trận.',
        },
      },
      {
        id: 'det-2',
        title: { en: 'Zero determinant collapse', vi: 'Ép phẳng khi det = 0' },
        body: {
          en: 'When rows become linearly dependent, det(A) = 0 and Cramer’s rule no longer applies.',
          vi: 'Khi các hàng phụ thuộc tuyến tính, det(A) = 0 và quy tắc Cramer không còn áp dụng được.',
        },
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
        title: { en: 'Collapse to zero volume', vi: 'Làm suy biến ma trận' },
        goal: {
          en: 'Adjust matrix entries so det(A) = 0 (linearly dependent rows or columns).',
          vi: 'Điều chỉnh các phần tử để det(A) = 0 (có hàng hoặc cột phụ thuộc tuyến tính).',
        },
        hint: {
          en: 'Make row 2 a scalar multiple of row 1, or set an entire row to 0.',
          vi: 'Đặt hàng 2 bằng bội số của hàng 1, hoặc cho một hàng bằng 0.',
        },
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
            status: {
              en: passed ? 'Singular matrix achieved (det = 0)!' : `det(A) = ${det.toFixed(2)}`,
              vi: passed ? 'Đã tạo ma trận suy biến (det = 0)!' : `det(A) = ${det.toFixed(2)}`,
            },
          }
        },
      },
    ],
  },

  'complex-roots-unity': {
    subscribe: (listener) => useCxStore.subscribe(listener),
    liveNarration: () => {
      const { n, r, phiDeg } = useCxStore.getState()
      return {
        en: `Showing ${n} evenly spaced roots of w = ${r.toFixed(2)}·e^(i·${phiDeg}°) forming a regular ${n}-gon.`,
        vi: `Đang hiển thị ${n} căn bậc ${n} của w = ${r.toFixed(2)}·e^(i·${phiDeg}°) tạo thành đa giác đều ${n} cạnh.`,
      }
    },
    storySteps: [
      {
        id: 'cx-1',
        title: { en: 'Symmetric polygon', vi: 'Đa giác đều đối xứng' },
        body: {
          en: 'All n-th roots share radius r^(1/n) and sit spaced by 360°/n around the origin.',
          vi: 'Tất cả n căn có cùng bán kính r^(1/n) và cách đều nhau góc 360°/n quanh gốc tọa độ.',
        },
        applyState: () => tweenStoreFields(useCxStore, { n: 6, r: 1.5, phiDeg: 0 }, { key: 'complex-roots-unity' }),
      },
      {
        id: 'cx-2',
        title: { en: 'Rotate target w', vi: 'Xoay số phức đích w' },
        body: {
          en: 'Drag the amber dot w around the circle — every root rotates by φ/n.',
          vi: 'Kéo điểm vàng w quanh đường tròn — mỗi căn sẽ xoay một góc bằng φ/n.',
        },
        applyState: () => tweenStoreFields(useCxStore, { n: 5, r: 1.8, phiDeg: 90 }, { key: 'complex-roots-unity' }),
      },
    ],
    challenges: [
      {
        id: 'ch-cx-octagon',
        title: { en: 'Unit octagon roots', vi: 'Bát giác đều đơn vị' },
        goal: {
          en: 'Set n = 8 and drag w onto the unit circle (|r − 1| ≤ 0.1).',
          vi: 'Chọn n = 8 và kéo w về đúng đường tròn đơn vị (|r − 1| ≤ 0.1).',
        },
        hint: {
          en: 'Set n = 8 in controls, then drag the amber handle until r ≈ 1.0.',
          vi: 'Chỉnh n = 8 rồi kéo điểm vàng w sao cho r ≈ 1.0.',
        },
        setup: () => useCxStore.getState().setField({ n: 4, r: 2.0, phiDeg: 30 }),
        solve: () => tweenStoreFields(useCxStore, { n: 8, r: 1.0, phiDeg: 0 }, { key: 'complex-roots-unity' }),
        check: () => {
          const { n, r } = useCxStore.getState()
          const passed = n === 8 && Math.abs(r - 1) <= 0.1
          const progress = ((n === 8 ? 0.5 : Math.max(0, 0.5 - Math.abs(n - 8) * 0.1)) + Math.max(0, 0.5 - Math.abs(r - 1) * 0.4))
          return {
            passed,
            progress,
            status: {
              en: passed ? '8-th roots of unity formed!' : `n=${n}, r=${r.toFixed(2)}`,
              vi: passed ? 'Đã tạo 8 căn đơn vị!' : `n=${n}, r=${r.toFixed(2)}`,
            },
          }
        },
      },
    ],
  },

  'multivariable-limits-diff': {
    subscribe: (listener) => useMvLimitStore.subscribe(listener),
    liveNarration: () => {
      const { presetId, pathKind, slope } = useMvLimitStore.getState()
      return {
        en: `Approaching (0, 0) along ${pathKind}${pathKind === 'line' ? ` (slope m = ${slope.toFixed(1)})` : ''} on "${presetId}".`,
        vi: `Đang tiến về (0, 0) dọc theo đường ${pathKind}${pathKind === 'line' ? ` (hệ số góc m = ${slope.toFixed(1)})` : ''} trên mặt "${presetId}".`,
      }
    },
    storySteps: [
      {
        id: 'mvl-1',
        title: { en: 'Path dependence', vi: 'Phụ thuộc đường tiến' },
        body: {
          en: 'Vary the approach slope m: if two paths produce different heights at (0,0), the 2D limit does not exist.',
          vi: 'Thay đổi hệ số góc m: nếu hai đường cho hai độ cao khác nhau tại (0,0) thì giới hạn 2D không tồn tại.',
        },
        applyState: () => useMvLimitStore.getState().setField({ pathKind: 'line', slope: 1 }),
      },
      {
        id: 'mvl-2',
        title: { en: 'Parabolic trap', vi: 'Bẫy đường parabol' },
        body: {
          en: 'Even if all straight lines agree, a curved path y = kx² can still reveal a hidden mismatch.',
          vi: 'Ngay cả khi mọi đường thẳng đều trùng giá trị, đường cong y = kx² vẫn có thể làm lộ sự không tồn tại giới hạn.',
        },
        applyState: () => useMvLimitStore.getState().setField({ pathKind: 'parabola', parabK: 1 }),
      },
    ],
  },

  'banach-fixed-point': {
    subscribe: (listener) => useBfpStore.subscribe(listener),
    liveNarration: () => {
      const { presetId, x0, steps } = useBfpStore.getState()
      return {
        en: `Cobwebbing ${presetId} from x₀ = ${x0.toFixed(2)} for ${steps} contraction steps.`,
        vi: `Đang lặp mạng nhện ${presetId} từ x₀ = ${x0.toFixed(2)} qua ${steps} bước co.`,
      }
    },
    storySteps: [
      {
        id: 'bfp-1',
        title: { en: 'Contraction spiral', vi: 'Xoắn ốc co lại' },
        body: {
          en: 'When |g′(x)| ≤ q < 1, each cobweb bounce shrinks strictly closer to the unique fixed point.',
          vi: 'Khi |g′(x)| ≤ q < 1, mỗi bước lặp cobweb đều thu ngắn khoảng cách về điểm bất động duy nhất.',
        },
        applyState: () => useBfpStore.getState().setField({ presetId: 'cos-fixed', x0: 0.1, steps: 10 }),
      },
    ],
  },

  'ode-nonhomogeneous': {
    subscribe: (listener) => useNhStore.subscribe(listener),
    liveNarration: () => {
      const { omega, omega0, zeta } = useNhStore.getState()
      const ratio = omega / omega0
      return {
        en: `Driving ω = ${omega.toFixed(2)} vs natural ω₀ = ${omega0.toFixed(2)} (ratio ${ratio.toFixed(2)}, ζ = ${zeta.toFixed(2)}).`,
        vi: `Tần số kích thích ω = ${omega.toFixed(2)} so với riêng ω₀ = ${omega0.toFixed(2)} (tỉ số ${ratio.toFixed(2)}, ζ = ${zeta.toFixed(2)}).`,
      }
    },
    storySteps: [
      {
        id: 'nh-1',
        title: { en: 'Near resonance', vi: 'Cộng hưởng biên độ' },
        body: {
          en: 'Match driving frequency ω to natural frequency ω₀ with small damping ζ to trigger resonance amplification.',
          vi: 'Đưa tần số kích thích ω trùng với ω₀ khi cản ζ nhỏ để quan sát biên độ cộng hưởng vọt lên.',
        },
        applyState: () => tweenStoreFields(useNhStore, { omega: 2.0, omega0: 2.0, zeta: 0.08 }, { key: 'ode-nonhomogeneous' }),
      },
    ],
    challenges: [
      {
        id: 'ch-nh-resonance',
        title: { en: 'Trigger resonance', vi: 'Kích hoạt cộng hưởng' },
        goal: {
          en: 'Tune |ω − ω₀| ≤ 0.1 with light damping ζ ≤ 0.15.',
          vi: 'Chỉnh |ω − ω₀| ≤ 0.1 với hệ số cản nhẹ ζ ≤ 0.15.',
        },
        hint: {
          en: 'Set ω equal to ω₀ (e.g. 2.0) and lower ζ below 0.15.',
          vi: 'Chỉnh ω bằng ω₀ (vd: 2.0) và giảm ζ xuống dưới 0.15.',
        },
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
            status: {
              en: passed ? 'Resonance locked!' : `|ω−ω₀|=${Math.abs(omega - omega0).toFixed(2)}, ζ=${zeta.toFixed(2)}`,
              vi: passed ? 'Đã đạt cộng hưởng!' : `|ω−ω₀|=${Math.abs(omega - omega0).toFixed(2)}, ζ=${zeta.toFixed(2)}`,
            },
          }
        },
      },
    ],
  },

  'gradient-descent': {
    subscribe: (listener) => useGdStore.subscribe(listener),
    liveNarration: () => {
      const { alpha, momentum, x0, y0 } = useGdStore.getState()
      return {
        en: `Start (${x0.toFixed(1)}, ${y0.toFixed(1)}) · learning rate α = ${alpha.toFixed(2)} · momentum β = ${momentum.toFixed(2)}.`,
        vi: `Điểm xuất phát (${x0.toFixed(1)}, ${y0.toFixed(1)}) · tốc độ học α = ${alpha.toFixed(2)} · momentum β = ${momentum.toFixed(2)}.`,
      }
    },
    storySteps: [
      {
        id: 'gd-1',
        title: { en: 'Smooth convergence', vi: 'Hội tụ mượt mà' },
        body: {
          en: 'On a symmetric bowl with moderate α, each step goes straight toward the minimum.',
          vi: 'Trên mặt bát đối xứng với bước α vừa phải, quỹ đạo tiến thẳng về cực tiểu.',
        },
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
        title: { en: 'Narrow canyon zig-zag', vi: 'Zíc-zắc trong khe hẹp' },
        body: {
          en: 'When curvature differs sharply (q ≫ p), plain GD bounces across the valley; momentum calms the oscillation.',
          vi: 'Khi độ cong hai phương lệch mạnh (q ≫ p), GD thuần nảy qua lại; thêm momentum giúp triệt tiêu dao động.',
        },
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
        title: { en: 'Add momentum damping', vi: 'Thêm quán tính momentum' },
        goal: {
          en: 'Enable momentum β ≥ 0.6 while keeping α ≤ 0.45 for steady descent.',
          vi: 'Tăng momentum β ≥ 0.6 và giữ α ≤ 0.45 để đường đi ổn định.',
        },
        hint: {
          en: 'Raise the momentum slider to at least 0.6 and reduce α below 0.45.',
          vi: 'Kéo thanh momentum lên ít nhất 0.6 và giảm α xuống dưới 0.45.',
        },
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
            status: {
              en: passed ? 'Damped descent configured!' : `α=${alpha.toFixed(2)}, β=${momentum.toFixed(2)}`,
              vi: passed ? 'Đã cấu hình quán tính mượt!' : `α=${alpha.toFixed(2)}, β=${momentum.toFixed(2)}`,
            },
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
      return {
        en: `Recurrence aₙ = ${c1}·aₙ₋₁ + ${c2}·aₙ₋₂ (discriminant Δ = ${disc.toFixed(1)}).`,
        vi: `Hệ thức truy hồi aₙ = ${c1}·aₙ₋₁ + ${c2}·aₙ₋₂ (biệt thức Δ = ${disc.toFixed(1)}).`,
      }
    },
    storySteps: [
      {
        id: 'rec-1',
        title: { en: 'Fibonacci growth', vi: 'Tăng trưởng Fibonacci' },
        body: {
          en: 'With c₁ = 1, c₂ = 1, the ratio of consecutive terms converges to the golden ratio φ ≈ 1.618.',
          vi: 'Với c₁ = 1, c₂ = 1, tỉ số hai số hạng liên tiếp hội tụ về tỉ lệ vàng φ ≈ 1.618.',
        },
        applyState: () => useRecStore.getState().setField({ c1: 1, c2: 1 }),
      },
      {
        id: 'rec-2',
        title: { en: 'Oscillatory roots', vi: 'Nghiệm phức dao động' },
        body: {
          en: 'When Δ = c₁² + 4c₂ < 0, complex roots make the sequence alternate in sign.',
          vi: 'Khi Δ = c₁² + 4c₂ < 0, nghiệm phức khiến dãy số đổi dấu dao động.',
        },
        applyState: () => useRecStore.getState().setField({ c1: 1, c2: -2 }),
      },
    ],
  },

  'bayes-theorem': {
    subscribe: (listener) => useBayesStore.subscribe(listener),
    liveNarration: () => {
      const { prior, sensitivity, fpr } = useBayesStore.getState()
      const post = (prior * sensitivity) / (prior * sensitivity + (1 - prior) * fpr || 1)
      return {
        en: `Base rate ${(prior * 100).toFixed(1)}% → posterior P(D|+) = ${(post * 100).toFixed(1)}% after a positive test.`,
        vi: `Xác suất nền ${(prior * 100).toFixed(1)}% → hậu nghiệm P(D|+) = ${(post * 100).toFixed(1)}% sau khi dương tính.`,
      }
    },
    storySteps: [
      {
        id: 'bay-1',
        title: { en: 'Base-rate fallacy', vi: 'Ảo giác xác suất nền' },
        body: {
          en: 'Even a 92% accurate test gives mostly false positives when the disease is very rare.',
          vi: 'Ngay cả xét nghiệm chính xác 92% vẫn cho đa số dương tính giả khi bệnh rất hiếm gặp.',
        },
        applyState: () => tweenStoreFields(useBayesStore, { prior: 0.01, sensitivity: 0.92, fpr: 0.08 }, { key: 'bayes-theorem' }),
      },
      {
        id: 'bay-2',
        title: { en: 'Higher prior lifts posterior', vi: 'Xác suất nền cao' },
        body: {
          en: 'Raise the prior to 30% and watch true positives dominate the posterior.',
          vi: 'Tăng xác suất nền lên 30% để thấy dương tính thật áp đảo hậu nghiệm.',
        },
        applyState: () => tweenStoreFields(useBayesStore, { prior: 0.3, sensitivity: 0.92, fpr: 0.08 }, { key: 'bayes-theorem' }),
      },
    ],
    challenges: [
      {
        id: 'ch-bayes-90',
        title: { en: 'Reach 90% posterior confidence', vi: 'Đạt độ tin cậy hậu nghiệm ≥ 90%' },
        goal: {
          en: 'Adjust prior, sensitivity, or FPR so P(D|+) ≥ 0.90.',
          vi: 'Điều chỉnh prior, độ nhạy hoặc tỉ lệ dương tính giả sao cho P(D|+) ≥ 90%.',
        },
        hint: {
          en: 'Lower the false positive rate (FPR) below 0.02 or raise the prior.',
          vi: 'Giảm tỉ lệ dương tính giả (FPR) xuống dưới 0.02 hoặc tăng xác suất nền prior.',
        },
        setup: () => useBayesStore.getState().setField({ prior: 0.05, sensitivity: 0.9, fpr: 0.1 }),
        solve: () => tweenStoreFields(useBayesStore, { prior: 0.25, sensitivity: 0.96, fpr: 0.02 }, { key: 'bayes-theorem' }),
        check: () => {
          const { prior, sensitivity, fpr } = useBayesStore.getState()
          const post = (prior * sensitivity) / (prior * sensitivity + (1 - prior) * fpr || 1)
          const passed = post >= 0.9
          return {
            passed,
            progress: Math.min(1, post / 0.9),
            status: {
              en: passed ? `Posterior ${(post * 100).toFixed(1)}% achieved!` : `P(D|+) = ${(post * 100).toFixed(1)}%`,
              vi: passed ? `Đã đạt hậu nghiệm ${(post * 100).toFixed(1)}%!` : `P(D|+) = ${(post * 100).toFixed(1)}%`,
            },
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
      return {
        en: `${k}/${n} successes → MLE p̂ = ${pHat.toFixed(3)}; larger n narrows the 95% confidence interval.`,
        vi: `${k}/${n} lần thành công → MLE p̂ = ${pHat.toFixed(3)}; tăng n làm khoảng tin cậy 95% hẹp lại.`,
      }
    },
    storySteps: [
      {
        id: 'mle-1',
        title: { en: 'Likelihood peak', vi: 'Đỉnh hợp lý cực đại' },
        body: {
          en: 'The binomial likelihood peaks sharply at the sample proportion p̂ = k/n.',
          vi: 'Hàm hợp lý nhị thức đạt cực đại đúng tại tỉ lệ mẫu p̂ = k/n.',
        },
        applyState: () => tweenStoreFields(useMleStore, { n: 20, k: 13 }, { key: 'mle-confidence' }),
      },
      {
        id: 'mle-2',
        title: { en: 'More data sharpens estimate', vi: 'Càng nhiều mẫu càng chắc chắn' },
        body: {
          en: 'Quadrupling n cuts the standard error in half, tightening the log-likelihood peak.',
          vi: 'Tăng gấp bốn lần n giúp giảm một nửa sai số chuẩn, làm đỉnh hợp lý nhọn hơn rõ rệt.',
        },
        applyState: () => tweenStoreFields(useMleStore, { n: 80, k: 52 }, { key: 'mle-confidence' }),
      },
    ],
    challenges: [
      {
        id: 'ch-mle-narrow',
        title: { en: 'Sharpen the CI below ±0.10', vi: 'Thu hẹp sai số dưới ±0.10' },
        goal: {
          en: 'Increase sample size n until the 95% half-width 1.96·SE ≤ 0.10.',
          vi: 'Tăng cỡ mẫu n sao cho nửa độ rộng khoảng tin cậy 95% ≤ 0.10.',
        },
        hint: {
          en: 'Try raising n past 90 while keeping k near n/2.',
          vi: 'Thử tăng n vượt quá 90 khi k xấp xỉ n/2.',
        },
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
            status: {
              en: passed ? `Narrow CI (±${half.toFixed(3)})!` : `Half-width = ±${half.toFixed(3)}`,
              vi: passed ? `Khoảng tin cậy đủ hẹp (±${half.toFixed(3)})!` : `Nửa độ rộng = ±${half.toFixed(3)}`,
            },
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
      return {
        en: `|z| = ${Math.abs(zStat).toFixed(2)} vs critical ±${zCrit.toFixed(2)} → ${reject ? 'reject H₀' : 'fail to reject H₀'}.`,
        vi: `|z| = ${Math.abs(zStat).toFixed(2)} so với ngưỡng ±${zCrit.toFixed(2)} → ${reject ? 'bác bỏ H₀' : 'chưa đủ cơ sở bác bỏ H₀'}.`,
      }
    },
    storySteps: [
      {
        id: 'hyp-1',
        title: { en: 'Rejection tails', vi: 'Miền bác bỏ hai phía' },
        body: {
          en: 'Any observed z landing inside the shaded outer tails triggers rejection of H₀ at level α.',
          vi: 'Mọi giá trị z rơi vào vùng đuôi tô màu đều dẫn đến bác bỏ H₀ ở mức ý nghĩa α.',
        },
        applyState: () => tweenStoreFields(useHypStore, { zStat: 2.3, alpha: 0.05 }, { key: 'hypothesis-regression' }),
      },
    ],
    challenges: [
      {
        id: 'ch-hyp-reject01',
        title: { en: 'Reject at α = 0.01', vi: 'Bác bỏ ở mức α = 0.01' },
        goal: {
          en: 'Set α ≤ 0.01 and push |z| past the strict critical value 2.58.',
          vi: 'Chọn α ≤ 0.01 và kéo |z| vượt ngưỡng nghiêm ngặt 2.58.',
        },
        hint: {
          en: 'Lower α to 0.01, then raise |zStat| to 2.7 or higher.',
          vi: 'Giảm α xuống 0.01 rồi tăng |zStat| lên từ 2.7 trở lên.',
        },
        setup: () => useHypStore.getState().setField({ zStat: 1.5, alpha: 0.05 }),
        solve: () => tweenStoreFields(useHypStore, { zStat: 2.8, alpha: 0.01 }, { key: 'hypothesis-regression' }),
        check: () => {
          const { zStat, alpha } = useHypStore.getState()
          const passed = alpha <= 0.0101 && Math.abs(zStat) >= 2.58
          const progress = (alpha <= 0.0101 ? 0.5 : 0.15) + Math.min(0.5, (Math.abs(zStat) / 2.58) * 0.5)
          return {
            passed,
            progress,
            status: {
              en: passed ? 'Rejected H₀ at 1% level!' : `α=${alpha}, |z|=${Math.abs(zStat).toFixed(2)}`,
              vi: passed ? 'Đã bác bỏ H₀ ở mức 1%!' : `α=${alpha}, |z|=${Math.abs(zStat).toFixed(2)}`,
            },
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
    title: { en: 'Walk along the level curve', vi: 'Đi dọc theo đường mức' },
    goal: {
      en: 'Rotate angle θ so directional derivative D_u f ≈ 0 (|D_u f| ≤ 0.12).',
      vi: 'Xoay góc θ sao cho đạo hàm theo hướng D_u f ≈ 0 (|D_u f| ≤ 0.12).',
    },
    hint: {
      en: 'Point u perpendicular to the sky-blue gradient vector ∇f.',
      vi: 'Xoay vector vàng u vuông góc với vector gradient xanh ∇f.',
    },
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
        status: {
          en: passed ? 'Tangent to level curve (D_u f ≈ 0)!' : `D_u f = ${dir.toFixed(3)}`,
          vi: passed ? 'Đã tiếp xúc đường mức (D_u f ≈ 0)!' : `D_u f = ${dir.toFixed(3)}`,
        },
      }
    },
  },
  'second-order-ode': {
    id: 'ch-ode2-critical',
    title: { en: 'Critical damping', vi: 'Cản tới hạn' },
    goal: {
      en: 'Tune damping ratio ζ close to 1.0 (|ζ − 1| ≤ 0.06) to stop oscillation fastest.',
      vi: 'Chỉnh hệ số cản ζ gần bằng 1.0 (|ζ − 1| ≤ 0.06) để tắt dao động nhanh nhất.',
    },
    hint: {
      en: 'Slide or scrub ζ to exactly 1.00.',
      vi: 'Kéo ζ về đúng 1.00.',
    },
    setup: () => useOde2Store.getState().setField({ zeta: 0.25 }),
    solve: () => tweenStoreFields(useOde2Store, { zeta: 1.0 }, { key: 'second-order-ode' }),
    check: () => {
      const { zeta } = useOde2Store.getState()
      const passed = Math.abs(zeta - 1) <= 0.06
      return {
        passed,
        progress: passed ? 1 : Math.max(0, 1 - Math.abs(zeta - 1)),
        status: {
          en: passed ? 'Critically damped!' : `ζ = ${zeta.toFixed(2)}`,
          vi: passed ? 'Đã đạt cản tới hạn!' : `ζ = ${zeta.toFixed(2)}`,
        },
      }
    },
  },
  'series-convergence': {
    id: 'ch-ser-converge',
    title: { en: 'Make the p-series converge', vi: 'Làm chuỗi p hội tụ' },
    goal: {
      en: 'Switch to p-series and raise p ≥ 2.0 with N ≥ 30 terms.',
      vi: 'Chọn chuỗi p và tăng p ≥ 2.0 cùng số hạng N ≥ 30.',
    },
    hint: {
      en: 'Set id = pseries, increase p past 2, and drag or play N past 30.',
      vi: 'Chọn p-Series, tăng p lên từ 2 và tăng N lên từ 30.',
    },
    setup: () => useSeriesStore.getState().setField({ id: 'pseries', p: 0.8, N: 12 }),
    solve: () => tweenStoreFields(useSeriesStore, { id: 'pseries', p: 2.0, N: 32 }, { key: 'series-convergence' }),
    check: () => {
      const { id, p, N } = useSeriesStore.getState()
      const passed = id === 'pseries' && p >= 2.0 && N >= 30
      return {
        passed,
        progress: id === 'pseries' ? (Math.min(1, p / 2) + Math.min(1, N / 30)) / 2 : 0,
        status: {
          en: passed ? 'Fast p-series convergence!' : `p=${p.toFixed(2)}, N=${N}`,
          vi: passed ? 'Chuỗi p hội tụ nhanh!' : `p=${p.toFixed(2)}, N=${N}`,
        },
      }
    },
  },
  'ode-systems-phase': {
    id: 'ch-sys-saddle',
    title: { en: 'Create a saddle point', vi: 'Tạo điểm yên ngựa' },
    goal: {
      en: 'Adjust matrix entries so determinant Δ = ad − bc < 0 (unstable saddle).',
      vi: 'Chỉnh ma trận sao cho định thức Δ = ad − bc < 0 (điểm yên ngựa).',
    },
    hint: {
      en: 'Make a and d opposite signs with small b, c, or click the Saddle Point preset.',
      vi: 'Cho a và d trái dấu khi b, c nhỏ, hoặc chọn mẫu Saddle Point.',
    },
    setup: () => useSysStore.getState().setField({ a: -0.4, b: -1.2, c: 1.2, d: -0.4 }),
    solve: () => tweenStoreFields(useSysStore, { a: 0.8, b: 0.4, c: 0.4, d: -0.8 }, { key: 'ode-systems-phase' }),
    check: () => {
      const { a, b, c, d } = useSysStore.getState()
      const det = a * d - b * c
      const passed = det < -0.05
      return {
        passed,
        progress: passed ? 1 : Math.max(0.1, 1 / (1 + Math.max(0, det))),
        status: {
          en: passed ? `Saddle achieved (Δ=${det.toFixed(2)})!` : `Δ = ${det.toFixed(2)} (need < 0)`,
          vi: passed ? `Đã tạo yên ngựa (Δ=${det.toFixed(2)})!` : `Δ = ${det.toFixed(2)} (cần < 0)`,
        },
      }
    },
  },
}
