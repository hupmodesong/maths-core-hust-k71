import type { FormulaAnatomySpec } from '../types/curriculum'

/**
 * Curated 3Blue1Brown color-coded Formula Anatomy definitions for existing modules.
 * New modules embed their own formulaAnatomy directly on MathModuleContract.
 */
export const FORMULA_ANATOMIES: Record<string, FormulaAnatomySpec> = {
  'limits-epsilon-delta': {
    title: 'Epsilon-Delta Limit Definition',
    fullLatex:
      '\\forall \\textcolor{#F4D03F}{\\varepsilon > 0},\\; \\exists \\textcolor{#58C4DD}{\\delta > 0}:\\; 0 < |x-a| < \\textcolor{#58C4DD}{\\delta} \\implies |f(x)-\\textcolor{#83C167}{L}| < \\textcolor{#F4D03F}{\\varepsilon}',
    terms: [
      { id: 'ed-eps', latex: '\\varepsilon', color: 'yellow', label: 'Output Tolerance', meaning: 'Vertical target band around the candidate limit L.' },
      { id: 'ed-del', latex: '\\delta', color: 'blue', label: 'Input Window', meaning: 'Horizontal radius around a forcing f(x) inside the ε band.' },
      { id: 'ed-L', latex: 'L', color: 'green', label: 'Limit Value', meaning: 'Height approached by f(x) as x approaches a (need not equal f(a)).' },
    ],
  },
  'derivative-geometry': {
    title: 'Derivative as Local Slope',
    fullLatex:
      '\\textcolor{#58C4DD}{f\'(x)} = \\lim_{\\textcolor{#F4D03F}{h}\\to 0} \\frac{f(x+\\textcolor{#F4D03F}{h}) - f(x)}{\\textcolor{#F4D03F}{h}}',
    terms: [
      { id: 'dg-fp', latex: "f'(x)", color: 'blue', label: 'Tangent Slope', meaning: 'Instantaneous rate of change at x.' },
      { id: 'dg-h', latex: 'h', color: 'yellow', label: 'Step Width', meaning: 'As h shrinks to 0, the secant line snaps onto the tangent line.' },
    ],
  },
  'fundamental-theorem': {
    title: 'Fundamental Theorem of Calculus',
    fullLatex:
      '\\frac{d}{dx}\\int_a^{\\textcolor{#58C4DD}{x}} \\textcolor{#F4D03F}{f(t)}\\,dt = \\textcolor{#83C167}{f(x)}',
    terms: [
      { id: 'ftc-x', latex: 'x', color: 'blue', label: 'Upper Bound', meaning: 'Moving the right wall adds a thin sliver of height f(x) and width dx.' },
      { id: 'ftc-f', latex: 'f(t)', color: 'yellow', label: 'Integrand Height', meaning: 'Determines how fast accumulated area grows.' },
      { id: 'ftc-res', latex: 'f(x)', color: 'green', label: 'Rate of Accumulation', meaning: 'Differentiation undoes integration.' },
    ],
  },
  'calculus-studio': {
    title: 'Definite Integral Applications',
    fullLatex:
      'V = \\int_a^b \\textcolor{#58C4DD}{\\pi R(x)^2}\\,dx \\quad \\text{or} \\quad \\int_a^b \\textcolor{#F4D03F}{2\\pi r(x) h(x)}\\,dx',
    terms: [
      { id: 'cs-disk', latex: '\\pi R^2', color: 'blue', label: 'Disk Slice Area', meaning: 'Cross-section perpendicular to the axis of revolution.' },
      { id: 'cs-shell', latex: '2\\pi r h', color: 'yellow', label: 'Cylindrical Shell', meaning: 'Unrolled circumference times height for parallel-axis slicing.' },
    ],
  },
  'span-dot-duality': {
    title: 'Dot Product & Projection Duality',
    fullLatex:
      '\\textcolor{#58C4DD}{\\mathbf{u}} \\cdot \\textcolor{#F4D03F}{\\mathbf{v}} = \\|\\textcolor{#58C4DD}{\\mathbf{u}}\\|\\,\\|\\textcolor{#F4D03F}{\\mathbf{v}}\\|\\cos\\textcolor{#83C167}{\\theta}',
    terms: [
      { id: 'sd-u', latex: '\\mathbf{u}', color: 'blue', label: 'Vector u', meaning: 'Acts as a linear functional projecting v onto its line.' },
      { id: 'sd-v', latex: '\\mathbf{v}', color: 'yellow', label: 'Vector v', meaning: 'Vector being projected onto the direction of u.' },
      { id: 'sd-th', latex: '\\theta', color: 'green', label: 'Angle', meaning: 'Zero dot product means the vectors are orthogonal (90°).' },
    ],
  },
  'linear-transform': {
    title: 'Matrix as Linear Transformation',
    fullLatex:
      '\\textcolor{#83C167}{A}\\mathbf{x} = x_1\\,\\textcolor{#58C4DD}{\\mathbf{a}_1} + x_2\\,\\textcolor{#F4D03F}{\\mathbf{a}_2}',
    terms: [
      { id: 'lt-a1', latex: '\\mathbf{a}_1', color: 'blue', label: 'Column 1', meaning: 'Landing spot of basis vector î after transformation.' },
      { id: 'lt-a2', latex: '\\mathbf{a}_2', color: 'yellow', label: 'Column 2', meaning: 'Landing spot of basis vector ĵ after transformation.' },
      { id: 'lt-A', latex: 'A', color: 'green', label: 'Matrix A', meaning: 'Its determinant measures signed area/volume scaling.' },
    ],
  },
  'cross-product-3d': {
    title: 'Cross Product & Orientation',
    fullLatex:
      '\\|\\textcolor{#58C4DD}{\\mathbf{u}} \\times \\textcolor{#83C167}{\\mathbf{v}}\\| = \\|\\mathbf{u}\\|\\|\\mathbf{v}\\|\\sin\\theta,\\quad \\textcolor{#F4D03F}{\\mathbf{n} \\perp \\operatorname{span}(\\mathbf{u},\\mathbf{v})}',
    terms: [
      { id: 'cp-u', latex: '\\mathbf{u}', color: 'blue', label: 'First Edge', meaning: 'First side of the spanned parallelogram.' },
      { id: 'cp-v', latex: '\\mathbf{v}', color: 'green', label: 'Second Edge', meaning: 'Second side of the spanned parallelogram.' },
      { id: 'cp-n', latex: '\\mathbf{n}', color: 'yellow', label: 'Normal Vector', meaning: 'Right-hand rule normal whose length equals the parallelogram area.' },
    ],
  },
  'change-of-basis': {
    title: 'Similarity Transformation',
    fullLatex:
      '[A]_{\\mathcal{B}} = \\textcolor{#58C4DD}{P^{-1}}\\,\\textcolor{#F4D03F}{A}\\,\\textcolor{#83C167}{P}',
    terms: [
      { id: 'cb-p', latex: 'P', color: 'green', label: 'To Standard', meaning: 'Translates coordinates from basis B into standard coordinates.' },
      { id: 'cb-a', latex: 'A', color: 'yellow', label: 'Operator', meaning: 'Applies the linear map in standard coordinates.' },
      { id: 'cb-pi', latex: 'P^{-1}', color: 'blue', label: 'Back to B', meaning: 'Translates the result back into basis B.' },
    ],
  },
  'gram-schmidt': {
    title: 'Gram-Schmidt Orthogonalization',
    fullLatex:
      '\\textcolor{#F4D03F}{\\mathbf{u}_k} = \\textcolor{#58C4DD}{\\mathbf{v}_k} - \\sum_{j<k}\\langle \\mathbf{v}_k, \\textcolor{#83C167}{\\mathbf{e}_j}\\rangle \\textcolor{#83C167}{\\mathbf{e}_j}',
    terms: [
      { id: 'gs-v', latex: '\\mathbf{v}_k', color: 'blue', label: 'Input Vector', meaning: 'Original skewed basis vector.' },
      { id: 'gs-e', latex: '\\mathbf{e}_j', color: 'green', label: 'Orthonormal Axis', meaning: 'Previously built unit perpendicular vectors.' },
      { id: 'gs-u', latex: '\\mathbf{u}_k', color: 'yellow', label: 'Residual', meaning: 'Component perpendicular to all earlier axes.' },
    ],
  },
  'eigen-quadratic': {
    title: 'Eigenvalues & Quadratic Forms',
    fullLatex:
      'A\\textcolor{#58C4DD}{\\mathbf{v}} = \\textcolor{#F4D03F}{\\lambda}\\textcolor{#58C4DD}{\\mathbf{v}},\\qquad q(\\mathbf{x}) = \\mathbf{x}^T A_{\\text{sym}}\\mathbf{x}',
    terms: [
      { id: 'eq-v', latex: '\\mathbf{v}', color: 'blue', label: 'Eigenvector', meaning: 'Direction left invariant (only scaled) by matrix A.' },
      { id: 'eq-l', latex: '\\lambda', color: 'yellow', label: 'Eigenvalue', meaning: 'Scale factor; signs set elliptic, parabolic, or saddle geometry.' },
    ],
  },
  'multivariable-jacobian': {
    title: 'Jacobian Matrix & Local Linearity',
    fullLatex:
      'J_\\mathbf{F}(\\mathbf{x}) = \\begin{bmatrix} \\textcolor{#58C4DD}{\\partial f_1/\\partial x} & \\textcolor{#F4D03F}{\\partial f_1/\\partial y} \\\\ \\textcolor{#58C4DD}{\\partial f_2/\\partial x} & \\textcolor{#F4D03F}{\\partial f_2/\\partial y} \\end{bmatrix}',
    terms: [
      { id: 'mj-x', latex: '\\partial/\\partial x', color: 'blue', label: 'x-Sensitivity', meaning: 'Local image of a horizontal grid step.' },
      { id: 'mj-y', latex: '\\partial/\\partial y', color: 'yellow', label: 'y-Sensitivity', meaning: 'Local image of a vertical grid step.' },
    ],
  },
  'contour-integral': {
    title: 'Line & Contour Integrals',
    fullLatex:
      '\\int_C \\textcolor{#58C4DD}{\\mathbf{F}(\\mathbf{r}(t))} \\cdot \\textcolor{#F4D03F}{\\mathbf{r}\'(t)}\\,dt',
    terms: [
      { id: 'ci-f', latex: '\\mathbf{F}', color: 'blue', label: 'Vector Field', meaning: 'Force or flow measured along the path.' },
      { id: 'ci-rp', latex: "\\mathbf{r}'(t)", color: 'yellow', label: 'Path Tangent', meaning: 'Velocity vector driving the dot product along curve C.' },
    ],
  },
  'gradient-descent': {
    title: 'Gradient Descent Update',
    fullLatex:
      '\\mathbf{x}_{k+1} = \\mathbf{x}_k - \\textcolor{#F4D03F}{\\alpha}\\,\\textcolor{#58C4DD}{\\nabla f(\\mathbf{x}_k)}',
    terms: [
      { id: 'gd-a', latex: '\\alpha', color: 'yellow', label: 'Learning Rate', meaning: 'Step size; too large causes oscillation or divergence.' },
      { id: 'gd-g', latex: '\\nabla f', color: 'blue', label: 'Gradient', meaning: 'Steepest uphill direction; subtracting steps downhill.' },
    ],
  },
}

export function getFormulaAnatomyForModule(moduleId: string): FormulaAnatomySpec | undefined {
  return FORMULA_ANATOMIES[moduleId]
}
