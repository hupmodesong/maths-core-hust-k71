import React from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'

type OdeFamilyId = 'separable' | 'exact' | 'bernoulli' | 'homogeneous'

interface OdeFamilySpec {
  id: OdeFamilyId
  label: string
  eqLatex: string
  trickLatex: string
  solLatex: string
  slope: (x: number, y: number) => number
  defaultY0: number
  startX: number
}

const FAMILIES: OdeFamilySpec[] = [
  {
    id: 'separable',
    label: 'Separable (Logistic)',
    eqLatex: "\\frac{dy}{dx} = y(2 - y)",
    trickLatex: "\\frac{dy}{y(2-y)} = dx \\xrightarrow{\\text{partial fractions}} \\frac{1}{2}\\left(\\frac{1}{y} + \\frac{1}{2-y}\\right)dy = dx",
    solLatex: "y(x) = \\frac{2}{1 + Ce^{-2x}}",
    slope: (_x, y) => y * (2 - y),
    defaultY0: 0.3,
    startX: 0,
  },
  {
    id: 'exact',
    label: 'Exact (Potential Φ)',
    eqLatex: "(2xy + y^2)\\,dx + (x^2 + 2xy)\\,dy = 0",
    trickLatex: "\\frac{\\partial M}{\\partial y} = 2x + 2y = \\frac{\\partial N}{\\partial x} \\implies \\text{Exact!}",
    solLatex: "\\Phi(x,y) = x^2y + xy^2 = C",
    slope: (x, y) => {
      const denom = x * x + 2 * x * y
      if (Math.abs(denom) < 0.08) return 0
      return -(2 * x * y + y * y) / denom
    },
    defaultY0: 1.0,
    startX: 0.6,
  },
  {
    id: 'bernoulli',
    label: 'Bernoulli (n = 2)',
    eqLatex: "y' + y = y^2",
    trickLatex: "v = y^{1-2} = y^{-1} \\implies v' - v = -1 \\;(\\text{linear!})",
    solLatex: "y(x) = \\frac{1}{1 + Ce^{x}}",
    slope: (_x, y) => y * y - y,
    defaultY0: 0.5,
    startX: 0,
  },
  {
    id: 'homogeneous',
    label: 'Homogeneous (u = y/x)',
    eqLatex: "\\frac{dy}{dx} = \\frac{y}{x} - \\left(\\frac{y}{x}\\right)^2",
    trickLatex: "u = \\frac{y}{x} \\implies x\\frac{du}{dx} = -u^2 \\;(\\text{separable!})",
    solLatex: "y(x) = \\frac{x}{\\ln|x| + C}",
    slope: (x, y) => {
      if (Math.abs(x) < 0.08) return 0
      const u = y / x
      return u - u * u
    },
    defaultY0: 0.7,
    startX: 1.0,
  },
]

const useOdeMethodsStore = create<{
  family: OdeFamilyId
  y0: number
  setField: (patch: Partial<{ family: OdeFamilyId; y0: number }>) => void
}>((set) => ({
  family: 'separable',
  y0: 0.3,
  setField: (patch) => set(patch),
}))

const OdeMethodsCanvas: React.FC = () => {
  const { family, y0 } = useOdeMethodsStore()
  const spec = FAMILIES.find((f) => f.id === family) ?? FAMILIES[0]

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="px-4 py-3 border-b space-y-1.5 text-center overflow-x-auto" style={{ borderColor: '#1f1f1f' }}>
        <KaTeXBlock math={`\\textcolor{#58C4DD}{${spec.eqLatex}} \\qquad\\Longrightarrow\\qquad \\textcolor{#83C167}{${spec.solLatex}}`} displayMode throttleMs={0} />
        <div className="text-[0.88em] text-[#a3a3a3]">
          <KaTeXBlock math={spec.trickLatex} throttleMs={0} />
        </div>
      </div>

      <div className="flex-1 min-h-[340px]">
        <PlotCanvas2D
          initialScale={56}
          initialOffset={[1.2, 0.8]}
          hudItems={[
            { label: 'Method', value: spec.label, accent: 'sky' },
            { label: 'IC y(x₀)', value: `y(${spec.startX}) = ${y0.toFixed(2)}`, accent: 'emerald' },
          ]}
          draw={({ ctx, toScreen }) => {
            // Slope field
            ctx.save()
            ctx.strokeStyle = '#333333'
            ctx.lineWidth = 1.1
            for (let gx = -2; gx <= 5.5; gx += 0.45) {
              for (let gy = -2; gy <= 3.5; gy += 0.45) {
                const m = spec.slope(gx, gy)
                if (!Number.isFinite(m) || Math.abs(m) > 25) continue
                const len = 0.16
                const norm = Math.hypot(1, m)
                const dx = len / norm
                const dy = (m * len) / norm
                const [x1, y1] = toScreen(gx - dx, gy - dy)
                const [x2, y2] = toScreen(gx + dx, gy + dy)
                ctx.beginPath()
                ctx.moveTo(x1, y1)
                ctx.lineTo(x2, y2)
                ctx.stroke()
              }
            }

            // RK4 trajectory forward & backward
            const drawBranch = (dir: 1 | -1) => {
              let x = spec.startX
              let y = y0
              const h = 0.025 * dir
              ctx.beginPath()
              const [sx0, sy0] = toScreen(x, y)
              ctx.moveTo(sx0, sy0)
              for (let i = 0; i < 200; i++) {
                const k1 = spec.slope(x, y)
                const k2 = spec.slope(x + h / 2, y + (h / 2) * k1)
                const k3 = spec.slope(x + h / 2, y + (h / 2) * k2)
                const k4 = spec.slope(x + h, y + h * k3)
                if (!Number.isFinite(k1 + k2 + k3 + k4)) break
                y += (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4)
                x += h
                if (Math.abs(y) > 6 || x < -2.5 || x > 6.5) break
                const [sx, sy] = toScreen(x, y)
                ctx.lineTo(sx, sy)
              }
              ctx.stroke()
            }

            ctx.strokeStyle = '#58C4DD'
            ctx.lineWidth = 2.6
            drawBranch(1)
            drawBranch(-1)

            const [ix, iy] = toScreen(spec.startX, y0)
            ctx.fillStyle = '#83C167'
            ctx.beginPath()
            ctx.arc(ix, iy, 5, 0, Math.PI * 2)
            ctx.fill()
            ctx.restore()
          }}
        />
      </div>
    </div>
  )
}

