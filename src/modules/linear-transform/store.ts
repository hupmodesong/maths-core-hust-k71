import { create } from 'zustand'
import type { Matrix } from '../../math/linearAlgebra'
import type { MathPreset } from '../../types/curriculum'

export interface LinearTransformPresetState {
  dim: 2 | 3
  matrix2: Matrix
  matrix3: Matrix
  pictureMode: 'column' | 'row'
}

export const LINEAR_TRANSFORM_PRESETS: MathPreset<LinearTransformPresetState>[] = [
  {
    id: 'lt-stretch',
    label: '2D Stretch & Shear (Standard)',
    tier: 'starter',
    description: 'Non-singular 2x2 transformation: full rank 2, area scales by |det(A)|.',
    state: {
      dim: 2,
      matrix2: [
        [1.5, 0.5],
        [0, 1.2],
      ],
      matrix3: [
        [1.4, 0.3, 0],
        [0, 1.1, 0],
        [0, 0, 1],
      ],
      pictureMode: 'column',
    },
  },
  {
    id: 'lt-rot45',
    label: '2D 45° Rotation (Complex Eigenvalues)',
    tier: 'standard',
    description: 'Preserves lengths and area (det = 1); zero real invariant lines.',
    state: {
      dim: 2,
      matrix2: [
        [0.71, -0.71],
        [0.71, 0.71],
      ],
      matrix3: [
        [0.71, -0.71, 0],
        [0.71, 0.71, 0],
        [0, 0, 1],
      ],
      pictureMode: 'column',
    },
  },
  {
    id: 'lt-rank1-2d',
    label: '2D Rank-1 Collapse (det = 0)',
    tier: 'edge',
    description: 'Rows are multiples: entire 2D plane crushes onto a 1D line Im(T), with 1D kernel ker(T).',
    state: {
      dim: 2,
      matrix2: [
        [1, 2],
        [0.5, 1],
      ],
      matrix3: [
        [1, 0, 1],
        [0, 1, 0],
        [1, 0, 1],
      ],
      pictureMode: 'column',
    },
  },
  {
    id: 'lt-3d-plane',
    label: '3D Collapse onto 2D Plane (Rank 2)',
    tier: 'edge',
    description: '3D space flattens onto a 2D plane Im(T); vectors along ker(T) vanish to the origin.',
    state: {
      dim: 3,
      matrix2: [
        [1, 2],
        [0.5, 1],
      ],
      matrix3: [
        [1, 0, 1],
        [0, 1, 0.5],
        [1, 1, 1.5],
      ],
      pictureMode: 'column',
    },
  },
  {
    id: 'lt-3d-line',
    label: '3D Collapse onto 1D Line (Rank 1)',
    tier: 'edge',
    description: 'All three columns are parallel: 3D cube collapses to a 1D line with a 2D nullspace plane.',
    state: {
      dim: 3,
      matrix2: [
        [1, 1],
        [1, 1],
      ],
      matrix3: [
        [1, 2, -1],
        [0.5, 1, -0.5],
        [1, 2, -1],
      ],
      pictureMode: 'column',
    },
  },
]

interface LinearTransformStore {
  dim: 2 | 3
  matrix2: Matrix
  matrix3: Matrix
  t: number
  playing: boolean
  pictureMode: 'column' | 'row'
  probe2D: [number, number]
  probe3D: [number, number, number]
  activePresetId: string
  setDim: (dim: 2 | 3) => void
  setMatrix2: (m: Matrix) => void
  setMatrix3: (m: Matrix) => void
  setT: (t: number) => void
  setPlaying: (playing: boolean) => void
  setPictureMode: (mode: 'column' | 'row') => void
  setProbe2D: (v: [number, number]) => void
  setProbe3D: (v: [number, number, number]) => void
  applyPreset: (p: MathPreset<LinearTransformPresetState>) => void
}

export const useLinearTransformStore = create<LinearTransformStore>((set) => ({
  dim: 2,
  matrix2: LINEAR_TRANSFORM_PRESETS[0].state.matrix2,
  matrix3: LINEAR_TRANSFORM_PRESETS[3].state.matrix3,
  t: 1,
  playing: false,
  pictureMode: 'column',
  probe2D: [1.5, 1.0],
  probe3D: [1.4, 0.0, -1.4],
  activePresetId: LINEAR_TRANSFORM_PRESETS[0].id,
  setDim: (dim) => set({ dim }),
  setMatrix2: (matrix2) => set({ matrix2, activePresetId: '' }),
  setMatrix3: (matrix3) => set({ matrix3, activePresetId: '' }),
  setT: (t) => set({ t }),
  setPlaying: (playing) => set({ playing }),
  setPictureMode: (pictureMode) => set({ pictureMode }),
  setProbe2D: (probe2D) => set({ probe2D }),
  setProbe3D: (probe3D) => set({ probe3D }),
  applyPreset: (p) =>
    set({
      dim: p.state.dim,
      matrix2: p.state.matrix2.map((r) => [...r]),
      matrix3: p.state.matrix3.map((r) => [...r]),
      pictureMode: p.state.pictureMode,
      activePresetId: p.id,
      t: 1,
    }),
}))
