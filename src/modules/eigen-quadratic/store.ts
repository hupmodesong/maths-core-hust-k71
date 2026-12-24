import { create } from 'zustand'
import type { Matrix } from '../../math/linearAlgebra'
import type { MathPreset } from '../../types/curriculum'

export interface EigenQuadPresetState {
  matrix: Matrix
}

export const EIGEN_QUAD_PRESETS: MathPreset<EigenQuadPresetState>[] = [
  {
    id: 'eq-cup',
    label: 'Positive Definite Cup (λ₁=2, λ₂=1)',
    tier: 'starter',
    description: 'Both eigenvalues > 0: upward bowl with elliptic level curves and a unique global minimum.',
    state: {
      matrix: [
        [2, 0],
        [0, 1],
      ],
    },
  },
  {
    id: 'eq-rotated-ellipse',
    label: 'Tilted Symmetric Ellipse (b ≠ 0)',
    tier: 'standard',
    description: 'Off-diagonal coupling tilts the principal axes; eigenvectors remain perpendicular.',
    state: {
      matrix: [
        [1.5, 0.8],
        [0.8, 1.5],
      ],
    },
  },
  {
    id: 'eq-saddle',
    label: 'Hyperbolic Saddle (λ₁ > 0, λ₂ < 0)',
    tier: 'standard',
    description: 'Opposite-sign eigenvalues curve upward along v₁ and downward along v₂.',
    state: {
      matrix: [
        [1.2, 0.5],
        [0.5, -1.2],
      ],
    },
  },
  {
    id: 'eq-trough',
    label: 'Parabolic Trough (λ₂ = 0, det = 0)',
    tier: 'edge',
    description: 'Zero eigenvalue creates a flat valley floor of infinitely many minima along ker(A).',
    state: {
      matrix: [
        [1, 1],
        [1, 1],
      ],
    },
  },
  {
    id: 'eq-defective',
    label: 'Defective Shear (Non-Symmetric)',
    tier: 'edge',
    description: 'A has repeated λ=1 with only 1 eigenvector, while q(x)=xᵀAx depends on ½(A+Aᵀ).',
    state: {
      matrix: [
        [1, 1.4],
        [0, 1],
      ],
    },
  },
  {
    id: 'eq-complex-rot',
    label: 'Rotation Matrix (Complex Eigenvalues)',
    tier: 'edge',
    description: 'A has λ = cosθ ± i sinθ (pure rotation, no real eigenvectors), while A_sym = (cosθ)I.',
    state: {
      matrix: [
        [0.6, -0.8],
        [0.8, 0.6],
      ],
    },
  },
]

interface EigenQuadStore {
  matrix: Matrix
  viewMode: 'split' | '3d' | '2d' | 'bilinear'
  thetaU: number
  thetaV: number
  activePresetId: string
  setMatrix: (m: Matrix) => void
  setViewMode: (v: 'split' | '3d' | '2d' | 'bilinear') => void
  setAngles: (tu: number, tv: number) => void
  applyPreset: (p: MathPreset<EigenQuadPresetState>) => void
}

export const useEigenQuadStore = create<EigenQuadStore>((set) => ({
  matrix: EIGEN_QUAD_PRESETS[0].state.matrix,
  viewMode: 'split',
  thetaU: 0.4,
  thetaV: 1.9,
  activePresetId: EIGEN_QUAD_PRESETS[0].id,
  setMatrix: (matrix) => set({ matrix, activePresetId: '' }),
  setViewMode: (viewMode) => set({ viewMode }),
  setAngles: (thetaU, thetaV) => set({ thetaU, thetaV }),
  applyPreset: (p) =>
    set({
      matrix: p.state.matrix.map((r) => [...r]),
      activePresetId: p.id,
    }),
}))
