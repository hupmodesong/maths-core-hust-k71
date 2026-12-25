import type { FormulaBuilderSpec } from '../types/curriculum'

export const FORMULA_BUILDERS: Record<string, FormulaBuilderSpec> = {
  // Linear Algebra Ch. 1 — Logic, Sets & Complex Numbers
  'logic-sets-complex': {
    title: 'Build De Moivre’s Power Formula',
    subtitle: 'Raise a polar complex number z = r(cos θ + i sin θ) to an integer power n.',
    prefixLatex: 'z^n = ',
    slots: [
      {
        id: 'lsc-mod',
        label: 'Modulus Scaling',
        prompt: 'What happens to the modulus r = |z| when multiplying z by itself n times?',
        hint: '|z₁z₂| = |z₁||z₂| repeats n times.',
        options: [
          {
            id: 'a',
            latex: 'r^n',
            correct: true,
            feedback: 'Correct! Multiplying n copies of z raises the radius to the n-th power.',
          },
          {
            id: 'b',
            latex: 'n\\cdot r',
            correct: false,
            feedback: 'Moduli multiply, never add — n copies give rⁿ, not nr.',
          },
          {
            id: 'c',
            latex: 'r^{1/n}',
            correct: false,
            feedback: 'r^(1/n) is the modulus of an n-th root, not an n-th power.',
          },
        ],
      },
      {
        id: 'lsc-ang',
        label: 'Argument Rotation',
        prompt: 'What happens to the angle θ under zⁿ?',
        hint: 'Each multiplication by z adds θ counter-clockwise.',
        beforeLatex: '\\bigl(',
        afterLatex: '\\bigr)',
        options: [
          {
            id: 'a',
            latex: '\\cos(n\\theta) + i\\sin(n\\theta)',
            correct: true,
            feedback: 'Spot on! Angles add n times to become nθ by Euler’s identity e^(inθ).',
          },
          {
            id: 'b',
            latex: '\\cos(\\theta^n) + i\\sin(\\theta^n)',
            correct: false,
            feedback: 'Angles add rather than exponentiating.',
          },
          {
            id: 'c',
            latex: '\\cos(\\theta/n) + i\\sin(\\theta/n)',
            correct: false,
            feedback: 'Dividing by n computes roots wⁿ = z rather than powers zⁿ.',
          },
        ],
      },
    ],
    completedNote:
      'You built De Moivre’s theorem! Switch between nth Roots and De Moivre modes to see polygons and spirals in the Argand plane.',
  },

  // 1. Calculus I — Limits (ε-δ)
  'limits-epsilon-delta': {
    title: 'Build the ε–δ Limit Definition',
    subtitle: 'Connect output tolerance ε to input neighborhood δ around x = a.',
    prefixLatex: '\\forall \\varepsilon > 0,\\; \\exists \\delta > 0:\\quad',
    slots: [
      {
        id: 'lim-domain',
        label: 'Punctured δ-Neighborhood',
        prompt: 'Which condition keeps x strictly within δ of a, excluding x = a itself?',
        hint: 'Limits test behavior near a, not at a—so the distance |x - a| must be strictly positive.',
        afterLatex: '\\implies',
        options: [
          {
            id: 'a',
            latex: '0 < |x - a| < \\delta',
            correct: true,
            feedback: 'Correct! 0 < |x - a| < δ forms a punctured open interval around a, ignoring f(a) itself.',
          },
          {
            id: 'b',
            latex: '|x - a| \\le \\delta',
            correct: false,
            feedback: 'Allowing |x - a| = 0 forces x = a into the test, which breaks removable-hole limits.',
          },
          {
            id: 'c',
            latex: 'x - a > \\delta',
            correct: false,
            feedback: 'x - a > δ looks outside the δ-neighborhood instead of inside it.',
          },
        ],
      },
      {
        id: 'lim-target',
        label: 'Output Tolerance',
        prompt: 'What must hold for the output f(x) relative to the limit L?',
        hint: 'Measure the vertical gap between f(x) and L.',
        options: [
          {
            id: 'a',
            latex: '|f(x) - L| < \\varepsilon',
            correct: true,
            feedback: 'Spot on! Every x in the δ-band lands inside the horizontal ε-corridor around L.',
          },
          {
            id: 'b',
            latex: '|f(x) - f(a)| < \\varepsilon',
            correct: false,
            feedback: 'Using f(a) tests continuity at a, not a general limit L when f(a) differs or is undefined.',
          },
          {
            id: 'c',
            latex: '|f(x) - L| > \\varepsilon',
            correct: false,
            feedback: 'Greater than ε means outputs escape the tolerance band rather than staying trapped inside it.',
          },
        ],
      },
      {
        id: 'lim-order',
        label: 'Quantifier Dependency',
        prompt: 'In this game, which quantity depends on which?',
        hint: 'Your challenger picks ε first; then you must respond with a small enough δ.',
        beforeLatex: '\\quad (',
        afterLatex: ')',
        options: [
          {
            id: 'a',
            latex: '\\delta = \\delta(\\varepsilon)',
            correct: true,
            feedback: 'Yes! You shrink δ in response to any given ε (e.g. δ = ε/|m| for linear slopes).',
          },
          {
            id: 'b',
            latex: '\\varepsilon = \\varepsilon(\\delta)',
            correct: false,
            feedback: 'If ε could grow with δ, you could never shrink output error arbitrarily.',
          },
          {
            id: 'c',
            latex: '\\delta = L',
            correct: false,
            feedback: 'δ is a horizontal input radius, completely independent of the vertical limit value L.',
          },
        ],
      },
    ],
    completedNote:
      'You built the formal ε–δ guarantee: shrinking the horizontal δ-window traps the curve inside any vertical ε-band around L.',
  },

  // 2. Calculus I — Derivative Geometry
  'derivative-geometry': {
    title: 'Build the Instantaneous Derivative',
    subtitle: 'Turn a secant slope over step h into the tangent slope as h → 0.',
    prefixLatex: "f'(x) = ",
    slots: [
      {
        id: 'der-lim',
        label: 'Limit Operator',
        prompt: 'How do we collapse the secant chord into the tangent line?',
        hint: 'Let the horizontal step h shrink toward zero.',
        options: [
          {
            id: 'a',
            latex: '\\lim_{h \\to 0}',
            correct: true,
            feedback: 'Correct! Letting h → 0 zooms into the point until the curve looks locally linear.',
          },
          {
            id: 'b',
            latex: '\\lim_{h \\to \\infty}',
            correct: false,
            feedback: 'Letting h → ∞ averages over an infinite interval instead of localizing at x.',
          },
          {
            id: 'c',
            latex: '\\sum_{h=1}^{\\infty}',
            correct: false,
            feedback: 'A discrete sum over integers does not measure an instantaneous rate of change.',
          },
        ],
      },
      {
        id: 'der-rise',
        label: 'Vertical Rise Δy',
        prompt: 'What is the vertical change Δy across the step from x to x + h?',
        hint: 'Subtract the starting height f(x) from the shifted height f(x + h).',
        beforeLatex: '\\frac{',
        afterLatex: '}{',
        options: [
          {
            id: 'a',
            latex: 'f(x+h) - f(x)',
            correct: true,
            feedback: 'Exactly! Δy = f(x+h) − f(x) is the signed rise of the secant chord.',
          },
          {
            id: 'b',
            latex: 'f(x+h) + f(x)',
            correct: false,
            feedback: 'Adding heights doubles the y-value instead of measuring the change Δy.',
          },
          {
            id: 'c',
            latex: 'f(x) - f(h)',
            correct: false,
            feedback: 'f(h) evaluates at the step size itself rather than at the nearby point x + h.',
          },
        ],
      },
      {
        id: 'der-run',
        label: 'Horizontal Run Δx',
        prompt: 'Divide Δy by which horizontal run to get rise/run?',
        hint: 'The distance from x to x + h.',
        afterLatex: '}',
        options: [
          {
            id: 'a',
            latex: 'h',
            correct: true,
            feedback: 'Yes! (x + h) − x = h, giving the secant difference quotient Δy / Δx.',
          },
          {
            id: 'b',
            latex: 'x',
            correct: false,
            feedback: 'Dividing by x computes average height relative to origin, not local slope over width h.',
          },
          {
            id: 'c',
            latex: 'h^2',
            correct: false,
            feedback: 'Dividing by h² changes units and blows up to ±∞ whenever the slope is nonzero.',
          },
        ],
      },
    ],
    completedNote:
      'Derivative assembled! Every zoom in the canvas literally shrinks h until the secant Δy/h stabilizes onto f′(x).',
  },

  // 3. Calculus I — Fundamental Theorem of Calculus
  'fundamental-theorem': {
    title: 'Build the Fundamental Theorem of Calculus',
    subtitle: 'Link accumulated area A(x) directly back to its boundary height f(x).',
    slots: [
      {
        id: 'ftc-acc',
        label: 'Area Accumulator A(x)',
        prompt: 'How do we define the signed area swept from a up to x?',
        hint: 'Integrate f(t) with respect to dummy variable t from a to x.',
        beforeLatex: 'A(x) = ',
        afterLatex: '\\implies',
        options: [
          {
            id: 'a',
            latex: '\\int_a^x f(t)\\,dt',
            correct: true,
            feedback: 'Correct! As upper bound x moves right, A(x) accumulates signed strips f(t) dt.',
          },
          {
            id: 'b',
            latex: '\\int_a^b f(x)\\,dx',
            correct: false,
            feedback: 'Integrating from a to b gives a single constant number, not a function of x.',
          },
          {
            id: 'c',
            latex: "f'(x) - f'(a)",
            correct: false,
            feedback: 'Differentiating f measures slope change, not accumulated area.',
          },
        ],
      },
      {
        id: 'ftc-part1',
        label: 'Rate of Area Growth (Part I)',
        prompt: 'When x shifts by dx, dA ≈ f(x) dx. Therefore what is A′(x)?',
        hint: 'Divide the thin sliver area dA = f(x) dx by dx.',
        beforeLatex: "\\frac{dA}{dx} = ",
        afterLatex: ',\\qquad',
        options: [
          {
            id: 'a',
            latex: 'f(x)',
            correct: true,
            feedback: 'Yes! The rate at which area accumulates at x equals the height f(x) of the right edge.',
          },
          {
            id: 'b',
            latex: "f'(x)",
            correct: false,
            feedback: 'f′(x) is the slope of f, which controls concavity of A(x), not its first derivative.',
          },
          {
            id: 'c',
            latex: 'f(x) - f(a)',
            correct: false,
            feedback: 'f(a) is the left edge height; moving the right edge x only adds strip f(x) dx.',
          },
        ],
      },
      {
        id: 'ftc-part2',
        label: 'Net Evaluation (Part II)',
        prompt: 'Using any antiderivative F with F′ = f, what equals ∫ₐᵇ f(x) dx?',
        hint: 'Net change of F across the endpoints a and b.',
        beforeLatex: '\\int_a^b f(x)\\,dx = ',
        options: [
          {
            id: 'a',
            latex: 'F(b) - F(a)',
            correct: true,
            feedback: 'Perfect! All interior slices telescope out, leaving only F(b) − F(a).',
          },
          {
            id: 'b',
            latex: 'F(a) - F(b)',
            correct: false,
            feedback: 'Reversing endpoints flips the sign of the integral.',
          },
          {
            id: 'c',
            latex: 'f(b) - f(a)',
            correct: false,
            feedback: 'You need the antiderivative F, not the integrand f itself!',
          },
        ],
      },
    ],
    completedNote:
      'FTC unlocked! Accumulation and differentiation are exact inverses: dA/dx = f(x) and ∫ₐᵇ f = F(b) − F(a).',
  },

  // 4. Calculus I — Integral Studio & Cylindrical Shells
  'calculus-studio': {
    title: 'Build the Cylindrical Shell Volume Integral',
    subtitle: 'Unroll a hollow cylinder around Oy into a flat rectangular slab.',
    prefixLatex: 'V_{Oy} = ',
    slots: [
      {
        id: 'cs-factor',
        label: 'Shell Circumference Factor',
        prompt: 'Which constant comes from unrolling a cylinder of radius r into a slab?',
        hint: 'Circumference of a circle of radius r is 2πr, not area πr².',
        options: [
          {
            id: 'a',
            latex: '2\\pi',
            correct: true,
            feedback: 'Correct! Unrolling a cylindrical shell produces width 2πr.',
          },
          {
            id: 'b',
            latex: '\\pi',
            correct: false,
            feedback: 'π appears in Disk/Washer area πr², whereas shells unroll circumference 2πr.',
          },
          {
            id: 'c',
            latex: '4\\pi',
            correct: false,
            feedback: '4π is the surface factor of a sphere, not a cylindrical shell.',
          },
        ],
      },
      {
        id: 'cs-radius',
        label: 'Radius From Axis Oy',
        prompt: 'For a vertical slice at coordinate x rotated around Oy, what is its radius r?',
        hint: 'Distance from the y-axis (x = 0) to x.',
        beforeLatex: '\\int_a^b ',
        options: [
          {
            id: 'a',
            latex: '|x|',
            correct: true,
            feedback: 'Yes! Horizontal distance to the rotation axis Oy is |x|.',
          },
          {
            id: 'b',
            latex: 'x^2',
            correct: false,
            feedback: 'Squaring x makes the integrand dimensionally wrong (volume would scale as r²·h·dx).',
          },
          {
            id: 'c',
            latex: '|f(x)|',
            correct: false,
            feedback: '|f(x)| is the vertical height (used as radius when rotating around Ox, not Oy).',
          },
        ],
      },
      {
        id: 'cs-height',
        label: 'Shell Height & Thickness',
        prompt: 'Multiply 2π|x| by the vertical strip height between f(x) and g(x) and thickness dx:',
        hint: 'Height is the vertical gap |f(x) − g(x)|, times differential width dx.',
        options: [
          {
            id: 'a',
            latex: '|f(x) - g(x)|\\,dx',
            correct: true,
            feedback: 'Spot on! Slab volume is dV = (2πr) × height × thickness = 2π|x||f(x) − g(x)| dx.',
          },
          {
            id: 'b',
            latex: '([f(x)]^2 - [g(x)]^2)\\,dx',
            correct: false,
            feedback: 'Difference of squares is for Washers around Ox, not vertical Shells around Oy.',
          },
          {
            id: 'c',
            latex: "\\sqrt{1 + [f'(x)]^2}\\,dx",
            correct: false,
            feedback: '√(1 + f′²) dx is arc-length element ds for Surface Area, not Volume.',
          },
        ],
      },
    ],
    completedNote:
      'You derived V_Oy = 2π∫|x||f(x)−g(x)|dx! Click UNROLL SHELL in the 3D canvas to watch the amber cylinder flatten into this exact slab.',
  },

  // 5. Linear Algebra — Span & Dot Duality
  'span-dot-duality': {
    title: 'Build the Geometric Dot Product & Projection',
    subtitle: 'Connect algebraic multiplication u·v to angle θ and orthogonal projection.',
    slots: [
      {
        id: 'sd-geom',
        label: 'Geometric Dot Product',
        prompt: 'How does u · v relate to vector lengths and the angle θ between them?',
        hint: 'It multiplies ||u||, ||v||, and the cosine alignment factor.',
        beforeLatex: '\\mathbf{u}\\cdot\\mathbf{v} = ',
        afterLatex: ',\\quad',
        options: [
          {
            id: 'a',
            latex: '\\|\\mathbf{u}\\|\\|\\mathbf{v}\\|\\cos\\theta',
            correct: true,
            feedback: 'Correct! cos θ measures directional alignment: +1 same way, 0 perpendicular, −1 opposite.',
          },
          {
            id: 'b',
            latex: '\\|\\mathbf{u}\\|\\|\\mathbf{v}\\|\\sin\\theta',
            correct: false,
            feedback: '||u|| ||v|| sin θ gives the parallelogram area (cross product magnitude), not dot alignment.',
          },
          {
            id: 'c',
            latex: '\\|\\mathbf{u}\\| + \\|\\mathbf{v}\\|',
            correct: false,
            feedback: 'Adding lengths ignores the angle between u and v completely.',
          },
        ],
      },
      {
        id: 'sd-ortho',
        label: 'Orthogonality Condition',
        prompt: 'When are nonzero vectors u and v perpendicular (θ = 90°)?',
        hint: 'cos(90°) = 0.',
        beforeLatex: '\\mathbf{u} \\perp \\mathbf{v} \\iff ',
        afterLatex: ',\\quad',
        options: [
          {
            id: 'a',
            latex: '\\mathbf{u}\\cdot\\mathbf{v} = 0',
            correct: true,
            feedback: 'Yes! Zero dot product means zero shadow of v along u.',
          },
          {
            id: 'b',
            latex: '\\mathbf{u}\\cdot\\mathbf{v} = 1',
            correct: false,
            feedback: 'u·v = 1 happens for unit vectors pointing in the SAME direction (cos 0° = 1).',
          },
          {
            id: 'c',
            latex: '\\|\\mathbf{u}\\| = \\|\\mathbf{v}\\|',
            correct: false,
            feedback: 'Equal length does not determine the angle between vectors.',
          },
        ],
      },
      {
        id: 'sd-proj',
        label: 'Projection Coefficient',
        prompt: 'What scalar scales v when projecting u onto v?',
        hint: 'Divide u·v by ||v||² so scaling v leaves the projection unchanged.',
        beforeLatex: '\\text{proj}_{\\mathbf{v}}(\\mathbf{u}) = ',
        afterLatex: '\\mathbf{v}',
        options: [
          {
            id: 'a',
            latex: '\\frac{\\mathbf{u}\\cdot\\mathbf{v}}{\\|\\mathbf{v}\\|^2}',
            correct: true,
            feedback: 'Perfect! Dividing by ||v||² cancels both the length of v in u·v and the length of the direction vector v.',
          },
          {
            id: 'b',
            latex: '\\frac{\\mathbf{u}\\cdot\\mathbf{v}}{\\|\\mathbf{v}\\|}',
            correct: false,
            feedback: 'That gives the scalar shadow length, so multiplying by v would double-count ||v||.',
          },
          {
            id: 'c',
            latex: '\\frac{\\mathbf{u}\\cdot\\mathbf{v}}{\\|\\mathbf{u}\\|^2}',
            correct: false,
            feedback: 'Dividing by ||u||² projects v onto u, not u onto v.',
          },
        ],
      },
    ],
    completedNote:
      'Dot-duality mastered! Switching to "Dot & Duality" in Controls lets you drag u and watch the perpendicular shadow live.',
  },

  // 6. Linear Algebra — Linear Transformations, Kernel & Image
  'lin-transform': {
    title: 'Build the Rank–Nullity Theorem',
    subtitle: 'Track how many input dimensions collapse to 0 vs. survive in the output.',
    slots: [
      {
        id: 'lt-ker',
        label: 'Collapsed Subspace (Nullity)',
        prompt: 'Which subspace contains all input vectors x that A crushes to 0?',
        hint: 'The solution set of Ax = 0.',
        beforeLatex: '\\dim ',
        afterLatex: ' + ',
        options: [
          {
            id: 'a',
            latex: '\\ker(A)',
            correct: true,
            feedback: 'Correct! ker(A) = {x : Ax = 0} counts the collapsed dimensions (nullity).',
          },
          {
            id: 'b',
            latex: 'A^{-1}',
            correct: false,
            feedback: 'When dimensions collapse (nullity > 0), A has no inverse matrix A⁻¹.',
          },
          {
            id: 'c',
            latex: '\\text{tr}(A)',
            correct: false,
            feedback: 'Trace is a scalar sum of diagonal entries, not a vector subspace.',
          },
        ],
      },
      {
        id: 'lt-im',
        label: 'Surviving Subspace (Rank)',
        prompt: 'Which subspace is the span of all surviving outputs Ax?',
        hint: 'The column space of A.',
        beforeLatex: '\\dim ',
        afterLatex: ' = ',
        options: [
          {
            id: 'a',
            latex: '\\text{Im}(A)',
            correct: true,
            feedback: 'Yes! dim Im(A) = rank(A) is the dimension of the surviving output space.',
          },
          {
            id: 'b',
            latex: '\\ker(A^T)',
            correct: false,
            feedback: 'ker(Aᵀ) is the left nullspace (orthogonal complement of Im(A)), not the image itself.',
          },
          {
            id: 'c',
            latex: '\\det(A)',
            correct: false,
            feedback: 'det(A) is the signed volume scale factor, not a subspace.',
          },
        ],
      },
      {
        id: 'lt-n',
        label: 'Total Input Dimension',
        prompt: 'If A is an m × n matrix, what do nullity + rank always sum to?',
        hint: 'Every input basis column either enters a pivot (Im) or a free variable (ker).',
        options: [
          {
            id: 'a',
            latex: 'n\\;(\\text{columns of } A)',
            correct: true,
            feedback: 'Exact! Dimension is conserved: collapsed + surviving = total domain columns n.',
          },
          {
            id: 'b',
            latex: 'm\\;(\\text{rows of } A)',
            correct: false,
            feedback: 'Number of rows m is the codomain dimension; Rank-Nullity sums to domain dimension n.',
          },
          {
            id: 'c',
            latex: '\\det(A)',
            correct: false,
            feedback: 'Dimension counts are integers adding to n, whereas det(A) can be any real number.',
          },
        ],
      },
    ],
    completedNote:
      'Rank–Nullity built: dim ker(A) + dim Im(A) = n. Every singular matrix trades surviving rank for a rose kernel!',
  },

  // 7. Linear Algebra — 3D Cross Product
  'cross-product-3d': {
    title: 'Build the Cross Product & Box Volume',
    subtitle: 'Combine perpendicular area vector u × v with a 3rd vector c.',
    slots: [
      {
        id: 'cp-area',
        label: 'Cross Product Magnitude',
        prompt: 'What does ||u × v|| measure geometrically?',
        hint: 'Base ||u|| times perpendicular height ||v|| sin θ.',
        beforeLatex: '\\|\\mathbf{u}\\times\\mathbf{v}\\| = ',
        afterLatex: ',\\quad',
        options: [
          {
            id: 'a',
            latex: '\\|\\mathbf{u}\\|\\|\\mathbf{v}\\|\\sin\\theta',
            correct: true,
            feedback: 'Correct! ||u × v|| equals the area of the shaded parallelogram spanned by u and v.',
          },
          {
            id: 'b',
            latex: '\\|\\mathbf{u}\\|\\|\\mathbf{v}\\|\\cos\\theta',
            correct: false,
            feedback: 'cos θ appears in the dot product u·v and vanishes when vectors are perpendicular.',
          },
          {
            id: 'c',
            latex: '\\frac{1}{2}\\|\\mathbf{u}\\|\\|\\mathbf{v}\\|',
            correct: false,
            feedback: 'That misses the angle sin θ and halves the parallelogram to a triangle.',
          },
        ],
      },
      {
        id: 'cp-triple',
        label: 'Scalar Triple Product',
        prompt: 'How do you combine the normal vector (u × v) with c to get signed 3D volume?',
        hint: 'Project c onto the perpendicular area vector (u × v) using a dot product.',
        beforeLatex: '\\det([\\mathbf{u},\\mathbf{v},\\mathbf{c}]) = ',
        options: [
          {
            id: 'a',
            latex: '(\\mathbf{u}\\times\\mathbf{v})\\cdot\\mathbf{c}',
            correct: true,
            feedback: 'Yes! Base area ||u × v|| times signed height along the normal gives signed box volume.',
          },
          {
            id: 'b',
            latex: '(\\mathbf{u}\\times\\mathbf{v})\\times\\mathbf{c}',
            correct: false,
            feedback: 'Taking another cross product returns a 3D vector, not the scalar determinant volume.',
          },
          {
            id: 'c',
            latex: '(\\mathbf{u}\\cdot\\mathbf{v})\\mathbf{c}',
            correct: false,
            feedback: 'u·v is a scalar, so multiplying by c gives a vector instead of box volume.',
          },
        ],
      },
      {
        id: 'cp-zero',
        label: 'Collapse Condition',
        prompt: 'When does u × v collapse to the zero vector 0?',
        hint: 'When sin θ = 0.',
        beforeLatex: '\\mathbf{u}\\times\\mathbf{v} = \\mathbf{0} \\iff ',
        options: [
          {
            id: 'a',
            latex: '\\mathbf{u} \\parallel \\mathbf{v}\\;(\\text{parallel})',
            correct: true,
            feedback: 'Spot on! Parallel vectors span zero area, so both u × v and det([u,v,c]) vanish.',
          },
          {
            id: 'b',
            latex: '\\mathbf{u} \\perp \\mathbf{v}\\;(\\text{orthogonal})',
            correct: false,
            feedback: 'Orthogonal vectors MAXIMIZE ||u × v|| because sin(90°) = 1.',
          },
          {
            id: 'c',
            latex: '\\|\\mathbf{u}\\| = \\|\\mathbf{v}\\|',
            correct: false,
            feedback: 'Equal magnitudes still span positive area whenever u and v point in different directions.',
          },
        ],
      },
    ],
    completedNote:
      'Dual geometry unlocked: u × v encodes parallelogram area + orientation, and dotting with c measures 3D volume.',
  },

  // 8. Linear Algebra — Change of Basis
  'change-of-basis': {
    title: 'Build the Similarity Transform P⁻¹AP',
    subtitle: 'Translate a linear operator A into the coordinate system of basis P.',
    prefixLatex: 'A_{\\mathcal{B}} = ',
    slots: [
      {
        id: 'cb-right',
        label: 'Step 1: Basis to Standard',
        prompt: 'Given coordinates [v]_B in Bob’s basis P, which factor converts [v]_B back to standard coordinates?',
        hint: 'P has the new basis vectors as its columns, so multiplying by P converts B-coords → standard.',
        options: [
          {
            id: 'a',
            latex: 'P',
            correct: true,
            feedback: 'Correct! Reading right-to-left, P first translates [v]_B into standard coordinates.',
          },
          {
            id: 'b',
            latex: 'P^{-1}',
            correct: false,
            feedback: 'Applying P⁻¹ first would translate in the wrong direction before A acts.',
          },
          {
            id: 'c',
            latex: 'P^T',
            correct: false,
            feedback: 'Pᵀ equals P⁻¹ only for orthonormal matrices, not general bases P.',
          },
        ],
      },
      {
        id: 'cb-mid',
        label: 'Step 2: Apply Operator',
        prompt: 'Once the vector is in standard coordinates, which matrix applies the transformation?',
        hint: 'Apply A in the standard world.',
        options: [
          {
            id: 'a',
            latex: 'A',
            correct: true,
            feedback: 'Yes! Now A performs the actual linear transformation in standard coordinates.',
          },
          {
            id: 'b',
            latex: 'A^{-1}',
            correct: false,
            feedback: 'We want to apply A itself, not undo it (and A might even be singular).',
          },
          {
            id: 'c',
            latex: 'I',
            correct: false,
            feedback: 'The identity I would leave the vector unchanged.',
          },
        ],
      },
      {
        id: 'cb-left',
        label: 'Step 3: Standard Back to Basis',
        prompt: 'Finally, which factor converts the transformed output back into basis B coordinates?',
        hint: 'Undo P on the left.',
        beforeLatex: '\\text{(on the left: }',
        afterLatex: '\\text{)}',
        options: [
          {
            id: 'a',
            latex: 'P^{-1}',
            correct: true,
            feedback: 'Perfect! Full sandwich: P⁻¹ (back to B) ← A (act) ← P (to standard) = P⁻¹AP.',
          },
          {
            id: 'b',
            latex: 'P',
            correct: false,
            feedback: 'Multiplying by P again would apply the basis change twice instead of translating back.',
          },
          {
            id: 'c',
            latex: '\\det(P)',
            correct: false,
            feedback: 'A scalar determinant cannot convert vector coordinates between bases.',
          },
        ],
      },
    ],
    completedNote:
      'Similarity sandwich complete: A_B = P⁻¹AP! Same transformation, cleaner coordinates (diagonal when P holds eigenvectors).',
  },

  // 9. Linear Algebra — Gram-Schmidt
  'gram-schmidt': {
    title: 'Build the Gram–Schmidt Orthogonalization Step',
    subtitle: 'Strip out the component parallel to earlier orthonormal basis vectors.',
    prefixLatex: '\\mathbf{u}_2 = \\mathbf{v}_2 - ',
    slots: [
      {
        id: 'gs-proj',
        label: 'Parallel Shadow Along e₁',
        prompt: 'How much of v₂ already points along unit basis vector e₁?',
        hint: 'Take the dot product of v₂ with e₁.',
        options: [
          {
            id: 'a',
            latex: '(\\mathbf{v}_2\\cdot\\mathbf{e}_1)\\mathbf{e}_1',
            correct: true,
            feedback: 'Correct! Since ||e₁|| = 1, (v₂ · e₁) e₁ is the exact parallel projection to subtract.',
          },
          {
            id: 'b',
            latex: '(\\mathbf{v}_2\\times\\mathbf{e}_1)\\mathbf{e}_1',
            correct: false,
            feedback: 'Cross product is 3D-only and measures perpendicular area, not parallel shadow.',
          },
          {
            id: 'c',
            latex: '\\mathbf{e}_1',
            correct: false,
            feedback: 'Subtracting raw e₁ ignores how much of v₂ actually lies along e₁.',
          },
        ],
      },
      {
        id: 'gs-norm',
        label: 'Normalize to Unit Vector e₂',
        prompt: 'Once u₂ ⊥ e₁ is nonzero, how do we rescale u₂ to unit length 1?',
        hint: 'Divide u₂ by its Euclidean norm.',
        beforeLatex: ',\\qquad \\mathbf{e}_2 = ',
        options: [
          {
            id: 'a',
            latex: '\\frac{\\mathbf{u}_2}{\\|\\mathbf{u}_2\\|}',
            correct: true,
            feedback: 'Yes! Dividing by ||u₂|| gives ||e₂|| = 1 while preserving orthogonality e₁ · e₂ = 0.',
          },
          {
            id: 'b',
            latex: '\\frac{\\mathbf{u}_2}{\\|\\mathbf{u}_2\\|^2}',
            correct: false,
            feedback: 'Dividing by ||u₂||² gives length 1/||u₂|| instead of unit length 1.',
          },
          {
            id: 'c',
            latex: '\\mathbf{u}_2\\|\\mathbf{u}_2\\|',
            correct: false,
            feedback: 'Multiplying stretches u₂ further instead of normalizing it to length 1.',
          },
        ],
      },
      {
        id: 'gs-qr',
        label: 'Matrix Factorization A = QR',
        prompt: 'Collecting e₁, e₂, … into Q, what kind of matrix is R = QᵀA?',
        hint: 'Each new column only uses earlier basis vectors e₁ … e_k.',
        beforeLatex: '\\implies A = QR\\;(',
        afterLatex: ')',
        options: [
          {
            id: 'a',
            latex: 'R\\text{ upper triangular}',
            correct: true,
            feedback: 'Spot on! Q has orthonormal columns (QᵀQ = I) and R is upper triangular.',
          },
          {
            id: 'b',
            latex: 'R\\text{ skew-symmetric}',
            correct: false,
            feedback: 'Diagonal entries r_kk = ||u_k|| > 0, so R cannot be skew-symmetric.',
          },
          {
            id: 'c',
            latex: 'Q\\text{ singular}',
            correct: false,
            feedback: 'Orthonormal columns are always linearly independent, so Q has full column rank.',
          },
        ],
      },
    ],
    completedNote:
      'Gram–Schmidt constructed! Subtract parallel shadows, normalize, and you factor A = QR.',
  },

  // 10. Linear Algebra — Eigenvalues & Quadratic Forms
  'eigen-quadratic': {
    title: 'Build the Spectral Quadratic Form',
    subtitle: 'Diagonalize q(x) = xᵀ A_sym x along principal eigenvector axes.',
    slots: [
      {
        id: 'eq-sym',
        label: 'Symmetrization of A',
        prompt: 'Any matrix A has the same quadratic form xᵀAx as which symmetric matrix?',
        hint: 'Average A and Aᵀ so off-diagonal cross terms merge cleanly.',
        beforeLatex: 'A_{\\text{sym}} = ',
        afterLatex: ',\\quad',
        options: [
          {
            id: 'a',
            latex: '\\frac{1}{2}(A + A^T)',
            correct: true,
            feedback: 'Correct! Skew-symmetric parts cancel in xᵀAx, leaving only the symmetric average ½(A + Aᵀ).',
          },
          {
            id: 'b',
            latex: '\\frac{1}{2}(A - A^T)',
            correct: false,
            feedback: '½(A − Aᵀ) is skew-symmetric, for which xᵀMx = 0 identically for all x!',
          },
          {
            id: 'c',
            latex: 'A^T A',
            correct: false,
            feedback: 'AᵀA squares the eigenvalues and changes the quadratic form entirely.',
          },
        ],
      },
      {
        id: 'eq-diag',
        label: 'Principal-Axis Expansion',
        prompt: 'In the orthonormal eigenbasis u = Qᵀx, how does q(x) simplify?',
        hint: 'Cross terms u₁u₂ vanish, leaving pure squared terms weighted by λ₁, λ₂.',
        beforeLatex: 'q(\\mathbf{x}) = ',
        options: [
          {
            id: 'a',
            latex: '\\lambda_1 u_1^2 + \\lambda_2 u_2^2',
            correct: true,
            feedback: 'Yes! Rotating to eigenvectors eliminates cross terms and reveals pure principal curvatures λ₁, λ₂.',
          },
          {
            id: 'b',
            latex: '(\\lambda_1 + \\lambda_2)u_1 u_2',
            correct: false,
            feedback: 'Eigenbasis diagonalization removes cross terms u₁u₂ rather than keeping only cross terms.',
          },
          {
            id: 'c',
            latex: '\\lambda_1 u_1 + \\lambda_2 u_2',
            correct: false,
            feedback: 'A quadratic form must be degree 2 (squared variables), not linear.',
          },
        ],
      },
      {
        id: 'eq-sign',
        label: 'Saddle vs. Cup Classifier',
        prompt: 'Which eigenvalue sign combination produces a 3D hyperbolic saddle?',
        hint: 'Curves up in one direction and down in the perpendicular direction.',
        beforeLatex: '\\text{Saddle} \\iff ',
        options: [
          {
            id: 'a',
            latex: '\\lambda_1 \\lambda_2 < 0\\;(\\text{opposite signs})',
            correct: true,
            feedback: 'Exact! Opposite eigenvalue signs bend upward along one eigenvector and downward along the other.',
          },
          {
            id: 'b',
            latex: '\\lambda_1 > 0,\\;\\lambda_2 > 0',
            correct: false,
            feedback: 'Both positive bends upward everywhere, forming an elliptic cup (positive definite).',
          },
          {
            id: 'c',
            latex: '\\lambda_1 = \\lambda_2 = 0',
            correct: false,
            feedback: 'Zero eigenvalues produce a completely flat plane q(x) = 0.',
          },
        ],
      },
    ],
    completedNote:
      'Spectral Theorem mastered! Symmetrize → diagonalize → read the surface shape straight from the signs of λ₁ and λ₂.',
  },

  // 11. Calculus II — Multivariable Jacobian
  'multivariable-jacobian': {
    title: 'Build the Jacobian Area Distortion Formula',
    subtitle: 'Measure how a 2D coordinate warp T(u,v) stretches tiny rectangles.',
    slots: [
      {
        id: 'jac-mat',
        label: '2×2 Jacobian Matrix',
        prompt: 'Which matrix linearly approximates the coordinate map (x(u,v), y(u,v))?',
        hint: 'Pack all first-order partial derivatives of x and y with respect to u and v.',
        beforeLatex: 'J = ',
        afterLatex: ',\\quad',
        options: [
          {
            id: 'a',
            latex: '\\begin{pmatrix}x_u & x_v \\\\ y_u & y_v\\end{pmatrix}',
            correct: true,
            feedback: 'Correct! Columns of J are the tangent vectors ∂T/∂u and ∂T/∂v of the warped grid.',
          },
          {
            id: 'b',
            latex: '\\begin{pmatrix}x & y \\\\ u & v\\end{pmatrix}',
            correct: false,
            feedback: 'Change-of-variables distortion depends on local rates of change (derivatives), not raw coordinates.',
          },
          {
            id: 'c',
            latex: '\\begin{pmatrix}x_{uu} & x_{uv} \\\\ y_{vu} & y_{vv}\\end{pmatrix}',
            correct: false,
            feedback: 'Second derivatives measure curvature (Hessian), whereas area scaling is first-order.',
          },
        ],
      },
      {
        id: 'jac-factor',
        label: 'Area Scaling Factor',
        prompt: 'What local factor multiplies du dv to give physical area dx dy?',
        hint: 'Area of the parallelogram spanned by the columns of J (always non-negative).',
        beforeLatex: 'dx\\,dy = ',
        afterLatex: '\\,du\\,dv',
        options: [
          {
            id: 'a',
            latex: '|\\det J|',
            correct: true,
            feedback: 'Yes! |det J| measures the parallelogram area spanned by ∂T/∂u and ∂T/∂v.',
          },
          {
            id: 'b',
            latex: '\\text{tr}(J)',
            correct: false,
            feedback: 'Trace sums diagonal entries (divergence), not the 2D area scaling factor.',
          },
          {
            id: 'c',
            latex: '\\frac{1}{\\det J}',
            correct: false,
            feedback: 'Inverting det J scales in the opposite direction (du dv per dx dy).',
          },
        ],
      },
      {
        id: 'jac-polar',
        label: 'Polar Coordinates Check',
        prompt: 'For polar coordinates x = r cos θ, y = r sin θ, what does |det J| evaluate to?',
        hint: 'cos²θ + sin²θ = 1 leaves a single factor of r.',
        beforeLatex: '\\text{Polar: } dx\\,dy = ',
        afterLatex: '\\,dr\\,d\\theta',
        options: [
          {
            id: 'a',
            latex: 'r',
            correct: true,
            feedback: 'Perfect! That is why polar double integrals always carry the extra r in r dr dθ.',
          },
          {
            id: 'b',
            latex: 'r^2',
            correct: false,
            feedback: 'r² appears in 3D spherical volume r² sin φ dr dφ dθ, not 2D polar area.',
          },
          {
            id: 'c',
            latex: '1',
            correct: false,
            feedback: 'Outer polar rings are wider than inner ones, so area stretches proportionally to r.',
          },
        ],
      },
    ],
    completedNote:
      'Jacobian built: dx dy = |det J| du dv! Try the "Polar Map" preset in Controls to watch outer cells stretch by r.',
  },

  // 12. Calculus II — Contour & Line Integrals
  'contour-integral': {
    title: 'Build the Vector Line Integral (Work)',
    subtitle: 'Sum tangential force F · dr along a parameterized curve r(t).',
    prefixLatex: 'W = \\int_C \\mathbf{F}\\cdot d\\mathbf{r} = \\int_a^b ',
    slots: [
      {
        id: 'ci-field',
        label: 'Force Along Curve',
        prompt: 'Evaluate the vector field F at which position along the path?',
        hint: 'Plug the curve parameterization r(t) into F.',
        afterLatex: '\\cdot',
        options: [
          {
            id: 'a',
            latex: '\\mathbf{F}(\\mathbf{r}(t))',
            correct: true,
            feedback: 'Correct! We sample the force vector right where the particle is at time t.',
          },
          {
            id: 'b',
            latex: '\\mathbf{F}(t, 0)',
            correct: false,
            feedback: 'F(t, 0) stays on the x-axis instead of following the curved contour C.',
          },
          {
            id: 'c',
            latex: '\\nabla\\times\\mathbf{F}',
            correct: false,
            feedback: 'Curl measures local rotation density inside a region (Green’s theorem), not F directly on C.',
          },
        ],
      },
      {
        id: 'ci-vel',
        label: 'Tangent Velocity Vector',
        prompt: 'Replace differential displacement dr with which velocity expression?',
        hint: 'dr = (dr/dt) dt.',
        options: [
          {
            id: 'a',
            latex: "\\mathbf{r}'(t)\\,dt",
            correct: true,
            feedback: 'Yes! r′(t) dt points tangent to the curve and scales with speed along C.',
          },
          {
            id: 'b',
            latex: "\\|\\mathbf{r}'(t)\\|\\,dt",
            correct: false,
            feedback: '||r′(t)|| dt is scalar arc-length ds, which cannot take a dot product with vector F.',
          },
          {
            id: 'c',
            latex: '\\mathbf{r}(t)\\,dt',
            correct: false,
            feedback: 'r(t) is position from the origin, not the tangent displacement direction dr.',
          },
        ],
      },
      {
        id: 'ci-cons',
        label: 'Conservative Field Test',
        prompt: 'If F = ∇φ is conservative (curl = 0), what happens on any closed loop C?',
        hint: 'Work equals φ(end) − φ(start).',
        beforeLatex: '\\quad(\\text{closed conservative loop: }',
        afterLatex: ')',
        options: [
          {
            id: 'a',
            latex: '\\oint_C \\mathbf{F}\\cdot d\\mathbf{r} = 0',
            correct: true,
            feedback: 'Spot on! Around a closed loop, start = end, so potential difference φ(end) − φ(start) = 0.',
          },
          {
            id: 'b',
            latex: '\\oint_C \\mathbf{F}\\cdot d\\mathbf{r} = 2\\pi',
            correct: false,
            feedback: 'Nonzero circulation around a loop means the field has curl/vorticity and is NOT conservative.',
          },
          {
            id: 'c',
            latex: '\\oint_C \\mathbf{F}\\cdot d\\mathbf{r} = \\text{Area}(C)',
            correct: false,
            feedback: 'Circulation equals enclosed area only when curl F = 1 (like F = ⟨-y/2, x/2⟩), not for conservative fields.',
          },
        ],
      },
    ],
    completedNote:
      'Line integral assembled! Switch between Conservative and Vortex fields in Controls to compare zero vs. nonzero loop work.',
  },

  // 13. Calculus III — Taylor & Fourier Series
  'calculus-3-series': {
    title: 'Build the Taylor Series Expansion',
    subtitle: 'Match value, slope, curvature, and all higher derivatives at x = a.',
    prefixLatex: 'f(x) = \\sum_{n=0}^{\\infty} ',
    slots: [
      {
        id: 'c3-deriv',
        label: 'n-th Derivative at Center a',
        prompt: 'Which numerator captures the n-th order rate of change of f at x = a?',
        hint: 'Evaluate the n-th derivative of f at center a.',
        beforeLatex: '\\frac{',
        afterLatex: '}{',
        options: [
          {
            id: 'a',
            latex: 'f^{(n)}(a)',
            correct: true,
            feedback: 'Correct! Matching the n-th derivative at a locks the local shape order by order.',
          },
          {
            id: 'b',
            latex: 'f(a)^n',
            correct: false,
            feedback: 'Raising f(a) to power n ignores all derivatives of f!',
          },
          {
            id: 'c',
            latex: 'f^{(n)}(x)',
            correct: false,
            feedback: 'Coefficients of a power series must be constants evaluated at center a, not functions of x.',
          },
        ],
      },
      {
        id: 'c3-fact',
        label: 'Factorial Scaling',
        prompt: 'Why must we divide by this denominator so the n-th derivative of (x−a)ⁿ equals 1?',
        hint: 'Differentiating xⁿ n times yields n·(n−1)⋯1.',
        afterLatex: '}',
        options: [
          {
            id: 'a',
            latex: 'n!',
            correct: true,
            feedback: 'Yes! Because dⁿ/dxⁿ[(x−a)ⁿ] = n!, dividing by n! cancels that factor cleanly.',
          },
          {
            id: 'b',
            latex: 'n',
            correct: false,
            feedback: 'Dividing by n only cancels one derivative step, not all n steps.',
          },
          {
            id: 'c',
            latex: '2^n',
            correct: false,
            feedback: '2ⁿ grows exponentially, whereas factorial n! comes from repeated power-rule differentiation.',
          },
        ],
      },
      {
        id: 'c3-pow',
        label: 'Shifted Power Basis',
        prompt: 'Multiply the coefficient by which polynomial basis centered at a?',
        hint: 'Powers of displacement from center a.',
        options: [
          {
            id: 'a',
            latex: '(x - a)^n',
            correct: true,
            feedback: 'Perfect! At x = a, every term n ≥ 1 vanishes so the sum cleanly recovers f(a).',
          },
          {
            id: 'b',
            latex: 'x^{n-a}',
            correct: false,
            feedback: 'Centering shifts the base (x − a), not the exponent.',
          },
          {
            id: 'c',
            latex: 'a^n',
            correct: false,
            feedback: 'Without x in the basis, the series would be a constant independent of x.',
          },
        ],
      },
    ],
    completedNote:
      'Taylor series built! Raise the Terms slider N in Controls to watch higher-degree polynomials hug sin(x) or 1/(1−x).',
  },

  // 14. Discrete Math — Graph Algorithms (Dijkstra)
  'discrete-graphs': {
    title: 'Build Dijkstra’s Edge Relaxation Rule',
    subtitle: 'Update shortest-path estimate d[v] whenever a cheaper route passes through u.',
    prefixLatex: '\\text{Relax}(u,v):\\quad d[v] \\leftarrow ',
    slots: [
      {
        id: 'dm-op',
        label: 'Optimization Operator',
        prompt: 'When checking a candidate path via u, should we keep the smaller or larger distance?',
        hint: 'Shortest path seeks minimum total edge weight.',
        afterLatex: '\\big(',
        options: [
          {
            id: 'a',
            latex: '\\min',
            correct: true,
            feedback: 'Correct! We only replace d[v] if the new candidate path is strictly shorter.',
          },
          {
            id: 'b',
            latex: '\\max',
            correct: false,
            feedback: 'Taking max would seek the longest path instead of the shortest path.',
          },
          {
            id: 'c',
            latex: '\\sum',
            correct: false,
            feedback: 'Summing distances across alternative routes double-counts unrelated paths.',
          },
        ],
      },
      {
        id: 'dm-cand',
        label: 'Candidate Path Cost Through u',
        prompt: 'Compare current d[v] against what candidate cost via neighbor u?',
        hint: 'Best distance to reach u plus the edge weight from u to v.',
        beforeLatex: 'd[v],\\; ',
        afterLatex: '\\big)',
        options: [
          {
            id: 'a',
            latex: 'd[u] + w(u,v)',
            correct: true,
            feedback: 'Yes! Cost to reach u plus edge weight w(u,v) gives the path cost via u.',
          },
          {
            id: 'b',
            latex: 'w(u,v)',
            correct: false,
            feedback: 'Using only w(u,v) forgets the cost d[u] required to reach u from the start node.',
          },
          {
            id: 'c',
            latex: 'd[u] \\cdot w(u,v)',
            correct: false,
            feedback: 'Path lengths add edge weights along the route; they do not multiply.',
          },
        ],
      },
      {
        id: 'dm-hyp',
        label: 'Greedy Validity Hypothesis',
        prompt: 'Which edge-weight constraint guarantees Dijkstra’s greedy choice never needs revisiting?',
        hint: 'If a future edge could reduce total cost, a popped vertex might not be optimal.',
        beforeLatex: ',\\quad \\text{requires } ',
        options: [
          {
            id: 'a',
            latex: 'w(u,v) \\ge 0',
            correct: true,
            feedback: 'Spot on! Non-negative weights mean extending a path never makes it cheaper.',
          },
          {
            id: 'b',
            latex: 'w(u,v) < 0',
            correct: false,
            feedback: 'Negative weights break Dijkstra’s greedy invariant (Bellman–Ford is needed instead).',
          },
          {
            id: 'c',
            latex: 'w(u,v) = 1',
            correct: false,
            feedback: 'Unit weights reduce Dijkstra to BFS, which is sufficient but much stricter than needed.',
          },
        ],
      },
    ],
    completedNote:
      'Relaxation built! Step through Dijkstra in Controls and watch d[v] tighten whenever a better route via u appears.',
  },

  // 15. Optimization — Gradient Descent
  'gradient-descent': {
    title: 'Build the Gradient Descent Update',
    subtitle: 'Step opposite the steepest uphill gradient to descend a loss surface.',
    prefixLatex: '\\mathbf{x}_{k+1} = \\mathbf{x}_k ',
    slots: [
      {
        id: 'gd-sign',
        label: 'Descent Direction Sign',
        prompt: 'Since ∇f points steepest UPHILL, which sign moves DOWNHILL?',
        hint: 'To minimize f, move opposite to +∇f.',
        options: [
          {
            id: 'a',
            latex: '-',
            correct: true,
            feedback: 'Correct! Moving opposite the gradient (−∇f) guarantees local decrease for small steps.',
          },
          {
            id: 'b',
            latex: '+',
            correct: false,
            feedback: '+∇f performs gradient ASCENT, climbing uphill toward maxima or divergence.',
          },
          {
            id: 'c',
            latex: '\\times',
            correct: false,
            feedback: 'Updates shift position vector x_k by adding/subtracting a step vector.',
          },
        ],
      },
      {
        id: 'gd-lr',
        label: 'Step-Size Multiplier',
        prompt: 'Scale the gradient vector by which hyperparameter?',
        hint: 'Too large overshoots narrow valleys; too small crawls slowly.',
        options: [
          {
            id: 'a',
            latex: '\\alpha',
            correct: true,
            feedback: 'Yes! Learning rate α sets how far we step along −∇f each iteration.',
          },
          {
            id: 'b',
            latex: '\\frac{1}{\\alpha}',
            correct: false,
            feedback: 'Dividing by α would make tiny learning rates take giant explosive steps.',
          },
          {
            id: 'c',
            latex: 'k',
            correct: false,
            feedback: 'Growing step size by iteration index k would explode as k increases.',
          },
        ],
      },
      {
        id: 'gd-grad',
        label: 'Steepest Direction Vector',
        prompt: 'Multiply α by which vector of partial derivatives?',
        hint: 'First-order gradient vector ⟨∂f/∂x, ∂f/∂y⟩.',
        options: [
          {
            id: 'a',
            latex: '\\nabla f(\\mathbf{x}_k)',
            correct: true,
            feedback: 'Perfect! Full rule: x_{k+1} = x_k − α ∇f(x_k), with stability bound α < 2/L.',
          },
          {
            id: 'b',
            latex: 'f(\\mathbf{x}_k)',
            correct: false,
            feedback: 'f(x_k) is a scalar height, not a direction vector in (x, y) space.',
          },
          {
            id: 'c',
            latex: '\\nabla^2 f(\\mathbf{x}_k)',
            correct: false,
            feedback: '∇²f is the Hessian matrix (curvature), not the gradient direction vector.',
          },
        ],
      },
    ],
    completedNote:
      'Update rule assembled! Test custom loss landscapes f(x,y) below and watch α < 2/L vs. α > 2/L live.',
  },

  // 16. Probability & Statistics — CLT
  'prob-clt': {
    title: 'Build the Central Limit Standardization',
    subtitle: 'Center and rescale the sample mean X̄_n so it converges to N(0, 1).',
    prefixLatex: 'Z_n = \\frac{',
    slots: [
      {
        id: 'clt-center',
        label: 'Center Around Population Mean',
        prompt: 'Subtract the population mean μ from what sample statistic?',
        hint: 'The average of n i.i.d. samples.',
        afterLatex: '}{',
        options: [
          {
            id: 'a',
            latex: '\\bar{X}_n - \\mu',
            correct: true,
            feedback: 'Correct! Centering shifts E[X̄_n − μ] to 0 regardless of the parent distribution.',
          },
          {
            id: 'b',
            latex: 'X_1 - \\mu',
            correct: false,
            feedback: 'A single observation X₁ keeps the raw parent shape and never becomes Gaussian.',
          },
          {
            id: 'c',
            latex: '\\sum_{i=1}^n X_i',
            correct: false,
            feedback: 'Without subtracting nμ, the sum drifts away from 0 as n grows.',
          },
        ],
      },
      {
        id: 'clt-se',
        label: 'Standard Error of the Mean',
        prompt: 'Divide by the standard deviation of X̄_n so Var(Z_n) = 1. What is SD(X̄_n)?',
        hint: 'Var(X̄_n) = σ² / n, so take the square root.',
        afterLatex: '}',
        options: [
          {
            id: 'a',
            latex: '\\sigma / \\sqrt{n}',
            correct: true,
            feedback: 'Yes! Averaging n samples shrinks spread by 1/√n, so dividing by σ/√n restores unit variance 1.',
          },
          {
            id: 'b',
            latex: '\\sigma / n',
            correct: false,
            feedback: 'Dividing by σ/n over-scales by √n, causing Z_n to blow up to ±∞.',
          },
          {
            id: 'c',
            latex: '\\sigma',
            correct: false,
            feedback: 'Dividing by σ leaves Var(Z_n) = 1/n → 0, collapsing the bell curve to a spike at 0.',
          },
        ],
      },
      {
        id: 'clt-limit',
        label: 'Limiting Distribution',
        prompt: 'When E[|X|] < ∞ and 0 < σ² < ∞, what does Z_n converge to as n → ∞?',
        hint: 'Standard Normal bell curve.',
        beforeLatex: '\\xrightarrow{d} ',
        options: [
          {
            id: 'a',
            latex: '\\mathcal{N}(0, 1)',
            correct: true,
            feedback: 'Spot on! Uniform, Exponential, and skewed finite-variance laws all collapse onto N(0, 1).',
          },
          {
            id: 'b',
            latex: '\\text{Cauchy}(0, 1)',
            correct: false,
            feedback: 'Cauchy has infinite variance and violates CLT—its sample mean never narrows!',
          },
          {
            id: 'c',
            latex: '\\text{Uniform}(0, 1)',
            correct: false,
            feedback: 'Adding uniform variables smooths corners into a bell curve, not back into a flat box.',
          },
        ],
      },
    ],
    completedNote:
      'CLT assembled! Compare Uniform/Exponential against Cauchy in Controls to see finite variance vs. heavy-tail breakdown.',
  },

  // 17. Abstract Algebra — Groups & Lagrange
  'abstract-groups': {
    title: 'Build Lagrange’s Theorem & Cayley Check',
    subtitle: 'Relate group order |G|, subgroup size |H|, and coset count [G : H].',
    slots: [
      {
        id: 'alg-lag',
        label: 'Group Partition Equation',
        prompt: 'Cosets of H partition finite group G into equal-sized blocks of size |H|. Therefore:',
        hint: 'Total elements = (size of each coset) × (number of cosets).',
        beforeLatex: '|G| = ',
        afterLatex: ',\\quad',
        options: [
          {
            id: 'a',
            latex: '|H|\\cdot [G:H]',
            correct: true,
            feedback: 'Correct! Every coset gH has exactly |H| elements, so |H| must divide |G|.',
          },
          {
            id: 'b',
            latex: '|H| + [G:H]',
            correct: false,
            feedback: 'Disjoint cosets of equal size multiply rather than add.',
          },
          {
            id: 'c',
            latex: '|H|^2',
            correct: false,
            feedback: '|G| need not be a square of |H| (for example |Z₆| = 6 and |⟨2⟩| = 3).',
          },
        ],
      },
      {
        id: 'alg-elem',
        label: 'Element Order Divisibility',
        prompt: 'Since ⟨a⟩ is a subgroup of size ord(a), what must hold for every a ∈ G?',
        hint: 'Raise a to the full group order |G|.',
        beforeLatex: 'a^{|G|} = ',
        afterLatex: ',\\quad',
        options: [
          {
            id: 'a',
            latex: 'e\\;(\\text{identity})',
            correct: true,
            feedback: 'Yes! Because ord(a) divides |G|, repeating a |G| times always lands back at identity e.',
          },
          {
            id: 'b',
            latex: 'a',
            correct: false,
            feedback: 'a^{|G|+1} = a, whereas a^{|G|} = e.',
          },
          {
            id: 'c',
            latex: 'a^{-1}',
            correct: false,
            feedback: 'a^{|G|-1} = a⁻¹, whereas a^{|G|} = e.',
          },
        ],
      },
      {
        id: 'alg-abel',
        label: 'Commutativity Test on Cayley Table',
        prompt: 'When is a group G abelian (like Z_n, unlike D_n for n ≥ 3)?',
        hint: 'Swap row and column indices across the Cayley diagonal.',
        beforeLatex: 'G\\text{ abelian} \\iff ',
        options: [
          {
            id: 'a',
            latex: 'a\\circ b = b\\circ a\\;\\forall a,b',
            correct: true,
            feedback: 'Spot on! On the Cayley table, this means the matrix is symmetric across its main diagonal.',
          },
          {
            id: 'b',
            latex: 'a\\circ b = e\\;\\forall a,b',
            correct: false,
            feedback: 'Only inverses multiply to identity e; every row/column is a permutation of G.',
          },
          {
            id: 'c',
            latex: 'a\\circ a = e\\;\\forall a',
            correct: false,
            feedback: 'Having all elements of order ≤ 2 implies abelian, but cyclic groups like Z₅ are abelian without a² = e.',
          },
        ],
      },
    ],
    completedNote:
      'Lagrange & Cayley symmetry built! Toggle D_n vs Z_n in Controls to spot non-abelian asymmetry a∘b ≠ b∘a.',
  },

  // 18. Numerical Analysis — Newton-Raphson
  'numerical-analysis': {
    title: 'Build the Newton–Raphson Root Step',
    subtitle: 'Intersect the tangent line at x_n with the x-axis to get x_{n+1}.',
    prefixLatex: 'x_{n+1} = x_n - ',
    slots: [
      {
        id: 'na-num',
        label: 'Tangent Rise to Zero',
        prompt: 'From height f(x_n) down to 0, what goes in the numerator of the tangent x-intercept?',
        hint: 'Tangent equation: 0 = f(x_n) + f′(x_n)(x_{n+1} − x_n).',
        beforeLatex: '\\frac{',
        afterLatex: '}{',
        options: [
          {
            id: 'a',
            latex: 'f(x_n)',
            correct: true,
            feedback: 'Correct! Solving 0 = f(x_n) + f′(x_n)Δx gives Δx = −f(x_n) / f′(x_n).',
          },
          {
            id: 'b',
            latex: "f'(x_n)",
            correct: false,
            feedback: 'Putting f′ on top inverts the tangent triangle (giving rise/slope instead of run).',
          },
          {
            id: 'c',
            latex: 'x_n',
            correct: false,
            feedback: 'The step must vanish when f(x_n) = 0, not when x_n = 0.',
          },
        ],
      },
      {
        id: 'na-den',
        label: 'Local Tangent Slope',
        prompt: 'Divide f(x_n) by which quantity to convert vertical height into horizontal run?',
        hint: 'Slope of the tangent line at x_n.',
        afterLatex: '}',
        options: [
          {
            id: 'a',
            latex: "f'(x_n)",
            correct: true,
            feedback: 'Yes! Dividing height by slope projects straight down the tangent line to the x-axis.',
          },
          {
            id: 'b',
            latex: 'f(x_n)',
            correct: false,
            feedback: 'Dividing f(x_n)/f(x_n) = 1 would always step left by 1 regardless of the curve!',
          },
          {
            id: 'c',
            latex: "f''(x_n)",
            correct: false,
            feedback: 'f″ measures curvature; Newton’s method uses the first-order tangent slope f′(x_n).',
          },
        ],
      },
      {
        id: 'na-trap',
        label: 'Breakdown Condition',
        prompt: 'When does Newton–Raphson explode off to infinity or stall?',
        hint: 'Look at the denominator of f(x_n) / f′(x_n).',
        beforeLatex: ',\\quad \\text{fails when } ',
        options: [
          {
            id: 'a',
            latex: "f'(x_n) \\approx 0",
            correct: true,
            feedback: 'Exact! A flat tangent f′ ≈ 0 shoots the x-intercept off to huge numbers.',
          },
          {
            id: 'b',
            latex: 'f(x_n) = 0',
            correct: false,
            feedback: 'f(x_n) = 0 means you already found the root!',
          },
          {
            id: 'c',
            latex: "f'(x_n) = 1",
            correct: false,
            feedback: 'Unit slope f′ = 1 is completely well-conditioned.',
          },
        ],
      },
    ],
    completedNote:
      'Newton–Raphson built! Try a custom f(x) below or load "Flat-Tangent Trap" in Controls to see f′(x_n) ≈ 0 shoot away.',
  },

  // 19. Functional Analysis — L^p Norms
  'functional-lp': {
    title: 'Build the Lᵖ Norm & Convexity Rule',
    subtitle: 'Generalize Manhattan (p=1), Euclidean (p=2), and Chebyshev (p=∞) distances.',
    prefixLatex: '\\|\\mathbf{x}\\|_p = \\left(',
    slots: [
      {
        id: 'lp-sum',
        label: 'Coordinate Power Sum',
        prompt: 'Inside the p-th root, how do we aggregate components x₁, …, x_n?',
        hint: 'Raise each absolute value |x_i| to power p and sum.',
        afterLatex: '\\right)',
        options: [
          {
            id: 'a',
            latex: '\\sum_{i=1}^n |x_i|^p',
            correct: true,
            feedback: 'Correct! Absolute values ensure non-negativity even for odd or fractional p.',
          },
          {
            id: 'b',
            latex: '\\sum_{i=1}^n x_i^p',
            correct: false,
            feedback: 'Without |·|, negative coordinates cancel out or fail for non-integer p.',
          },
          {
            id: 'c',
            latex: '\\prod_{i=1}^n |x_i|^p',
            correct: false,
            feedback: 'Multiplying components makes any vector on an axis have zero "norm", violating definiteness.',
          },
        ],
      },
      {
        id: 'lp-root',
        label: 'Homogeneity Exponent',
        prompt: 'Raise the sum to which outer exponent so ||c x||_p = |c| ||x||_p?',
        hint: 'Undo the p-th power inside.',
        beforeLatex: '^{',
        afterLatex: '}',
        options: [
          {
            id: 'a',
            latex: '1/p',
            correct: true,
            feedback: 'Yes! (|c|^p)^{1/p} = |c| restores linear scaling homogeneity.',
          },
          {
            id: 'b',
            latex: 'p',
            correct: false,
            feedback: 'Exponent p would raise components to p² instead of recovering degree 1.',
          },
          {
            id: 'c',
            latex: '-1/p',
            correct: false,
            feedback: 'Negative exponent shrinks larger vectors toward zero.',
          },
        ],
      },
      {
        id: 'lp-conv',
        label: 'Triangle Inequality Threshold',
        prompt: 'For which p is the unit ball convex (satisfying Minkowski’s triangle inequality)?',
        hint: 'Slide p below 1 in the canvas to watch the ball pinch inward!',
        beforeLatex: ',\\quad \\text{true norm} \\iff ',
        options: [
          {
            id: 'a',
            latex: 'p \\ge 1',
            correct: true,
            feedback: 'Spot on! For p < 1 the ball pinches inward, breaking convexity and the triangle inequality.',
          },
          {
            id: 'b',
            latex: '0 < p < 1',
            correct: false,
            feedback: 'For 0 < p < 1, ||·||_p is only a quasi-norm: midpoints of unit vectors escape outside the ball.',
          },
          {
            id: 'c',
            latex: 'p = 2\\text{ only}',
            correct: false,
            feedback: 'p = 2 is the unique Hilbert/inner-product norm, but every p ≥ 1 is a valid Banach norm.',
          },
        ],
      },
    ],
    completedNote:
      'Lᵖ norm built! Drag p across p = 1 in Controls to see the unit ball switch between pinched non-convex and diamond/circle/square.',
  },

  // 20. Numerical Methods — ODE Integrators & Stiffness
  'numerical-ode': {
    title: 'Build Explicit Euler & Stiffness Stability',
    subtitle: 'Advance y_{n+1} by slope f(t_n, y_n) and check step-size stability h.',
    slots: [
      {
        id: 'ode-step',
        label: 'Explicit Euler Update',
        prompt: 'Using step size h and slope f(t_n, y_n), how does Euler predict y_{n+1}?',
        hint: 'Current value + step × current slope.',
        beforeLatex: 'y_{n+1} = y_n + ',
        afterLatex: ',\\quad',
        options: [
          {
            id: 'a',
            latex: 'h\\,f(t_n, y_n)',
            correct: true,
            feedback: 'Correct! Euler follows the tangent line at (t_n, y_n) over horizontal step h.',
          },
          {
            id: 'b',
            latex: '\\frac{f(t_n, y_n)}{h}',
            correct: false,
            feedback: 'Dividing by h makes smaller steps take larger jumps.',
          },
          {
            id: 'c',
            latex: 'h^2\\,f(t_n, y_n)',
            correct: false,
            feedback: 'h² shrinks step displacement to O(h²) instead of O(h).',
          },
        ],
      },
      {
        id: 'ode-amp',
        label: 'Test Equation Amplification',
        prompt: 'Applying Euler to y′ = λy multiplies y_n by what amplification factor g(hλ)?',
        hint: 'y_{n+1} = y_n + h(λ y_n) = ( ? ) y_n.',
        beforeLatex: 'y_{n+1} = ',
        afterLatex: '\\,y_n',
        options: [
          {
            id: 'a',
            latex: '(1 + h\\lambda)',
            correct: true,
            feedback: 'Yes! Each step scales y_n by (1 + hλ), approximating e^{hλ} to first order.',
          },
          {
            id: 'b',
            latex: '(1 - h\\lambda)',
            correct: false,
            feedback: '1 − hλ flips the sign of λ (that appears in the denominator of Implicit Euler 1/(1 − hλ)).',
          },
          {
            id: 'c',
            latex: 'h\\lambda',
            correct: false,
            feedback: 'You forgot the base term y_n (which contributes 1).',
          },
        ],
      },
      {
        id: 'ode-stiff',
        label: 'Stiff Decay Stability Limit (λ < 0)',
        prompt: 'For decaying ODEs (λ = −k < 0), what keeps |1 − hk| ≤ 1 so Euler doesn’t blow up?',
        hint: '1 − hk ≥ −1 ⇒ hk ≤ ?',
        beforeLatex: ',\\quad \\text{stable} \\iff ',
        options: [
          {
            id: 'a',
            latex: 'h|\\lambda| \\le 2',
            correct: true,
            feedback: 'Spot on! Once h|λ| > 2, |1 + hλ| > 1 and numerical errors flip sign and explode exponentially.',
          },
          {
            id: 'b',
            latex: 'h|\\lambda| \\ge 2',
            correct: false,
            feedback: 'Exceeding 2 triggers alternating sawtooth blow-up.',
          },
          {
            id: 'c',
            latex: 'h = 1',
            correct: false,
            feedback: 'The maximum safe step shrinks inversely with stiffness |λ|: h ≤ 2/|λ|.',
          },
        ],
      },
    ],
    completedNote:
      'Euler stability derived! Load the Stiff Decay preset in Controls to watch Euler explode past h|λ| > 2 while RK4 stays smooth.',
  },

  // 21. Optimal Control — Bang-Bang vs LQR
  'optimal-control': {
    title: 'Build LQR & Bang-Bang Control Law',
    subtitle: 'Steer state (x, v) to the origin under actuator saturation |u| ≤ u_max.',
    slots: [
      {
        id: 'oc-fb',
        label: 'Linear State Feedback',
        prompt: 'How does LQR choose control u from state x = [pos, vel]ᵀ using gain K?',
        hint: 'Pull opposite to positive displacement/velocity.',
        beforeLatex: 'u_{\\text{LQR}} = ',
        afterLatex: ',\\quad',
        options: [
          {
            id: 'a',
            latex: '-K\\mathbf{x}(t)',
            correct: true,
            feedback: 'Correct! Negative feedback u = −k₁x − k₂v damps both position error and velocity.',
          },
          {
            id: 'b',
            latex: '+K\\mathbf{x}(t)',
            correct: false,
            feedback: 'Positive feedback pushes the system further away from the origin!',
          },
          {
            id: 'c',
            latex: '-K\\mathbf{u}(t)',
            correct: false,
            feedback: 'Feedback must depend on the state x(t), not on u(t) itself.',
          },
        ],
      },
      {
        id: 'oc-sat',
        label: 'Actuator Saturation',
        prompt: 'Real thrusters have limit u_max. How do we clamp the control command?',
        hint: 'Restrict u to [−u_max, +u_max].',
        beforeLatex: 'u(t) = ',
        afterLatex: ',\\quad',
        options: [
          {
            id: 'a',
            latex: '\\text{clip}(u_{\\text{LQR}},\\,-u_{\\max},\\,u_{\\max})',
            correct: true,
            feedback: 'Yes! Clipping enforces |u(t)| ≤ u_max while staying proportional near the target.',
          },
          {
            id: 'b',
            latex: 'u_{\\max}^2',
            correct: false,
            feedback: 'Applying constant max thrust forever shoots right past the origin.',
          },
          {
            id: 'c',
            latex: '0',
            correct: false,
            feedback: 'Zero control leaves the system drifting uncontrollably.',
          },
        ],
      },
      {
        id: 'oc-bb',
        label: 'Pontryagin Bang-Bang Switch',
        prompt: 'For minimum-time braking of ẍ = u with |u| ≤ u_max, where do you flip u = −u_max → +u_max?',
        hint: 'On the parabolic braking curve x + v|v|/(2 u_max) = 0.',
        beforeLatex: '\\text{Switch curve: } ',
        options: [
          {
            id: 'a',
            latex: 'x + \\frac{v|v|}{2u_{\\max}} = 0',
            correct: true,
            feedback: 'Perfect! Full braking distance v²/(2 u_max) lands both x = 0 and v = 0 simultaneously.',
          },
          {
            id: 'b',
            latex: 'x = 0',
            correct: false,
            feedback: 'Waiting until x = 0 to brake means you arrive at x = 0 with full speed and overshoot!',
          },
          {
            id: 'c',
            latex: 'v = 0',
            correct: false,
            feedback: 'Switching at v = 0 ignores position error x.',
          },
        ],
      },
    ],
    completedNote:
      'Optimal control laws built! Compare Bang-Bang’s sharp switching curve with LQR’s smooth spiral in the phase plane.',
  },

  // 22. Combinatorial Optimization — Simulated Annealing
  'combinatorial-tsp': {
    title: 'Build Simulated Annealing Acceptance',
    subtitle: 'Escape local TSP traps by accepting uphill moves with probability exp(−ΔE/T).',
    slots: [
      {
        id: 'co-better',
        label: 'Improving Move (ΔE ≤ 0)',
        prompt: 'If a 2-opt swap shortens the tour (ΔE = L_new − L_old ≤ 0), what should happen?',
        hint: 'Always keep strictly shorter tours.',
        beforeLatex: '\\Delta E \\le 0 \\implies P(\\text{accept}) = ',
        afterLatex: ',\\quad',
        options: [
          {
            id: 'a',
            latex: '1',
            correct: true,
            feedback: 'Correct! Improving moves are always accepted immediately.',
          },
          {
            id: 'b',
            latex: '0',
            correct: false,
            feedback: 'Rejecting shorter tours would prevent any optimization progress.',
          },
          {
            id: 'c',
            latex: 'T',
            correct: false,
            feedback: 'Temperature T can exceed 1 or drop to 0, whereas improving moves always have probability 1.',
          },
        ],
      },
      {
        id: 'co-worse',
        label: 'Metropolis Uphill Escape (ΔE > 0)',
        prompt: 'If a swap makes the tour longer by ΔE > 0, with what probability do we still accept it?',
        hint: 'Boltzmann exponential factor decaying with ΔE/T.',
        beforeLatex: '\\Delta E > 0 \\implies P(\\text{accept}) = ',
        options: [
          {
            id: 'a',
            latex: '\\exp\\left(-\\frac{\\Delta E}{T}\\right)',
            correct: true,
            feedback: 'Yes! Small uphill detours or high temperatures T allow escaping local minima.',
          },
          {
            id: 'b',
            latex: '\\exp\\left(+\\frac{\\Delta E}{T}\\right)',
            correct: false,
            feedback: 'Positive exponent exceeds 1 and prefers WORSE tours!',
          },
          {
            id: 'c',
            latex: '\\frac{T}{\\Delta E}',
            correct: false,
            feedback: 'T/ΔE can exceed 1 and lacks exponential suppression of big bad jumps.',
          },
        ],
      },
      {
        id: 'co-cool',
        label: 'Annealing Schedule T → 0',
        prompt: 'As temperature T cools toward 0 late in the search, how does SA behave?',
        hint: 'exp(−ΔE / T) → 0 for ΔE > 0.',
        beforeLatex: ',\\quad T \\to 0^+ \\implies ',
        options: [
          {
            id: 'a',
            latex: '\\text{freezes into greedy descent}',
            correct: true,
            feedback: 'Spot on! High T explores globally; low T refines into a tight local optimum.',
          },
          {
            id: 'b',
            latex: '\\text{accepts all random swaps}',
            correct: false,
            feedback: 'Random-walk acceptance happens at T → ∞, not T → 0.',
          },
          {
            id: 'c',
            latex: '\\text{resets the tour}',
            correct: false,
            feedback: 'SA cools smoothly rather than discarding progress.',
          },
        ],
      },
    ],
    completedNote:
      'Metropolis rule assembled! Raise Temperature T in Controls to untangle crossed TSP loops, then cool T to lock in.',
  },

  // 23. PDE — Heat Diffusion, Wave & CFL Stability
  'pde-heat-wave': {
    title: 'Build the Heat FTCS CFL Stability Condition',
    subtitle: 'Prevent sawtooth blow-up in explicit finite-difference PDE solvers.',
    slots: [
      {
        id: 'pde-curv',
        label: 'Discrete Second Derivative',
        prompt: 'What stencil approximates ∂²u/∂x² at grid node i?',
        hint: 'Neighbor average minus 2× center, divided by (Δx)².',
        beforeLatex: 'u_{xx}(x_i) \\approx \\frac{',
        afterLatex: '}{(\\Delta x)^2},\\quad',
        options: [
          {
            id: 'a',
            latex: 'u_{i+1} - 2u_i + u_{i-1}',
            correct: true,
            feedback: 'Correct! Temperature flows inward whenever neighbors are warmer than u_i.',
          },
          {
            id: 'b',
            latex: 'u_{i+1} - u_{i-1}',
            correct: false,
            feedback: 'u_{i+1} − u_{i-1} approximates the first derivative (slope), not curvature.',
          },
          {
            id: 'c',
            latex: 'u_{i+1} + u_i + u_{i-1}',
            correct: false,
            feedback: 'Summing values does not vanish on linear or constant functions.',
          },
        ],
      },
      {
        id: 'pde-r',
        label: 'Dimensionless Diffusion Number r',
        prompt: 'Grouping α, Δt, and Δx in u_i^{n+1} = u_i^n + r(u_{i+1} − 2u_i + u_{i-1}), what is r?',
        hint: 'Diffusivity α × time step Δt over grid spacing squared.',
        beforeLatex: 'r = ',
        options: [
          {
            id: 'a',
            latex: '\\frac{\\alpha\\,\\Delta t}{(\\Delta x)^2}',
            correct: true,
            feedback: 'Yes! Refining Δx by 2× shrinks the safe Δt by 4× because of (Δx)².',
          },
          {
            id: 'b',
            latex: '\\frac{\\alpha\\,\\Delta x}{\\Delta t}',
            correct: false,
            feedback: 'Smaller Δt should make r smaller (more stable), not larger.',
          },
          {
            id: 'c',
            latex: '\\frac{c\\,\\Delta t}{\\Delta x}',
            correct: false,
            feedback: 'c Δt / Δx is the Wave equation CFL number (first-order space/time ratio), not Heat.',
          },
        ],
      },
      {
        id: 'pde-bound',
        label: 'FTCS Stability Threshold',
        prompt: 'What upper bound on r keeps the weighted average (1−2r)u_i + r(u_{i+1}+u_{i-1}) non-negative?',
        hint: '1 − 2r ≥ 0.',
        beforeLatex: '\\le ',
        options: [
          {
            id: 'a',
            latex: '\\frac{1}{2}',
            correct: true,
            feedback: 'Perfect! Past r = 0.5, the center weight (1 − 2r) turns negative and amplifies zig-zags.',
          },
          {
            id: 'b',
            latex: '1',
            correct: false,
            feedback: 'r ≤ 1 is the Wave CFL bound; Heat FTCS blows up between 0.5 and 1.0!',
          },
          {
            id: 'c',
            latex: '2',
            correct: false,
            feedback: 'At r = 2, every step flips and triples high-frequency oscillation.',
          },
        ],
      },
    ],
    completedNote:
      'CFL condition derived! Push r from 0.48 to 0.54 in Controls to watch the exact sawtooth instability appear.',
  },

  // 24. Modeling & Simulation — Lotka-Volterra & SIR
  'modeling-dynamics': {
    title: 'Build the SIR Epidemic Threshold R₀',
    subtitle: 'Predict whether an outbreak spreads or dies out from contact vs. recovery rates.',
    slots: [
      {
        id: 'ms-inf',
        label: 'Infection Rate dI/dt',
        prompt: 'In dI/dt = β S I − γ I, what does the negative term −γI represent?',
        hint: 'Infected individuals recovering (or being removed) at rate γ.',
        beforeLatex: '\\frac{dI}{dt} = \\beta S I ',
        afterLatex: ',\\quad',
        options: [
          {
            id: 'a',
            latex: '- \\gamma I',
            correct: true,
            feedback: 'Correct! Each infected person leaves the I compartment at per-capita recovery rate γ.',
          },
          {
            id: 'b',
            latex: '+ \\gamma S',
            correct: false,
            feedback: 'Susceptibles do not recover without first being infected.',
          },
          {
            id: 'c',
            latex: '- \\beta S',
            correct: false,
            feedback: 'Infection requires contact between S AND I (product S·I).',
          },
        ],
      },
      {
        id: 'ms-r0',
        label: 'Basic Reproduction Number R₀',
        prompt: 'At the start (S ≈ 1), dI/dt = (β − γ)I > 0 iff what ratio exceeds 1?',
        hint: 'Transmission rate β divided by recovery rate γ.',
        beforeLatex: 'R_0 = ',
        options: [
          {
            id: 'a',
            latex: '\\frac{\\beta}{\\gamma}',
            correct: true,
            feedback: 'Yes! R₀ = β/γ counts average secondary infections caused by one case before recovery.',
          },
          {
            id: 'b',
            latex: '\\frac{\\gamma}{\\beta}',
            correct: false,
            feedback: 'γ/β is recovery over transmission—that is 1/R₀, which shrinks during severe outbreaks.',
          },
          {
            id: 'c',
            latex: '\\beta \\cdot \\gamma',
            correct: false,
            feedback: 'Faster recovery γ must DECREASE R₀, not increase it.',
          },
        ],
      },
      {
        id: 'ms-epid',
        label: 'Outbreak Condition',
        prompt: 'When does an infection spike instead of immediately dying out?',
        hint: 'Each infected person must replace themselves with > 1 new case.',
        beforeLatex: '\\implies \\text{Epidemic} \\iff ',
        options: [
          {
            id: 'a',
            latex: 'R_0 > 1',
            correct: true,
            feedback: 'Spot on! When R₀ > 1, I(t) grows exponentially until susceptible pool S drops below 1/R₀.',
          },
          {
            id: 'b',
            latex: 'R_0 < 1',
            correct: false,
            feedback: 'When R₀ < 1, dI/dt < 0 from day 0 and the disease dies out monotonically.',
          },
          {
            id: 'c',
            latex: 'R_0 = 0',
            correct: false,
            feedback: 'R₀ = 0 means zero transmission (β = 0).',
          },
        ],
      },
    ],
    completedNote:
      'SIR threshold built! Slide β and γ in Controls across R₀ = 1 to watch the epidemic peak appear or vanish.',
  },

  // 25. Time Series — AR(1) & Unit-Root Stationarity
  'time-series-ar1': {
    title: 'Build the AR(1) Process & Stationarity Bound',
    subtitle: 'See how autoregressive memory φ controls variance and autocorrelation decay.',
    slots: [
      {
        id: 'ts-eq',
        label: 'AR(1) Recurrence',
        prompt: 'How does today’s value X_t depend on yesterday’s value X_{t−1} and fresh shock ε_t?',
        hint: 'Scale yesterday by persistence φ and add white noise ε_t.',
        beforeLatex: 'X_t = ',
        afterLatex: ',\\quad',
        options: [
          {
            id: 'a',
            latex: '\\phi X_{t-1} + \\varepsilon_t',
            correct: true,
            feedback: 'Correct! φ controls how strongly past shocks linger into the future.',
          },
          {
            id: 'b',
            latex: '\\phi \\varepsilon_{t-1} + X_t',
            correct: false,
            feedback: 'Dependence on lagged noise ε_{t−1} defines an MA(1) process, and X_t cannot equal itself + noise.',
          },
          {
            id: 'c',
            latex: '\\phi t + \\varepsilon_t',
            correct: false,
            feedback: 'φt is a deterministic linear time trend, not an autoregressive feedback.',
          },
        ],
      },
      {
        id: 'ts-stat',
        label: 'Weak Stationarity Condition',
        prompt: 'For X_t to stay bounded with constant variance (instead of a random walk), what must hold for φ?',
        hint: 'Shocks must shrink geometrically over time: φ^k → 0.',
        beforeLatex: '\\text{Stationary} \\iff ',
        afterLatex: ',\\quad',
        options: [
          {
            id: 'a',
            latex: '|\\phi| < 1',
            correct: true,
            feedback: 'Yes! For |φ| < 1, ACF decays exponentially as ρ(k) = φ^k and Var(X) = σ²/(1 − φ²).',
          },
          {
            id: 'b',
            latex: '|\\phi| = 1',
            correct: false,
            feedback: 'φ = 1 is a non-stationary Unit-Root random walk whose variance grows linearly with t!',
          },
          {
            id: 'c',
            latex: '|\\phi| > 1',
            correct: false,
            feedback: '|φ| > 1 explodes exponentially to ±∞.',
          },
        ],
      },
      {
        id: 'ts-var',
        label: 'Stationary Variance',
        prompt: 'Solving Var(X_t) = φ² Var(X_{t−1}) + σ² gives what finite variance when |φ| < 1?',
        hint: 'Move φ² Var(X) to the left: (1 − φ²) Var(X) = σ².',
        beforeLatex: '\\text{Var}(X_t) = ',
        options: [
          {
            id: 'a',
            latex: '\\frac{\\sigma^2}{1 - \\phi^2}',
            correct: true,
            feedback: 'Perfect! As |φ| → 1, denominator 1 − φ² → 0 and variance diverges.',
          },
          {
            id: 'b',
            latex: '\\sigma^2(1 - \\phi^2)',
            correct: false,
            feedback: 'Positive memory φ INCREASES variance above σ², rather than shrinking it.',
          },
          {
            id: 'c',
            latex: '\\frac{\\sigma}{1 - \\phi}',
            correct: false,
            feedback: 'Variance scales quadratically with σ² and φ², not linearly.',
          },
        ],
      },
    ],
    completedNote:
      'AR(1) mastered! Load "Unit-Root Random Walk (φ = 1.0)" in Controls to see slow wandering and flat ACF ≈ 1.',
  },

  // 26. Queueing Systems — M/M/1 & Little's Law
  'queueing-mm1': {
    title: 'Build the M/M/1 Queue Congestion Law',
    subtitle: 'See why waiting lines explode hyperbolically as arrival rate λ approaches service μ.',
    slots: [
      {
        id: 'qm-rho',
        label: 'Server Utilization ρ',
        prompt: 'With arrival rate λ and service capacity μ, what fraction of time is the server busy?',
        hint: 'Demand rate λ divided by service rate μ.',
        beforeLatex: '\\rho = ',
        afterLatex: ',\\quad',
        options: [
          {
            id: 'a',
            latex: '\\frac{\\lambda}{\\mu}',
            correct: true,
            feedback: 'Correct! Stability requires arrival rate λ < service rate μ, i.e., ρ < 1.',
          },
          {
            id: 'b',
            latex: '\\frac{\\mu}{\\lambda}',
            correct: false,
            feedback: 'μ/λ > 1 when the server has spare capacity, so it cannot be utilization ≤ 1.',
          },
          {
            id: 'c',
            latex: '\\lambda - \\mu',
            correct: false,
            feedback: 'Utilization ρ is a dimensionless ratio, not a rate difference.',
          },
        ],
      },
      {
        id: 'qm-len',
        label: 'Mean Number in System L',
        prompt: 'For Markov arrivals and exponential service (ρ < 1), what is the steady-state mean queue L?',
        hint: 'Diverges toward ∞ as 1 − ρ → 0.',
        beforeLatex: 'L = ',
        afterLatex: ',\\quad',
        options: [
          {
            id: 'a',
            latex: '\\frac{\\rho}{1 - \\rho}',
            correct: true,
            feedback: 'Yes! At ρ = 0.5, L = 1; at ρ = 0.9, L = 9; at ρ = 0.98, L = 49!',
          },
          {
            id: 'b',
            latex: '\\frac{1}{\\rho}',
            correct: false,
            feedback: '1/ρ would imply infinite queue when arrivals λ → 0!',
          },
          {
            id: 'c',
            latex: '\\rho(1 - \\rho)',
            correct: false,
            feedback: 'ρ(1 − ρ) goes to 0 at 100% utilization instead of blowing up!',
          },
        ],
      },
      {
        id: 'qm-little',
        label: 'Little’s Law (L, λ, W)',
        prompt: 'How does Little’s Law connect mean queue count L, arrival rate λ, and mean wait time W?',
        hint: 'Queue size equals arrival flow rate times average stay duration.',
        beforeLatex: '\\text{Little’s Law: } ',
        options: [
          {
            id: 'a',
            latex: 'L = \\lambda W',
            correct: true,
            feedback: 'Spot on! L = λW holds universally across almost every stable queueing system.',
          },
          {
            id: 'b',
            latex: 'L = \\frac{W}{\\lambda}',
            correct: false,
            feedback: 'Faster arrivals λ increase average queue size L for a given wait time W.',
          },
          {
            id: 'c',
            latex: 'L = \\mu W',
            correct: false,
            feedback: 'Wait count is driven by incoming arrival rate λ (note W = L/λ = 1/(μ − λ)).',
          },
        ],
      },
    ],
    completedNote:
      'Queueing law built! Push λ close to μ in Controls to witness the 1/(1 − ρ) congestion cliff live.',
  },

  // 27. Monte Carlo Simulation — Convergence & Importance Sampling
  'monte-carlo-pi': {
    title: 'Build Monte Carlo Error Convergence',
    subtitle: 'Understand the universal 1/√N law and how Importance Sampling cuts σ.',
    slots: [
      {
        id: 'mc-est',
        label: 'Monte Carlo Estimator',
        prompt: 'Using N i.i.d. samples X_i drawn uniformly (or from q), how do we estimate E[g(X)]?',
        hint: 'Sample average of g(X_i) (with ratio f/q under importance sampling).',
        beforeLatex: '\\hat{I}_N = ',
        afterLatex: ',\\quad',
        options: [
          {
            id: 'a',
            latex: '\\frac{1}{N}\\sum_{i=1}^N g(X_i)',
            correct: true,
            feedback: 'Correct! By the Law of Large Numbers, the sample average converges to E[g(X)].',
          },
          {
            id: 'b',
            latex: '\\sum_{i=1}^N g(X_i)',
            correct: false,
            feedback: 'Without dividing by N, the sum scales with N instead of converging to the integral.',
          },
          {
            id: 'c',
            latex: '\\max_{1\\le i\\le N} g(X_i)',
            correct: false,
            feedback: 'Taking the max estimates the supremum, not the average integral.',
          },
        ],
      },
      {
        id: 'mc-err',
        label: 'Root-Mean-Square Error Scaling',
        prompt: 'Since Var(Î_N) = σ² / N, how fast does the typical error (RMSE) shrink with N?',
        hint: 'Take the square root of σ² / N.',
        beforeLatex: '\\text{RMSE} = ',
        options: [
          {
            id: 'a',
            latex: '\\frac{\\sigma}{\\sqrt{N}}',
            correct: true,
            feedback: 'Yes! Cutting Monte Carlo error by 10× requires 100× more random samples!',
          },
          {
            id: 'b',
            latex: '\\frac{\\sigma}{N}',
            correct: false,
            feedback: 'O(1/N) happens in deterministic Quasi-Monte Carlo or midpoint rules, not i.i.d. random sampling.',
          },
          {
            id: 'c',
            latex: '\\frac{\\sigma}{N^2}',
            correct: false,
            feedback: 'O(1/N²) is Trapezoidal deterministic quadrature in 1D, much faster than Monte Carlo.',
          },
        ],
      },
      {
        id: 'mc-is',
        label: 'Importance Sampling Weight',
        prompt: 'If we sample from a proposal density q(x) instead of p(x), what weight keeps the estimate unbiased?',
        hint: 'Multiply by target density / proposal density.',
        beforeLatex: ',\\quad w(x) = ',
        options: [
          {
            id: 'a',
            latex: '\\frac{p(x)}{q(x)}',
            correct: true,
            feedback: 'Perfect! E_q[g(X) p(X)/q(X)] = ∫ g(x) p(x) dx—zero bias and tiny σ when q ∝ |g|p!',
          },
          {
            id: 'b',
            latex: '\\frac{q(x)}{p(x)}',
            correct: false,
            feedback: 'Flipping to q/p double-weights oversampled regions instead of correcting for q.',
          },
          {
            id: 'c',
            latex: 'p(x) - q(x)',
            correct: false,
            feedback: 'Additive differences do not cancel the proposal measure q(x) dx in the integral.',
          },
        ],
      },
    ],
    completedNote:
      'Monte Carlo convergence mastered! Toggle Importance Sampling in Controls to compare σ/√N slopes on the log-log plot.',
  },

  // 28. Complex Analysis — Holomorphic Conformal Maps
  'complex-conformal': {
    title: 'Build the Holomorphic Conformal Conditions',
    subtitle: 'See why complex-differentiable maps preserve 90° grid angles whenever f′(z₀) ≠ 0.',
    slots: [
      {
        id: 'cx-cr1',
        label: 'Cauchy–Riemann Equation I',
        prompt: 'For f(x + iy) = u(x,y) + i v(x,y) to be holomorphic, ∂u/∂x must equal:',
        hint: 'Match horizontal stretching of u with vertical stretching of v.',
        beforeLatex: '\\frac{\\partial u}{\\partial x} = ',
        afterLatex: ',\\quad',
        options: [
          {
            id: 'a',
            latex: '\\frac{\\partial v}{\\partial y}',
            correct: true,
            feedback: 'Correct! Together with u_y = −v_x, this forces the 2×2 Jacobian to be a pure scaled rotation!',
          },
          {
            id: 'b',
            latex: '-\\frac{\\partial v}{\\partial y}',
            correct: false,
            feedback: 'A minus sign here corresponds to anti-holomorphic (reflection) maps like f(z) = z̄, which reverse orientation.',
          },
          {
            id: 'c',
            latex: '0',
            correct: false,
            feedback: 'Setting u_x = 0 would forbid simple holomorphic maps like f(z) = z!',
          },
        ],
      },
      {
        id: 'cx-cr2',
        label: 'Cauchy–Riemann Equation II',
        prompt: 'And how does ∂u/∂y relate to ∂v/∂x so the Jacobian rotates cleanly by 90°?',
        hint: 'One of them carries a minus sign, just like a 2D rotation matrix [a, −b; b, a].',
        beforeLatex: '\\frac{\\partial u}{\\partial y} = ',
        afterLatex: ',\\quad',
        options: [
          {
            id: 'a',
            latex: '-\\frac{\\partial v}{\\partial x}',
            correct: true,
            feedback: 'Yes! Jacobian [[a, −b], [b, a]] = |f′(z)| · Rotation(arg f′(z)), preserving all angles!',
          },
          {
            id: 'b',
            latex: '\\frac{\\partial v}{\\partial x}',
            correct: false,
            feedback: 'Equal signs give a symmetric shear rather than a conformal rotation.',
          },
          {
            id: 'c',
            latex: '\\frac{\\partial u}{\\partial x}',
            correct: false,
            feedback: 'Equating u_y = u_x aligns columns instead of keeping them orthogonal.',
          },
        ],
      },
      {
        id: 'cx-crit',
        label: 'Conformal Angle Preservation',
        prompt: 'At which points does a holomorphic map FAIL to preserve angles (like z = 0 for z²)?',
        hint: 'When the local scaling factor |f′(z₀)| collapses to zero.',
        beforeLatex: '\\text{Angles break if } ',
        options: [
          {
            id: 'a',
            latex: "f'(z_0) = 0",
            correct: true,
            feedback: 'Spot on! At critical points f′(z₀) = 0 (like z = 0 in z² or z = ±1 in Joukowsky), angles multiply!',
          },
          {
            id: 'b',
            latex: 'f(z_0) = 0',
            correct: false,
            feedback: 'Simple roots f(z₀) = 0 with f′(z₀) ≠ 0 still preserve 90° angles cleanly.',
          },
          {
            id: 'c',
            latex: "f'(z_0) = i",
            correct: false,
            feedback: 'f′(z₀) = i simply rotates local curves by 90° without distorting their intersection angles.',
          },
        ],
      },
    ],
    completedNote:
      'Conformal conditions built! Scrub Morph t in Controls on w = z² or Joukowsky w = z + 1/z to watch angles hold everywhere except f′(z₀) = 0.',
  },
}

export function getFormulaBuilderForModule(
  moduleId: string,
): FormulaBuilderSpec | undefined {
  return FORMULA_BUILDERS[moduleId]
}
