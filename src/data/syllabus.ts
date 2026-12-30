import type { CourseDefinition } from '../types/curriculum'

export const HUST_K71_COURSES: CourseDefinition[] = [
  {
    no: 16,
    code: 'MI1111E',
    name: 'Calculus I',
    credits: '4(3-2-0-8)',
    semesters: [1],
    categories: ['Mathematics & Basic Sciences'],
    summary:
      'Single-variable limits, ε–δ proofs, continuity, derivatives, MVT/Taylor/L’Hôpital, definite & improper integrals, geometric applications, and multivariable partial differential calculus & extrema.',
  },
  {
    no: 19,
    code: 'MI1141E',
    name: 'Linear Algebra',
    credits: '4(3-2-0-8)',
    semesters: [1],
    categories: ['Mathematics & Basic Sciences'],
    summary:
      'Logic, sets, mappings & complex numbers (Ch. 1), matrices, determinants & linear systems, vector spaces, linear transformations, eigenvalues/diagonalization, Euclidean spaces & quadratic forms.',
  },
  {
    no: 17,
    code: 'MI1121E',
    name: 'Calculus II',
    credits: '3(2-2-0-6)',
    semesters: [2],
    categories: ['Mathematics & Basic Sciences'],
    summary:
      'Directional derivatives & gradient vector, multiple and triple integrals, Jacobians, Leibniz integral rule, line and surface integrals, curl/divergence, and vector calculus theorems.',
  },
  {
    no: 18,
    code: 'MI1131E',
    name: 'Calculus III',
    credits: '3(2-2-0-6)',
    semesters: [2],
    categories: ['Mathematics & Basic Sciences'],
    summary:
      'Infinite sequences, Taylor and Fourier series convergence, Gibbs overshoot, and ordinary differential equations.',
  },
  {
    no: 25,
    code: 'MI3010E',
    name: 'Discrete Mathematics',
    credits: '3(3-1-0-6)',
    semesters: [3],
    categories: ['Mathematics & Basic Sciences'],
    summary:
      'Graphs, traversals (BFS/DFS), shortest paths (Dijkstra), minimum spanning trees, and structural invariants.',
  },
  {
    no: 37,
    code: 'MI3050E',
    name: 'Optimization Methods',
    credits: '4(4-1-0-8)',
    semesters: [3],
    categories: ['Core & Foundational'],
    summary:
      'Unconstrained and constrained optimization, gradient descent dynamics, step-size stability, ravines, and saddle points.',
  },
  {
    no: 20,
    code: 'MI3030E',
    name: 'Probability and Statistics',
    credits: '4(3-2-0-8)',
    semesters: [4],
    categories: ['Mathematics & Basic Sciences'],
    summary:
      'Probability distributions, expectation/variance, and the Central Limit Theorem in action.',
  },
  {
    no: 24,
    code: 'MI2150E',
    name: 'Abstract Algebra',
    credits: '2(2-1-0-4)',
    semesters: [4],
    categories: ['Mathematics & Basic Sciences'],
    summary:
      'Finite groups (cyclic Z_n and dihedral D_n), Cayley tables, subgroups, cosets, and non-abelian symmetries.',
  },
  {
    no: 27,
    code: 'MI3041E',
    name: 'Numerical Analysis',
    credits: '2(2-1-0-4)',
    semesters: [4],
    categories: ['Core & Foundational'],
    summary:
      'Root-finding convergence (Bisection, Newton-Raphson, Secant) and polynomial interpolation (Runge vs. Chebyshev).',
  },
  {
    no: 28,
    code: 'MI2060E',
    name: 'Introduction to Functional Analysis',
    credits: '3(3-1-0-6)',
    semesters: [5],
    categories: ['Core & Foundational'],
    summary:
      'Normed vector spaces, L^p unit balls (convexity breakdown for p < 1), and orthogonal projections in Hilbert space.',
  },
  {
    no: 42,
    code: 'MI3042E',
    name: 'Numerical Methods',
    credits: '2(2-1-0-4)',
    semesters: [5],
    categories: ['Core & Foundational'],
    summary:
      'Explicit ODE integrators (Euler, Midpoint, RK4), local truncation error, and numerical stiffness instability.',
  },
  {
    no: 66,
    code: 'MI3552E',
    name: 'Introduction to Optimal Control',
    credits: '2(2-1-0-4)',
    semesters: [5],
    categories: ['Module 3: Computational Science'],
    summary:
      'State-space phase trajectories, Pontryagin bang-bang switching curves, and LQR feedback under input bounds.',
  },
  {
    no: 50,
    code: 'MI3611E',
    name: 'Combinatorial Optimization & Evolutionary Algorithms',
    credits: '2(2-1-0-4)',
    semesters: [6],
    categories: ['Module 1: AI Engineering', 'Module 3: Computational Science'],
    summary:
      'Heuristic combinatorial search on TSP: Nearest Neighbor, Simulated Annealing cooling, and Genetic Algorithms.',
  },
  {
    no: 38,
    code: 'MI3070E',
    name: 'Partial Differential Equations',
    credits: '3(3-1-0-6)',
    semesters: [7],
    categories: ['Core & Foundational'],
    summary:
      '1D Heat diffusion and Wave propagation with Dirichlet/Neumann boundaries and CFL stability threshold.',
  },
  {
    no: 49,
    code: 'MI3562E',
    name: 'Modeling and Simulation',
    credits: '2(2-1-0-4)',
    semesters: [7],
    categories: ['Module 1: AI Engineering'],
    summary:
      'Coupled nonlinear dynamical systems: Lotka-Volterra predator-prey cycles and SIR epidemic R_0 thresholds.',
  },
  {
    no: 59,
    code: 'MI4050E',
    name: 'Time Series Analysis',
    credits: '3(3-1-0-6)',
    semesters: [7],
    categories: ['Module 2: Computational Data Science', 'Module 3: Computational Science'],
    summary:
      'AR(1)/MA(1) stochastic processes, sample autocorrelation (ACF), and unit-root non-stationarity.',
  },
  {
    no: 67,
    code: 'MI4721E',
    name: 'Intelligent Queueing Systems',
    credits: '2(2-1-0-4)',
    semesters: [7],
    categories: ['Module 3: Computational Science'],
    summary:
      'M/M/1 arrival/service Markov queues, Little’s law, and backlog blow-up as utilization rho -> 1.',
  },
  {
    no: 68,
    code: 'MI4752E',
    name: 'Monte Carlo Simulation',
    credits: '2(2-1-0-4)',
    semesters: [7],
    categories: ['Module 3: Computational Science'],
    summary:
      'Stochastic integration, O(1/sqrt(N)) error convergence, and Importance Sampling variance reduction.',
  },
  {
    no: 72,
    code: 'MI3080E',
    name: 'Complex Analysis and Applications',
    credits: '3(3-1-0-6)',
    semesters: [7],
    categories: ['Module 3: Computational Science'],
    summary:
      'Conformal grid mappings (z^2, e^z, 1/z, Joukowsky), angle preservation, and critical-point singularities.',
  },
]
