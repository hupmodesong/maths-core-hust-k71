import React from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { PresetIcons, VisualPresetButton } from '../../components/primitives/VisualPresetButton'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'

const useChainStore = create<{
  mode: 'chain' | 'implicit'
  tDeg: number
  radius: number
  setField: (patch: Partial<{ mode: 'chain' | 'implicit'; tDeg: number; radius: number }>) => void
}>((set) => ({
  mode: 'chain',
  tDeg: 40,
  radius: 1.8,
  setField: (patch) => set(patch),
}))

// Chain rule: z = f(x,y) = 0.5 x^2 + y^2 along r(t) = (R cos t, R sin t)
// Implicit:   F(x,y) = x^2 / 4 + y^2 / 1.5 - 1 = 0
const ChainRuleImplicitCanvas: React.FC = () => {
  const { mode, tDeg, radius } = useChainStore()
  const t = (tDeg * Math.PI) / 180

  if (mode === 'chain') {
    const x = radius * Math.cos(t)
    const y = radius * Math.sin(t)
    const dx = -radius * Math.sin(t)
    const dy = radius * Math.cos(t)
    const fx = x
    const fy = 2 * y
    const dzdt = fx * dx + fy * dy

    return (
      <div className="flex-1 flex flex-col min-h-0">
        <div className="px-3 py-1.5 border-b text-center" style={{ borderColor: '#1f1f1f' }}>
          <KaTeXBlock
            math={`\\frac{dz}{dt} = \\textcolor{#58C4DD}{f_x x'} + \\textcolor{#F4D03F}{f_y y'} = \\textcolor{#58C4DD}{(${(fx * dx).toFixed(2)})} + \\textcolor{#F4D03F}{(${(fy * dy).toFixed(2)})} = \\textcolor{#83C167}{${dzdt.toFixed(2)}}`}
            displayMode
            throttleMs={0}
          />
        </div>
        <div className="flex-1 min-h-[260px]">
          <PlotCanvas2D
            initialScale={74}
            hudItems={[
              { label: 'f_x · x′', value: (fx * dx).toFixed(3), accent: 'sky' },
              { label: 'f_y · y′', value: (fy * dy).toFixed(3), accent: 'amber' },
              { label: 'dz/dt total', value: dzdt.toFixed(3), accent: 'emerald' },
            ]}
            legendItems={[
              { label: 'Path r(t)', style: 'dashed' },
              { label: 'Gradient ∇f', style: 'sky' },
              { label: 'Velocity r′(t)', style: 'amber' },
            ]}
            draw={({ ctx, toScreen }) => {
              // Level curves
              ctx.save()
              ctx.strokeStyle = '#202020'
              ctx.lineWidth = 1.1
              for (const c of [0.5, 1.5, 3, 5]) {
                ctx.beginPath()
                for (let i = 0; i <= 100; i++) {
                  const u = (i / 100) * Math.PI * 2
                  const [sx, sy] = toScreen(Math.sqrt(2 * c) * Math.cos(u), Math.sqrt(c) * Math.sin(u))
                  if (i === 0) ctx.moveTo(sx, sy)
                  else ctx.lineTo(sx, sy)
                }
                ctx.stroke()
              }

              // Circle path r(t)
              const [ox, oy] = toScreen(0, 0)
              ctx.setLineDash([4, 4])
              ctx.strokeStyle = '#555555'
              ctx.lineWidth = 1.5
              ctx.beginPath()
              ctx.arc(ox, oy, radius * 74, 0, Math.PI * 2)
              ctx.stroke()
              ctx.setLineDash([])

              const [px, py] = toScreen(x, y)
              const [gx, gy] = toScreen(x + fx * 0.45, y + fy * 0.45)
              const [vx, vy] = toScreen(x + dx * 0.6, y + dy * 0.6)

              ctx.strokeStyle = '#58C4DD'
              ctx.lineWidth = 2.8
              ctx.beginPath()
              ctx.moveTo(px, py)
              ctx.lineTo(gx, gy)
              ctx.stroke()

              ctx.strokeStyle = '#F4D03F'
              ctx.lineWidth = 2.8
              ctx.beginPath()
              ctx.moveTo(px, py)
              ctx.lineTo(vx, vy)
              ctx.stroke()

              ctx.fillStyle = '#83C167'
              ctx.beginPath()
              ctx.arc(px, py, 5, 0, Math.PI * 2)
              ctx.fill()
              ctx.restore()
            }}
          />
        </div>
      </div>
    )
  }

  // Implicit mode: ellipse x^2 / 4 + y^2 / 1.5 - 1 = 0
  const a = 2.0
  const b = Math.sqrt(1.5)
  const x = a * Math.cos(t)
  const y = b * Math.sin(t)
  const Fx = (2 * x) / (a * a)
  const Fy = (2 * y) / (b * b)
  const dydx = Math.abs(Fy) > 1e-4 ? -Fx / Fy : Infinity

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="px-3 py-1.5 border-b text-center" style={{ borderColor: '#1f1f1f' }}>
        <KaTeXBlock
          math={`\\frac{dy}{dx} = -\\frac{\\textcolor{#58C4DD}{F_x}}{\\textcolor{#F4D03F}{F_y}} = -\\frac{${Fx.toFixed(2)}}{${Fy.toFixed(2)}} = \\textcolor{#83C167}{${Number.isFinite(dydx) ? dydx.toFixed(3) : '\\infty'}}`}
          displayMode
          throttleMs={0}
        />
      </div>
      <div className="flex-1 min-h-[260px]">
        <PlotCanvas2D
          initialScale={78}
          hudItems={[
            { label: 'F_x', value: Fx.toFixed(3), accent: 'sky' },
            { label: 'F_y', value: Fy.toFixed(3), accent: 'amber' },
            { label: 'dy/dx = −F_x/F_y', value: Number.isFinite(dydx) ? dydx.toFixed(3) : 'Vertical', accent: 'emerald' },
          ]}
          draw={({ ctx, toScreen }) => {
            ctx.save()
            // Implicit ellipse F(x,y) = 0
            ctx.strokeStyle = '#ffffff'
            ctx.lineWidth = 2.0
            ctx.beginPath()
            for (let i = 0; i <= 120; i++) {
              const u = (i / 120) * Math.PI * 2
              const [sx, sy] = toScreen(a * Math.cos(u), b * Math.sin(u))
              if (i === 0) ctx.moveTo(sx, sy)
              else ctx.lineTo(sx, sy)
            }
            ctx.stroke()

            const [px, py] = toScreen(x, y)
            // Normal ∇F
            const [nx, ny] = toScreen(x + Fx * 0.85, y + Fy * 0.85)
            ctx.strokeStyle = '#58C4DD'
            ctx.lineWidth = 2.6
            ctx.beginPath()
            ctx.moveTo(px, py)
            ctx.lineTo(nx, ny)
            ctx.stroke()

            // Tangent line orthogonal to ∇F
            const norm = Math.hypot(Fx, Fy) || 1
            const tx = -Fy / norm
            const ty = Fx / norm
            const [t1x, t1y] = toScreen(x - tx * 1.4, y - ty * 1.4)
            const [t2x, t2y] = toScreen(x + tx * 1.4, y + ty * 1.4)
            ctx.strokeStyle = '#83C167'
            ctx.lineWidth = 2.4
            ctx.beginPath()
            ctx.moveTo(t1x, t1y)
            ctx.lineTo(t2x, t2y)
            ctx.stroke()

            ctx.fillStyle = '#F4D03F'
            ctx.beginPath()
            ctx.arc(px, py, 5, 0, Math.PI * 2)
            ctx.fill()
            ctx.restore()
          }}
        />
      </div>
    </div>
  )
}