const OdeMethodsControls: React.FC = () => {
  const { family, y0, setField } = useOdeMethodsStore()
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#666666]">
          First-Order ODE Family
        </div>
        {FAMILIES.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setField({ family: f.id, y0: f.defaultY0 })}
            className="w-full px-2.5 py-2 rounded-md border text-left font-mono-num text-[11px] cursor-pointer"
            style={{
              borderColor: family === f.id ? '#ffffff' : '#1f1f1f',
              backgroundColor: family === f.id ? '#141414' : '#000000',
              color: family === f.id ? '#ffffff' : '#a3a3a3',
            }}
          >
            {f.label}
          </button>
        ))}
      </div>
      <ScrubbableNumberInput label="Initial y(x₀)" value={y0} min={-1.5} max={2.8} step={0.1} onChange={(v) => setField({ y0: v })} />
    </div>
  )
}

export const OdeMethodsLabModule: MathModuleContract = {
  id: 'ode-methods-lab',
  courseCode: 'MI1131E',
  title: 'First-Order ODE Methods (Separable, Exact, Bernoulli)',
  kind: 'algebraic-lab',
  beginnerSummary:
    'Almost every university first-order ODE reduces to separation or a linear equation with the right substitution: partial fractions for logistic growth, a potential function Φ for exact equations, v = y^(1−n) for Bernoulli, and u = y/x for homogeneous ODEs.',
  formulaAnatomy: {
    title: 'Exactness & Bernoulli Substitutions',
    fullLatex:
      '\\textcolor{#58C4DD}{M_y = N_x} \\Rightarrow d\\Phi = 0,\\qquad y\' + P y = Q \\textcolor{#F4D03F}{y^n} \\xrightarrow{\\textcolor{#83C167}{v = y^{1-n}}} \\text{Linear}',
    terms: [
      { id: 'om-ex', latex: 'M_y = N_x', color: 'blue', label: 'Exactness Test', meaning: 'Checks if (M, N) is a conservative gradient field ∇Φ.' },
      { id: 'om-n', latex: 'y^n', color: 'yellow', label: 'Bernoulli Power', meaning: 'Nonlinearity eliminated by dividing through by yⁿ.' },
      { id: 'om-v', latex: 'v = y^{1-n}', color: 'green', label: 'Linearizing Sub', meaning: 'Turns any Bernoulli equation into a standard linear ODE.' },
    ],
  },
  guidedSteps: [
    { id: 'om-1', prompt: 'In Separable (Logistic), test y(0) = 0.3 vs y(0) = 2.6.', hint: 'Both curves converge smoothly to the carrying capacity y = 2!' },
    { id: 'om-2', prompt: 'Switch to Bernoulli and notice what happens when y(0) > 1.', hint: 'Since y² > y when y > 1, solutions blow up in finite time!' },
  ],
  glossary: [
    { term: 'Exact ODE', symbol: 'M_y = N_x', plainEnglish: 'Solution curves are level sets Φ(x, y) = C of a potential function.' },
    { term: 'Bernoulli ODE', symbol: "y'+Py=Qy^n", plainEnglish: 'Linearized cleanly via v = y^(1−n).' },
  ],
  theoryLatex: [
    'M(x,y)\\,dx + N(x,y)\\,dy = 0 \\text{ exact} \\iff \\frac{\\partial M}{\\partial y} = \\frac{\\partial N}{\\partial x}',
    "\\text{Homogeneous } y' = F(y/x) \\implies x u' = F(u) - u,\\; u = y/x",
  ],
  hypotheses: ['For Exact ODEs, domain must be simply connected for a global potential Φ(x,y).'],
  CanvasComponent: OdeMethodsCanvas,
  ControlsComponent: OdeMethodsControls,
}
