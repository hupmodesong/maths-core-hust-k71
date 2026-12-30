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
import { useVsStore, evaluateSubspaceAxioms } from '../../modules/linear-core/VectorSpacesSubspacesModule'
import { useEucStore, computeEucMetrics } from '../../modules/linear-core/EuclideanInnerProductModule'
import { useOrthProjStore, computeProj2D } from '../../modules/linear-core/OrthogonalProjectionComplementModule'
import { useSpecStore, eigenSym2x2 } from '../../modules/linear-core/SpectralOrthogonalDiagModule'
import { useBilinearStore, computeInertia } from '../../modules/linear-core/BilinearFormsInertiaModule'
import { useDualStore } from '../../modules/linear-core/DualSpaceAnnihilatorModule'
import { useNormStore } from '../../modules/linear-core/MatrixNormsConditioningModule'
import { useOgStore } from '../../modules/linear-core/OrthogonalGroupRotationsModule'
import { useLuStore, computeCholesky3x3 } from '../../modules/linear-core/LuCholeskyDecompModule'
import {
  useSmbStore,
  classifyMapping,
  computePreimageRoots,
} from '../../modules/linear-core/SetsMappingsBijectionsModule'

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
        return `Collapsed! det(A) ≈ ${det.toFixed(2)} (rank ${rank}/${st.dim}): space gets squished flat along ker(A).`
      }
      return `Area/volume scales by ${Math.abs(det).toFixed(2)}× (${det < 0 ? 'orientation flipped' : 'orientation kept'}).`
    },
    storySteps: [
      {
        id: 'lt-st-1',
        title: '1. Columns are destinations',
        highlightTermId: 'lt-a1',
        body: 'Matrix columns tell you where î (sky) and ĵ (amber) land. Drag either arrow to warp the whole grid!',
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
        title: '2. Rotation keeps area = 1',
        highlightTermId: 'lt-A',
        body: 'A 45° rotation changes directions without stretching any square, so det(A) = 1.',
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
        title: '3. Singular collapse (det = 0)',
        body: 'When column 2 becomes a multiple of column 1, the entire 2D plane flattens onto a 1D line Im(A)!',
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
        title: 'Collapse the 2D plane',
        goal: 'Drag î or ĵ (or edit matrix A) until |det(A)| < 0.08 so the plane collapses to a line.',
        hint: 'Make column 2 parallel to column 1 (for example, both pointing along the same line).',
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
              ? `Singular! |det(A)| = ${d.toFixed(3)}`
              : `|det(A)| = ${d.toFixed(2)} — line up the two columns.`,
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
          ? 'upward bowl (unique minimum)'
          : l1 < 0 && l2 < 0
            ? 'downward cap (maximum)'
            : l1 * l2 < 0
              ? 'saddle surface (opposite curvatures)'
              : 'degenerate trough (zero eigenvalue)'
      return `λ₁ = ${l1.toFixed(2)}, λ₂ = ${l2.toFixed(2)} → ${shape}.`
    },
    storySteps: [
      {
        id: 'eq-st-1',
        title: '1. Positive definite cup',
        highlightTermId: 'eq-lam',
        body: 'Both eigenvalues are positive, so every direction curves upward into an elliptic bowl.',
        applyState: () =>
          tweenMatrix2(useEigenQuadStore.getState().matrix, [[2, 0], [0, 1]], 'eigen-quadratic', (m) =>
            useEigenQuadStore.getState().setMatrix(m),
          ),
      },
      {
        id: 'eq-st-2',
        title: '2. Off-diagonal tilt',
        highlightTermId: 'eq-v',
        body: 'Adding b ≠ 0 tilts the ellipse, yet for a symmetric matrix the eigenvectors remain 90° apart.',
        applyState: () =>
          tweenMatrix2(useEigenQuadStore.getState().matrix, [[1.5, 0.8], [0.8, 1.5]], 'eigen-quadratic', (m) =>
            useEigenQuadStore.getState().setMatrix(m),
          ),
      },
      {
        id: 'eq-st-3',
        title: '3. Saddle point',
        body: 'Opposite signs (λ₁ > 0, λ₂ < 0) curve up along one axis and down along the perpendicular axis.',
        applyState: () =>
          tweenMatrix2(useEigenQuadStore.getState().matrix, [[1.2, 0.5], [0.5, -1.2]], 'eigen-quadratic', (m) =>
            useEigenQuadStore.getState().setMatrix(m),
          ),
      },
    ],
    challenges: [
      {
        id: 'ch-eq-saddle',
        title: 'Build a saddle surface',
        goal: 'Adjust matrix A so its symmetric part has λ₁ > 0 and λ₂ < 0 (det < 0).',
        hint: 'Set one diagonal entry negative, or make the off-diagonal coupling b larger than √(ac).',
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
              ? `Saddle created! det(A_sym) = ${det.toFixed(2)}`
              : `det(A_sym) = ${det.toFixed(2)} — push below 0.`,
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
        'Stage 0: untouched unit circle.',
        'Stage 1: Vᵀ rotates input space to align with principal axes.',
        `Stage 2: Σ stretches axes by σ₁ = ${svd.S[0].toFixed(2)} and σ₂ = ${svd.S[1].toFixed(2)}.`,
        'Stage 3: U rotates the ellipse into final position A.',
      ]
      return names[stage] ?? names[3]
    },
    storySteps: [
      {
        id: 'svd-st-0',
        title: '0. Unit circle',
        body: 'Start with a unit circle of input vectors.',
        applyState: () => useSvdStore.getState().setField({ stage: 0 }),
      },
      {
        id: 'svd-st-1',
        title: '1. Rotate Vᵀ',
        body: 'Vᵀ turns the special perpendicular vectors v₁, v₂ onto the x/y axes.',
        applyState: () => useSvdStore.getState().setField({ stage: 1 }),
      },
      {
        id: 'svd-st-2',
        title: '2. Stretch Σ',
        body: 'Diagonal matrix Σ scales cleanly along x by σ₁ and y by σ₂ — no shearing!',
        applyState: () => useSvdStore.getState().setField({ stage: 2 }),
      },
      {
        id: 'svd-st-3',
        title: '3. Rotate U',
        body: 'Finally U rotates the stretched ellipse onto the exact output of A.',
        applyState: () => useSvdStore.getState().setField({ stage: 3 }),
      },
    ],
  },

  'gaussian-rref': {
    subscribe: (listener) => useRrefStore.subscribe(listener),
    storySteps: [
      {
        id: 'rref-st-1',
        title: '1. Start system',
        body: 'Step through row operations: shears keep volume unchanged, swaps flip sign, scales multiply det.',
        applyState: () => useRrefStore.getState().setStepIdx(0),
      },
      {
        id: 'rref-st-2',
        title: '2. First reduction',
        body: 'Each elimination step simplifies the equations while keeping the exact same intersection point!',
        applyState: () => useRrefStore.getState().setStepIdx(1),
      },
    ],
  },

  'span-dot-duality': {
    subscribe: (listener) => useSdStore.subscribe(listener),
    storySteps: [
      {
        id: 'sd-st-1',
        title: '1. Dot = projection',
        body: 'The dot product measures how much vector v aligns with u. Zero means perfectly perpendicular (90°).',
        applyState: () => useSdStore.getState().setMode('dot'),
      },
      {
        id: 'sd-st-2',
        title: '2. Span builds space',
        body: 'Linear combinations c₁u + c₂v reach every point in their span plane — or collapse to a line if parallel.',
        applyState: () => useSdStore.getState().setMode('span'),
      },
    ],
  },

  'change-of-basis': {
    subscribe: (listener) => useCbStore.subscribe(listener),
    storySteps: [
      {
        id: 'cb-st-1',
        title: '1. Same map, new lens',
        body: 'P⁻¹AP takes a vector written in basis B, translates to standard coords (P), applies A, then translates back (P⁻¹).',
      },
    ],
  },

  'gram-schmidt': {
    subscribe: (listener) => useGsStore.subscribe(listener),
    storySteps: [
      {
        id: 'gs-st-1',
        title: '1. Normalize first vector',
        body: 'Pick v₁ and scale it to length 1 to lock in your first unit axis e₁.',
        applyState: () => useGsStore.getState().setStep(1),
      },
      {
        id: 'gs-st-2',
        title: '2. Subtract shadow',
        body: 'Subtract the projection of v₂ onto e₁ — the leftover component is strictly perpendicular!',
        applyState: () => useGsStore.getState().setStep(2),
      },
    ],
  },

  'subspaces-least-squares': {
    subscribe: (listener) => useLsqStore.subscribe(listener),
    storySteps: [
      {
        id: 'lsq-st-1',
        title: '1. Best fit projection',
        body: 'No straight line passes through all noisy points, so least squares drops a perpendicular shadow to minimize total squared error.',
      },
    ],
  },

  'jordan-cayley-hamilton': {
    subscribe: (listener) => useJchStore.subscribe(listener),
    storySteps: [
      {
        id: 'jch-st-1',
        title: '1. Repeated λ + shear',
        body: 'With shear ≠ 0 and λ₁ = λ₂, the matrix cannot diagonalize — Aᵏ grows with an extra k·λᵏ⁻¹ term!',
        applyState: () => tweenStoreFields(useJchStore, { l1: 0.9, l2: 0.9, shear: 0.6, k: 6 }, { key: 'jordan-cayley-hamilton' }),
      },
      {
        id: 'jch-st-2',
        title: '2. Zero shear = diagonal',
        body: 'Setting shear = 0 removes the coupling so Aᵏ simply raises each diagonal entry to the k-th power.',
        applyState: () => tweenStoreFields(useJchStore, { shear: 0 }, { key: 'jordan-cayley-hamilton' }),
      },
    ],
  },

  'sets-mappings-bijections': {
    subscribe: (listener) => useSmbStore.subscribe(listener),
    liveNarration: () => {
      const st = useSmbStore.getState()
      if (st.mode === 'sets') {
        const d = Math.hypot(st.bx - st.ax, st.by - st.ay)
        const rel = d >= 2.98 ? 'disjoint (A ∩ B = ∅)' : d < 0.12 ? 'coincident (A = B)' : 'overlapping'
        return `Circles A and B are ${rel} (op: ${st.setOp}).`
      }
      const meta = classifyMapping(st.mapId)
      const hits = computePreimageRoots(st.mapId, st.probeY).length
      return `${meta.label}: ${hits} preimage hit(s) at y₀ = ${st.probeY.toFixed(2)} (${meta.bijective ? 'bijective' : meta.injective ? 'injective only' : meta.surjective ? 'surjective only' : 'neither'}).`
    },
    storySteps: [
      {
        id: 'smb-st-1',
        title: '1. Quadratic fails both tests',
        body: 'y = 0.5(x−1)² − 1.2 hits y₀ twice above −1.2 (not injective) and zero times below −1.2 (not surjective).',
        applyState: () =>
          tweenStoreFields(useSmbStore, { mode: 'mappings', mapId: 'quadratic', showInverseFold: false, foldT: 0, probeY: 0.4 }, { key: 'smb' }),
      },
      {
        id: 'smb-st-2',
        title: '2. Bijective cubic admits f⁻¹',
        body: 'Every horizontal line hits 0.35x³ + 0.55x once, so folding across y = x produces a genuine inverse function.',
        applyState: () =>
          tweenStoreFields(useSmbStore, { mode: 'mappings', mapId: 'bijective', showInverseFold: true, foldT: 1, probeY: 0.6 }, { key: 'smb' }),
      },
      {
        id: 'smb-st-3',
        title: '3. Surjective-only wave',
        body: '0.35x³ − 1.3x covers all of ℝ yet hits y₀ = 0 three times.',
        applyState: () =>
          tweenStoreFields(useSmbStore, { mode: 'mappings', mapId: 'surjective-only', showInverseFold: false, foldT: 0, probeY: 0 }, { key: 'smb' }),
      },
      {
        id: 'smb-st-4',
        title: '4. Symmetric difference A △ B',
        body: 'Watch A △ B shade everything inside exactly one of the two sets as circle B glides into A.',
        applyState: () =>
          tweenStoreFields(useSmbStore, { mode: 'sets', setOp: 'symdiff', ax: -0.8, ay: 0, bx: 0.8, by: 0 }, { key: 'smb' }),
      },
    ],
    challenges: [
      {
        id: 'ch-smb-bijective',
        title: 'Find a bijective map & fold f⁻¹',
        goal: 'Switch from the quadratic map to a bijective function and fold its inverse across y = x.',
        hint: 'Pick 0.35x³ + 0.55x and click Fold f ↔ f⁻¹ across y = x.',
        setup: () =>
          useSmbStore.getState().setField({ mode: 'mappings', mapId: 'quadratic', showInverseFold: false, foldT: 0 }),
        check: () => {
          const st = useSmbStore.getState()
          const meta = classifyMapping(st.mapId)
          const ok = st.mode === 'mappings' && meta.bijective && st.foldT >= 0.9
          return {
            passed: ok,
            progress: !meta.bijective ? 0.2 : Math.max(0.4, Math.min(1, st.foldT)),
            status: !meta.bijective ? 'Not bijective yet' : ok ? 'Bijective & f⁻¹ unfolded!' : 'Now fold f ↔ f⁻¹',
          }
        },
        solve: () =>
          useSmbStore.getState().setField({ mode: 'mappings', mapId: 'bijective', showInverseFold: true, foldT: 1 }),
      },
    ],
  },

  'vector-spaces-subspaces': {
    subscribe: (listener) => useVsStore.subscribe(listener),
    liveNarration: () => {
      const st = useVsStore.getState()
      const ax = evaluateSubspaceAxioms(st)
      if (st.preset === 'grassmann-3d') {
        return `dim(U + W) = 2 + 2 − ${ax.dimInter} = ${ax.dimSum}.`
      }
      return ax.isSubspace
          ? 'Valid subspace: 0 ∈ W, u + v ∈ W, and c·u ∈ W all hold.'
          : 'Not a subspace: at least one closure axiom or 0 ∈ W fails.'
    },
    storySteps: [
      {
        id: 'vs-st-1',
        title: '1. Line through origin',
        body: 'A line through 0 traps both u + v and c·u on the same line forever — it is a genuine 1D subspace.',
        applyState: () => useVsStore.getState().applyPreset('line-origin'),
      },
      {
        id: 'vs-st-2',
        title: '2. Shifted line fails 0 ∈ W',
        body: 'Shift the line off the origin by c₀ ≠ 0 and both the zero test and addition closure fail immediately.',
        applyState: () => useVsStore.getState().applyPreset('affine-line'),
      },
      {
        id: 'vs-st-3',
        title: '3. First quadrant fails c < 0',
        body: 'Closed under addition, yet multiplying by c = −1 flips u right out of the quadrant!',
        applyState: () => useVsStore.getState().applyPreset('first-quadrant'),
      },
      {
        id: 'vs-st-4',
        title: '4. Grassmann in 3D',
        body: 'Two distinct planes through the origin intersect in a 1D line, so dim(U + W) = 2 + 2 − 1 = 3.',
        applyState: () => {
          useVsStore.getState().applyPreset('grassmann-3d')
          tweenStoreFields(useVsStore, { planeAngleDeg: 58 }, { key: 'vs' })
        },
      },
    ],
    challenges: [
      {
        id: 'ch-vs-grassmann-coplanar',
        title: 'Collapse Grassmann intersection',
        goal: 'Switch to Grassmann 3D and rotate the plane angle until U = W so dim(U + W) = 2.',
        hint: 'Scrub ∠(U, W) down below 4°.',
        setup: () => useVsStore.getState().applyPreset('grassmann-3d'),
        check: () => {
          const st = useVsStore.getState()
          const ax = evaluateSubspaceAxioms(st)
          const ok = st.preset === 'grassmann-3d' && ax.dimSum === 2
          return {
            passed: ok,
            progress: st.preset === 'grassmann-3d' ? 1 - Math.min(1, st.planeAngleDeg / 60) : 0,
            status: st.preset !== 'grassmann-3d' ? 'Select Grassmann 3D first' : `dim(U + W) = ${ax.dimSum}`,
          }
        },
        solve: () => {
          useVsStore.getState().applyPreset('grassmann-3d')
          useVsStore.getState().setField({ planeAngleDeg: 0 })
        },
      },
    ],
  },

  'euclidean-inner-product': {
    subscribe: (listener) => useEucStore.subscribe(listener),
    liveNarration: () => {
      const st = useEucStore.getState()
      if (st.mode === 'l2') {
        return 'Compare monomials (1, x²) against Legendre polynomials (P₀, P₂) on [−1, 1].'
      }
      const m = computeEucMetrics(st)
      return m.isSPD
          ? `⟨u, v⟩_G = ${m.ip.toFixed(2)}, θ_G = ${m.angleDeg.toFixed(1)}° (ellipse is the G-unit circle).`
          : 'Invalid Gram matrix G: Sylvester condition failed!'
    },
    storySteps: [
      {
        id: 'euc-st-1',
        title: '1. Weighted Euclidean metric',
        body: 'Scaling g₁₁ and g₂₂ stretches the unit circle into an ellipse and bends what counts as a 90° angle.',
        applyState: () =>
          tweenStoreFields(useEucStore, { mode: 'metric', g11: 2.5, g12: 0, g22: 0.6 }, { key: 'euc' }),
      },
      {
        id: 'euc-st-2',
        title: '2. Tilted SPD Gram matrix',
        body: 'Off-diagonal g₁₂ ≠ 0 couples coordinates while det(G) > 0 keeps every nonzero vector positive-length.',
        applyState: () =>
          tweenStoreFields(useEucStore, { mode: 'metric', g11: 2, g12: 1, g22: 2 }, { key: 'euc' }),
      },
      {
        id: 'euc-st-3',
        title: '3. Orthogonal functions in L²',
        body: 'Legendre P₁(x) and P₂(x) integrate to exact zero because positive and negative lobes balance symmetrically.',
        applyState: () => useEucStore.getState().setField({ mode: 'l2', fId: 'p1', gId: 'p2' }),
      },
    ],
    challenges: [
      {
        id: 'ch-euc-ortho-g',
        title: 'Make u and v G-orthogonal',
        goal: 'In Metric (ℝ², G) mode with a tilted SPD matrix, drag v until |⟨u, v⟩_G| < 0.08.',
        hint: 'Drop v straight onto the emerald dashed u⊥ (G) line.',
        setup: () => useEucStore.getState().setField({ mode: 'metric', g11: 2, g12: 1, g22: 2, ux: 1.4, uy: 0.4, vx: 0.8, vy: 1.1 }),
        check: () => {
          const st = useEucStore.getState()
          const m = computeEucMetrics(st)
          const ok = st.mode === 'metric' && m.isSPD && Math.abs(m.ip) < 0.08
          return {
            passed: ok,
            progress: m.isSPD ? 1 - Math.min(1, Math.abs(m.ip) / 2.5) : 0,
            status: `⟨u, v⟩_G = ${m.ip.toFixed(2)}`,
          }
        },
        solve: () => useEucStore.getState().setField({ mode: 'metric', g11: 2, g12: 1, g22: 2, ux: 1.4, uy: 0.4, vx: -1.1, vy: 1.6 }),
      },
    ],
  },

  'orthogonal-projection-complement': {
    subscribe: (listener) => useOrthProjStore.subscribe(listener),
    liveNarration: () => {
      const st = useOrthProjStore.getState()
      if (st.dim === 3) {
        return '3D orthogonal decomposition: V = W (plane) ⊕ W⊥ (normal line).'
      }
      const p = computeProj2D(st.ax, st.ay, st.bx, st.by)
      return `dist(b, W) = ${p.dist.toFixed(2)} and ‖p‖² + ‖e‖² = ‖b‖² always holds.`
    },
    storySteps: [
      {
        id: 'op-st-1',
        title: '1. Orthogonal split b = p + e',
        body: 'Dropping a perpendicular onto W produces the unique closest vector p = Pb and error e ∈ W⊥.',
        applyState: () =>
          tweenStoreFields(useOrthProjStore, { dim: 2, ax: 2, ay: 0.9, bx: 1.2, by: 2.1, showReflection: false }, { key: 'op' }),
      },
      {
        id: 'op-st-2',
        title: '2. Orthogonal reflection',
        body: 'R = 2P − I mirrors b across W by keeping p and negating the orthogonal error e.',
        applyState: () =>
          tweenStoreFields(useOrthProjStore, { dim: 2, showReflection: true }, { key: 'op' }),
      },
      {
        id: 'op-st-3',
        title: '3. Projection onto a 3D plane',
        body: 'In ℝ³, a 2D plane W and its 1D normal line W⊥ satisfy dim W + dim W⊥ = 3.',
        applyState: () =>
          tweenStoreFields(useOrthProjStore, { dim: 3, bx: 1.4, by: 1.2, bz: 1.9, showReflection: true }, { key: 'op' }),
      },
    ],
    challenges: [
      {
        id: 'ch-op-zero-proj',
        title: 'Drop b into W⊥',
        goal: 'In 2D mode, drag b onto the dashed complement line W⊥ until ‖p‖ < 0.12.',
        hint: 'Make b perpendicular to a so aᵀb = 0.',
        setup: () => useOrthProjStore.getState().setField({ dim: 2, ax: 2, ay: 1, bx: 1.4, by: 1.5 }),
        check: () => {
          const st = useOrthProjStore.getState()
          const p = computeProj2D(st.ax, st.ay, st.bx, st.by)
          const ok = st.dim === 2 && p.projNorm < 0.12
          return {
            passed: ok,
            progress: 1 - Math.min(1, p.projNorm / 2),
            status: `‖p‖ = ${p.projNorm.toFixed(2)}`,
          }
        },
        solve: () => useOrthProjStore.getState().setField({ dim: 2, ax: 2, ay: 1, bx: -1, by: 2 }),
      },
    ],
  },

  'spectral-orthogonal-diag': {
    subscribe: (listener) => useSpecStore.subscribe(listener),
    liveNarration: () => {
      const st = useSpecStore.getState()
      const eig = eigenSym2x2(st.a, st.b, st.c)
      return `${eig.kind}: eigenvalues λ₁ = ${eig.l1.toFixed(2)}, λ₂ = ${eig.l2.toFixed(2)}.`
    },
    storySteps: [
      {
        id: 'sp-st-1',
        title: '1. Orthogonal eigenaxes',
        body: 'Symmetric matrices never twist eigenvectors off 90°: A(S¹) is an ellipse aligned exactly with q₁ ⊥ q₂.',
        applyState: () =>
          tweenStoreFields(useSpecStore, { a: 2.2, b: 0.9, c: 1.1, thetaDeg: 35, animMode: 'rayleigh' }, { key: 'spec' }),
      },
      {
        id: 'sp-st-2',
        title: '2. Indefinite saddle signs',
        body: 'When λ₁ > 0 and λ₂ < 0, the Rayleigh quotient crosses zero along two null directions.',
        applyState: () =>
          tweenStoreFields(useSpecStore, { a: 1.6, b: 1.2, c: -0.9, thetaDeg: 20, animMode: 'rayleigh' }, { key: 'spec' }),
      },
      {
        id: 'sp-st-3',
        title: '3. Projection spectrum {0, 1}',
        body: 'A rank-1 orthogonal projector collapses one eigenaxis to λ₂ = 0 and preserves the other at λ₁ = 1.',
        applyState: () =>
          tweenStoreFields(useSpecStore, { a: 0.5, b: 0.5, c: 0.5, thetaDeg: 45, animMode: 'rayleigh' }, { key: 'spec' }),
      },
    ],
    challenges: [
      {
        id: 'ch-sp-rayleigh-max',
        title: 'Maximize the Rayleigh quotient',
        goal: 'Scrub θ until x(θ) aligns with q₁ so xᵀAx reaches within 0.03 of λ₁.',
        hint: 'Line up the white unit arrow with the green λ₁q₁ axis.',
        setup: () => useSpecStore.getState().setField({ a: 2.2, b: 0.9, c: 1.1, thetaDeg: 115 }),
        check: () => {
          const st = useSpecStore.getState()
          const eig = eigenSym2x2(st.a, st.b, st.c)
          const th = (st.thetaDeg * Math.PI) / 180
          const cx = Math.cos(th)
          const cy = Math.sin(th)
          const r = cx * (st.a * cx + st.b * cy) + cy * (st.b * cx + st.c * cy)
          const gap = Math.abs(eig.l1 - r)
          return {
            passed: gap < 0.03,
            progress: Math.abs(eig.l1 - eig.l2) < 1e-6 ? 1 : Math.max(0, 1 - gap / (eig.l1 - eig.l2)),
            status: `R_A = ${r.toFixed(2)} (target λ₁ = ${eig.l1.toFixed(2)})`,
          }
        },
        solve: () => {
          const st = useSpecStore.getState()
          const eig = eigenSym2x2(st.a, st.b, st.c)
          const deg = Math.round((((Math.atan2(eig.q1[1], eig.q1[0]) * 180) / Math.PI) + 360) % 360)
          st.setField({ thetaDeg: deg })
        },
      },
    ],
  },

  'bilinear-forms-inertia': {
    subscribe: (listener) => useBilinearStore.subscribe(listener),
    liveNarration: () => {
      const st = useBilinearStore.getState()
      const sig = computeInertia(st.a, st.b, st.c).sig
      return `Signature (p, q, r) = ${sig} stays locked under every invertible P.`
    },
    storySteps: [
      {
        id: 'bf-st-1',
        title: '1. Hyperbola & principal axes',
        body: 'Signature (1, 1, 0) splits ℝ² into blue positive and red negative zones separated by the null cone q = 0. Watch rotT rotate out the cross term!',
        applyState: () =>
          tweenStoreFields(useBilinearStore, { viewMode: 'canonical', a: 1.5, b: 0.8, c: -0.5, rotT: 1, applyCongruence: false }, { key: 'bf' }),
      },
      {
        id: 'bf-st-2',
        title: '2. Congruence preserves inertia',
        body: 'Switching to PᵀAP shears the conic while locking Sylvester’s counts of +, −, and 0 signs.',
        applyState: () =>
          tweenStoreFields(useBilinearStore, { viewMode: 'congruence', applyCongruence: true }, { key: 'bf' }),
      },
    ],
  },

  'dual-space-annihilator': {
    subscribe: (listener) => useDualStore.subscribe(listener),
    liveNarration: () => {
      const st = useDualStore.getState()
      const val = st.c1 * st.vx + st.c2 * st.vy
      return `φ(v) = ${val.toFixed(2)} — count how many level lines v crosses from ker(φ).`
    },
    storySteps: [
      {
        id: 'du-st-1',
        title: '1. Level-line evaluation',
        body: 'Drag v across parallel lines to see φ(v) step cleanly across integer values.',
        applyState: () => tweenStoreFields(useDualStore, { c1: 1, c2: 0.6, vx: 1.6, vy: 1.4 }, { key: 'dual' }),
      },
      {
        id: 'du-st-2',
        title: '2. Double covector density',
        body: 'Multiplying φ by 2 packs the contour lines twice as tightly, doubling φ(v).',
        applyState: () => tweenStoreFields(useDualStore, { c1: 2, c2: 1.2 }, { key: 'dual' }),
      },
    ],
  },

  'matrix-norms-conditioning': {
    subscribe: (listener) => useNormStore.subscribe(listener),
    storySteps: [
      {
        id: 'mn-st-1',
        title: '1. Compare unit balls',
        body: 'L₁ forms a diamond, L₂ a circle, and L∞ a square — all equivalent up to constants.',
        applyState: () => useNormStore.getState().setField({ normKind: 'l1' }),
      },
      {
        id: 'mn-st-2',
        title: '2. Noise explosion',
        body: 'When A squashes space steeply (large κ), a tiny yellow Δb explodes into a huge red Δx.',
        applyState: () => tweenStoreFields(useNormStore, { normKind: 'l2', a: 1, b: 1, c: 1, d: 1.07 }, { key: 'norm' }),
      },
    ],
  },

  'orthogonal-group-rotations': {
    subscribe: (listener) => useOgStore.subscribe(listener),
    storySteps: [
      {
        id: 'og-st-1',
        title: '1. Orthogonal rotation (det +1)',
        body: 'QᵀQ = I with det(Q) = +1 keeps the F-flag upright, lengths = 1, and right angles exact.',
        applyState: () => tweenStoreFields(useOgStore, { isReflection: false, thetaDeg: 55 }, { key: 'og' }),
      },
      {
        id: 'og-st-2',
        title: '2. Orthogonal reflection (det −1)',
        body: 'det(Q) = −1 preserves lengths and 90° angles while mirroring the F-flag across the λ = +1 axis.',
        applyState: () => tweenStoreFields(useOgStore, { isReflection: true, thetaDeg: 55 }, { key: 'og' }),
      },
    ],
  },

  'lu-cholesky-decomp': {
    subscribe: (listener) => useLuStore.subscribe(listener),
    liveNarration: () => {
      const m = useLuStore.getState().matrix
      const chol = computeCholesky3x3(m)
      return chol.isSPD
          ? `SPD verified (Δ₁, Δ₂, Δ₃ > 0): both A = LU and Cholesky A = LLᵀ exist.`
          : chol.symmetric
            ? 'Symmetric, yet not positive definite — Cholesky requires all leading minors > 0.'
            : 'Non-symmetric matrix: use A = LU (or PA = LU when a pivot vanishes).'
    },
    storySteps: [
      {
        id: 'lu-st-1',
        title: '1. SPD Cholesky factorization',
        body: 'All three leading minors are positive, so A factors cleanly as A = LLᵀ in half the flops of LU.',
        applyState: () => useLuStore.getState().applyPreset('spd'),
      },
      {
        id: 'lu-st-2',
        title: '2. Zero pivot requires PA = LU',
        body: 'When u₁₁ = 0, unpivoted LU halts immediately and requires a row permutation P.',
        applyState: () => useLuStore.getState().applyPreset('zeroPivot'),
      },
    ],
    challenges: [
      {
        id: 'ch-lu-make-spd',
        title: 'Restore Cholesky SPD existence',
        goal: 'Starting from Zero Pivot, restore positive diagonal dominance or select an SPD preset so A = LLᵀ exists.',
        hint: 'Select SPD Tridiagonal (Cholesky) or make A symmetric with positive minors Δ₁, Δ₂, Δ₃ > 0.',
        setup: () => useLuStore.getState().applyPreset('zeroPivot'),
        check: () => {
          const chol = computeCholesky3x3(useLuStore.getState().matrix)
          return {
            passed: chol.ok && chol.isSPD,
            progress: chol.isSPD ? 1 : chol.symmetric ? 0.5 : 0.1,
            status: chol.isSPD ? 'A = LLᵀ ready' : !chol.symmetric ? 'Matrix not symmetric' : 'Minors must all be > 0',
          }
        },
        solve: () => useLuStore.getState().applyPreset('spd'),
      },
    ],
  },
}
