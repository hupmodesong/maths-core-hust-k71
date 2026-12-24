import type { MathModuleContract } from '../../types/curriculum'
import { CalculusStudioCanvas } from './CalculusStudioCanvas'
import { CalculusStudioControls } from './CalculusStudioControls'

export const CalculusStudioModule: MathModuleContract = {
  id: 'calculus-studio',
  courseCode: 'MI1111E',
  title: 'Integral Calculus Studio & Cylindrical Shells',
  subtitleVi: 'Tích phân xác định, Độ dài cung & Vật thể tròn xoay',
  beginnerSummary:
    'Every integral splits a complex curved shape into thin simple pieces (strips, chords, coin disks, or hollow soup-can shells), then adds them up. In Shell mode, hit UNROLL SHELL to slice open a hollow cylinder and flatten it into a 2πr × h × dx rectangle!',
  guidedSteps: [
    {
      id: 'calc-step-1',
      prompt: 'In Volume → Shell (Oy), scrub the Differential Slice slider and click UNROLL SHELL.',
      hint: 'A thin cylindrical shell at radius r = |x| unwraps into a flat rectangular slab of length 2πr, height h, and thickness dx — explaining the 2π factor!',
    },
    {
      id: 'calc-step-2',
      prompt: 'Switch to 2. Arc (L) and slide Polygonal Chords N from 3 up to 50.',
      hint: 'Straight chords underestimate curve length when N is small, then converge to the integral of ds = √(dx² + dy²) as N grows.',
    },
    {
      id: 'calc-step-3',
      prompt: 'Try typing an incomplete expression like "sin(" into f(x) to test safe parsing.',
      hint: 'Real math tools guard against syntax errors and NaN asymptotes so the last valid plot stays visible while you edit.',
    },
  ],
  glossary: [
    {
      term: 'Cylindrical Shell',
      symbol: 'dV = 2\\pi r\\,h\\,dr',
      plainEnglish: 'A thin hollow tube parallel to the rotation axis that unrolls into a flat slab.',
    },
    {
      term: 'Arc Length Element',
      symbol: 'ds = \\sqrt{dx^2 + dy^2}',
      plainEnglish: 'The tiny hypotenuse along a curve over a step dx and rise dy.',
    },
    {
      term: 'Simpson Quadrature',
      plainEnglish: 'Approximating an integral by fitting parabolas through consecutive triple points.',
    },
  ],
  theoryLatex: [
    'V_{\\text{shell}} = 2\\pi \\int_a^b r(x)\\,h(x)\\,dx, \\qquad V_{\\text{washer}} = \\pi \\int_a^b (R_{\\text{out}}^2 - R_{\\text{in}}^2)\\,dx',
    'L = \\int_a^b \\sqrt{1 + [f\'(x)]^2}\\,dx, \\qquad S = 2\\pi \\int_a^b \\rho(s)\\,ds',
  ],
  hypotheses: [
    'Use Cylindrical Shells when slicing parallel to the rotation axis avoids splitting inverse functions; use Disks/Washers when perpendicular radii are explicit.',
    'Arc length and surface area require f\'(x) to be integrable; vertical tangents (like sqrt(4-x^2) near x=±2) cause f\'(x) -> ∞.',
  ],
  CanvasComponent: CalculusStudioCanvas,
  ControlsComponent: CalculusStudioControls,
}
