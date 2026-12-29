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
        title: { en: '1. Local area stretch', vi: '1. Phóng đại diện tích cục bộ' },
        body: {
          en: 'The Jacobian determinant |det J| tells you how much an infinitesimal (du, dv) tile stretches after mapping to (x, y).',
          vi: 'Định thức Jacobian |det J| đo tỉ lệ phóng đại diện tích của một ô nhỏ (du, dv) sau khi ánh xạ sang (x, y).',
        },
      },
    ],
  },

  'multiple-integrals': {
    subscribe: (listener) => useMultIntStore.subscribe(listener),
    storySteps: [
      {
        id: 'mi-st-1',
        title: { en: '1. Polar Jacobian factor r', vi: '1. Nhân tử Jacobian r' },
        body: {
          en: 'Notice polar slices grow wider further from the origin — that is exactly why dx dy becomes r dr dθ!',
          vi: 'Các lát cực mở rộng hơn khi đi xa gốc tọa độ — đó là lý do dx dy đổi thành r dr dθ!',
        },
        applyState: () => tweenStoreFields(useMultIntStore, { rMax: 2.2, thetaMaxDeg: 90 }, { key: 'multiple-integrals' }),
      },
    ],
  },

  'contour-integral': {
    subscribe: (listener) => useContourStore.subscribe(listener),
    storySteps: [
      {
        id: 'ci-st-1',
        title: { en: '1. Work along a path', vi: '1. Công dọc theo đường cong' },
        body: {
          en: 'Slide t along the loop to watch F(x,y) push with (+work) or against (−work) the tangent vector dr.',
          vi: 'Kéo t dọc đường cong để thấy trường F đẩy thuận chiều (+công) hay ngược chiều (−công) với vector tiếp tuyến dr.',
        },
      },
    ],
  },

  'gradient-tangent-plane': {
    subscribe: (listener) => useGradStore.subscribe(listener),
    storySteps: [
      {
        id: 'grad-st-1',
        title: { en: '1. Steepest ascent', vi: '1. Hướng leo dốc nhất' },
        body: {
          en: 'The directional derivative peaks when your unit direction angle lines up right on top of the gradient vector ∇f.',
          vi: 'Đạo hàm theo hướng đạt lớn nhất khi hướng đi trùng khít với vector gradient ∇f.',
        },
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
      return {
        en: opt
          ? `Optimal! θ = ${thetaDeg}° aligns ∇f ∥ ∇g so f(x,y) = ${(x * y).toFixed(2)} hits a tangency!`
          : `θ = ${thetaDeg}°: |∇f × ∇g| = ${cross.toFixed(2)}. Drag the dot until both arrows point along the same line.`,
        vi: opt
          ? `Tối ưu! θ = ${thetaDeg}° khiến ∇f ∥ ∇g nên f(x,y) = ${(x * y).toFixed(2)} đạt điểm tiếp xúc!`
          : `θ = ${thetaDeg}°: |∇f × ∇g| = ${cross.toFixed(2)}. Kéo điểm trên đường tròn tới khi hai mũi tên song song nhau.`,
      }
    },
    storySteps: [
      {
        id: 'lag-st-1',
        title: { en: '1. Crossing contours', vi: '1. Cắt ngang đường mức' },
        body: {
          en: 'At θ = 15° the blue level curve crosses the amber circle, meaning you can still slide higher along the constraint!',
          vi: 'Tại θ = 15° đường mức xanh cắt ngang vòng tròn ràng buộc nên bạn vẫn có thể đi cao hơn nữa!',
        },
        applyState: () => tweenStoreFields(useLagStore, { thetaDeg: 15, radius: 1.8 }, { key: 'lagrange-multipliers' }),
      },
      {
        id: 'lag-st-2',
        title: { en: '2. Tangency: ∇f = λ∇g', vi: '2. Tiếp xúc: ∇f = λ∇g' },
        body: {
          en: 'At θ = 45° both gradients lock parallel — the level curve just kisses the circle at maximum f(x, y) = xy.',
          vi: 'Tại θ = 45° hai gradient song song tuyệt đối — đường mức vừa tiếp xúc vòng tròn tại giá trị cực đại!',
        },
        applyState: () => tweenStoreFields(useLagStore, { thetaDeg: 45, radius: 1.8 }, { key: 'lagrange-multipliers' }),
      },
    ],
    challenges: [
      {
        id: 'ch-lag-opt',
        title: { en: 'Align ∇f and ∇g', vi: 'Đưa ∇f song song ∇g' },
        goal: {
          en: 'Drag the dot around the constraint circle until |∇f × ∇g| < 0.18.',
          vi: 'Kéo điểm trên vòng tròn ràng buộc đến khi |∇f × ∇g| < 0.18.',
        },
        hint: {
          en: 'Try θ = 45°, 135°, 225°, or 315°.',
          vi: 'Thử kéo quanh góc 45°, 135°, 225° hoặc 315°.',
        },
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
              ? { en: `Parallel gradients at θ = ${thetaDeg}°!`, vi: `Hai gradient đã song song tại θ = ${thetaDeg}°!` }
              : { en: `|∇f × ∇g| = ${cross.toFixed(2)} — keep dragging.`, vi: `|∇f × ∇g| = ${cross.toFixed(2)} — kéo thêm chút nữa.` },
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
        title: { en: '1. Conservative = path-independent', vi: '1. Bảo toàn = không phụ thuộc đường' },
        body: {
          en: 'When curl = 0 on a simply connected domain, both paths C₁ and C₂ give the exact same line integral.',
          vi: 'Khi curl = 0 trên miền đơn liên, mọi đường cong nối hai điểm đều cho cùng một giá trị tích phân đường.',
        },
        applyState: () => usePcdStore.getState().setPreset('conservative-poly'),
      },
    ],
  },

  'vector-calculus-theorems': {
    subscribe: (listener) => useVecStore.subscribe(listener),
    storySteps: [
      {
        id: 'vc-st-1',
        title: { en: '1. Circulation = total curl', vi: '1. Lưu số = tổng độ xoáy' },
        body: { en: 'In curl mode, summing tiny interior spins equals the circulation around the outer boundary.', vi: 'Ở chế độ curl, tổng các vòng xoáy bên trong đúng bằng lưu số đo trên biên ngoài.' },
        applyState: () => tweenStoreFields(useVecStore, { mode: 'curl', radius: 1.8 }, { key: 'vector-calculus-theorems' }),
      },
      {
        id: 'vc-st-2',
        title: { en: '2. Flux = total divergence', vi: '2. Thông lượng = tổng độ phân kỳ' },
        body: { en: 'In divergence mode, summing interior sources equals total outward flux across the boundary.', vi: 'Ở chế độ div, tổng nguồn phát bên trong bằng đúng thông lượng xuyên qua biên.' },
        applyState: () => tweenStoreFields(useVecStore, { mode: 'div', radius: 1.8 }, { key: 'vector-calculus-theorems' }),
      },
    ],
  },

  'series-convergence': {
    subscribe: (listener) => useSeriesStore.subscribe(listener),
    storySteps: [
      {
        id: 'ser-st-1',
        title: { en: '1. Watch partial sums', vi: '1. Theo dõi tổng riêng' },
        body: { en: 'Compare p = 1 (harmonic diverges slowly) with p = 1.5 (settles cleanly onto a finite limit).', vi: 'So sánh p = 1 (phân kỳ rất chậm) với p = 1.5 (ổn định dần về một giới hạn hữu hạn).' },
        applyState: () => tweenStoreFields(useSeriesStore, { id: 'pseries', p: 1.5, N: 30 }, { key: 'series-convergence' }),
      },
    ],
  },

  'uniform-convergence': {
    subscribe: (listener) => useUcStore.subscribe(listener),
    storySteps: [
      {
        id: 'uc-st-1',
        title: { en: '1. Pointwise ≠ uniform', vi: '1. Hội tụ từng điểm ≠ đều' },
        body: {
          en: 'xⁿ → 0 at every x < 1, yet stays stuck at 1 right at x = 1. The sup-error ‖fₙ − f‖∞ refuses to shrink!',
          vi: 'xⁿ → 0 với mọi x < 1 nhưng luôn dính tại 1 khi x = 1. Sai số cực đại ‖fₙ − f‖∞ không chịu co về 0!',
        },
        applyState: () => tweenStoreFields(useUcStore, { presetId: 'xn-power', n: 8, eps: 0.25 }, { key: 'uniform-convergence' }),
      },
      {
        id: 'uc-st-2',
        title: { en: '2. Uniform ε-tube capture', vi: '2. Lọt gọn vào ống ε' },
        body: {
          en: 'sin(nπx)/n shrinks everywhere at the same rate 1/n, fitting completely inside the green ε-tube.',
          vi: 'sin(nπx)/n thu nhỏ đều trên toàn đoạn với tốc độ 1/n, lọt trọn vào ống xanh ε.',
        },
        applyState: () => tweenStoreFields(useUcStore, { presetId: 'sin-over-n', n: 8, eps: 0.25 }, { key: 'uniform-convergence' }),
      },
    ],
  },

  'calculus-3-series': {
    subscribe: (listener) => useC3Store.subscribe(listener),
    storySteps: [
      {
        id: 'c3-st-1',
        title: { en: '1. Building a wave from sines', vi: '1. Dựng sóng từ các sóng sin' },
        body: {
          en: 'Adding more Fourier harmonics sharpens corners, while a tiny Gibbs overshoot (~9%) persists at jump edges.',
          vi: 'Thêm các sóng hài Fourier giúp cạnh vuông sắc nét hơn, nhưng vẫn còn hiện tượng vọt lố Gibbs (~9%) ngay tại bước nhảy.',
        },
        applyState: () => useC3Store.getState().setTerms(9),
      },
    ],
  },

  'first-order-ode': {
    subscribe: (listener) => useOde1Store.subscribe(listener),
    liveNarration: () => {
      const { y0, k } = useOde1Store.getState()
      return {
        en: `y(0) = ${y0.toFixed(2)}, damping k = ${k.toFixed(1)}: drag the green dot vertically to see every curve merge onto the same wave.`,
        vi: `y(0) = ${y0.toFixed(2)}, hệ số tắt k = ${k.toFixed(1)}: kéo điểm xanh theo trục dọc để thấy mọi nghiệm cùng nhập về một sóng ổn định.`,
      }
    },
    storySteps: [
      {
        id: 'ode1-st-1',
        title: { en: '1. Ride the slope arrows', vi: '1. Trượt theo mũi tên độ dốc' },
        body: {
          en: 'The solution curve starts at green y(0) and follows the local tangent direction at every single point.',
          vi: 'Đường nghiệm xuất phát từ điểm xanh y(0) và luôn bám sát độ dốc tiếp tuyến tại mọi vị trí.',
        },
        applyState: () => tweenStoreFields(useOde1Store, { y0: 1.6, k: 1.0 }, { key: 'first-order-ode' }),
      },
      {
        id: 'ode1-st-2',
        title: { en: '2. Stronger damping forgets y(0)', vi: '2. Tắt dần mạnh quên điểm đầu' },
        body: {
          en: 'Raising k kills the transient term e^(−kx) faster so initial position washes out almost immediately.',
          vi: 'Tăng k làm phần thoáng qua e^(−kx) tắt rất nhanh nên ảnh hưởng của y(0) biến mất gần như tức thì.',
        },
        applyState: () => tweenStoreFields(useOde1Store, { y0: -1.8, k: 2.2 }, { key: 'first-order-ode' }),
      },
    ],
  },

  'second-order-ode': {
    subscribe: (listener) => useOde2Store.subscribe(listener),
    liveNarration: () => {
      const { zeta } = useOde2Store.getState()
      return {
        en: zeta < 0.99
          ? `ζ = ${zeta.toFixed(2)} < 1: underdamped — complex roots cause decaying oscillations.`
          : zeta > 1.01
            ? `ζ = ${zeta.toFixed(2)} > 1: overdamped — sluggish exponential return with no bounce.`
            : `ζ ≈ 1.00: critically damped — fastest return to 0 without overshooting!`,
        vi: zeta < 0.99
          ? `ζ = ${zeta.toFixed(2)} < 1: dao động tắt dần — nghiệm phức tạo sóng giảm biên độ.`
          : zeta > 1.01
            ? `ζ = ${zeta.toFixed(2)} > 1: quá giảm chấn — trở về 0 chậm rãi, không dao động.`
            : `ζ ≈ 1.00: giảm chấn tới hạn — về 0 nhanh nhất mà không vọt lố!`,
      }
    },
    storySteps: [
      {
        id: 'ode2-st-1',
        title: { en: '1. Underdamped bounce', vi: '1. Dao động tắt dần' },
        body: { en: 'With ζ = 0.25, the spring rings back and forth several times before settling.', vi: 'Với ζ = 0.25, lò xo dao động qua lại nhiều nhịp trước khi đứng yên.' },
        applyState: () => tweenStoreFields(useOde2Store, { zeta: 0.25, omega0: 2.0 }, { key: 'second-order-ode' }),
      },
      {
        id: 'ode2-st-2',
        title: { en: '2. Critical sweet spot', vi: '2. Điểm tới hạn vàng' },
        body: { en: 'At ζ = 1.0, repeated real roots return straight to equilibrium as fast as possible.', vi: 'Tại ζ = 1.0, nghiệm kép thực đưa hệ về cân bằng nhanh nhất có thể.' },
        applyState: () => tweenStoreFields(useOde2Store, { zeta: 1.0, omega0: 2.0 }, { key: 'second-order-ode' }),
      },
    ],
  },

  'ode-systems-phase': {
    subscribe: (listener) => useSysStore.subscribe(listener),
    storySteps: [
      {
        id: 'sys-st-1',
        title: { en: '1. Stable spiral', vi: '1. Tiêu điểm xoắn ổn định' },
        body: { en: 'Negative trace τ < 0 and Δ > τ²/4 pull all trajectories spiralling into the origin.', vi: 'Vết τ < 0 và Δ > τ²/4 hút mọi quỹ đạo xoắn ốc về gốc tọa độ.' },
        applyState: () => tweenStoreFields(useSysStore, { a: -0.4, b: -1.2, c: 1.2, d: -0.4 }, { key: 'ode-systems-phase' }),
      },
      {
        id: 'sys-st-2',
        title: { en: '2. Saddle instability', vi: '2. Điểm yên ngựa' },
        body: { en: 'With Δ < 0, trajectories approach along one eigenvector line and shoot away along the other.', vi: 'Khi Δ < 0, quỹ đạo tiến vào theo một vector riêng rồi văng ra dọc vector riêng kia.' },
        applyState: () => tweenStoreFields(useSysStore, { a: 0.8, b: 0.4, c: 0.4, d: -0.8 }, { key: 'ode-systems-phase' }),
      },
    ],
  },

  'laplace-transform': {
    subscribe: (listener) => useLapStore.subscribe(listener),
    storySteps: [
      {
        id: 'lap-st-1',
        title: { en: '1. Pole location = stability', vi: '1. Vị trí cực = độ ổn định' },
        body: { en: 'When a > 0 the pole lies in the left half-plane so the time signal decays cleanly to 0.', vi: 'Khi a > 0 cực nằm ở nửa trái mặt phẳng phức nên tín hiệu tắt dần ổn định về 0.' },
        applyState: () => tweenStoreFields(useLapStore, { a: 0.6, w: 2.5 }, { key: 'laplace-transform' }),
      },
    ],
  },

  'leibniz-integral-rule': {
    subscribe: (listener) => useLirStore.subscribe(listener),
    liveNarration: () => {
      const { alpha, delta, movingLower, stage } = useLirStore.getState()
      return {
        en: `Stage ${stage + 1}/4 at α = ${alpha.toFixed(2)}, Δα = ${delta.toFixed(2)}${movingLower ? ' (both bounds moving)' : ''}.`,
        vi: `Bước ${stage + 1}/4 tại α = ${alpha.toFixed(2)}, Δα = ${delta.toFixed(2)}${movingLower ? ' (cả hai cận đều động)' : ''}.`,
      }
    },
    storySteps: [
      {
        id: 'lir-st-1',
        title: { en: '1. Base integral area', vi: '1. Diện tích gốc I(α)' },
        body: { en: 'Start with the shaded region under f(x, α) between a(α) and b(α).', vi: 'Bắt đầu với phần diện tích dưới đường cong f(x, α).' },
        applyState: () => useLirStore.getState().setStage(0),
      },
      {
        id: 'lir-st-2',
        title: { en: '2. Nudge α outward', vi: '2. Dịch tham số α' },
        body: { en: 'Increasing α pulls the curve down AND pushes the right boundary outward.', vi: 'Tăng α vừa làm đường cong hạ xuống vừa đẩy biên phải sang phải.' },
        applyState: () => useLirStore.getState().setStage(1),
      },
      {
        id: 'lir-st-3',
        title: { en: '3. Split ΔI into pieces', vi: '3. Tách ΔI thành các mảnh' },
        highlightTermId: 'lir-i',
        body: { en: 'The total change equals the green boundary sliver plus the negative red interior drop.', vi: 'Độ biến thiên bằng dải xanh biên phải cộng phần đỏ bị hạ xuống bên trong.' },
        applyState: () => useLirStore.getState().setStage(2),
      },
      {
        id: 'lir-st-4',
        title: { en: '4. Take Δα → 0', vi: '4. Cho Δα → 0' },
        highlightTermId: 'lir-b',
        body: { en: 'Divide by Δα and shrink Δα → 0 to recover the exact Leibniz Integral Rule.', vi: 'Chia cho Δα và cho Δα → 0 để thu được chính xác quy tắc tích phân Leibniz.' },
        applyState: () => useLirStore.getState().setStage(3),
      },
    ],
    challenges: [
      {
        id: 'ch-lir-both-bounds',
        title: { en: 'Reveal the lower bound term', vi: 'Bật hạng tử cận dưới' },
        goal: {
          en: 'Turn on Moving lower bound a(α) = 0.35α and inspect Stage 3 (Split ΔI).',
          vi: 'Bật Cận dưới động a(α) = 0.35α và chuyển sang Bước 3 (Tách ΔI).',
        },
        hint: {
          en: 'Check the Moving lower bound box in the controls rail and select Step 3.',
          vi: 'Đánh dấu ô Cận dưới động ở bảng điều khiển bên phải rồi chọn Bước 3.',
        },
        setup: () => useLirStore.getState().setField({ movingLower: false, stage: 1, alpha: 1.4, delta: 0.28, isPlaying: false, animProgress: 1 }),
        check: () => {
          const { movingLower, stage } = useLirStore.getState()
          const passed = movingLower && stage >= 2
          const prog = (movingLower ? 0.5 : 0) + (stage >= 2 ? 0.5 : 0.1)
          return {
            passed,
            progress: prog,
            status: passed
              ? { en: 'All 3 terms visible: upper (+), lower (−), interior!', vi: 'Đã hiện đủ 3 hạng tử: cận trên (+), cận dưới (−), bên trong!' }
              : { en: 'Enable a(α) = 0.35α and view Stage 3.', vi: 'Hãy bật a(α) = 0.35α và xem Bước 3.' },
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
