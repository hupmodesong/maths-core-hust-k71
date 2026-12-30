export interface CourseEdge {
  from: string
  to: string
  label: string
}

export const COURSE_PREREQ_EDGES: CourseEdge[] = [
  // Sem 1 -> Sem 2
  { from: 'MI1111E', to: 'MI1121E', label: 'Integrals & partials' },
  { from: 'MI1111E', to: 'MI1131E', label: 'Taylor series & derivatives' },
  { from: 'MI1141E', to: 'MI1121E', label: 'Jacobian & linear maps' },
  { from: 'MI1141E', to: 'MI1131E', label: 'Eigenvalues for ODE systems' },
  // Sem 1-2 -> Sem 3
  { from: 'MI1141E', to: 'MI3010E', label: 'Logic, matrices & graphs' },
  { from: 'MI1111E', to: 'MI3050E', label: 'Partials & extrema' },
  { from: 'MI1141E', to: 'MI3050E', label: 'Hessians & quadratic forms' },
  { from: 'MI1121E', to: 'MI3050E', label: 'Gradients & Lagrange' },
  // Sem 1-3 -> Sem 4
  { from: 'MI1121E', to: 'MI3030E', label: 'Joint density integrals' },
  { from: 'MI3010E', to: 'MI3030E', label: 'Combinatorics & counting' },
  { from: 'MI1141E', to: 'MI2150E', label: 'Vector spaces & symmetries' },
  { from: 'MI3010E', to: 'MI2150E', label: 'Modular arithmetic & groups' },
  { from: 'MI1111E', to: 'MI3041E', label: 'Newton root-finding' },
  { from: 'MI1141E', to: 'MI3041E', label: 'Linear solvers & norms' },
  // Sem 2-4 -> Sem 5
  { from: 'MI1141E', to: 'MI2060E', label: 'Inner products & Hilbert' },
  { from: 'MI1131E', to: 'MI2060E', label: 'Function spaces & convergence' },
  { from: 'MI1131E', to: 'MI3042E', label: 'ODE IVPs' },
  { from: 'MI3041E', to: 'MI3042E', label: 'Truncation error & stability' },
  { from: 'MI3050E', to: 'MI3552E', label: 'Pontryagin & LQR' },
  { from: 'MI1131E', to: 'MI3552E', label: 'State-space ODEs' },
  // Sem 3-5 -> Sem 6
  { from: 'MI3010E', to: 'MI3611E', label: 'Graphs & NP-hard search' },
  { from: 'MI3050E', to: 'MI3611E', label: 'Metaheuristic optimization' },
  // Sem 2-5 -> Sem 7
  { from: 'MI1131E', to: 'MI3070E', label: 'Fourier & separation' },
  { from: 'MI3042E', to: 'MI3070E', label: 'CFL finite-difference grids' },
  { from: 'MI1131E', to: 'MI3562E', label: 'Nonlinear ODE dynamics' },
  { from: 'MI3042E', to: 'MI3562E', label: 'Time-stepping simulation' },
  { from: 'MI3030E', to: 'MI4050E', label: 'Covariance & stationarity' },
  { from: 'MI3030E', to: 'MI4721E', label: 'Poisson & Markov chains' },
  { from: 'MI3030E', to: 'MI4752E', label: 'LLN & variance reduction' },
  { from: 'MI3041E', to: 'MI4752E', label: 'Numerical integration' },
  { from: 'MI1121E', to: 'MI3080E', label: 'Cauchy-Riemann & contour' },
  { from: 'MI1131E', to: 'MI3080E', label: 'Power & Laurent series' },
]

export function getUpstreamCourses(code: string): Set<string> {
  const visited = new Set<string>()
  const queue = [code]
  while (queue.length > 0) {
    const cur = queue.shift()!
    for (const edge of COURSE_PREREQ_EDGES) {
      if (edge.to === cur && !visited.has(edge.from) && edge.from !== code) {
        visited.add(edge.from)
        queue.push(edge.from)
      }
    }
  }
  return visited
}

export function getDownstreamCourses(code: string): Set<string> {
  const visited = new Set<string>()
  const queue = [code]
  while (queue.length > 0) {
    const cur = queue.shift()!
    for (const edge of COURSE_PREREQ_EDGES) {
      if (edge.from === cur && !visited.has(edge.to) && edge.to !== code) {
        visited.add(edge.to)
        queue.push(edge.to)
      }
    }
  }
  return visited
}
