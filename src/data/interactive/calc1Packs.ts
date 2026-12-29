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
        return {
          en: `Valid δ = ${r.delta.toFixed(2)}: every point in (c − δ, c + δ) stays trapped inside L ± ${r.eps.toFixed(2)}.`,
          vi: `δ = ${r.delta.toFixed(2)} hợp lệ: toàn bộ điểm trong (c − δ, c + δ) đều nằm gọn trong dải L ± ${r.eps.toFixed(2)}.`,
        }
      }
      return {
        en: `δ = ${r.delta.toFixed(2)} is too wide — the curve escapes the green ε = ${r.eps.toFixed(2)} band. Shrink δ further!`,
        vi: `δ = ${r.delta.toFixed(2)} vẫn quá rộng — đồ thị đang lọt ra ngoài dải xanh ε = ${r.eps.toFixed(2)}. Hãy thu nhỏ δ thêm!`,
      }
    },
    storySteps: [
      {
        id: 'lim-st-1',
        title: { en: '1. Set the challenge ε', vi: '1. Đặt thử thách ε' },
        highlightTermId: 'ed-eps',
        body: {
          en: 'You pick a vertical target band L ± ε. Right now δ is wide so the blue curve escapes outside the green strip.',
          vi: 'Bạn chọn dải dọc mục tiêu L ± ε. Hiện δ đang rộng nên đường cong xanh thoát ra khỏi dải xanh lá.',
        },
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
        title: { en: '2. Shrink δ to win', vi: '2. Thu nhỏ δ để thắng' },
        highlightTermId: 'ed-del',
        body: {
          en: 'By shrinking δ to 0.22, every single x in c ± δ lands inside L ± ε. The dashed box turns green!',
          vi: 'Khi thu nhỏ δ xuống 0.22, mọi x trong c ± δ đều rơi vào bên trong L ± ε. Hộp nét đứt chuyển sang xanh lá!',
        },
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
        title: { en: '3. Holes still have limits', vi: '3. Lỗ thủng vẫn có giới hạn' },
        highlightTermId: 'ed-L',
        body: {
          en: '(x² − 1)/(x − 1) is undefined right at x = 1, yet the limit L = 2 exists because ε–δ ignores x = c.',
          vi: '(x² − 1)/(x − 1) không xác định tại x = 1, nhưng giới hạn L = 2 vẫn tồn tại vì ε–δ không xét đúng điểm x = c.',
        },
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
        title: { en: '4. When limits fail', vi: '4. Khi giới hạn không tồn tại' },
        highlightTermId: 'ed-eps',
        body: {
          en: 'Near 0, sin(2/x) whips from −1 to +1 infinitely often. No matter how tiny δ gets, it always escapes ε = 0.5.',
          vi: 'Gần 0, sin(2/x) dao động vô hạn giữa −1 và +1. Dù δ nhỏ đến đâu, đồ thị vẫn luôn văng ra ngoài dải ε = 0.5.',
        },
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
        title: { en: 'Trap the parabola', vi: 'Nhốt đường cong' },
        goal: {
          en: 'With ε = 0.24, drag the amber δ handle small enough to trap f(x) inside L ± ε.',
          vi: 'Với ε = 0.24, kéo điểm vàng δ đủ nhỏ để nhốt gọn f(x) trong dải L ± ε.',
        },
        hint: {
          en: 'Try dragging δ below 0.14 on the graph (or use the δ slider).',
          vi: 'Hãy kéo δ nhỏ hơn 0.14 ngay trên đồ thị (hoặc kéo thanh trượt δ).',
        },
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
              ? { en: `Trapped cleanly with δ = ${r.delta.toFixed(2)}!`, vi: `Đã nhốt gọn với δ = ${r.delta.toFixed(2)}!` }
              : { en: `Still escaping (δ = ${r.delta.toFixed(2)}) — shrink more.`, vi: `Vẫn thoát ra ngoài (δ = ${r.delta.toFixed(2)}) — thu nhỏ thêm.` },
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
        return {
          en: `Tail spread is ${res.cauchyTailSpread.toFixed(3)} — the terms do not settle inside a single tiny band.`,
          vi: `Độ trải đuôi là ${res.cauchyTailSpread.toFixed(3)} — các số hạng không ổn định vào một dải nhỏ duy nhất.`,
        }
      }
      return {
        en: res.firstNInsideEps
          ? `After N(ε) = ${res.firstNInsideEps}, every term stays inside L ± ${eps.toFixed(2)}.`
          : `Increase nMax beyond ${nMax} to watch the sequence enter L ± ${eps.toFixed(2)}.`,
        vi: res.firstNInsideEps
          ? `Từ N(ε) = ${res.firstNInsideEps} trở đi, mọi số hạng đều lọt gọn vào dải L ± ${eps.toFixed(2)}.`
          : `Tăng nMax lớn hơn ${nMax} để thấy dãy bắt đầu rơi vào dải L ± ${eps.toFixed(2)}.`,
      }
    },
    storySteps: [
      {
        id: 'seq-st-1',
        title: { en: '1. Oscillate to zero', vi: '1. Dao động về 0' },
        body: {
          en: '(-1)ⁿ / n jumps above and below 0, yet the jumps shrink until all terms stay inside ±ε.',
          vi: '(-1)ⁿ / n nhảy qua lại quanh 0, nhưng biên độ thu nhỏ dần cho đến khi nằm gọn trong ±ε.',
        },
        applyState: () => tweenStoreFields(useSeqStore, { presetId: 'alt-harmonic', nMax: 24, eps: 0.15 }, { key: 'sequences-cauchy-bw' }),
      },
      {
        id: 'seq-st-2',
        title: { en: '2. Monotone to e', vi: '2. Đơn điệu tiến tới e' },
        body: {
          en: '(1 + 1/n)ⁿ climbs steadily and stays bounded above — guaranteed to converge by Monotone Convergence.',
          vi: '(1 + 1/n)ⁿ tăng dần và bị chặn trên — chắc chắn hội tụ theo định lý Weierstrass về dãy đơn điệu.',
        },
        applyState: () => tweenStoreFields(useSeqStore, { presetId: 'euler-e', nMax: 28, eps: 0.15 }, { key: 'sequences-cauchy-bw' }),
      },
      {
        id: 'seq-st-3',
        title: { en: '3. Bounded ≠ convergent', vi: '3. Bị chặn ≠ hội tụ' },
        body: {
          en: 'sin(n) stays trapped inside [−1, 1], yet never settles down — it only has convergent subsequences (Bolzano–Weierstrass).',
          vi: 'sin(n) nằm gọn trong [−1, 1] nhưng không bao giờ ổn định — chỉ có các dãy con hội tụ (Bolzano–Weierstrass).',
        },
        applyState: () => tweenStoreFields(useSeqStore, { presetId: 'sin-bounded', nMax: 28, eps: 0.2 }, { key: 'sequences-cauchy-bw' }),
      },
    ],
    challenges: [
      {
        id: 'ch-seq-tight',
        title: { en: 'Capture (-1)ⁿ/n inside ε = 0.08', vi: 'Thu gọn (-1)ⁿ/n vào ε = 0.08' },
        goal: {
          en: 'Increase nMax until N(ε) appears for ε = 0.08.',
          vi: 'Tăng nMax cho đến khi xuất hiện chỉ số N(ε) với ε = 0.08.',
        },
        hint: {
          en: 'We need 1/n < 0.08, so n must be at least 13.',
          vi: 'Ta cần 1/n < 0.08, tức n ít nhất phải bằng 13.',
        },
        setup: () => useSeqStore.getState().setField({ presetId: 'alt-harmonic', nMax: 8, eps: 0.08 }),
        check: () => {
          const { presetId, nMax, eps } = useSeqStore.getState()
          const res = evalSequencePreset(presetId, nMax, eps)
          const ok = presetId === 'alt-harmonic' && eps <= 0.09 && res.firstNInsideEps !== null && nMax >= 15
          return {
            passed: ok,
            progress: Math.min(1, nMax / 15),
            status: ok
              ? { en: `Found N(ε) = ${res.firstNInsideEps}!`, vi: `Đã tìm thấy N(ε) = ${res.firstNInsideEps}!` }
              : { en: `nMax = ${nMax} — keep stepping forward.`, vi: `nMax = ${nMax} — hãy tăng thêm.` },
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
        return {
          en: `Geometric rule view: notice the amber strips grow linearly with dx while the rose corner scales like dx².`,
          vi: `Chế độ hình học: dải màu vàng tăng tuyến tính theo dx, còn góc đỏ chỉ cỡ dx² nên biến mất khi dx → 0.`,
        }
      }
      const sec = (st.compiledFn(st.x0 + st.dx) - st.compiledFn(st.x0)) / Math.max(1e-4, st.dx)
      const exact = centralDerivative(st.compiledFn, st.x0)
      const gap = Math.abs(sec - exact)
      return {
        en: `Secant slope ${sec.toFixed(3)} vs true f'(x₀) = ${exact.toFixed(3)} (gap ${gap.toFixed(3)}).`,
        vi: `Độ dốc cát tuyến ${sec.toFixed(3)} so với f'(x₀) = ${exact.toFixed(3)} (lệch ${gap.toFixed(3)}).`,
      }
    },
    storySteps: [
      {
        id: 'der-st-1',
        title: { en: '1. Wide secant line', vi: '1. Cát tuyến còn lệch' },
        highlightTermId: 'dg-h',
        body: {
          en: 'With a large step h = 1.0, the amber secant line averages change over a wide span instead of touching the curve.',
          vi: 'Với bước h = 1.0 lớn, đường cát tuyến vàng chỉ đo độ dốc trung bình trên đoạn dài chứ chưa sát tiếp tuyến.',
        },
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
        title: { en: '2. Snap to tangent', vi: '2. Khớp khít tiếp tuyến' },
        highlightTermId: 'dg-fp',
        body: {
          en: 'At h = 0.04, rise/run almost perfectly equals the green derivative curve f\'(x₀).',
          vi: 'Tại h = 0.04, tỉ số Δf/h gần như trùng khít giá trị của đường đạo hàm xanh f\'(x₀).',
        },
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
        title: { en: '3. Why d(x²) = 2x dx', vi: '3. Vì sao d(x²) = 2x dx' },
        body: {
          en: 'Expanding a square adds two amber strips (2x·dx) plus a tiny rose corner (dx)² that vanishes fastest as dx → 0.',
          vi: 'Phóng rộng hình vuông cạnh x tạo ra 2 dải vàng (2x·dx) và góc vuông đỏ rất nhỏ (dx)² biến mất nhanh nhất khi dx → 0.',
        },
        applyState: () => useDerivStore.getState().setTab('power'),
      },
    ],
    challenges: [
      {
        id: 'ch-der-snap',
        title: { en: 'Snap secant to tangent', vi: 'Kéo cát tuyến thành tiếp tuyến' },
        goal: {
          en: 'Drag the amber h handle close to x₀ until the slope error is under 0.05.',
          vi: 'Kéo điểm vàng h sát vào x₀ cho đến khi sai số độ dốc nhỏ hơn 0.05.',
        },
        hint: {
          en: 'Shrink h below 0.08 or press "h → 0" to watch it converge.',
          vi: 'Thu nhỏ h xuống dưới 0.08 hoặc bấm nút chạy "h → 0".',
        },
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
              ? { en: `Locked onto tangent! Error = ${gap.toFixed(3)}`, vi: `Đã khớp tiếp tuyến! Sai số = ${gap.toFixed(3)}` }
              : { en: `Slope gap = ${gap.toFixed(3)} — drag h closer.`, vi: `Độ lệch dốc = ${gap.toFixed(3)} — kéo h gần hơn.` },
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
      return {
        en: `At x = ${st.xUpper.toFixed(2)}: area A(x) = ${area.toFixed(2)} and its slope is exactly f(x) = ${fVal.toFixed(2)}.`,
        vi: `Tại x = ${st.xUpper.toFixed(2)}: diện tích A(x) = ${area.toFixed(2)} và độ dốc của nó đúng bằng f(x) = ${fVal.toFixed(2)}.`,
      }
    },
    storySteps: [
      {
        id: 'ftc-st-1',
        title: { en: '1. Positive f grows area', vi: '1. f dương làm tăng diện tích' },
        highlightTermId: 'ftc-f',
        body: {
          en: 'While blue f(t) stays above the axis, every step dx adds positive amber area, so green A(x) climbs.',
          vi: 'Khi đường xanh f(t) nằm trên trục hoành, mỗi bước dx cộng thêm diện tích dương nên A(x) đi lên.',
        },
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
        title: { en: '2. Zero f = peak of A', vi: '2. f = 0 tạo đỉnh của A' },
        highlightTermId: 'ftc-res',
        body: {
          en: 'Near x ≈ 1.31 where cos(1.2x) crosses zero, the tangent slope on A(x) flattens to 0 — a local maximum!',
          vi: 'Gần x ≈ 1.31 khi cos(1.2x) cắt trục hoành, tiếp tuyến của A(x) nằm ngang — đạt cực đại địa phương!',
        },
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
        title: { en: '3. Negative f subtracts', vi: '3. f âm trừ bớt diện tích' },
        highlightTermId: 'ftc-x',
        body: {
          en: 'Past the root, f(x) is negative so green A(x) bends downward with negative slope f(x).',
          vi: 'Qua nghiệm, f(x) âm nên đường A(x) đi xuống với độ dốc âm đúng bằng f(x).',
        },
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
        title: { en: 'Find the peak of A(x)', vi: 'Tìm đỉnh của diện tích A(x)' },
        goal: {
          en: 'Drag x along the axis until the slope A\'(x) = f(x) is within ±0.08 of zero (with x > 0.5).',
          vi: 'Kéo điểm x trên trục hoành đến chỗ độ dốc A\'(x) = f(x) nằm trong ±0.08 (với x > 0.5).',
        },
        hint: {
          en: 'Look where the blue curve f(t) crosses the x-axis around x ≈ 1.31.',
          vi: 'Nhìn chỗ đường xanh f(t) cắt trục hoành quanh x ≈ 1.31.',
        },
        setup: () => useFtcStore.getState().setVal('xUpper', 0.4),
        check: () => {
          const st = useFtcStore.getState()
          const fVal = Math.abs(st.compiledFn(st.xUpper))
          const ok = st.xUpper > 0.5 && fVal < 0.08
          return {
            passed: ok,
            progress: Math.max(0, Math.min(1, 1 - fVal / 1.5)),
            status: ok
              ? { en: `Peak found! f(${st.xUpper.toFixed(2)}) ≈ 0.`, vi: `Tìm đúng đỉnh! f(${st.xUpper.toFixed(2)}) ≈ 0.` }
              : { en: `Current slope f(x) = ${st.compiledFn(st.xUpper).toFixed(2)}`, vi: `Độ dốc hiện tại f(x) = ${st.compiledFn(st.xUpper).toFixed(2)}` },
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
      return {
        en: `Degree N = ${degree} matches the exact curve with error |Rₙ| = ${err.toExponential(2)} at x = ${probeX.toFixed(2)}.`,
        vi: `Bậc N = ${degree} bám sát đường cong gốc với sai số |Rₙ| = ${err.toExponential(2)} tại x = ${probeX.toFixed(2)}.`,
      }
    },
    storySteps: [
      {
        id: 'tay-st-1',
        title: { en: '1. Linear approximation', vi: '1. Xấp xỉ tuyến tính' },
        body: {
          en: 'At N = 1, T₁(x) = x only matches slope at 0 — it peels away fast as |x| grows.',
          vi: 'Ở N = 1, T₁(x) = x chỉ khớp độ dốc tại 0 nên tách khỏi sin(x) rất nhanh khi |x| tăng.',
        },
        applyState: () => tweenStoreFields(useTaylorStore, { target: 'sin', degree: 1, probeX: 2.0 }, { key: 'taylor-maclaurin' }),
      },
      {
        id: 'tay-st-2',
        title: { en: '2. Add curvature', vi: '2. Thêm độ cong' },
        body: {
          en: 'Adding the cubic term bends T₃(x) back toward sin(x), cutting the error drastically.',
          vi: 'Thêm số hạng bậc 3 giúp T₃(x) uốn cong theo sin(x), giảm sai số rõ rệt.',
        },
        applyState: () => tweenStoreFields(useTaylorStore, { target: 'sin', degree: 3, probeX: 2.0 }, { key: 'taylor-maclaurin' }),
      },
      {
        id: 'tay-st-3',
        title: { en: '3. High-degree hug', vi: '3. Bám khít ở bậc cao' },
        body: {
          en: 'By N = 9, the polynomial hugs the entire wave across [−4, 4] almost invisibly.',
          vi: 'Tới bậc N = 9, đa thức ôm sát toàn bộ sóng sin trên [−4, 4] gần như không thấy sai lệch.',
        },
        applyState: () => tweenStoreFields(useTaylorStore, { target: 'sin', degree: 9, probeX: 2.0 }, { key: 'taylor-maclaurin' }),
      },
    ],
    challenges: [
      {
        id: 'ch-tay-acc',
        title: { en: 'Beat 0.01 error at x = 2', vi: 'Đạt sai số < 0.01 tại x = 2' },
        goal: {
          en: 'Increase Taylor degree N until |sin(2) − Tₙ(2)| < 0.01.',
          vi: 'Tăng bậc Taylor N cho tới khi |sin(2) − Tₙ(2)| < 0.01.',
        },
        hint: {
          en: 'Step N up past 5 — or hit "Step N" to watch the curve snap on!',
          vi: 'Tăng N lên trên 5 — hoặc bấm chạy "Step N" để xem đồ thị bám sát.',
        },
        setup: () => useTaylorStore.getState().setField({ target: 'sin', degree: 1, probeX: 2.0 }),
        check: () => {
          const { target, degree, probeX } = useTaylorStore.getState()
          const err = Math.abs(evalTaylorTarget(target, probeX) - evalTaylorPoly(target, probeX, degree))
          const ok = err < 0.01
          return {
            passed: ok,
            progress: Math.max(0, Math.min(1, 1 - Math.min(1, err / 1.0))),
            status: ok
              ? { en: `Error = ${err.toExponential(2)} (< 0.01)!`, vi: `Sai số = ${err.toExponential(2)} (< 0.01)!` }
              : { en: `Error = ${err.toFixed(4)} — increase N.`, vi: `Sai số = ${err.toFixed(4)} — hãy tăng N.` },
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
      return {
        en: `Interval [${a.toFixed(2)}, ${b.toFixed(2)}]: Lagrange guarantees a parallel tangent line inside this window.`,
        vi: `Trên đoạn [${a.toFixed(2)}, ${b.toFixed(2)}]: định lý Lagrange đảm bảo luôn có tiếp tuyến song song cát tuyến.`,
      }
    },
    storySteps: [
      {
        id: 'mvt-st-1',
        title: { en: '1. Secant = average speed', vi: '1. Cát tuyến = vận tốc TB' },
        body: {
          en: 'Drag the amber a and b handles on the curve: the green tangent always stays parallel to the amber chord.',
          vi: 'Kéo hai điểm vàng a, b trên đồ thị: tiếp tuyến xanh lá luôn tự động song song với cát tuyến vàng.',
        },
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
        title: { en: '2. Rolle special case', vi: '2. Trường hợp riêng Rolle' },
        body: {
          en: 'When f(a) = f(b) (like sin on [0, π]), the secant is flat and the tangent hits a peak or valley!',
          vi: 'Khi f(a) = f(b) (như sin trên [0, π]), cát tuyến nằm ngang nên tiếp tuyến chạm đúng cực trị!',
        },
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
        title: { en: '1. Equivalent ratios → 1', vi: '1. Tỉ số tương đương → 1' },
        body: {
          en: 'As u → 0, the ratio f(u)/g(u) locks onto 1, so you can swap complex functions for tiny polynomials.',
          vi: 'Khi u → 0, tỉ số f(u)/g(u) tiến về 1 nên bạn có thể thay hàm phức tạp bằng đa thức cực gọn.',
        },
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
        title: { en: '1. Safe smooth point', vi: '1. Điểm trơn an toàn' },
        body: {
          en: 'When ∂F/∂y ≠ 0, zooming into F(x, y) = 0 looks like an ordinary smooth graph y = g(x).',
          vi: 'Khi ∂F/∂y ≠ 0, phóng to quanh điểm trên F(x, y) = 0 cho ta một đồ thị hàm trơn y = g(x).',
        },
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
      return {
        en: `At level ${builtLevel}/${n}: ${alive} surviving term${alive === 1 ? '' : 's'} (derivatives of u past order ${deg} vanish to 0).`,
        vi: `Ở cấp ${builtLevel}/${n}: còn ${alive} hạng tử khác 0 (đạo hàm của u vượt bậc ${deg} đều bằng 0).`,
      }
    },
    storySteps: [
      {
        id: 'lb-st-1',
        title: { en: '1. First split (Product Rule)', vi: '1. Tách lần 1 (Quy tắc tích)' },
        body: {
          en: 'Differentiating u·v sends one blue arrow left (u′v) and one gold arrow right (uv′).',
          vi: 'Đạo hàm u·v tách ra nhánh xanh bên trái (u′v) và nhánh vàng bên phải (uv′).',
        },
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
        title: { en: '2. Path collision → Pascal 2', vi: '2. Gộp nhánh → hệ số 2' },
        highlightTermId: 'lb-b',
        body: {
          en: 'Differentiating a second time merges two routes into u′v′, creating the binomial weight 1 + 1 = 2!',
          vi: 'Đạo hàm lần 2 khiến hai nhánh đổ chung vào u′v′, tạo hệ số nhị thức 1 + 1 = 2!',
        },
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
        title: { en: '3. Polynomial truncation', vi: '3. Cắt cụt đa thức' },
        highlightTermId: 'lb-u',
        body: {
          en: 'At n = 3 for u = x², the leftmost branch hits u‴ = 0 and disappears — only 3 terms survive.',
          vi: 'Tới n = 3 với u = x², nhánh trái cùng chạm u‴ = 0 nên bị gạch bỏ — chỉ còn 3 hạng tử.',
        },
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
        title: { en: '4. Concrete substitution', vi: '4. Thế hàm cụ thể' },
        body: {
          en: 'Substitute u = x² and v = sin x to read the finished expansion immediately in exact KaTeX.',
          vi: 'Thay trực tiếp u = x² và v = sin x để đọc ngay khai triển hoàn chỉnh.',
        },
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
        title: { en: 'Build the cubic truncation', vi: 'Tạo phép cắt cụt bậc 3' },
        goal: {
          en: 'Select u(x) = x³ and step to level n = 4 so k = 4 vanishes while 4 terms survive.',
          vi: 'Chọn u(x) = x³ và tăng lên cấp n = 4 để hạng tử k = 4 biến mất, còn lại 4 hạng tử.',
        },
        hint: {
          en: 'Click x³ in Slot u(x), set target order n = 4, and step to level 4.',
          vi: 'Chọn x³ ở ô u(x), đặt bậc n = 4 rồi bấm Tiếp tới cấp 4.',
        },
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
              ? { en: 'Perfect! u⁽⁴⁾ = 0 cuts off the 5th term.', vi: 'Chính xác! u⁽⁴⁾ = 0 cắt bỏ hạng tử thứ 5.' }
              : { en: `u = ${st.uId}, level = ${st.builtLevel}/4`, vi: `u = ${st.uId}, cấp = ${st.builtLevel}/4` },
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
          return {
            en: `Stage 1 (2D Strip): vertical slice at x₀ = ${u0.toFixed(2)} in the xy-plane before revolving around Ox.`,
            vi: `Bước 1 (Dải 2D): dải đứng tại x₀ = ${u0.toFixed(2)} trên mặt phẳng xy trước khi quay quanh Ox.`,
          }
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
          return {
            en: `Stacking ${N} ${isWasher ? 'washers' : 'disks'} around Ox: V_${N} = ${approx.toFixed(3)} vs exact V = ${exact.toFixed(3)} (|error| = ${err.toFixed(3)}).`,
            vi: `Xếp chồng ${N} ${isWasher ? 'vòng đệm' : 'đĩa tròn'} quanh Ox: V_${N} = ${approx.toFixed(3)} so với V = ${exact.toFixed(3)} (sai số = ${err.toFixed(3)}).`,
          }
        }
        return {
          en: `Revolving φ = ${Math.round(st.sweepDeg)}° around Ox turns the slice at x₀ = ${u0.toFixed(2)} into a ${isWasher ? 'washer π(R² − r²)dx' : 'disk πR²dx'}. Exact V = ${exact.toFixed(3)}.`,
          vi: `Quay góc φ = ${Math.round(st.sweepDeg)}° quanh Ox biến dải tại x₀ = ${u0.toFixed(2)} thành ${isWasher ? 'vòng đệm π(R² − r²)dx' : 'đĩa tròn πR²dx'}. V = ${exact.toFixed(3)}.`,
        }
      }

      if (mode.id === 'vol_shell_ox' || mode.id === 'vol_shell_oy') {
        const ax = mode.id === 'vol_shell_ox' ? 'Ox' : 'Oy'
        const du = ax === 'Ox' ? 'dy' : 'dx'
        const pct = Math.round(st.unrollFrac * 100)
        return {
          en: `Shell around ${ax} (${pct}% unrolled): thin tube at radius ${Math.abs(u0).toFixed(2)} flattens into a 2πr × h × ${du} slab.`,
          vi: `Vỏ trụ quanh ${ax} (mở phẳng ${pct}%): ống mỏng bán kính ${Math.abs(u0).toFixed(2)} trải thành tấm 2πr × h × ${du}.`,
        }
      }

      if (mode.id === 'surf_fx') {
        const ax = st.axis
        const total =
          ax === 'Ox'
            ? 2 * Math.PI * simpsonIntegral((x) => Math.abs(f(x)) * Math.hypot(1, centralDerivative(f, x)), st.a, st.b)
            : 2 * Math.PI * simpsonIntegral((x) => Math.abs(x) * Math.hypot(1, centralDerivative(f, x)), st.a, st.b)
        return {
          en: `Surface of revolution around ${ax}: amber frustum ribbon dS = 2π${ax === 'Ox' ? '|f(x)|' : '|x|'}ds integrates to S = ${total.toFixed(3)}.`,
          vi: `Diện tích mặt tròn xoay quanh ${ax}: dải hình nón cụt dS = 2π${ax === 'Ox' ? '|f(x)|' : '|x|'}ds cho S = ${total.toFixed(3)}.`,
        }
      }

      return {
        en: `Adjust the slice slider or bounds to see how infinitesimal elements accumulate across [${st.a.toFixed(2)}, ${st.b.toFixed(2)}].`,
        vi: `Kéo thanh lát cắt hoặc thay đổi cận để xem các vi phân tích lũy trên [${st.a.toFixed(2)}, ${st.b.toFixed(2)}].`,
      }
    },
    storySteps: [
      {
        id: 'cs-st-1',
        title: { en: '1. 2D Strip around Ox', vi: '1. Dải 2D quanh Ox' },
        highlightTermId: 'cs-disk',
        body: {
          en: 'Start with a single vertical strip of height R = f(x₀) and width dx sitting in the xy-plane along the Ox axis.',
          vi: 'Bắt đầu với một dải đứng chiều cao R = f(x₀) và bề rộng dx nằm trên mặt phẳng xy dọc trục Ox.',
        },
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
        title: { en: '2. Revolve into a Disk (Ox)', vi: '2. Quay thành Đĩa tròn (Ox)' },
        highlightTermId: 'cs-disk',
        body: {
          en: 'Spin the strip φ = 300° around Ox. It sweeps out a circular disk of area πR² and volume dV = πR²dx.',
          vi: 'Quay dải một góc φ = 300° quanh Ox. Nó quét thành đĩa tròn diện tích πR² và thể tích dV = πR²dx.',
        },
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
        title: { en: '3. Stack N Disks → ∫', vi: '3. Xếp chồng N đĩa → ∫' },
        highlightTermId: 'cs-disk',
        body: {
          en: 'Stack N = 16 midpoint disks from a to b. Their sum V₁₆ approaches the exact integral V = π∫[f(x)]²dx as N grows.',
          vi: 'Xếp chồng N = 16 đĩa trung điểm từ a đến b. Tổng V₁₆ hội tụ về tích phân chính xác V = π∫[f(x)]²dx khi N tăng.',
        },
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
        title: { en: '4. Washer (Ox) & Shell Unroll', vi: '4. Vòng đệm (Ox) & Mở vỏ trụ' },
        highlightTermId: 'cs-shell',
        body: {
          en: 'Switch to Washer (Ox) to subtract the inner hole πr², or open Shell (Oy)/(Ox) to unroll a tube into a 2πr × h × du slab.',
          vi: 'Chuyển sang Washer (Ox) để trừ lỗ rỗng πr², hoặc mở Shell (Oy)/(Ox) để trải ống trụ thành tấm 2πr × h × du.',
        },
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
        title: { en: 'Converge the Disk (Ox) stack', vi: 'Hội tụ chồng đĩa (Ox)' },
        goal: {
          en: 'In Disk (Ox) Stack stage, raise the number of disks to N ≥ 24 so V_N hugs the exact integral.',
          vi: 'Ở chế độ Stack của Disk (Ox), tăng số đĩa lên N ≥ 24 để V_N bám sát tích phân chính xác.',
        },
        hint: {
          en: 'Click 3. Stack N → ∫ and slide N past 24.',
          vi: 'Chọn 3. Stack N → ∫ rồi kéo N lên ≥ 24.',
        },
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
              ? { en: `Converged! N = ${st.stackN} disks closely approximate V_Ox.`, vi: `Đạt yêu cầu! N = ${st.stackN} đĩa xấp xỉ sát V_Ox.` }
              : { en: `Current: ${st.subModeId} (${st.constructionStage}), N = ${st.stackN}/24`, vi: `Hiện tại: ${st.subModeId} (${st.constructionStage}), N = ${st.stackN}/24` },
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
        title: { en: 'Unroll a horizontal Ox shell', vi: 'Mở phẳng vỏ trụ ngang quanh Ox' },
        goal: {
          en: 'Switch to Shell (Ox) + Unroll and flatten the amber tube past 85%.',
          vi: 'Chuyển sang Shell (Ox) + Unroll và trải phẳng ống trụ màu vàng trên 85%.',
        },
        hint: {
          en: 'Click Unroll shell or drag the flatness slider past 85%.',
          vi: 'Bấm Unroll shell hoặc kéo thanh trải phẳng qua mốc 85%.',
        },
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
              ? { en: `Flattened (${Math.round(st.unrollFrac * 100)}%)! Slab volume is 2π|y|·h·dy.`, vi: `Đã mở phẳng (${Math.round(st.unrollFrac * 100)}%)! Thể tích tấm là 2π|y|·h·dy.` }
              : { en: `Shell (Ox) flat: ${onShellOx ? Math.round(st.unrollFrac * 100) : 0}% / 85%`, vi: `Shell (Ox) mở phẳng: ${onShellOx ? Math.round(st.unrollFrac * 100) : 0}% / 85%` },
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