const ChainRuleImplicitControls: React.FC = () => {
  const { mode, tDeg, radius, setField } = useChainStore()
  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 gap-1">
        <VisualPresetButton
          compact
          active={mode === 'chain'}
          onClick={() => setField({ mode: 'chain' })}
          latex={'\\frac{dz}{dt}'}
          label="Chain"
          thumbnail={PresetIcons.circle('#58C4DD')}
        />
        <VisualPresetButton
          compact
          active={mode === 'implicit'}
          onClick={() => setField({ mode: 'implicit' })}
          latex={'-\\frac{F_x}{F_y}'}
          label="Implicit"
          thumbnail={PresetIcons.ellipse('#83C167')}
          accentColor="#83C167"
        />
      </div>
      <ScrubbableNumberInput label="Angle t (deg)" value={tDeg} min={0} max={360} step={5} onChange={(v) => setField({ tDeg: v })} />
      {mode === 'chain' && (
        <ScrubbableNumberInput label="Path radius R" value={radius} min={0.6} max={2.5} step={0.1} onChange={(v) => setField({ radius: v })} />
      )}
    </div>
  )
}

export const ChainRuleImplicitModule: MathModuleContract = {
  id: 'chain-rule-implicit',
  courseCode: 'MI1111E',
  section: 'Multivariable & Partial Calculus',
  title: 'Multivariable Chain Rule & Implicit Differentiation',
  kind: 'visual',
  beginnerSummary:
    'The multivariable chain rule adds up every pathway a parameter t pushes into f(x, y). Setting dz/dt = 0 along an implicit curve F(x, y) = 0 immediately yields dy/dx = −F_x / F_y.',
  formulaAnatomy: {
    title: 'Chain Rule & Implicit Function Theorem',
    fullLatex:
      '\\frac{dz}{dt} = \\textcolor{#58C4DD}{\\frac{\\partial f}{\\partial x}}\\frac{dx}{dt} + \\textcolor{#F4D03F}{\\frac{\\partial f}{\\partial y}}\\frac{dy}{dt},\\qquad \\textcolor{#83C167}{\\frac{dy}{dx} = -\\frac{F_x}{F_y}}',
    terms: [
      { id: 'cr-x', latex: 'f_x x\'', color: 'blue', label: 'x-Channel Rate', meaning: 'Height change contributed via motion in x.' },
      { id: 'cr-y', latex: 'f_y y\'', color: 'yellow', label: 'y-Channel Rate', meaning: 'Height change contributed via motion in y.' },
      { id: 'cr-imp', latex: '-F_x/F_y', color: 'green', label: 'Implicit Slope', meaning: 'Slope of F(x, y) = 0 without solving explicitly for y.' },
    ],
  },
  workedDerivations: [
    {
      title: 'Derive Implicit Slope from the Chain Rule',
      latex: 'F(x, y(x)) = 0 \\implies F_x + F_y\\frac{dy}{dx} = 0 \\implies \\frac{dy}{dx} = -\\frac{F_x}{F_y}',
      explanation: 'Treat y as a function of x, differentiate both sides with respect to x, and solve for dy/dx.',
    },
  ],
  guidedSteps: [
    { id: 'cri-1', prompt: 'In Chain Rule mode, move t to 0°, 90°, 180°, and 270° and check dz/dt.', hint: 'At those four points the circle path touches an ellipse level curve, so ∇f ⊥ r′(t) and dz/dt = 0.' },
    { id: 'cri-2', prompt: 'Switch to Implicit mode and move t to 0°.', hint: 'At the horizontal vertices of the ellipse, F_y = 0 so the tangent line becomes strictly vertical.' },
  ],
  glossary: [
    { term: 'Implicit Curve', symbol: 'F(x,y)=0', plainEnglish: 'Curve defined by an equation relating x and y rather than y = f(x).' },
    { term: 'Implicit Function Theorem', plainEnglish: 'Guarantees a local smooth graph y = y(x) whenever F_y ≠ 0.' },
  ],
  theoryLatex: [
    '\\frac{dz}{dt} = \\nabla f(\\mathbf{r}(t)) \\cdot \\mathbf{r}\'(t)',
    '\\frac{dy}{dx} = -\\frac{F_x(x,y)}{F_y(x,y)} \\quad (F_y \\neq 0)',
  ],
  hypotheses: ['Implicit slope formula requires F_y(x, y) ≠ 0 and continuous first partials.'],
  CanvasComponent: ChainRuleImplicitCanvas,
  ControlsComponent: ChainRuleImplicitControls,
}
