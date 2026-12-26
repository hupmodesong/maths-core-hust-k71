import React from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import { leibnizIntegralNumeric } from '../../math/hustCalcExtras'

interface LirState {
  alpha: number
  delta: number
  setAlpha: (a: number) => void
  setDelta: (d: number) => void
}

const useLirStore = create<LirState>((set) => ({
  alpha: 1.2,
  delta: 0.15,
  setAlpha: (alpha) => set({ alpha: Math.max(0.2, Math.min(3.0, alpha)) }),
  setDelta: (delta) => set({ delta: Math.max(0.05, Math.min(0.4, delta)) }),
}))

const LirCanvas: React.FC = () => {
  const { alpha, delta } = useLirStore()
  const stats = leibnizIntegralNumeric(alpha)
  const a2 = alpha + delta

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="px-4 py-3 border-b text-center space-y-1" style={{ borderColor: '#1f1f1f' }}>
        <KaTeXBlock
          math="I(\\alpha) = \\int_0^{\\alpha} e^{-\\alpha x}\\,dx \\implies I'(\\alpha) = \\underbrace{e^{-\\alpha^2}}_{\\text{boundary}} + \\underbrace{\\int_0^{\\alpha} (-x e^{-\\alpha x})\\,dx}_{\\text{interior}}"
          displayMode
          throttleMs={0}
        />
      </div>

      <div className="flex-1 min-h-[340px]">
        <PlotCanvas2D
          key="lir"
          initialScale={130}
          initialOffset={[1.0, 0.5]}
          legendItems={[
            { label: 'f(x, α) = e^(−αx)', style: 'sky' },
            { label: 'f(x, α+Δα)', style: 'amber' },
            { label: 'Boundary sliver', style: 'emerald' },
            { label: 'Interior shift', style: 'rose' },
          ]}
          hudItems={[
            { label: 'I(α)', value: stats.value.toFixed(4), accent: 'sky' },
            { label: 'Boundary +f(α,α)', value: `+${stats.boundaryTerm.toFixed(4)}`, accent: 'emerald' },
            { label: 'Interior ∫∂f/∂α', value: stats.interiorTerm.toFixed(4), accent: 'rose' },
            { label: "Total I'(α)", value: stats.totalDeriv.toFixed(4), accent: 'amber' },
          ]}
          draw={({ ctx, toScreen }) => {
            // Interior shift shaded region on [0, α] between e^(-αx) and e^(-(α+Δα)x)
            ctx.save()
            ctx.fillStyle = 'rgba(252, 98, 85, 0.22)'
            ctx.beginPath()
            for (let i = 0; i <= 120; i++) {
              const x = (i / 120) * alpha
              const [sx, sy] = toScreen(x, Math.exp(-alpha * x))
              if (i === 0) ctx.moveTo(sx, sy)
              else ctx.lineTo(sx, sy)
            }
            for (let i = 120; i >= 0; i--) {
              const x = (i / 120) * alpha
              const [sx, sy] = toScreen(x, Math.exp(-a2 * x))
              ctx.lineTo(sx, sy)
            }
            ctx.closePath()
            ctx.fill()
            ctx.restore()

            // Boundary sliver shaded region on [α, α+Δα]
            ctx.save()
            ctx.fillStyle = 'rgba(131, 193, 103, 0.30)'
            ctx.beginPath()
            const [bx0, by0] = toScreen(alpha, 0)
            ctx.moveTo(bx0, by0)
            for (let i = 0; i <= 40; i++) {
              const x = alpha + (i / 40) * delta
              const [sx, sy] = toScreen(x, Math.exp(-a2 * x))
              ctx.lineTo(sx, sy)
            }
            const [bx1, by1] = toScreen(a2, 0)
            ctx.lineTo(bx1, by1)
            ctx.closePath()
            ctx.fill()
            ctx.restore()

            // Curve f(x, α)
            ctx.save()
            ctx.strokeStyle = '#58c4dd'
            ctx.lineWidth = 2.5
            ctx.beginPath()
            for (let i = 0; i <= 160; i++) {
              const x = (i / 160) * (alpha + 0.8)
              const [sx, sy] = toScreen(x, Math.exp(-alpha * x))
              if (i === 0) ctx.moveTo(sx, sy)
              else ctx.lineTo(sx, sy)
            }
            ctx.stroke()
            ctx.restore()

            // Curve f(x, α+Δα) dashed
            ctx.save()
            ctx.strokeStyle = '#f4d03f'
            ctx.lineWidth = 2
            ctx.setLineDash([6, 5])
            ctx.beginPath()
            for (let i = 0; i <= 160; i++) {
              const x = (i / 160) * (a2 + 0.8)
              const [sx, sy] = toScreen(x, Math.exp(-a2 * x))
              if (i === 0) ctx.moveTo(sx, sy)
              else ctx.lineTo(sx, sy)
            }
            ctx.stroke()
            ctx.restore()

            // Upper bound markers α and α + Δα
            for (const [xv, col] of [[alpha, '#58c4dd'], [a2, '#83c167']] as [number, string][]) {
              const [px, py0] = toScreen(xv, 0)
              const [, py1] = toScreen(xv, Math.exp(-alpha * xv))
              ctx.save()
              ctx.strokeStyle = col
              ctx.lineWidth = 1.4
              ctx.setLineDash([4, 4])
              ctx.beginPath()
              ctx.moveTo(px, py0)
              ctx.lineTo(px, py1)
              ctx.stroke()
              ctx.restore()
            }
          }}
        />
      </div>
    </div>
  )
}

