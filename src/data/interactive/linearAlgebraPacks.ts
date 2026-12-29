import type { ModuleInteractivePack } from '../../types/curriculum'
import { determinant, rref } from '../../math/linearAlgebra'
import { svd2x2 } from '../../math/linearAlgebraCore'
import { tweenStoreFields, tweenValues } from '../../utils/tween'
import { useLinearTransformStore } from '../../modules/linear-transform/store'
import { useEigenQuadStore } from '../../modules/eigen-quadratic/store'
import { useSvdStore } from '../../modules/linear-core/SvdGeometryModule'
import { useRrefStore } from '../../modules/linear-core/GaussianRrefModule'
import { useJchStore } from '../../modules/linear-core/JordanCayleyHamiltonModule'
import { useLsqStore } from '../../modules/linear-core/SubspacesLeastSquaresModule'
import { useSdStore } from '../../modules/linear-transform/SpanDotDualityModule'
import { useCbStore } from '../../modules/linear-transform/ChangeOfBasisModule'
import { useGsStore } from '../../modules/linear-transform/GramSchmidtModule'

function tweenMatrix2(
  from: number[][],
  to: number[][],
  key: string,
  apply: (m: number[][]) => void,
) {
  tweenValues({
    from: { a: from[0][0], b: from[0][1], c: from[1][0], d: from[1][1] },
    to: { a: to[0][0], b: to[0][1], c: to[1][0], d: to[1][1] },
    key,
    onUpdate: (v) => apply([[v.a, v.b], [v.c, v.d]]),
  })
}

