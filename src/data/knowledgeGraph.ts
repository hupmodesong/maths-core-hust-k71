import type { BilingualText } from '../types/curriculum'

export interface CourseEdge {
  from: string
  to: string
  label: BilingualText
}

export const COURSE_PREREQ_EDGES: CourseEdge[] = [
  // Sem 1 -> Sem 2
  {
    from: 'MI1111E',
    to: 'MI1121E',
    label: { en: 'Integrals & partials', vi: 'Tích phân & đạo hàm riêng' },
  },
  {
    from: 'MI1111E',
    to: 'MI1131E',
    label: { en: 'Taylor series & derivatives', vi: 'Chuỗi Taylor & đạo hàm' },
  },
  {
    from: 'MI1141E',
    to: 'MI1121E',
    label: { en: 'Jacobian & linear maps', vi: 'Jacobian & ánh xạ tuyến tính' },
  },
  {
    from: 'MI1141E',
    to: 'MI1131E',
    label: { en: 'Eigenvalues for ODE systems', vi: 'Trị riêng cho hệ ODE' },
  },
  // Sem 1-2 -> Sem 3
  {
    from: 'MI1141E',
    to: 'MI3010E',
    label: { en: 'Logic, matrices & graphs', vi: 'Logic, ma trận & đồ thị' },
  },
  {
    from: 'MI1111E',
    to: 'MI3050E',
    label: { en: 'Gradients & extrema', vi: 'Gradient & cực trị' },
  },
  {
    from: 'MI1141E',
    to: 'MI3050E',
    label: { en: 'Hessians & quadratic forms', vi: 'Hessian & dạng toàn phương' },
  },
  {
    from: 'MI1121E',
    to: 'MI3050E',
    label: { en: 'Lagrange & constrained opt.', vi: 'Lagrange & tối ưu ràng buộc' },
  },
  // Sem 1-3 -> Sem 4
  {
    from: 'MI1121E',
    to: 'MI3030E',
    label: { en: 'Joint density integrals', vi: 'Tích phân mật độ đồng thời' },
  },
  {
    from: 'MI3010E',
    to: 'MI3030E',
    label: { en: 'Combinatorics & counting', vi: 'Tổ hợp & phép đếm' },
  },
  {
    from: 'MI1141E',
    to: 'MI2150E',
    label: { en: 'Vector spaces & symmetries', vi: 'Không gian vector & đối xứng' },
  },
  {
    from: 'MI3010E',
    to: 'MI2150E',
    label: { en: 'Modular arithmetic & groups', vi: 'Số học đồng dư & nhóm' },
  },
  {
    from: 'MI1111E',
    to: 'MI3041E',
    label: { en: 'Newton root-finding', vi: 'Tìm nghiệm Newton' },
  },
  {
    from: 'MI1141E',
    to: 'MI3041E',
    label: { en: 'Linear solvers & norms', vi: 'Giải hệ & chuẩn ma trận' },
  },
  // Sem 2-4 -> Sem 5
  {
    from: 'MI1141E',
    to: 'MI2060E',
    label: { en: 'Inner products & Hilbert', vi: 'Tích vô hướng & Hilbert' },
  },
  {
    from: 'MI1131E',
    to: 'MI2060E',
    label: { en: 'Function spaces & convergence', vi: 'Không gian hàm & hội tụ' },
  },
  {
    from: 'MI1131E',
    to: 'MI3042E',
    label: { en: 'ODE IVPs', vi: 'Bài toán giá trị đầu ODE' },
  },
  {
    from: 'MI3041E',
    to: 'MI3042E',
    label: { en: 'Truncation error & stability', vi: 'Sai số cụt & độ ổn định' },
  },
  {
    from: 'MI3050E',
    to: 'MI3552E',
    label: { en: 'Pontryagin & LQR', vi: 'Pontryagin & LQR' },
  },
  {
    from: 'MI1131E',
    to: 'MI3552E',
    label: { en: 'State-space ODEs', vi: 'Hệ ODE trạng thái' },
  },
  // Sem 3-5 -> Sem 6
  {
    from: 'MI3010E',
    to: 'MI3611E',
    label: { en: 'Graphs & NP-hard search', vi: 'Đồ thị & tìm kiếm NP-khó' },
  },
  {
    from: 'MI3050E',
    to: 'MI3611E',
    label: { en: 'Metaheuristic optimization', vi: 'Tối ưu metaheuristic' },
  },
  // Sem 2-5 -> Sem 7
  {
    from: 'MI1131E',
    to: 'MI3070E',
    label: { en: 'Fourier & separation', vi: 'Fourier & tách biến' },
  },
  {
    from: 'MI3042E',
    to: 'MI3070E',
    label: { en: 'CFL finite-difference grids', vi: 'Điều kiện ổn định CFL' },
  },
  {
    from: 'MI1131E',
    to: 'MI3562E',
    label: { en: 'Nonlinear ODE dynamics', vi: 'Động lực ODE phi tuyến' },
  },
  {
    from: 'MI3042E',
    to: 'MI3562E',
    label: { en: 'Time-stepping simulation', vi: 'Mô phỏng bước thời gian' },
  },
  {
    from: 'MI3030E',
    to: 'MI4050E',
    label: { en: 'Covariance & stationarity', vi: 'Hiệp phương sai & tính dừng' },
  },
  {
    from: 'MI3030E',
    to: 'MI4721E',
    label: { en: 'Poisson & Markov chains', vi: 'Quá trình Poisson & Markov' },
  },
  {
    from: 'MI3030E',
    to: 'MI4752E',
    label: { en: 'LLN & variance reduction', vi: 'Luật số lớn & giảm phương sai' },
  },
  {
    from: 'MI3041E',
    to: 'MI4752E',
    label: { en: 'Numerical integration', vi: 'Tích phân số' },
  },
  {
    from: 'MI1121E',
    to: 'MI3080E',
    label: { en: 'Cauchy-Riemann & contour', vi: 'Cauchy–Riemann & đường cong' },
  },
  {
    from: 'MI1131E',
    to: 'MI3080E',
    label: { en: 'Power & Laurent series', vi: 'Chuỗi lũy thừa & Laurent' },
  },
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
