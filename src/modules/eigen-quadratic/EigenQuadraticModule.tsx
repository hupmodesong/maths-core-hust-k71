import type { MathModuleContract } from '../../types/curriculum'
import { EigenQuadraticCanvas } from './EigenQuadraticCanvas'
import { EigenQuadraticControls } from './EigenQuadraticControls'

export const EigenQuadraticModule: MathModuleContract = {
  id: 'eigen-quadratic',
  courseCode: 'MI1141E',
  title: 'Bilinear Forms, Eigenvalues & Quadratic Forms',
  subtitleVi: 'Dạng song tuyến tính, Trị riêng & Dạng toàn phương',
  beginnerSummary:
    'An eigenvector is a special direction that a matrix only stretches (never turns) by a factor λ. When you plot q(x,y) = xᵀAx as a 3D terrain, those eigenvectors point straight along the steepest and flattest axes of the bowl, trough, or saddle!',
  guidedSteps: [
    {
      id: 'eq-step-1',
      prompt: 'Load "Tilted Symmetric Ellipse" and compare the 3D surface with the 2D level curves.',
      hint: 'Notice how the solid black/white eigenvector axes v1 and v2 slice right through the long and short symmetry axes of every ellipse.',
    },
    {
      id: 'eq-step-2',
      prompt: 'Click "Hyperbolic Saddle" and inspect the signs of λ1 and λ2.',
      hint: 'One eigenvalue is positive (curves upward) and one is negative (curves downward), creating dashed negative-height level hyperbolas.',
    },
    {
      id: 'eq-step-3',
      prompt: 'Try "Defective Shear" and "Rotation Matrix" to see what happens when A is NOT symmetric.',
      hint: 'Non-symmetric A can lose real eigenvectors (complex rotation or 1D defective shear), yet xᵀAx only sees the symmetric part ½(A + Aᵀ)!',
    },
  ],
  glossary: [
    {
      term: 'Eigenvector & Eigenvalue',
      symbol: 'A\\mathbf{v} = \\lambda\\mathbf{v}',
      plainEnglish: 'A direction v that keeps pointing along the same line after A acts, scaled by λ.',
    },
    {
      term: 'Quadratic Form',
      symbol: 'q(\\mathbf{x}) = \\mathbf{x}^T A \\mathbf{x}',
      plainEnglish: 'A 2nd-degree polynomial ax² + 2bxy + cy² whose 3D curvature is governed by eigenvalues.',
    },
    {
      term: 'Defective Matrix',
      plainEnglish: 'A matrix with repeated eigenvalues that lacks enough independent eigenvectors to span space.',
    },
  ],
  theoryLatex: [
    'q(x, y) = \\mathbf{x}^T A \\mathbf{x} = \\mathbf{x}^T A_{\\text{sym}} \\mathbf{x}, \\quad A_{\\text{sym}} = \\tfrac{1}{2}(A + A^T)',
    'A_{\\text{sym}} = Q \\Lambda Q^T \\implies q(\\mathbf{x}) = \\lambda_1 u_1^2 + \\lambda_2 u_2^2',
    'A \\succ 0 \\iff \\Delta_k > 0 \\;\\forall k = 1, \\dots, n \\quad \\text{(Sylvester Criterion)}',
  ],
  hypotheses: [
    'The Spectral Theorem guarantees orthogonal real eigenvectors ONLY when A is symmetric (A = Aᵀ).',
    'Positive definiteness (a unique bowl minimum) requires ALL eigenvalues λ_i > 0; if any λ_i = 0, the bowl degenerates into a flat-bottomed trough.',
  ],
  CanvasComponent: EigenQuadraticCanvas,
  ControlsComponent: EigenQuadraticControls,
}