export const LINEAR_ALGEBRA_PACKS: Record<string, ModuleInteractivePack> = {
  'lin-transform': {
    subscribe: (listener) => useLinearTransformStore.subscribe(listener),
    liveNarration: () => {
      const st = useLinearTransformStore.getState()
      const mat = st.dim === 2 ? st.matrix2 : st.matrix3
      const det = determinant(mat)
      const rank = rref(mat).rank
      if (Math.abs(det) < 0.08) {
        return {
          en: `Collapsed! det(A) ≈ ${det.toFixed(2)} (rank ${rank}/${st.dim}): space gets squished flat along ker(A).`,
          vi: `Không gian bị xẹp! det(A) ≈ ${det.toFixed(2)} (hạng ${rank}/${st.dim}): toàn bộ bị ép phẳng dọc ker(A).`,
        }
      }
      return {
        en: `Area/volume scales by ${Math.abs(det).toFixed(2)}× (${det < 0 ? 'orientation flipped' : 'orientation kept'}).`,
        vi: `Diện tích/thể tích phóng đại ${Math.abs(det).toFixed(2)}× (${det < 0 ? 'đảo ngược định hướng' : 'giữ nguyên định hướng'}).`,
      }
    },
    storySteps: [
      {
        id: 'lt-st-1',
        title: { en: '1. Columns are destinations', vi: '1. Hai cột là đích đến' },
        highlightTermId: 'lt-a1',
        body: {
          en: 'Matrix columns tell you where î (sky) and ĵ (amber) land. Drag either arrow to warp the whole grid!',
          vi: 'Mỗi cột cho biết vector cơ sở î (xanh) và ĵ (vàng) rơi vào đâu. Kéo mũi tên để bẻ cong cả lưới!',
        },
        applyState: () => {
          const st = useLinearTransformStore.getState()
          st.setDim(2)
          st.setT(1)
          tweenMatrix2(st.matrix2, [[1.5, 0.5], [0, 1.2]], 'lin-transform', (m) =>
            useLinearTransformStore.getState().setMatrix2(m),
          )
        },
      },
      {
        id: 'lt-st-2',
        title: { en: '2. Rotation keeps area = 1', vi: '2. Phép quay giữ diện tích = 1' },
        highlightTermId: 'lt-A',
        body: {
          en: 'A 45° rotation changes directions without stretching any square, so det(A) = 1.',
          vi: 'Phép quay 45° đổi hướng mọi vector nhưng không làm méo diện tích ô vuông nên det(A) = 1.',
        },
        applyState: () => {
          const st = useLinearTransformStore.getState()
          st.setDim(2)
          st.setT(1)
          tweenMatrix2(st.matrix2, [[0.71, -0.71], [0.71, 0.71]], 'lin-transform', (m) =>
            useLinearTransformStore.getState().setMatrix2(m),
          )
        },
      },
      {
        id: 'lt-st-3',
        title: { en: '3. Singular collapse (det = 0)', vi: '3. Ma trận suy biến (det = 0)' },
        body: {
          en: 'When column 2 becomes a multiple of column 1, the entire 2D plane flattens onto a 1D line Im(A)!',
          vi: 'Khi cột 2 tỉ lệ với cột 1, cả mặt phẳng 2D bị ép xẹp xuống một đường thẳng Im(A)!',
        },
        applyState: () => {
          const st = useLinearTransformStore.getState()
          st.setDim(2)
          st.setT(1)
          tweenMatrix2(st.matrix2, [[1, 2], [0.5, 1]], 'lin-transform', (m) =>
            useLinearTransformStore.getState().setMatrix2(m),
          )
        },
      },
    ],
    challenges: [
      {
        id: 'ch-lt-singular',
        title: { en: 'Collapse the 2D plane', vi: 'Ép xẹp mặt phẳng 2D' },
        goal: {
          en: 'Drag î or ĵ (or edit matrix A) until |det(A)| < 0.08 so the plane collapses to a line.',
          vi: 'Kéo î hoặc ĵ (hoặc sửa ma trận A) cho tới khi |det(A)| < 0.08.',
        },
        hint: {
          en: 'Make column 2 parallel to column 1 (for example, both pointing along the same line).',
          vi: 'Đặt hai vector cột song song (nằm trên cùng một đường thẳng qua gốc O).',
        },
        setup: () => {
          const st = useLinearTransformStore.getState()
          st.setDim(2)
          st.setMatrix2([[1.5, 0.4], [0, 1.3]])
          st.setT(1)
        },
        check: () => {
          const st = useLinearTransformStore.getState()
          const d = Math.abs(determinant(st.matrix2))
          const ok = st.dim === 2 && d < 0.08
          return {
            passed: ok,
            progress: Math.max(0, Math.min(1, 1 - d / 1.95)),
            status: ok
              ? { en: `Singular! |det(A)| = ${d.toFixed(3)}`, vi: `Suy biến! |det(A)| = ${d.toFixed(3)}` }
              : { en: `|det(A)| = ${d.toFixed(2)} — line up the two columns.`, vi: `|det(A)| = ${d.toFixed(2)} — kéo 2 cột song song nhau.` },
          }
        },
        solve: () => {
          const st = useLinearTransformStore.getState()
          st.setDim(2)
          st.setT(1)
          tweenMatrix2(st.matrix2, [[1, 2], [0.5, 1]], 'lin-transform', (m) =>
            useLinearTransformStore.getState().setMatrix2(m),
          )
        },
      },
    ],
  },

  'eigen-quadratic': {
    subscribe: (listener) => useEigenQuadStore.subscribe(listener),
    liveNarration: () => {
      const { matrix } = useEigenQuadStore.getState()
      const a = 0.5 * (matrix[0][0] + matrix[0][0])
      const b = 0.5 * (matrix[0][1] + matrix[1][0])
      const c = matrix[1][1]
      const tr = a + c
      const det = a * c - b * b
      const disc = Math.sqrt(Math.max(0, tr * tr - 4 * det))
      const l1 = 0.5 * (tr + disc)
      const l2 = 0.5 * (tr - disc)
      const shape =
        l1 > 0 && l2 > 0
          ? { en: 'upward bowl (unique minimum)', vi: 'cái bát hướng lên (cực tiểu duy nhất)' }
          : l1 < 0 && l2 < 0
            ? { en: 'downward cap (maximum)', vi: 'cái vòm úp xuống (cực đại)' }
            : l1 * l2 < 0
              ? { en: 'saddle surface (opposite curvatures)', vi: 'mặt yên ngựa (độ cong trái dấu)' }
              : { en: 'degenerate trough (zero eigenvalue)', vi: 'máng phẳng suy biến (trị riêng = 0)' }
      return {
        en: `λ₁ = ${l1.toFixed(2)}, λ₂ = ${l2.toFixed(2)} → ${shape.en}.`,
        vi: `λ₁ = ${l1.toFixed(2)}, λ₂ = ${l2.toFixed(2)} → ${shape.vi}.`,
      }
    },
    storySteps: [
      {
        id: 'eq-st-1',
        title: { en: '1. Positive definite cup', vi: '1. Bát xác định dương' },
        highlightTermId: 'eq-lam',
        body: {
          en: 'Both eigenvalues are positive, so every direction curves upward into an elliptic bowl.',
          vi: 'Cả hai trị riêng đều dương nên mặt cong uốn lên theo mọi hướng tạo thành cái bát elip.',
        },
        applyState: () =>
          tweenMatrix2(useEigenQuadStore.getState().matrix, [[2, 0], [0, 1]], 'eigen-quadratic', (m) =>
            useEigenQuadStore.getState().setMatrix(m),
          ),
      },
      {
        id: 'eq-st-2',
        title: { en: '2. Off-diagonal tilt', vi: '2. Nghiêng trục chính' },
        highlightTermId: 'eq-v',
        body: {
          en: 'Adding b ≠ 0 tilts the ellipse, yet for a symmetric matrix the eigenvectors remain 90° apart.',
          vi: 'Khi b ≠ 0, các đường mức elip bị xoay nghiêng, nhưng hai vector riêng vẫn vuông góc 90°.',
        },
        applyState: () =>
          tweenMatrix2(useEigenQuadStore.getState().matrix, [[1.5, 0.8], [0.8, 1.5]], 'eigen-quadratic', (m) =>
            useEigenQuadStore.getState().setMatrix(m),
          ),
      },
      {
        id: 'eq-st-3',
        title: { en: '3. Saddle point', vi: '3. Điểm yên ngựa' },
        body: {
          en: 'Opposite signs (λ₁ > 0, λ₂ < 0) curve up along one axis and down along the perpendicular axis.',
          vi: 'Hai trị riêng trái dấu khiến mặt cong đi lên theo một trục và cắm xuống theo trục vuông góc.',
        },
        applyState: () =>
          tweenMatrix2(useEigenQuadStore.getState().matrix, [[1.2, 0.5], [0.5, -1.2]], 'eigen-quadratic', (m) =>
            useEigenQuadStore.getState().setMatrix(m),
          ),
      },
    ],
    challenges: [
      {
        id: 'ch-eq-saddle',
        title: { en: 'Build a saddle surface', vi: 'Tạo mặt yên ngựa' },
        goal: {
          en: 'Adjust matrix A so its symmetric part has λ₁ > 0 and λ₂ < 0 (det < 0).',
          vi: 'Điều chỉnh ma trận A sao cho phần đối xứng có 2 trị riêng trái dấu (λ₁ > 0, λ₂ < 0).',
        },
        hint: {
          en: 'Set one diagonal entry negative, or make the off-diagonal coupling b larger than √(ac).',
          vi: 'Đặt một phần tử chéo âm, hoặc tăng hệ số ngoài đường chéo b lớn hơn √(ac).',
        },
        setup: () => useEigenQuadStore.getState().setMatrix([[2, 0], [0, 1]]),
        check: () => {
          const m = useEigenQuadStore.getState().matrix
          const b = 0.5 * (m[0][1] + m[1][0])
          const det = m[0][0] * m[1][1] - b * b
          const ok = det < -0.1
          return {
            passed: ok,
            progress: ok ? 1 : Math.max(0.05, Math.min(0.9, (2 - det) / 2.2)),
            status: ok
              ? { en: `Saddle created! det(A_sym) = ${det.toFixed(2)}`, vi: `Đã tạo yên ngựa! det(A_sym) = ${det.toFixed(2)}` }
              : { en: `det(A_sym) = ${det.toFixed(2)} — push below 0.`, vi: `det(A_sym) = ${det.toFixed(2)} — kéo xuống dưới 0.` },
          }
        },
        solve: () =>
          tweenMatrix2(useEigenQuadStore.getState().matrix, [[1.2, 0.5], [0.5, -1.2]], 'eigen-quadratic', (m) =>
            useEigenQuadStore.getState().setMatrix(m),
          ),
      },
    ],
  },

  'svd-geometry': {
    subscribe: (listener) => useSvdStore.subscribe(listener),
    liveNarration: () => {
      const { a, b, c, d, stage } = useSvdStore.getState()
      const svd = svd2x2(a, b, c, d)
      const names = [
        { en: 'Stage 0: untouched unit circle.', vi: 'Bước 0: đường tròn đơn vị ban đầu.' },
        { en: 'Stage 1: Vᵀ rotates input space to align with principal axes.', vi: 'Bước 1: Vᵀ xoay để căn thẳng các trục chính.' },
        { en: `Stage 2: Σ stretches axes by σ₁ = ${svd.S[0].toFixed(2)} and σ₂ = ${svd.S[1].toFixed(2)}.`, vi: `Bước 2: Σ kéo giãn theo σ₁ = ${svd.S[0].toFixed(2)} và σ₂ = ${svd.S[1].toFixed(2)}.` },
        { en: 'Stage 3: U rotates the ellipse into final position A.', vi: 'Bước 3: U xoay elip về đúng vị trí cuối của A.' },
      ]
      return names[stage] ?? names[3]
    },
    storySteps: [
      {
        id: 'svd-st-0',
        title: { en: '0. Unit circle', vi: '0. Đường tròn' },
        body: { en: 'Start with a unit circle of input vectors.', vi: 'Bắt đầu với đường tròn đơn vị.' },
        applyState: () => useSvdStore.getState().setField({ stage: 0 }),
      },
      {
        id: 'svd-st-1',
        title: { en: '1. Rotate Vᵀ', vi: '1. Xoay Vᵀ' },
        body: { en: 'Vᵀ turns the special perpendicular vectors v₁, v₂ onto the x/y axes.', vi: 'Vᵀ xoay cặp vector vuông góc đặc biệt v₁, v₂ trùng lên trục x/y.' },
        applyState: () => useSvdStore.getState().setField({ stage: 1 }),
      },
      {
        id: 'svd-st-2',
        title: { en: '2. Stretch Σ', vi: '2. Kéo giãn Σ' },
        body: { en: 'Diagonal matrix Σ scales cleanly along x by σ₁ and y by σ₂ — no shearing!', vi: 'Ma trận đường chéo Σ chỉ kéo giãn thuần theo trục x (σ₁) và y (σ₂).' },
        applyState: () => useSvdStore.getState().setField({ stage: 2 }),
      },
      {
        id: 'svd-st-3',
        title: { en: '3. Rotate U', vi: '3. Xoay U' },
        body: { en: 'Finally U rotates the stretched ellipse onto the exact output of A.', vi: 'Cuối cùng U xoay elip về đúng ảnh đầu ra của A.' },
        applyState: () => useSvdStore.getState().setField({ stage: 3 }),
      },
    ],
  },

  'gaussian-rref': {
    subscribe: (listener) => useRrefStore.subscribe(listener),
    storySteps: [
      {
        id: 'rref-st-1',
        title: { en: '1. Start system', vi: '1. Hệ ban đầu' },
        body: { en: 'Step through row operations: shears keep volume unchanged, swaps flip sign, scales multiply det.', vi: 'Bước qua từng phép biến đổi dòng: cộng dòng giữ thể tích, đổi dòng đảo dấu, nhân dòng nhân định thức.' },
        applyState: () => useRrefStore.getState().setStepIdx(0),
      },
      {
        id: 'rref-st-2',
        title: { en: '2. First reduction', vi: '2. Bước khử tiếp' },
        body: { en: 'Each elimination step simplifies the equations while keeping the exact same intersection point!', vi: 'Mỗi bước khử làm phương trình gọn hơn nhưng giao điểm nghiệm vẫn giữ nguyên!' },
        applyState: () => useRrefStore.getState().setStepIdx(1),
      },
    ],
  },

  'span-dot-duality': {
    subscribe: (listener) => useSdStore.subscribe(listener),
    storySteps: [
      {
        id: 'sd-st-1',
        title: { en: '1. Dot = projection', vi: '1. Tích vô hướng = hình chiếu' },
        body: {
          en: 'The dot product measures how much vector v aligns with u. Zero means perfectly perpendicular (90°).',
          vi: 'Tích vô hướng đo độ cùng chiều của v chiếu lên u. Bằng 0 nghĩa là hai vector vuông góc 90°.',
        },
        applyState: () => useSdStore.getState().setMode('dot'),
      },
      {
        id: 'sd-st-2',
        title: { en: '2. Span builds space', vi: '2. Bao tuyến tính' },
        body: {
          en: 'Linear combinations c₁u + c₂v reach every point in their span plane — or collapse to a line if parallel.',
          vi: 'Tổ hợp tuyến tính c₁u + c₂v phủ kín mặt phẳng — hoặc tụ lại thành một đường nếu 2 vector song song.',
        },
        applyState: () => useSdStore.getState().setMode('span'),
      },
    ],
  },

  'change-of-basis': {
    subscribe: (listener) => useCbStore.subscribe(listener),
    storySteps: [
      {
        id: 'cb-st-1',
        title: { en: '1. Same map, new lens', vi: '1. Cùng ánh xạ, hệ trục mới' },
        body: {
          en: 'P⁻¹AP takes a vector written in basis B, translates to standard coords (P), applies A, then translates back (P⁻¹).',
          vi: 'P⁻¹AP nhận vector theo cơ sở B, dịch về chuẩn (P), nhân A, rồi dịch ngược lại cơ sở B (P⁻¹).',
        },
      },
    ],
  },

  'gram-schmidt': {
    subscribe: (listener) => useGsStore.subscribe(listener),
    storySteps: [
      {
        id: 'gs-st-1',
        title: { en: '1. Normalize first vector', vi: '1. Chuẩn hóa vector đầu' },
        body: { en: 'Pick v₁ and scale it to length 1 to lock in your first unit axis e₁.', vi: 'Chuẩn hóa v₁ về độ dài 1 để tạo trục đơn vị đầu tiên e₁.' },
        applyState: () => useGsStore.getState().setStep(1),
      },
      {
        id: 'gs-st-2',
        title: { en: '2. Subtract shadow', vi: '2. Trừ bỏ phần bóng chiếu' },
        body: { en: 'Subtract the projection of v₂ onto e₁ — the leftover component is strictly perpendicular!', vi: 'Trừ hình chiếu của v₂ lên e₁ — phần dư còn lại vuông góc tuyệt đối với e₁!' },
        applyState: () => useGsStore.getState().setStep(2),
      },
    ],
  },

  'subspaces-least-squares': {
    subscribe: (listener) => useLsqStore.subscribe(listener),
    storySteps: [
      {
        id: 'lsq-st-1',
        title: { en: '1. Best fit projection', vi: '1. Hình chiếu khớp tốt nhất' },
        body: {
          en: 'No straight line passes through all noisy points, so least squares drops a perpendicular shadow to minimize total squared error.',
          vi: 'Không đường thẳng nào đi qua mọi điểm nhiễu, nên bình phương tối tiểu chọn bóng chiếu vuông góc để tổng bình phương sai số nhỏ nhất.',
        },
      },
    ],
  },

  'jordan-cayley-hamilton': {
    subscribe: (listener) => useJchStore.subscribe(listener),
    storySteps: [
      {
        id: 'jch-st-1',
        title: { en: '1. Repeated λ + shear', vi: '1. Trị riêng kép + trượt' },
        body: {
          en: 'With shear ≠ 0 and λ₁ = λ₂, the matrix cannot diagonalize — Aᵏ grows with an extra k·λᵏ⁻¹ term!',
          vi: 'Khi shear ≠ 0 và λ₁ = λ₂, ma trận không chéo hóa được — Aᵏ mọc thêm số hạng k·λᵏ⁻¹!',
        },
        applyState: () => tweenStoreFields(useJchStore, { l1: 0.9, l2: 0.9, shear: 0.6, k: 6 }, { key: 'jordan-cayley-hamilton' }),
      },
      {
        id: 'jch-st-2',
        title: { en: '2. Zero shear = diagonal', vi: '2. Tắt trượt = chéo hóa' },
        body: {
          en: 'Setting shear = 0 removes the coupling so Aᵏ simply raises each diagonal entry to the k-th power.',
          vi: 'Đặt shear = 0 xóa phần trượt giúp Aᵏ chỉ đơn thuần nâng lũy thừa trên đường chéo.',
        },
        applyState: () => tweenStoreFields(useJchStore, { shear: 0 }, { key: 'jordan-cayley-hamilton' }),
      },
    ],
  },
}
