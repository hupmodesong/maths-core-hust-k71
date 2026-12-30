import { createSyllabusChapterModule } from '../modules/courses/SyllabusChapterFactory'
import type { MathModuleContract } from '../types/curriculum'

/**
 * Structured HUST MI-code + MIT OCW university syllabus chapters for the 13 upper-division courses.
 * Each course gets 2 rich interactive derivation chapters linked back to its flagship visualizer.
 */
export const UPPER_DIVISION_CHAPTER_MODULES: MathModuleContract[] = [
  // MI3050E — Optimization Methods
  createSyllabusChapterModule({
    id: 'opt-simplex-lp',
    courseCode: 'MI3050E',
    title: 'Linear Programming & Simplex Method',
    beginnerSummary:
      'Linear programs optimize a flat objective hyperplane over a convex polytope. The Simplex algorithm hops along adjacent vertices, strictly improving the objective at every pivot until optimality.',
    formulaAnatomy: {
      title: 'Standard Form Linear Program',
      fullLatex:
        '\\min \\textcolor{#58C4DD}{\\mathbf{c}^T\\mathbf{x}} \\quad \\text{s.t.} \\quad \\textcolor{#F4D03F}{A\\mathbf{x} = \\mathbf{b}},\\; \\textcolor{#83C167}{\\mathbf{x} \\ge 0}',
      terms: [
        { id: 'lp-c', latex: '\\mathbf{c}^T\\mathbf{x}', color: 'blue', label: 'Linear Objective', meaning: 'Defines parallel cost hyperplanes sweeping the feasible set.' },
        { id: 'lp-ab', latex: 'A\\mathbf{x}=\\mathbf{b}', color: 'yellow', label: 'Equality Constraints', meaning: 'Introduce slack variables to convert inequalities into equalities.' },
        { id: 'lp-x', latex: '\\mathbf{x}\\ge 0', color: 'green', label: 'Non-Negativity', meaning: 'Confines the feasible polytope to the positive orthant.' },
      ],
    },
    workedDerivations: [
      { title: 'Convert to Standard Form with Slack Variables', latex: 'A\\mathbf{x} \\le \\mathbf{b} \\implies A\\mathbf{x} + \\mathbf{s} = \\mathbf{b},\\quad \\mathbf{s} \\ge 0', explanation: 'Each inequality constraint gains one nonnegative slack variable so the feasible set is described by linear equalities.' },
      { title: 'Basis Partition & Reduced Costs', latex: '\\mathbf{c}_N^T - \\mathbf{c}_B^T B^{-1} N \\ge 0', explanation: 'If every non-basic variable has nonnegative reduced cost, no adjacent vertex can lower the objective—the current vertex is globally optimal.' },
    ],
    guidedSteps: [
      { id: 'lp-s1', prompt: 'Explain why an optimal solution of a bounded LP always exists at a corner (extreme point).', hint: 'A linear function cannot achieve a strict interior extremum on a convex polytope.' },
    ],
    glossary: [
      { term: 'Basic Feasible Solution', plainEnglish: 'Algebraic counterpart of a vertex of the feasible polytope.' },
      { term: 'Reduced Cost', plainEnglish: 'Change in objective per unit increase of a non-basic variable.' },
    ],
    theoryLatex: ['\\min \\mathbf{c}^T\\mathbf{x} \\;\\text{s.t.}\\; A\\mathbf{x}=\\mathbf{b},\\;\\mathbf{x}\\ge 0'],
    hypotheses: ['Assumes feasible region is nonempty and bounded (or detects unboundedness along a ray).'],
    linkedVisualizerId: 'gradient-descent',
    linkedVisualizerLabel: 'Gradient Descent Visualizer',
    takeaways: ['Extreme-point optimality (Fundamental Theorem of LP)', 'Bland’s rule prevents cycling on degenerate pivots'],
  }),
  createSyllabusChapterModule({
    id: 'opt-duality-kkt',
    courseCode: 'MI3050E',
    title: 'Duality & KKT Optimality Conditions',
    beginnerSummary:
      'Every primal minimization has a dual maximization providing a lower bound. For convex programs satisfying Slater’s condition, the duality gap closes to zero and KKT conditions are both necessary and sufficient.',
    formulaAnatomy: {
      title: 'Karush-Kuhn-Tucker Stationarity',
      fullLatex:
        '\\textcolor{#58C4DD}{\\nabla f(\\mathbf{x}^*)} + \\sum_i \\textcolor{#F4D03F}{\\lambda_i \\nabla g_i(\\mathbf{x}^*)} = 0,\\quad \\textcolor{#83C167}{\\lambda_i g_i(\\mathbf{x}^*) = 0}',
      terms: [
        { id: 'kkt-f', latex: '\\nabla f', color: 'blue', label: 'Objective Slope', meaning: 'Must be balanced by active constraint normals at the optimum.' },
        { id: 'kkt-l', latex: '\\lambda_i \\ge 0', color: 'yellow', label: 'Dual Multipliers', meaning: 'Nonnegative multipliers push inward on violated boundaries.' },
        { id: 'kkt-cs', latex: '\\lambda_i g_i = 0', color: 'green', label: 'Complementary Slackness', meaning: 'Inactive constraints (gᵢ < 0) always have λᵢ = 0.' },
      ],
    },
    workedDerivations: [
      { title: 'Build the Lagrangian Dual Function', latex: 'g(\\lambda, \\nu) = \\inf_{\\mathbf{x}} \\left(f(\\mathbf{x}) + \\lambda^T \\mathbf{g}(\\mathbf{x}) + \\nu^T \\mathbf{h}(\\mathbf{x})\\right)', explanation: 'The infimum over x of affine functions in (λ, ν) is always concave, even when the primal is non-convex.' },
      { title: 'Strong Duality & KKT Verification', latex: 'f(\\mathbf{x}^*) = g(\\lambda^*, \\nu^*) \\iff \\text{KKT holds (convex + Slater)}', explanation: 'Verify primal feasibility, dual feasibility (λ ≥ 0), complementary slackness, and stationarity.' },
    ],
    guidedSteps: [
      { id: 'kkt-s1', prompt: 'Check what complementary slackness forces when an inequality constraint is strictly inactive.', hint: 'Since gᵢ(x*) < 0, λᵢ must equal 0.' },
    ],
    glossary: [
      { term: 'Weak Duality', symbol: 'd^* \\le p^*', plainEnglish: 'Dual optimum is always a lower bound on the primal minimum.' },
      { term: 'Slater’s Condition', plainEnglish: 'Existence of a strictly feasible interior point ensuring strong duality.' },
    ],
    theoryLatex: ['\\nabla f + \\sum \\lambda_i\\nabla g_i + \\sum \\nu_j\\nabla h_j = 0'],
    hypotheses: ['KKT is necessary under regularity conditions and sufficient for convex problems.'],
    linkedVisualizerId: 'gradient-descent',
    linkedVisualizerLabel: 'Gradient Descent Visualizer',
    takeaways: ['Weak duality always holds for any optimization problem', 'Complementary slackness identifies active constraints'],
  }),

  // MI2150E — Abstract Algebra
  createSyllabusChapterModule({
    id: 'aa-quotient-groups',
    courseCode: 'MI2150E',
    title: 'Normal Subgroups & Quotient Groups',
    beginnerSummary:
      'Quotient groups G/N collapse a normal subgroup N into the new identity element. The First Isomorphism Theorem says every group homomorphism factors cleanly as projection onto G/ker(φ) followed by an isomorphism.',
    formulaAnatomy: {
      title: 'First Isomorphism Theorem',
      fullLatex:
        '\\textcolor{#58C4DD}{G} / \\textcolor{#FC6255}{\\ker(\\varphi)} \\;\\cong\\; \\textcolor{#83C167}{\\operatorname{im}(\\varphi)}',
      terms: [
        { id: 'aa-g', latex: 'G', color: 'blue', label: 'Domain Group', meaning: 'Full group being mapped by homomorphism φ.' },
        { id: 'aa-ker', latex: '\\ker(\\varphi)', color: 'red', label: 'Kernel', meaning: 'Always a normal subgroup of G mapped to the identity.' },
        { id: 'aa-im', latex: '\\operatorname{im}(\\varphi)', color: 'green', label: 'Image', meaning: 'Subgroup of codomain isomorphic to G/ker(φ).' },
      ],
    },
    workedDerivations: [
      { title: 'Normality Test (Conjugation Invariance)', latex: 'N \\trianglelefteq G \\iff \\forall g\\in G,\\; gNg^{-1} = N', explanation: 'Left and right cosets agree precisely when N is closed under conjugation.' },
      { title: 'Well-Defined Coset Multiplication', latex: '(aN)(bN) = (ab)N', explanation: 'Normality guarantees the product coset does not depend on which representatives a, b you pick.' },
    ],
    guidedSteps: [
      { id: 'aa-s1', prompt: 'Verify why det : GL_n(ℝ) → ℝ* has kernel SL_n(ℝ).', hint: 'Matrices with det(A) = 1 form the normal subgroup SL_n(ℝ), so GL_n/SL_n ≅ ℝ*.' },
    ],
    glossary: [
      { term: 'Coset', symbol: 'gN', plainEnglish: 'Translated copy of subgroup N forming an equivalence class.' },
      { term: 'Lagrange’s Theorem', symbol: '|G| = |G/H|\\cdot|H|', plainEnglish: 'The order of any finite subgroup divides the order of G.' },
    ],
    theoryLatex: ['G / \\ker(\\varphi) \\cong \\operatorname{im}(\\varphi)'],
    hypotheses: ['Only normal subgroups yield a valid group structure on cosets G/N.'],
    linkedVisualizerId: 'abstract-groups',
    linkedVisualizerLabel: 'Finite Groups Visualizer',
    takeaways: ['Every kernel is normal; every normal subgroup is a kernel', 'Quotients collapse redundant symmetry information'],
  }),
  createSyllabusChapterModule({
    id: 'aa-rings-fields',
    courseCode: 'MI2150E',
    title: 'Rings, Ideals & Finite Fields',
    beginnerSummary:
      'Rings generalize integers with addition and multiplication. Modding a commutative ring by a prime ideal gives an integral domain; modding by a maximal ideal produces a full field where every nonzero element is invertible.',
    formulaAnatomy: {
      title: 'Quotient Ring Classification',
      fullLatex:
        'R/\\textcolor{#F4D03F}{M} \\text{ field} \\iff \\textcolor{#F4D03F}{M}\\text{ maximal};\\quad R/\\textcolor{#58C4DD}{P} \\text{ domain} \\iff \\textcolor{#58C4DD}{P}\\text{ prime}',
      terms: [
        { id: 'rf-m', latex: 'M', color: 'yellow', label: 'Maximal Ideal', meaning: 'No proper ideal lies strictly between M and R.' },
        { id: 'rf-p', latex: 'P', color: 'blue', label: 'Prime Ideal', meaning: 'ab ∈ P implies a ∈ P or b ∈ P.' },
      ],
    },
    workedDerivations: [
      { title: 'Constructing Finite Fields 𝔽_p', latex: '\\mathbb{Z}/p\\mathbb{Z} \\text{ is a field} \\iff p \\text{ is prime}', explanation: 'Nonzero residues mod prime p have multiplicative inverses by Bézout’s identity.' },
      { title: 'Polynomial Quotient Fields', latex: '\\mathbb{F}_p[x] / (f(x)) \\cong \\mathbb{F}_{p^n}', explanation: 'Quotienting by an irreducible degree-n polynomial constructs finite fields of prime-power order.' },
    ],
    guidedSteps: [
      { id: 'rf-s1', prompt: 'Explain why ℤ/6ℤ is NOT an integral domain.', hint: '2 · 3 ≡ 0 (mod 6) even though neither 2 nor 3 is zero.' },
    ],
    glossary: [
      { term: 'Ideal', plainEnglish: 'Additive subgroup that absorbs multiplication from the entire ring.' },
      { term: 'Zero Divisor', plainEnglish: 'Nonzero element a with ab = 0 for some nonzero b.' },
    ],
    theoryLatex: ['\\mathbb{Z}/n\\mathbb{Z} \\text{ field} \\iff n \\text{ prime}'],
    hypotheses: ['Assumes commutative ring with multiplicative identity 1 ≠ 0.'],
    linkedVisualizerId: 'abstract-groups',
    linkedVisualizerLabel: 'Finite Groups Visualizer',
    takeaways: ['Every maximal ideal is prime (converse holds in PIDs like ℤ and F[x])', 'Finite fields exist strictly for prime-power orders p^n'],
  }),

  // MI3041E — Numerical Analysis
  createSyllabusChapterModule({
    id: 'na-conditioning',
    courseCode: 'MI3041E',
    title: 'Floating-Point Error & Conditioning',
    beginnerSummary:
      'Separate problem sensitivity (condition number κ) from algorithm error (backward stability). Even a perfectly stable algorithm loses digits on an ill-conditioned matrix.',
    formulaAnatomy: {
      title: 'Relative Error Amplification Bound',
      fullLatex:
        '\\frac{\\|\\textcolor{#FC6255}{\\delta \\mathbf{x}}\\|}{\\|\\mathbf{x}\\|} \\le \\textcolor{#F4D03F}{\\kappa(A)}\\,\\frac{\\|\\textcolor{#58C4DD}{\\delta \\mathbf{b}}\\|}{\\|\\mathbf{b}\\|}',
      terms: [
        { id: 'na-k', latex: '\\kappa(A) = \\|A\\|\\|A^{-1}\\|', color: 'yellow', label: 'Condition Number', meaning: 'Roughly, log₁₀(κ) predicts how many decimal digits are lost.' },
        { id: 'na-db', latex: '\\delta\\mathbf{b}', color: 'blue', label: 'Input Perturbation', meaning: 'Rounding error in data or floating-point storage.' },
        { id: 'na-dx', latex: '\\delta\\mathbf{x}', color: 'red', label: 'Output Error', meaning: 'Resulting error in the computed solution.' },
      ],
    },
    workedDerivations: [
      { title: 'IEEE-754 Machine Epsilon', latex: '\\varepsilon_{\\text{mach}} \\approx 2.22 \\times 10^{-16} \\quad (\\text{float64})', explanation: 'Relative rounding error of a single floating-point operation is at most ε_mach / 2.' },
      { title: 'Rule of Thumb for Digit Loss', latex: '\\text{digits lost} \\approx \\log_{10}(\\kappa(A))', explanation: 'If κ(A) = 10¹⁰ in double precision (16 digits), only ~6 accurate digits remain.' },
    ],
    guidedSteps: [
      { id: 'na-s1', prompt: 'Estimate remaining accurate digits when κ(A) = 10¹² in 64-bit floating point.', hint: '16 − 12 ≈ 4 accurate digits.' },
    ],
    glossary: [
      { term: 'Catastrophic Cancellation', plainEnglish: 'Subtracting two nearly equal floating-point numbers wipes out leading significant digits.' },
      { term: 'Backward Stability', plainEnglish: 'Computed answer is the exact solution to a slightly perturbed input.' },
    ],
    theoryLatex: ['\\kappa_2(A) = \\sigma_{\\max}(A) / \\sigma_{\\min}(A)'],
    hypotheses: ['Always reformulate subtractive formulas (e.g. quadratic formula) to avoid cancellation.'],
    linkedVisualizerId: 'matrix-norms-conditioning',
    linkedVisualizerLabel: 'Matrix Norms & Conditioning Lab',
    takeaways: ['Ill-conditioning is a property of the problem, not the solver', 'Orthogonal matrices have optimal condition number κ₂ = 1'],
  }),
  createSyllabusChapterModule({
    id: 'na-iterative-solvers',
    courseCode: 'MI3041E',
    title: 'LU, Jacobi & Gauss-Seidel Solvers',
    beginnerSummary:
      'Factor A = LU for dense direct solves in O(n³), or iterate Jacobi / Gauss-Seidel for huge sparse systems—guaranteed to converge when A is strictly diagonally dominant.',
    formulaAnatomy: {
      title: 'Stationary Iterative Splitting',
      fullLatex:
        'A = \\textcolor{#58C4DD}{D} - \\textcolor{#F4D03F}{L} - \\textcolor{#83C167}{U},\\qquad \\rho(T) < 1 \\iff \\text{converges}',
      terms: [
        { id: 'it-d', latex: 'D', color: 'blue', label: 'Diagonal', meaning: 'Easy-to-invert diagonal matrix driving Jacobi updates.' },
        { id: 'it-l', latex: 'L', color: 'yellow', label: 'Lower Triangular', meaning: 'Reused immediately inside Gauss-Seidel for faster convergence.' },
        { id: 'it-u', latex: 'U', color: 'green', label: 'Upper Triangular', meaning: 'Deferred to the next sweep.' },
      ],
    },
    workedDerivations: [
      { title: 'Jacobi Iteration Matrix', latex: '\\mathbf{x}^{(k+1)} = D^{-1}(L+U)\\mathbf{x}^{(k)} + D^{-1}\\mathbf{b}', explanation: 'Computes every component simultaneously from the previous vector.' },
      { title: 'Spectral Radius Criterion', latex: '\\mathbf{e}^{(k)} = T^k \\mathbf{e}^{(0)} \\to 0 \\iff \\rho(T) < 1', explanation: 'Convergence happens for every starting guess iff the largest eigenvalue magnitude of T is strictly below 1.' },
    ],
    guidedSteps: [
      { id: 'it-s1', prompt: 'Explain why Gauss-Seidel uses less memory than Jacobi.', hint: 'It overwrites entries of x in place as soon as they are updated.' },
    ],
    glossary: [
      { term: 'Spectral Radius', symbol: '\\rho(T) = \\max_i |\\lambda_i|', plainEnglish: 'Governs asymptotic linear convergence factor per iteration.' },
    ],
    theoryLatex: ['A = LU,\\quad P A = LU \\text{ (with partial pivoting)}'],
    hypotheses: ['Partial pivoting stabilizes LU factorization against small pivots.'],
    linkedVisualizerId: 'lu-cholesky-decomp',
    linkedVisualizerLabel: 'LU & Cholesky Factorization Lab',
    takeaways: ['Strict diagonal dominance guarantees both Jacobi and Gauss-Seidel converge'],
  }),

  // MI2060E — Functional Analysis
  createSyllabusChapterModule({
    id: 'fa-banach-fixed-point',
    courseCode: 'MI2060E',
    title: 'Metric Spaces & Banach Fixed-Point Theorem',
    beginnerSummary:
      'Every strict contraction mapping on a complete metric space pulls all points together into a unique fixed point x*—and gives a geometric convergence rate qⁿ.',
    formulaAnatomy: {
      title: 'Contraction Mapping Inequality',
      fullLatex:
        'd\\!\\left(\\textcolor{#58C4DD}{T(x)}, \\textcolor{#58C4DD}{T(y)}\\right) \\le \\textcolor{#F4D03F}{q}\\,d(x,y),\\qquad \\textcolor{#83C167}{0 \\le q < 1}',
      terms: [
        { id: 'bf-t', latex: 'T', color: 'blue', label: 'Contraction Operator', meaning: 'Repeated iteration x_{n+1} = T(x_n) always converges.' },
        { id: 'bf-q', latex: 'q', color: 'yellow', label: 'Lipschitz Factor', meaning: 'Must be strictly below 1 uniformly over the space.' },
      ],
    },
    workedDerivations: [
      { title: 'A-Priori Error Estimate', latex: 'd(x_n, x^*) \\le \\frac{q^n}{1-q}\\,d(x_1, x_0)', explanation: 'Predicts the exact number of iterations needed to guarantee accuracy ε.' },
      { title: 'Picard-Lindelöf ODE Existence', latex: '(Tf)(t) = y_0 + \\int_{t_0}^t g(s, f(s))\\,ds', explanation: 'Turns proving ODE existence/uniqueness into a single contraction check on C([a,b]).' },
    ],
    guidedSteps: [
      { id: 'bf-s1', prompt: 'Give a counterexample showing d(Tx, Ty) < d(x, y) (without uniform q < 1) can fail to have a fixed point.', hint: 'Consider T(x) = x + 1/x on [1, ∞).' },
    ],
    glossary: [
      { term: 'Banach Space', plainEnglish: 'Complete normed vector space (every Cauchy sequence converges inside it).' },
    ],
    theoryLatex: ['\\exists!\\, x^* \\in X : T(x^*) = x^*'],
    hypotheses: ['Space (X, d) must be nonempty AND complete.'],
    linkedVisualizerId: 'banach-fixed-point',
    linkedVisualizerLabel: 'Banach Contraction Cobweb Lab',
    takeaways: ['Powers Picard-Lindelöf existence proofs and Newton-type solvers'],
  }),
  createSyllabusChapterModule({
    id: 'fa-spectral-operators',
    courseCode: 'MI2060E',
    title: 'Hahn-Banach & Spectral Theory',
    beginnerSummary:
      'In infinite-dimensional Hilbert spaces, bounded linear operators replace matrices—and their spectrum generalizes eigenvalues into point, continuous, and residual components.',
    formulaAnatomy: {
      title: 'Bounded Operator Norm & Spectrum',
      fullLatex:
        '\\|\\textcolor{#58C4DD}{T}\\| = \\sup_{\\|x\\|=1} \\|Tx\\|,\\qquad \\textcolor{#F4D03F}{\\sigma(T)} = \\{\\lambda : (T-\\lambda I) \\text{ not invertible}\\}',
      terms: [
        { id: 'sp-t', latex: 'T', color: 'blue', label: 'Linear Operator', meaning: 'Bounded iff continuous on normed spaces.' },
        { id: 'sp-s', latex: '\\sigma(T)', color: 'yellow', label: 'Spectrum', meaning: 'Always a nonempty compact subset of ℂ for bounded operators.' },
      ],
    },
    workedDerivations: [
      { title: 'Riesz Representation in Hilbert Space', latex: '\\varphi(x) = \\langle x, y_\\varphi \\rangle,\\quad \\|\\varphi\\| = \\|y_\\varphi\\|', explanation: 'Every continuous linear functional is uniquely represented as an inner product.' },
      { title: 'Self-Adjoint Spectral Reality', latex: 'T = T^* \\implies \\sigma(T) \\subset \\mathbb{R}', explanation: 'Symmetric/Hermitian operators always have purely real spectra, underpinning quantum mechanics.' },
    ],
    guidedSteps: [
      { id: 'sp-s1', prompt: 'Recall why continuous and bounded are identical for linear maps.', hint: 'Scaling homogeneity turns boundedness on the unit ball into Lipschitz continuity everywhere.' },
    ],
    glossary: [
      { term: 'Hilbert Space', plainEnglish: 'Complete inner-product space admitting orthogonal projections.' },
    ],
    theoryLatex: ['\\|Tx\\| \\le \\|T\\|\\,\\|x\\|'],
    hypotheses: ['Hahn-Banach extends bounded linear functionals without increasing their norm.'],
    linkedVisualizerId: 'dual-space-annihilator',
    linkedVisualizerLabel: 'Dual Space & Linear Functionals Lab',
    takeaways: ['Closed unit ball is NOT compact in infinite-dimensional normed spaces'],
  }),

  // MI3042E — Numerical Methods
  createSyllabusChapterModule({
    id: 'nm-quadrature',
    courseCode: 'MI3042E',
    title: 'Numerical Quadrature (Simpson & Gauss)',
    beginnerSummary:
      'Approximate definite integrals by fitting local polynomials (Trapezoidal, Simpson) or choosing optimal Legendre nodes (Gauss quadrature) to double polynomial accuracy.',
    formulaAnatomy: {
      title: "Composite Simpson's Rule",
      fullLatex:
        '\\int_a^b f(x)\\,dx \\approx \\frac{\\textcolor{#F4D03F}{h}}{3}\\left[f_0 + 4\\sum_{\\text{odd}} \\textcolor{#58C4DD}{f_i} + 2\\sum_{\\text{even}} \\textcolor{#83C167}{f_i} + f_n\\right]',
      terms: [
        { id: 'nq-h', latex: 'h=(b-a)/n', color: 'yellow', label: 'Grid Spacing', meaning: 'Global error scales as O(h⁴)—halving h cuts error by 16×!' },
        { id: 'nq-o', latex: '4 f_{\\text{odd}}', color: 'blue', label: 'Midpoint Weights', meaning: 'Weights from fitting a parabola through each panel.' },
      ],
    },
    workedDerivations: [
      { title: 'Error Orders Comparison', latex: '\\text{Midpoint/Trap: } O(h^2),\\qquad \\text{Simpson: } O(h^4)', explanation: 'Simpson integrates all cubic polynomials with zero error.' },
      { title: 'Gaussian Quadrature Optimality', latex: '\\int_{-1}^1 f(x)\\,dx \\approx \\sum_{i=1}^n w_i f(x_i) \\;\\text{ exact for } \\deg \\le 2n-1', explanation: 'Freeing both nodes and weights hits degree 2n−1 exactness.' },
    ],
    guidedSteps: [{ id: 'nq-s1', prompt: 'Compare how much smaller the error becomes when doubling panels in Trapezoid (4×) vs Simpson (16×).', hint: 'Error scales as h² vs h⁴.' }],
    glossary: [{ term: 'Degree of Exactness', plainEnglish: 'Highest polynomial degree integrated with zero error.' }],
    theoryLatex: ['|E_{\\text{Simpson}}| \\le \\frac{(b-a)h^4}{180}\\max |f^{(4)}|'],
    hypotheses: ['Composite Simpson requires an even number of subintervals n.'],
    linkedVisualizerId: 'numerical-ode',
    linkedVisualizerLabel: 'ODE Integrators Lab',
    takeaways: ['Simpson beats Trapezoid dramatically on smooth integrands'],
  }),
  createSyllabusChapterModule({
    id: 'nm-stiff-odes',
    courseCode: 'MI3042E',
    title: 'Stiff ODEs & Implicit Methods',
    beginnerSummary:
      'Stiff systems mix wildly different timescales. Explicit Euler requires tiny step sizes for stability, while implicit Backward Euler is A-stable for any step size h > 0.',
    formulaAnatomy: {
      title: 'Backward Euler vs Explicit Euler',
      fullLatex:
        'y_{n+1} = y_n + \\textcolor{#F4D03F}{h}\\,f(t_{n+1}, \\textcolor{#58C4DD}{y_{n+1}}),\\qquad \\left|\\frac{1}{1-\\textcolor{#83C167}{h\\lambda}}\\right| < 1',
      terms: [
        { id: 'st-y', latex: 'y_{n+1}', color: 'blue', label: 'Implicit Unknown', meaning: 'Appears on both sides, solved via Newton iteration.' },
        { id: 'st-z', latex: 'h\\lambda', color: 'green', label: 'Stability Parameter', meaning: 'Entire left half-plane Re(hλ) < 0 is stable!' },
      ],
    },
    workedDerivations: [
      { title: 'Test Equation Stability Function', latex: 'R_{\\text{Euler}}(z) = 1 + z,\\qquad R_{\\text{BE}}(z) = \\frac{1}{1-z}', explanation: 'Explicit Euler blows up when |1 + hλ| > 1; Backward Euler decays for all Re(z) < 0.' },
    ],
    guidedSteps: [{ id: 'st-s1', prompt: 'For λ = −1000, find the max stable step size of explicit Euler.', hint: '|1 − 1000h| < 1 ⇒ h < 0.002.' }],
    glossary: [{ term: 'A-Stability', plainEnglish: 'Stability region contains the entire left half of the complex plane.' }],
    theoryLatex: ['y_{n+1} = y_n + \\frac{h}{2}\\left(f_n + f_{n+1}\\right) \\;(\\text{Trapezoidal})'],
    hypotheses: ['Implicit methods trade per-step Newton solves for huge stable step sizes.'],
    linkedVisualizerId: 'numerical-ode',
    linkedVisualizerLabel: 'ODE Integrators Lab',
    takeaways: ['Stiffness is governed by stability limits, not accuracy limits'],
  }),

  // MI3552E — Optimal Control
  createSyllabusChapterModule({
    id: 'oc-euler-lagrange',
    courseCode: 'MI3552E',
    title: 'Calculus of Variations & Euler-Lagrange',
    beginnerSummary:
      'Instead of optimizing a point x, optimize an entire curve x(t). Setting the first variation δJ = 0 yields the Euler-Lagrange differential equation.',
    formulaAnatomy: {
      title: 'Euler-Lagrange Equation',
      fullLatex:
        '\\frac{\\partial \\textcolor{#58C4DD}{L}}{\\partial x} - \\frac{d}{dt}\\!\\left(\\frac{\\partial \\textcolor{#58C4DD}{L}}{\\partial \\textcolor{#F4D03F}{\\dot x}}\\right) = 0',
      terms: [
        { id: 'el-l', latex: 'L(t,x,\\dot x)', color: 'blue', label: 'Lagrangian', meaning: 'Running cost (or kinetic minus potential energy).' },
        { id: 'el-xd', latex: '\\dot x', color: 'yellow', label: 'Velocity', meaning: 'Generalized time derivative along the optimal trajectory.' },
      ],
    },
    workedDerivations: [
      { title: 'Shortest Path Functional', latex: 'J[x] = \\int_a^b \\sqrt{1 + \\dot x^2}\\,dt \\implies \\ddot x = 0', explanation: 'Euler-Lagrange immediately proves straight lines minimize distance.' },
    ],
    guidedSteps: [{ id: 'el-s1', prompt: 'Check what happens when L has no explicit x dependence.', hint: '∂L/∂ẋ = constant (Beltrami / momentum conservation).' }],
    glossary: [{ term: 'Functional', plainEnglish: 'Function that maps an entire curve to a single scalar number.' }],
    theoryLatex: ['J[x] = \\int_a^b L(t, x(t), \\dot x(t))\\,dt'],
    hypotheses: ['Fixed endpoints x(a) and x(b) make boundary variations vanish.'],
    linkedVisualizerId: 'optimal-control',
    linkedVisualizerLabel: 'Optimal Control Phase Plane',
    takeaways: ['Generalizes ∇f = 0 from finite dimensions to function spaces'],
  }),
  createSyllabusChapterModule({
    id: 'oc-hjb-riccati',
    courseCode: 'MI3552E',
    title: 'HJB Equation & LQR Riccati',
    beginnerSummary:
      'Dynamic programming in continuous time yields the Hamilton-Jacobi-Bellman PDE. For linear dynamics with quadratic cost (LQR), it collapses cleanly to the algebraic Riccati matrix equation.',
    formulaAnatomy: {
      title: 'Optimal LQR State Feedback',
      fullLatex:
        '\\textcolor{#83C167}{u^*(t)} = -R^{-1}B^T \\textcolor{#58C4DD}{P}\\,x(t),\\qquad A^TP + PA - PBR^{-1}B^TP + Q = 0',
      terms: [
        { id: 'lqr-u', latex: 'u^*', color: 'green', label: 'Optimal Control', meaning: 'Linear feedback gain K = R⁻¹BᵀP stabilizing the system.' },
        { id: 'lqr-p', latex: 'P \\succ 0', color: 'blue', label: 'Riccati Matrix', meaning: 'Defines the quadratic value function V(x) = xᵀPx.' },
      ],
    },
    workedDerivations: [
      { title: 'Bellman Optimality Principle', latex: '-\\frac{\\partial V}{\\partial t} = \\min_u \\left\\{\\ell(x,u) + \\nabla V^T f(x,u)\\right\\}', explanation: 'Minimizing the immediate cost plus future value slope yields the globally optimal policy.' },
    ],
    guidedSteps: [{ id: 'lqr-s1', prompt: 'Predict how increasing control penalty R affects the gain K.', hint: 'Larger R shrinks R⁻¹, producing gentler, lower-energy feedback.' }],
    glossary: [{ term: 'LQR', plainEnglish: 'Linear-Quadratic Regulator giving exact optimal linear feedback.' }],
    theoryLatex: ['J = \\int_0^\\infty (x^TQx + u^TRu)\\,dt'],
    hypotheses: ['Requires (A, B) stabilizable and (A, Q^{1/2}) detectable.'],
    linkedVisualizerId: 'optimal-control',
    linkedVisualizerLabel: 'Optimal Control Phase Plane',
    takeaways: ['Turns infinite-horizon optimal control into solving one symmetric matrix equation'],
  }),

  // MI3611E — Combinatorial Optimization
  createSyllabusChapterModule({
    id: 'co-branch-bound',
    courseCode: 'MI3611E',
    title: 'Integer Programming & Branch-and-Bound',
    beginnerSummary:
      'Relax integer constraints to solve fast LPs for dual bounds, then branch on fractional variables and prune any subtree worse than the best known integer incumbent.',
    formulaAnatomy: {
      title: 'LP Relaxation Pruning Bound',
      fullLatex:
        '\\textcolor{#58C4DD}{z_{\\text{LP}}(S)} \\ge \\textcolor{#FC6255}{z_{\\text{best}}} \\implies \\text{PRUNE subtree } S',
      terms: [
        { id: 'bb-lp', latex: 'z_{\\text{LP}}(S)', color: 'blue', label: 'Lower Bound', meaning: 'Optimistic LP relaxation value on subproblem S.' },
        { id: 'bb-best', latex: 'z_{\\text{best}}', color: 'red', label: 'Incumbent', meaning: 'Best valid integer solution discovered so far.' },
      ],
    },
    workedDerivations: [
      { title: 'Branch on Fractional Variable', latex: 'x_j^* = 2.4 \\implies (x_j \\le 2) \\;\\cup\\; (x_j \\ge 3)', explanation: 'Splits the feasible space cleanly while excluding the fractional point 2.4.' },
    ],
    guidedSteps: [{ id: 'bb-s1', prompt: 'Explain why tighter LP relaxations drastically speed up branch-and-bound.', hint: 'Higher lower bounds prune huge subtrees early.' }],
    glossary: [{ term: 'Integrality Gap', plainEnglish: 'Difference between optimal integer cost and its LP relaxation.' }],
    theoryLatex: ['z_{\\text{LP}} \\le z_{\\text{IP}} \\;(\\text{minimization})'],
    hypotheses: ['Guarantees global optimality if run to exhaustion.'],
    linkedVisualizerId: 'combinatorial-tsp',
    linkedVisualizerLabel: 'TSP Heuristic & Annealing Lab',
    takeaways: ['LP relaxation + pruning avoids brute-force enumeration of 2^n subsets'],
  }),
  createSyllabusChapterModule({
    id: 'co-metaheuristics',
    courseCode: 'MI3611E',
    title: 'Simulated Annealing & Genetic Search',
    beginnerSummary:
      'When exact solvers hit NP-hard walls, metaheuristics escape local minima using controlled randomness—Metropolis acceptance probability in annealing and crossover/mutation in genetic algorithms.',
    formulaAnatomy: {
      title: 'Metropolis Acceptance Rule',
      fullLatex:
        'P(\\text{accept worse}) = \\exp\\!\\left(-\\frac{\\textcolor{#FC6255}{\\Delta E}}{\\textcolor{#F4D03F}{T}}\\right)',
      terms: [
        { id: 'sa-d', latex: '\\Delta E > 0', color: 'red', label: 'Energy Increase', meaning: 'How much worse the proposed move is.' },
        { id: 'sa-t', latex: 'T', color: 'yellow', label: 'Temperature', meaning: 'High T explores broadly; low T freezes into a valley.' },
      ],
    },
    workedDerivations: [
      { title: 'Logarithmic Cooling Guarantee', latex: 'T_k = \\frac{T_0}{\\ln(k + 2)}', explanation: 'Slow cooling guarantees asymptotic convergence to the global optimum in theory.' },
    ],
    guidedSteps: [{ id: 'sa-s1', prompt: 'Check P(accept) as T → 0⁺ for any ΔE > 0.', hint: 'exp(−∞) = 0, reducing simulated annealing to greedy hill climbing.' }],
    glossary: [{ term: 'Exploration vs Exploitation', plainEnglish: 'Balance between trying new regions and refining the best found.' }],
    theoryLatex: ['P = \\min\\{1, e^{-\\Delta E / T}\\}'],
    hypotheses: ['Heuristics provide high-quality feasible solutions without optimality proofs.'],
    linkedVisualizerId: 'combinatorial-tsp',
    linkedVisualizerLabel: 'TSP Heuristic & Annealing Lab',
    takeaways: ['Uphill moves allow escaping trapped local optima'],
  }),

  // MI3070E — PDE
  createSyllabusChapterModule({
    id: 'pde-classification',
    courseCode: 'MI3070E',
    title: 'PDE Classification & Characteristics',
    beginnerSummary:
      'Second-order linear PDEs mirror conic sections: the sign of the discriminant B² − AC separates Wave (hyperbolic), Heat (parabolic), and Laplace (elliptic) physics.',
    formulaAnatomy: {
      title: 'Second-Order PDE Discriminant',
      fullLatex:
        '\\textcolor{#58C4DD}{A} u_{xx} + 2\\textcolor{#F4D03F}{B} u_{xy} + \\textcolor{#83C167}{C} u_{yy} = 0,\\qquad \\Delta = B^2 - AC',
      terms: [
        { id: 'pd-d', latex: '\\Delta', color: 'yellow', label: 'Discriminant', meaning: 'Δ > 0 hyperbolic (waves), Δ = 0 parabolic (diffusion), Δ < 0 elliptic (steady state).' },
      ],
    },
    workedDerivations: [
      { title: "D'Alembert Wave Solution", latex: 'u_{tt} = c^2 u_{xx} \\implies u(x,t) = f(x-ct) + g(x+ct)', explanation: 'Waves split into right- and left-traveling profiles along characteristics x ± ct = const.' },
    ],
    guidedSteps: [{ id: 'pd-s1', prompt: 'Classify the 2D Laplace equation u_xx + u_yy = 0.', hint: 'A=1, B=0, C=1 ⇒ Δ = −1 < 0 (elliptic).' }],
    glossary: [{ term: 'Characteristic Curve', plainEnglish: 'Path along which information/disturbances propagate.' }],
    theoryLatex: ['\\Delta > 0: \\text{Hyperbolic},\\quad \\Delta = 0: \\text{Parabolic},\\quad \\Delta < 0: \\text{Elliptic}'],
    hypotheses: ['Each class demands its own well-posed boundary/initial conditions.'],
    linkedVisualizerId: 'pde-heat-wave',
    linkedVisualizerLabel: '1D Heat & Wave Simulator',
    takeaways: ['Elliptic smooths instantaneously; hyperbolic propagates at finite speed c'],
  }),
  createSyllabusChapterModule({
    id: 'pde-separation-green',
    courseCode: 'MI3070E',
    title: 'Separation of Variables & Harmonic Functions',
    beginnerSummary:
      'Assume u(x,t) = X(x)T(t) to split a PDE into coupled ODE eigenproblems. The resulting Fourier sine/cosine eigenfunctions build the exact solution for any initial condition.',
    formulaAnatomy: {
      title: 'Heat Equation Modal Expansion',
      fullLatex:
        'u(x,t) = \\sum_{n=1}^\\infty \\textcolor{#58C4DD}{b_n}\\,\\sin\\!\\left(\\frac{n\\pi x}{L}\\right)\\,\\textcolor{#FC6255}{e^{-\\alpha(n\\pi/L)^2 t}}',
      terms: [
        { id: 'sg-bn', latex: 'b_n', color: 'blue', label: 'Fourier Coefficients', meaning: 'Match the initial profile u(x, 0).' },
        { id: 'sg-dec', latex: 'e^{-\\alpha(n\\pi/L)^2 t}', color: 'red', label: 'High-Frequency Decay', meaning: 'High n modes decay exponentially as n², instantly smoothing sharp corners.' },
      ],
    },
    workedDerivations: [
      { title: 'Separate Variables', latex: '\\frac{T\'(t)}{\\alpha T(t)} = \\frac{X\'\'(x)}{X(x)} = -\\lambda', explanation: 'Left depends only on t, right only on x—so both must equal the same separation constant −λ.' },
    ],
    guidedSteps: [{ id: 'sg-s1', prompt: 'Compare the decay rate of mode n=3 versus mode n=1 in the heat equation.', hint: 'n² = 9× faster decay!' }],
    glossary: [{ term: 'Dirichlet Boundary', plainEnglish: 'Fixes the value u = 0 on the boundary.' }, { term: 'Neumann Boundary', plainEnglish: 'Fixes the flux ∂u/∂n = 0 (insulated boundary).' }],
    theoryLatex: ['b_n = \\frac{2}{L}\\int_0^L u(x,0)\\sin\\!\\left(\\frac{n\\pi x}{L}\\right)dx'],
    hypotheses: ['Linear homogeneous PDE and boundary conditions are required for superposition.'],
    linkedVisualizerId: 'pde-heat-wave',
    linkedVisualizerLabel: '1D Heat & Wave Simulator',
    takeaways: ['Fourier modes diagonalize the Laplacian operator'],
  }),

  // MI3562E — Modeling & Simulation
  createSyllabusChapterModule({
    id: 'ms-phase-bifurcation',
    courseCode: 'MI3562E',
    title: 'Phase Plane Stability & Bifurcations',
    beginnerSummary:
      'Linearize a nonlinear system around each equilibrium using its Jacobian eigenvalues to classify sinks, sources, saddles, and centers—and watch stability flip at bifurcation points.',
    formulaAnatomy: {
      title: 'Jacobian Linearization at Equilibrium',
      fullLatex:
        '\\dot{\\delta\\mathbf{x}} = \\textcolor{#58C4DD}{J(\\mathbf{x}^*)}\\,\\delta\\mathbf{x},\\qquad \\tau = \\operatorname{tr}(J),\\; \\Delta = \\det(J)',
      terms: [
        { id: 'ms-j', latex: 'J(\\mathbf{x}^*)', color: 'blue', label: 'Equilibrium Jacobian', meaning: 'Local linear system governing small perturbations.' },
      ],
    },
    workedDerivations: [
      { title: 'Trace-Determinant Classification', latex: '\\Delta < 0 \\Rightarrow \\text{Saddle},\\quad \\Delta > 0, \\tau < 0 \\Rightarrow \\text{Sink}', explanation: 'You do not even need to solve for eigenvalues explicitly in 2D!' },
    ],
    guidedSteps: [{ id: 'ms-s1', prompt: 'Identify the Hopf bifurcation threshold where a spiral sink turns into a limit cycle.', hint: 'Complex conjugate eigenvalues cross the imaginary axis (τ = tr(J) passes through 0).' }],
    glossary: [{ term: 'Bifurcation', plainEnglish: 'Qualitative change in phase-portrait behavior as a parameter crosses a threshold.' }],
    theoryLatex: ['\\lambda^2 - \\tau\\lambda + \\Delta = 0'],
    hypotheses: ['Hartman-Grobman applies to hyperbolic equilibria (Re(λ) ≠ 0).'],
    linkedVisualizerId: 'modeling-dynamics',
    linkedVisualizerLabel: 'Lotka-Volterra & SIR Simulator',
    takeaways: ['Linear stability fails on non-hyperbolic centers where Re(λ) = 0'],
  }),
  createSyllabusChapterModule({
    id: 'ms-des-abm',
    courseCode: 'MI3562E',
    title: 'Discrete-Event & Agent-Based Modeling',
    beginnerSummary:
      'When systems jump at random arrival/service events or emerge from local agent interactions, discrete-event queues and agent rules complement continuous ODE models.',
    formulaAnatomy: {
      title: 'SIR Basic Reproduction Number',
      fullLatex:
        '\\textcolor{#F4D03F}{R_0} = \\frac{\\textcolor{#FC6255}{\\beta}}{\\textcolor{#83C167}{\\gamma}},\\qquad \\text{Epidemic grows} \\iff \\textcolor{#F4D03F}{R_0 > 1}',
      terms: [
        { id: 'sir-r', latex: 'R_0', color: 'yellow', label: 'Reproduction Number', meaning: 'Expected secondary infections from one infectious case.' },
        { id: 'sir-b', latex: '\\beta', color: 'red', label: 'Transmission Rate', meaning: 'Contact rate times infection probability.' },
        { id: 'sir-g', latex: '\\gamma', color: 'green', label: 'Recovery Rate', meaning: 'Inverse of average infectious period.' },
      ],
    },
    workedDerivations: [
      { title: 'Herd Immunity Threshold', latex: 's_{\\text{crit}} = \\frac{1}{R_0} \\implies p_{\\text{vax}} = 1 - \\frac{1}{R_0}', explanation: 'Once susceptible fraction drops below 1/R₀, dI/dt turns negative.' },
    ],
    guidedSteps: [{ id: 'des-s1', prompt: 'Calculate herd immunity threshold for R₀ = 4.', hint: '1 − 1/4 = 75%.' }],
    glossary: [{ term: 'Next-Event Time Advance', plainEnglish: 'DES clock jumps directly to the next scheduled event timestamp.' }],
    theoryLatex: ['\\frac{dI}{dt} = (\\beta S - \\gamma)I'],
    hypotheses: ['Well-mixed homogeneous population assumed in basic ODE SIR.'],
    linkedVisualizerId: 'modeling-dynamics',
    linkedVisualizerLabel: 'Lotka-Volterra & SIR Simulator',
    takeaways: ['Threshold R₀ = 1 separates extinction from outbreak'],
  }),

  // MI4050E — Time Series Analysis
  createSyllabusChapterModule({
    id: 'ts-arima',
    courseCode: 'MI4050E',
    title: 'ARIMA(p,d,q) & Box-Jenkins Method',
    beginnerSummary:
      'Combine differencing (I), autoregressive memory (AR), and moving-average shocks (MA) into ARIMA models—diagnosed cleanly from ACF and PACF cutoff signatures.',
    formulaAnatomy: {
      title: 'Backshift ARIMA(p,d,q) Operator',
      fullLatex:
        '\\textcolor{#58C4DD}{\\Phi_p(B)}\\,(1-B)^{\\textcolor{#83C167}{d}} X_t = \\textcolor{#F4D03F}{\\Theta_q(B)}\\,\\varepsilon_t',
      terms: [
        { id: 'ar-p', latex: '\\Phi_p(B)', color: 'blue', label: 'AR(p) Polynomial', meaning: 'All roots must lie outside the unit circle for stationarity.' },
        { id: 'ar-d', latex: 'd', color: 'green', label: 'Differencing Order', meaning: 'Removes stochastic trend/unit roots.' },
        { id: 'ar-q', latex: '\\Theta_q(B)', color: 'yellow', label: 'MA(q) Polynomial', meaning: 'Models finite-lag shock memory.' },
      ],
    },
    workedDerivations: [
      { title: 'AR(1) Stationarity & Variance', latex: '|\\phi| < 1 \\implies \\operatorname{Var}(X_t) = \\frac{\\sigma^2}{1 - \\phi^2}', explanation: 'As |φ| → 1, variance explodes into a non-stationary random walk.' },
    ],
    guidedSteps: [{ id: 'ts-s1', prompt: 'Recall the signature of an MA(1) process on ACF vs PACF.', hint: 'ACF cuts off sharply after lag 1; PACF tails off exponentially.' }],
    glossary: [{ term: 'Unit Root', plainEnglish: 'Characteristic root equal to 1, requiring differencing d ≥ 1.' }],
    theoryLatex: ['\\rho_k = \\phi^k \\quad (\\text{AR}(1))'],
    hypotheses: ['Residuals of a well-fitted ARIMA model should behave like white noise.'],
    linkedVisualizerId: 'time-series-ar1',
    linkedVisualizerLabel: 'AR/MA & ACF Explorer',
    takeaways: ['Always check stationarity before fitting ARMA parameters'],
  }),
  createSyllabusChapterModule({
    id: 'ts-spectral',
    courseCode: 'MI4050E',
    title: 'Spectral Density & Optimal Forecasting',
    beginnerSummary:
      'The Power Spectral Density is the Fourier transform of the autocovariance function—revealing hidden seasonal cycles and letting you minimize mean-square forecast error.',
    formulaAnatomy: {
      title: 'Wiener-Khinchin Spectral Density',
      fullLatex:
        'S(\\omega) = \\frac{1}{2\\pi}\\sum_{k=-\\infty}^\\infty \\textcolor{#58C4DD}{\\gamma(k)}\\,\\textcolor{#F4D03F}{e^{-i\\omega k}}',
      terms: [
        { id: 'sp-g', latex: '\\gamma(k)', color: 'blue', label: 'Autocovariance', meaning: 'Measures linear correlation at lag k.' },
      ],
    },
    workedDerivations: [
      { title: 'MMSE Forecast Expectation', latex: '\\hat{X}_{t+h|t} = \\mathbb{E}[X_{t+h} \\mid \\mathcal{F}_t]', explanation: 'Conditional expectation uniquely minimizes expected squared prediction error.' },
    ],
    guidedSteps: [{ id: 'sp-s1', prompt: 'Predict what the spectrum of pure white noise looks like.', hint: 'γ(0)=σ² and γ(k)=0 for k≠0, giving a perfectly flat spectrum.' }],
    glossary: [{ term: 'Periodogram', plainEnglish: 'Sample FFT estimate of the power spectral density.' }],
    theoryLatex: ['\\gamma(k) = \\int_{-\\pi}^\\pi S(\\omega) e^{i\\omega k}\\,d\\omega'],
    hypotheses: ['Requires weak (second-order) stationarity.'],
    linkedVisualizerId: 'time-series-ar1',
    linkedVisualizerLabel: 'AR/MA & ACF Explorer',
    takeaways: ['Forecast uncertainty intervals widen with horizon h'],
  }),

  // MI4721E — Queueing Systems
  createSyllabusChapterModule({
    id: 'qs-mmc',
    courseCode: 'MI4721E',
    title: 'Birth-Death Chains & M/M/c Queues',
    beginnerSummary:
      'Balance rates entering and leaving each queue-length state n to obtain the exact steady-state distribution—and apply Little’s Law L = λW to every stable queue.',
    formulaAnatomy: {
      title: "Little's Law & Utilization",
      fullLatex:
        '\\textcolor{#58C4DD}{L} = \\textcolor{#F4D03F}{\\lambda}\\,\\textcolor{#83C167}{W},\\qquad \\rho = \\frac{\\lambda}{c\\mu} < 1',
      terms: [
        { id: 'qs-l', latex: 'L', color: 'blue', label: 'Mean System Count', meaning: 'Average customers waiting plus in service.' },
        { id: 'qs-lam', latex: '\\lambda', color: 'yellow', label: 'Arrival Rate', meaning: 'Effective mean arrival rate.' },
        { id: 'qs-w', latex: 'W', color: 'green', label: 'Mean Sojourn Time', meaning: 'Total time spent in the system.' },
      ],
    },
    workedDerivations: [
      { title: 'M/M/1 Steady-State Probabilities', latex: 'P_n = (1-\\rho)\\rho^n \\implies L = \\frac{\\rho}{1-\\rho}', explanation: 'Geometric distribution blows up sharply as utilization ρ approaches 1.' },
    ],
    guidedSteps: [{ id: 'qs-s1', prompt: 'Compare mean queue length L at ρ = 0.8 vs ρ = 0.95.', hint: '4 vs 19—almost 5× longer for just +15% load!' }],
    glossary: [{ term: 'Kendall Notation', symbol: 'A/S/c', plainEnglish: 'Arrival / Service / Server count classification.' }],
    theoryLatex: ['W = W_q + \\frac{1}{\\mu}'],
    hypotheses: ['Steady state exists if and only if ρ < 1.'],
    linkedVisualizerId: 'queueing-mm1',
    linkedVisualizerLabel: 'M/M/1 Queue Simulator',
    takeaways: ['Pooling servers (one M/M/c vs c separate M/M/1) cuts waiting time dramatically'],
  }),
  createSyllabusChapterModule({
    id: 'qs-jackson',
    courseCode: 'MI4721E',
    title: 'Jackson Networks & Priority Queues',
    beginnerSummary:
      'Open Jackson networks prove that networks of exponential queues behave as independent M/M/c nodes in steady state once you solve the traffic routing equations.',
    formulaAnatomy: {
      title: 'Traffic Flow Balance Equations',
      fullLatex:
        '\\textcolor{#58C4DD}{\\lambda_i} = \\gamma_i + \\sum_{j=1}^K \\textcolor{#58C4DD}{\\lambda_j}\\,\\textcolor{#F4D03F}{p_{ji}}',
      terms: [
        { id: 'jk-l', latex: '\\lambda_i', color: 'blue', label: 'Total Node Rate', meaning: 'External arrivals γᵢ plus routed arrivals from other nodes.' },
        { id: 'jk-p', latex: 'p_{ji}', color: 'yellow', label: 'Routing Matrix', meaning: 'Fraction of jobs leaving node j that go to node i.' },
      ],
    },
    workedDerivations: [
      { title: 'Product-Form Steady State', latex: '\\pi(n_1,\\dots,n_K) = \\prod_{i=1}^K \\pi_i(n_i)', explanation: 'Despite feedback loops, marginal node queue lengths are mutually independent at equilibrium!' },
    ],
    guidedSteps: [{ id: 'jk-s1', prompt: 'Check the stability condition for every node i.', hint: 'ρᵢ = λᵢ / (cᵢ μᵢ) < 1 must hold simultaneously at ALL nodes.' }],
    glossary: [{ term: 'Product-Form Network', plainEnglish: 'Joint stationary distribution factors into individual node marginals.' }],
    theoryLatex: ['\\boldsymbol{\\lambda} = (I - P^T)^{-1}\\boldsymbol{\\gamma}'],
    hypotheses: ['Requires Poisson external arrivals and exponential service times.'],
    linkedVisualizerId: 'queueing-mm1',
    linkedVisualizerLabel: 'M/M/1 Queue Simulator',
    takeaways: ['Identify the bottleneck node with largest ρᵢ first'],
  }),

  // MI4752E — Monte Carlo
  createSyllabusChapterModule({
    id: 'mc-variance-reduction',
    courseCode: 'MI4752E',
    title: 'Variance Reduction & Importance Sampling',
    beginnerSummary:
      'Plain Monte Carlo error decays slowly as O(1/√N). Antithetic variates, control variates, and importance sampling slash variance without increasing sample count.',
    formulaAnatomy: {
      title: 'Importance Sampling Estimator',
      fullLatex:
        '\\hat{\\mu} = \\frac{1}{N}\\sum_{i=1}^N f(X_i)\\,\\textcolor{#F4D03F}{\\frac{p(X_i)}{q(X_i)}},\\qquad X_i \\sim \\textcolor{#58C4DD}{q}',
      terms: [
        { id: 'mc-w', latex: 'p/q', color: 'yellow', label: 'Likelihood Ratio', meaning: 'Reweights samples drawn from proposal q to stay unbiased for p.' },
        { id: 'mc-q', latex: 'q', color: 'blue', label: 'Proposal Distribution', meaning: 'Concentrates samples in high-|f|p regions (e.g. rare tails).' },
      ],
    },
    workedDerivations: [
      { title: 'Optimal Zero-Variance Proposal', latex: 'q^*(x) \\propto |f(x)|\\,p(x)', explanation: 'Concentrating sampling mass where |f(x)|p(x) is largest minimizes variance.' },
    ],
    guidedSteps: [{ id: 'mc-s1', prompt: 'Explain why plain Monte Carlo needs 100× more samples to gain just 1 extra decimal digit.', hint: 'Standard error scales as σ/√N.' }],
    glossary: [{ term: 'Control Variate', plainEnglish: 'Subtract a correlated zero-mean random variable with known expectation.' }],
    theoryLatex: ['\\operatorname{SE} = \\frac{\\sigma}{\\sqrt{N}}'],
    hypotheses: ['Proposal q(x) must be strictly positive wherever f(x)p(x) ≠ 0.'],
    linkedVisualizerId: 'monte-carlo-pi',
    linkedVisualizerLabel: 'Monte Carlo Estimation Lab',
    takeaways: ['Good importance sampling can cut required samples by orders of magnitude'],
  }),
  createSyllabusChapterModule({
    id: 'mc-mcmc',
    courseCode: 'MI4752E',
    title: 'MCMC & Metropolis-Hastings',
    beginnerSummary:
      'Sample from arbitrary unnormalized posterior distributions p(x) ∝ p̃(x) by running a Markov chain whose detailed balance condition targets p exactly.',
    formulaAnatomy: {
      title: 'Metropolis-Hastings Acceptance Ratio',
      fullLatex:
        '\\alpha(x, x\') = \\min\\!\\left(1,\\; \\frac{\\textcolor{#58C4DD}{\\tilde{p}(x\')}\\,q(x\\mid x\')}{\\textcolor{#F4D03F}{\\tilde{p}(x)}\\,q(x\'\\mid x)}\\right)',
      terms: [
        { id: 'mh-pn', latex: "\\tilde{p}(x')", color: 'blue', label: 'Proposed Target', meaning: 'Normalizing constant Z cancels completely in the ratio!' },
        { id: 'mh-po', latex: '\\tilde{p}(x)', color: 'yellow', label: 'Current Target', meaning: 'Always accepts uphill moves (ratio ≥ 1).' },
      ],
    },
    workedDerivations: [
      { title: 'Detailed Balance Guarantee', latex: 'p(x)T(x\\to x\') = p(x\')T(x\'\\to x)', explanation: 'Detailed balance guarantees p is a stationary distribution of the Markov chain.' },
    ],
    guidedSteps: [{ id: 'mh-s1', prompt: 'Explain why we discard early “burn-in” samples.', hint: 'The chain starts far from the high-probability region and needs time to mix.' }],
    glossary: [{ term: 'Detailed Balance', plainEnglish: 'Reversibility condition ensuring probability flow balances between every pair of states.' }],
    theoryLatex: ['\\pi T = \\pi'],
    hypotheses: ['Chain must be irreducible and aperiodic to guarantee convergence to π.'],
    linkedVisualizerId: 'monte-carlo-pi',
    linkedVisualizerLabel: 'Monte Carlo Estimation Lab',
    takeaways: ['Never needs the intractable normalizing integral Z'],
  }),

  // MI3080E — Complex Analysis
  createSyllabusChapterModule({
    id: 'ca-cauchy-riemann',
    courseCode: 'MI3080E',
    title: 'Cauchy-Riemann & Conformal Maps',
    beginnerSummary:
      'Complex differentiability is extraordinarily rigid: f = u + iv must satisfy u_x = v_y and u_y = −v_x, automatically making u and v harmonic and guaranteeing angle-preserving conformal maps.',
    formulaAnatomy: {
      title: 'Cauchy-Riemann Equations',
      fullLatex:
        '\\textcolor{#58C4DD}{u_x = v_y},\\qquad \\textcolor{#F4D03F}{u_y = -v_x} \\implies \\nabla^2 u = \\nabla^2 v = 0',
      terms: [
        { id: 'cr-1', latex: 'u_x = v_y', color: 'blue', label: 'Isotropic Scaling', meaning: 'Horizontal and vertical stretches match identically.' },
        { id: 'cr-2', latex: 'u_y = -v_x', color: 'yellow', label: 'Rotation Constraint', meaning: 'Together with u_x = v_y, the Jacobian is a pure similarity (scale + rotate).' },
      ],
    },
    workedDerivations: [
      { title: 'Verify f(z) = z² is Entire', latex: 'u = x^2 - y^2,\\; v = 2xy \\implies u_x = 2x = v_y,\\; u_y = -2y = -v_x', explanation: 'Holds everywhere in ℂ, so z² is holomorphic on the entire complex plane.' },
    ],
    guidedSteps: [{ id: 'cr-s1', prompt: 'Show f(z) = z̄ = x − iy fails Cauchy-Riemann everywhere.', hint: 'u_x = 1 while v_y = −1, so 1 ≠ −1.' }],
    glossary: [{ term: 'Holomorphic', plainEnglish: 'Complex differentiable on an open neighborhood.' }, { term: 'Harmonic', plainEnglish: 'Satisfies Laplace’s equation u_xx + u_yy = 0.' }],
    theoryLatex: ['f\'(z) = u_x + i v_x = v_y - i u_y'],
    hypotheses: ['CR equations plus continuous first partials guarantee complex differentiability.'],
    linkedVisualizerId: 'complex-conformal',
    linkedVisualizerLabel: 'Complex Plane & Contour Lab',
    takeaways: ['Holomorphic functions are automatically infinitely differentiable (analytic)'],
  }),
  createSyllabusChapterModule({
    id: 'ca-residues',
    courseCode: 'MI3080E',
    title: 'Laurent Series & Cauchy Residue Theorem',
    beginnerSummary:
      'Every closed contour integral collapses to 2πi times the sum of the enclosed residues—the coefficients of (z − z₀)⁻¹ inside each Laurent expansion!',
    formulaAnatomy: {
      title: 'Cauchy Residue Theorem',
      fullLatex:
        '\\oint_{\\textcolor{#83C167}{\\gamma}} f(z)\\,dz = 2\\pi i \\sum_{k} \\textcolor{#F4D03F}{\\operatorname{Res}(f, z_k)}',
      terms: [
        { id: 'rs-g', latex: '\\gamma', color: 'green', label: 'Closed Contour', meaning: 'Positively (counterclockwise) oriented loop.' },
        { id: 'rs-r', latex: '\\operatorname{Res}(f, z_k)', color: 'yellow', label: 'Residue at Pole', meaning: 'Exact coefficient a₋₁ of 1/(z − z_k) in the Laurent series.' },
      ],
    },
    workedDerivations: [
      { title: 'Simple Pole Residue Formula', latex: '\\operatorname{Res}(f, z_0) = \\lim_{z\\to z_0}(z - z_0)f(z)', explanation: 'Notice this is the exact complex twin of Heaviside’s partial-fraction cover-up method!' },
      { title: 'Evaluate a Real Integral via Semicircle Contour', latex: '\\int_{-\\infty}^{\\infty} \\frac{dx}{x^2 + 1} = 2\\pi i \\cdot \\operatorname{Res}\\!\\left(\\frac{1}{z^2+1}, i\\right) = 2\\pi i \\cdot \\frac{1}{2i} = \\pi', explanation: 'Only the pole at z = +i lies inside the upper half-plane.' },
    ],
    guidedSteps: [{ id: 'rs-s1', prompt: 'Spot the connection between residues and Partial Fraction Decomposition.', hint: 'The residue at a simple pole IS literally the partial-fraction numerator A!' }],
    glossary: [{ term: 'Laurent Series', plainEnglish: 'Generalized Taylor series allowing negative powers (z − z₀)⁻ⁿ.' }],
    theoryLatex: ['\\operatorname{Res}\\!\\left(\\frac{P}{Q}, z_0\\right) = \\frac{P(z_0)}{Q\'(z_0)} \\;(\\text{simple pole})'],
    hypotheses: ['Only poles strictly inside γ contribute; exterior poles contribute zero.'],
    linkedVisualizerId: 'complex-conformal',
    linkedVisualizerLabel: 'Complex Plane & Contour Lab',
    takeaways: ['Connects directly to Heaviside cover-up in partial fractions and inverse Laplace transforms'],
  }),
]