const LirControls: React.FC = () => {
  const { alpha, delta, setAlpha, setDelta } = useLirStore()

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        <ScrubbableNumberInput label="Parameter α" value={alpha} onChange={setAlpha} step={0.05} min={0.2} max={3.0} precision={2} />
        <ScrubbableNumberInput label="Step Δα" value={delta} onChange={setDelta} step={0.02} min={0.05} max={0.4} precision={2} />
      </div>

      <div className="p-3 rounded-md border space-y-2 text-[11px] leading-relaxed text-[#a3a3a3]" style={{ borderColor: '#1f1f1f' }}>
        <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#666666]">
          Feynman&apos;s Classic Trick
        </div>
        <KaTeXBlock math="I(a) = \\int_0^{\\infty} e^{-ax}\\frac{\\sin x}{x}\\,dx" throttleMs={0} />
        <p>
          Differentiate w.r.t. <span className="font-mono-num">a</span> to kill <span className="font-mono-num">1/x</span>:
        </p>
        <KaTeXBlock math="I'(a) = -\\int_0^{\\infty} e^{-ax}\\sin x\\,dx = -\\frac{1}{a^2+1}" throttleMs={0} />
        <p>
          Integrate back using <span className="font-mono-num">I(∞) = 0</span> to get <span className="text-[#83c167] font-mono-num">I(0) = π/2</span>.
        </p>
      </div>
    </div>
  )
}

export const LeibnizIntegralRuleModule: MathModuleContract = {
  id: 'leibniz-integral-rule',
  courseCode: 'MI1121E',
  title: 'Leibniz Integral Rule & Feynman Trick',
  kind: 'visual',
  beginnerSummary:
    "When a parameter α appears both inside the integrand AND in the limits of integration, nudging α changes the area in two distinct ways: the moving right boundary adds a green sliver, while the shifting curve changes the red interior height.",
  formulaAnatomy: {
    title: 'Leibniz Integral Rule (General Form)',
    fullLatex:
      '\\frac{d}{d\\alpha}\\int_{\\textcolor{#F4D03F}{a(\\alpha)}}^{\\textcolor{#83C167}{b(\\alpha)}} f(x,\\alpha)\\,dx = \\textcolor{#83C167}{f(b,\\alpha)b\'(\\alpha)} - \\textcolor{#F4D03F}{f(a,\\alpha)a\'(\\alpha)} + \\textcolor{#FC6255}{\\int_{a}^{b} \\frac{\\partial f}{\\partial\\alpha}\\,dx}',
    terms: [
      { id: 'lir-b', latex: 'f(b,\\alpha)b\'(\\alpha)', color: 'green', label: 'Upper Boundary Sliver', meaning: 'Area gained as the right endpoint moves outward.' },
      { id: 'lir-a', latex: '-f(a,\\alpha)a\'(\\alpha)', color: 'yellow', label: 'Lower Boundary Sliver', meaning: 'Area lost as the left endpoint moves rightward.' },
      { id: 'lir-i', latex: '\\int_a^b f_\\alpha\\,dx', color: 'red', label: 'Interior Height Shift', meaning: 'Accumulated vertical shift of the curve over [a, b].' },
    ],
  },
  workedDerivations: [
    {
      title: 'Dirichlet Integral via Feynman Trick',
      latex: 'I(a) = \\int_0^{\\infty} e^{-ax}\\frac{\\sin x}{x}\\,dx,\\quad a > 0',
      explanation: 'Insert a damping parameter a so differentiating removes the troublesome 1/x denominator.',
    },
    {
      title: 'Differentiate under the integral sign',
      latex: 'I\'(a) = -\\int_0^{\\infty} e^{-ax}\\sin x\\,dx = -\\frac{1}{a^2+1}',
      explanation: 'Standard Laplace transform of sin(x) yields −1/(a²+1).',
    },
    {
      title: 'Recover I(0)',
      latex: 'I(a) = -\\arctan(a) + \\frac{\\pi}{2} \\implies I(0) = \\int_0^{\\infty}\\frac{\\sin x}{x}\\,dx = \\frac{\\pi}{2}',
      explanation: 'Use lim_{a→∞} I(a) = 0 to fix the constant of integration as π/2.',
    },
  ],
  guidedSteps: [
    { id: 'lir-1', prompt: 'Compare the green boundary sliver and red interior shift as you raise α from 0.4 to 2.5.', hint: 'At large α, e^(−α²) decays rapidly while the interior shift dominates.' },
    { id: 'lir-2', prompt: 'Notice the sign of the interior shift: raising α pushes e^(−αx) downward, making ∫f_α dx negative.', hint: 'Total derivative I′(α) is the sum of positive green area and negative red area.' },
  ],
  glossary: [
    { term: 'Leibniz Integral Rule', plainEnglish: 'Exact formula for differentiating an integral whose limits and integrand depend on a parameter α.' },
    { term: "Feynman's Trick", plainEnglish: 'Strategy of introducing a parameter α into a hard integral, differentiating to simplify, then integrating back.' },
  ],
  theoryLatex: [
    '\\frac{d}{d\\alpha}\\int_{a(\\alpha)}^{b(\\alpha)} f(x,\\alpha)\\,dx = f(b,\\alpha)b\'(\\alpha) - f(a,\\alpha)a\'(\\alpha) + \\int_{a(\\alpha)}^{b(\\alpha)} f_\\alpha(x,\\alpha)\\,dx',
    '\\int_0^{\\infty} \\frac{\\sin x}{x}\\,dx = \\frac{\\pi}{2}',
  ],
  hypotheses: [
    'Both f(x, α) and ∂f/∂α must be continuous on the integration rectangle (or uniformly dominated for improper integrals).',
    'Always verify boundary limits a(∞) or I(∞) rigorously when solving for the integration constant C.',
  ],
  CanvasComponent: LirCanvas,
  ControlsComponent: LirControls,
}
