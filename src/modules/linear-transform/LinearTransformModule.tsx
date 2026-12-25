import type { MathModuleContract } from '../../types/curriculum'
import { LinearTransformCanvas } from './LinearTransformCanvas'
import { LinearTransformControls } from './LinearTransformControls'

export const LinearTransformModule: MathModuleContract = {
  id: 'lin-transform',
  courseCode: 'MI1141E',
  title: 'Linear Transformations, Kernel & Image',
  subtitleVi: 'Ánh xạ tuyến tính, Hạt nhân & Ảnh',
  beginnerSummary:
    'Think of a matrix A as a machine that stretches, rotates, or squashes all of space in straight lines. Vectors that get crushed all the way to the zero point (0,0) form the Kernel ker(A); everything that survives lives inside the Image Im(A).',
  guidedSteps: [
    {
      id: 'lt-step-1',
      prompt: 'Drag the white tip T(e1) on the 2D grid and watch the grid squares tilt and scale.',
      hint: 'Column 1 of matrix A is literally where the unit x-vector (1, 0) lands! Column 2 is where (0, 1) lands.',
    },
    {
      id: 'lt-step-2',
      prompt: 'Click "2D Rank-1 Collapse (det = 0)" and notice the dashed ker(A) line.',
      hint: 'When one column is a multiple of the other, the area det(A) becomes 0. Every vector along the dashed line gets squashed onto (0, 0).',
    },
    {
      id: 'lt-step-3',
      prompt: 'Switch to 3D, load "3D Collapse onto 2D Plane (Rank 2)", click "Snap x∈ker", and click ANIMATE I → A.',
      hint: 'Every dot in the 3D cloud flattens onto the Sky Im(A) plane! Meanwhile, any Amber vector x on the Rose ker(A) line/plane shrinks right into (0,0,0) so ||Ax|| = 0!',
    },
  ],
  glossary: [
    {
      term: 'Kernel (Nullspace)',
      symbol: '\\ker(A)',
      plainEnglish: 'All input vectors x that A crushes to zero: Ax = 0.',
    },
    {
      term: 'Image (Column Space)',
      symbol: '\\text{Im}(A)',
      plainEnglish: 'All possible output vectors Ax you can actually reach.',
    },
    {
      term: 'Determinant',
      symbol: '\\det(A)',
      plainEnglish: 'The signed area (2D) or volume (3D) scaling factor of the unit square/cube.',
    },
  ],
  theoryLatex: [
    'T(\\mathbf{x}) = A\\mathbf{x} = x_1\\mathbf{a}_1 + x_2\\mathbf{a}_2 + \\dots + x_n\\mathbf{a}_n',
    '\\dim(\\ker T) + \\dim(\\text{Im}\\, T) = n \\quad \\text{(Rank–Nullity Theorem)}',
    'A\\mathbf{x} = \\mathbf{b} \\text{ consistent} \\iff \\operatorname{rank}(A) = \\operatorname{rank}([A \\mid \\mathbf{b}])',
  ],
  hypotheses: [
    'Invertibility requires det(A) != 0 and ker(A) = {0}. If det(A) = 0, information is permanently crushed and A^{-1} does not exist.',
    'In the Row Picture (Ax = b), det(A) = 0 means the constraint lines are parallel (no solution) or overlapping (infinitely many solutions).',
  ],
  CanvasComponent: LinearTransformCanvas,
  ControlsComponent: LinearTransformControls,
}
