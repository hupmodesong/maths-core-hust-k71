import type { MathModuleContract } from '../../types/curriculum'
import { CalculusStudioCanvas } from './CalculusStudioCanvas'
import { CalculusStudioControls } from './CalculusStudioControls'

export const CalculusStudioModule: MathModuleContract = {
  id: 'calculus-studio',
  courseCode: 'MI1111E',
  title: 'Integral Calculus Studio & Cylindrical Shells',
  subtitleVi: 'Tích phân xác định, Độ dài cung & Vật thể tròn xoay',
  beginnerSummary:
    'Every definite integral decomposes a curved geometry—areas, arc lengths, polar sectors, disks, or cylindrical shells—into infinitesimal simple elements and sums them in the limit.',
  guidedSteps: [
    {
      id: 'calc-step-1',
      prompt: 'In Volume → Disk (Ox), step through 1. 2D Strip → 2. Revolve φ → 3. Stack N → ∫.',
      hint: 'A vertical strip at x₀ of radius R = f(x₀) sweeps into a circular disk of area πR² and volume dV = πR²dx; stacking N disks converges to the exact integral.',
    },
    {
      id: 'calc-step-2',
      prompt: 'Switch to Washer (Ox) and inspect the collapsible Cross-section inset card.',
      hint: 'Subtracting the inner cutout r = g(x₀) yields an annular face of area π(R² − r²); click the Ox camera preset to look straight down the rotation axis.',
    },
    {
      id: 'calc-step-3',
      prompt: 'Switch to Shell (Oy) or Shell (Ox), adjust the slice slider, and click Unroll shell.',
      hint: 'A thin cylindrical shell at radius r unwraps into a flat rectangular slab of length 2πr, height h, and thickness du — explaining the 2π factor!',
    },
    {
      id: 'calc-step-4',
      prompt: 'Open Surface and toggle between Ox and Oy to watch the frustum ribbon dS = 2πρ ds.',
      hint: 'Changing the rotation axis switches the radius ρ between |f(x)| (Ox) and |x| (Oy) while the arc element ds stays identical.',
    },
  ],
  glossary: [
    {
      term: 'Disk / Washer Method (Ox)',
      symbol: 'dV = \\pi (R^2 - r^2)\\,dx',
      plainEnglish: 'Slicing perpendicular to Ox produces disks (r = 0) or washers with outer radius R and inner hole r.',
    },
    {
      term: 'Cylindrical Shell',
      symbol: 'dV = 2\\pi r\\,h\\,du',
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
    'V_{Ox} = \\pi \\int_a^b \\left([f(x)]^2 - [g(x)]^2\\right)\\,dx, \\qquad V_{\\text{shell}} = 2\\pi \\int r\\,h\\,du',
    'L = \\int_a^b \\sqrt{1 + [f\'(x)]^2}\\,dx, \\qquad S = 2\\pi \\int_a^b \\rho(s)\\,ds',
  ],
  hypotheses: [
    'Use Cylindrical Shells when slicing parallel to the rotation axis avoids splitting inverse functions; use Disks/Washers when perpendicular radii are explicit.',
    'Arc length and surface area require f\'(x) to be integrable; vertical tangents (like sqrt(4-x^2) near x=±2) cause f\'(x) -> ∞.',
  ],
  CanvasComponent: CalculusStudioCanvas,
  ControlsComponent: CalculusStudioControls,
}
