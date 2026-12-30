import React from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { PresetIcons, VisualPresetButton } from '../../components/primitives/VisualPresetButton'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'

export const useChainStore = create<{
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
    const xContrib = fx * dx
    const yContrib = fy * dy
    const dzdt = xContrib + yContrib

    return (
      <div className="flex-1 flex flex-col min-h-0">
        <div className="px-3 py-1.5 border-b text-center overflow-x-auto" style={{ borderColor: '#1f1f1f' }}>
          <KaTeXBlock
            math={`\\frac{dz}{dt} = \\textcolor{#58C4DD}{f_x x'} + \\textcolor{#F4D03F}{f_y y'} = \\textcolor{#58C4DD}{(${xContrib.toFixed(2)})} + \\textcolor{#F4D03F}{(${yContrib.toFixed(2)})} = \\textcolor{#83C167}{${dzdt.toFixed(2)}}`}
            displayMode
            throttleMs={0}
          />
        </div>
        <div className="flex-1 min-h-[260px] flex flex-col">
          <PlotCanvas2D
            cameraKey="chain"
            initialScale={74}
            hudItems={[
              { label: 'f_x · x′', value: xContrib.toFixed(3), accent: 'sky' },
              { label: 'f_y · y′', value: yContrib.toFixed(3), accent: 'amber' },
              { label: 'dz/dt total', value: dzdt.toFixed(3), accent: 'emerald' },
            ]}
            legendItems={[
              { label: 'Path r(t)', style: 'dashed' },
              { label: 'Level curves f = c', style: 'solid' },
              { label: 'dx/dt component', style: 'sky' },
              { label: 'dy/dt component', style: 'amber' },
              { label: 'Velocity (x′, y′)', style: 'emerald' },
            ]}
            draw={({ ctx, cam, toScreen }) => {
              ctx.save()
              // Level curves
              ctx.strokeStyle = '#262626'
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

              // Active level curve passing through (x, y)
              const cNow = 0.5 * x * x + y * y
              if (cNow > 0.02) {
                ctx.strokeStyle = '#83C16766'
                ctx.lineWidth = 1.6
                ctx.beginPath()
                for (let i = 0; i <= 100; i++) {
                  const u = (i / 100) * Math.PI * 2
                  const [sx, sy] = toScreen(Math.sqrt(2 * cNow) * Math.cos(u), Math.sqrt(cNow) * Math.sin(u))
                  if (i === 0) ctx.moveTo(sx, sy)
                  else ctx.lineTo(sx, sy)
                }
                ctx.stroke()
              }

              // Circle path r(t) — scales with zoom via cam.scale
              const [ox, oy] = toScreen(0, 0)
              ctx.setLineDash([4, 4])
              ctx.strokeStyle = '#666666'
              ctx.lineWidth = 1.5
              ctx.beginPath()
              ctx.arc(ox, oy, radius * cam.scale, 0, Math.PI * 2)
              ctx.stroke()
              ctx.setLineDash([])

              const vScale = 0.55
              const [px, py] = toScreen(x, y)
              const [hx, hy] = toScreen(x + dx * vScale, y)
              const [vx, vy] = toScreen(x + dx * vScale, y + dy * vScale)

              // Horizontal dx/dt leg
              ctx.strokeStyle = '#58C4DD'
              ctx.lineWidth = 2.4
              ctx.beginPath()
              ctx.moveTo(px, py)
              ctx.lineTo(hx, hy)
              ctx.stroke()

              // Vertical dy/dt leg
              ctx.strokeStyle = '#F4D03F'
              ctx.lineWidth = 2.4
              ctx.beginPath()
              ctx.moveTo(hx, hy)
              ctx.lineTo(vx, vy)
              ctx.stroke()

              // Resultant velocity (x', y')
              ctx.strokeStyle = '#83C167'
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
      <div className="px-3 py-1.5 border-b text-center overflow-x-auto" style={{ borderColor: '#1f1f1f' }}>
        <KaTeXBlock
          math={`F_x\\,dx + F_y\\,dy = 0 \\implies \\frac{dy}{dx} = -\\frac{\\textcolor{#58C4DD}{F_x}}{\\textcolor{#F4D03F}{F_y}} = -\\frac{${Fx.toFixed(2)}}{${Fy.toFixed(2)}} = \\textcolor{#83C167}{${Number.isFinite(dydx) ? dydx.toFixed(3) : '\\infty'}}`}
          displayMode
          throttleMs={0}
        />
      </div>
      <div className="flex-1 min-h-[260px] flex flex-col">
        <PlotCanvas2D
          cameraKey="implicit"
          initialScale={78}
          hudItems={[
            { label: 'F_x', value: Fx.toFixed(3), accent: 'sky' },
            { label: 'F_y', value: Fy.toFixed(3), accent: 'amber' },
            { label: 'dy/dx = −F_x/F_y', value: Number.isFinite(dydx) ? dydx.toFixed(3) : 'Vertical', accent: 'emerald' },
          ]}
          legendItems={[
            { label: 'F(x,y) = 0', style: 'solid' },
            { label: 'Tangent line', style: 'emerald' },
            { label: 'Δx (run)', style: 'sky' },
            { label: 'Δy (rise)', style: 'amber' },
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
            // Unit tangent direction from F_x dx + F_y dy = 0 => (dx, dy) parallel to (-F_y, F_x)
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

            // Rise/run differential triangle illustrating F_x Δx + F_y Δy = 0
            const stepLen = 0.85
            const [rx, ry] = toScreen(x + tx * stepLen, y)
            const [ex, ey] = toScreen(x + tx * stepLen, y + ty * stepLen)
            ctx.setLineDash([4, 3])
            ctx.strokeStyle = '#58C4DD'
            ctx.lineWidth = 1.8
            ctx.beginPath()
            ctx.moveTo(px, py)
            ctx.lineTo(rx, ry)
            ctx.stroke()
            ctx.strokeStyle = '#F4D03F'
            ctx.beginPath()
            ctx.moveTo(rx, ry)
            ctx.lineTo(ex, ey)
            ctx.stroke()
            ctx.setLineDash([])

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
    'The multivariable chain rule adds up every pathway a parameter t pushes into f(x, y): dz/dt = f_x x′(t) + f_y y′(t). Setting dF = F_x dx + F_y dy = 0 along an implicit curve F(x, y) = 0 immediately yields dy/dx = −F_x / F_y.',
  formulaAnatomy: {
    title: 'Chain Rule & Implicit Function Theorem',
    fullLatex:
      '\\frac{dz}{dt} = \\textcolor{#58C4DD}{\\frac{\\partial f}{\\partial x}}\\frac{dx}{dt} + \\textcolor{#F4D03F}{\\frac{\\partial f}{\\partial y}}\\frac{dy}{dt},\\qquad \\textcolor{#83C167}{\\frac{dy}{dx} = -\\frac{F_x}{F_y}}',
    terms: [
      { id: 'cr-x', latex: "f_x x'", color: 'blue', label: 'x-Channel Rate', meaning: 'Height change contributed via motion in x.' },
      { id: 'cr-y', latex: "f_y y'", color: 'yellow', label: 'y-Channel Rate', meaning: 'Height change contributed via motion in y.' },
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
    { id: 'cri-1', prompt: 'In Chain Rule mode, move t to 0°, 90°, 180°, and 270° and check dz/dt.', hint: 'At those four points the two partial contributions f_x x′ and f_y y′ cancel completely so dz/dt = 0.' },
    { id: 'cri-2', prompt: 'Switch to Implicit mode and move t to 0°.', hint: 'At the horizontal vertices of the ellipse, F_y = 0 so the tangent line becomes strictly vertical.' },
  ],
  glossary: [
    { term: 'Implicit Curve', symbol: 'F(x,y)=0', plainEnglish: 'Curve defined by an equation relating x and y rather than y = f(x).' },
    { term: 'Implicit Function Theorem', plainEnglish: 'Guarantees a local smooth graph y = y(x) whenever F_y ≠ 0.' },
  ],
  theoryLatex: [
    '\\frac{dz}{dt} = f_x\\frac{dx}{dt} + f_y\\frac{dy}{dt}',
    '\\frac{dy}{dx} = -\\frac{F_x(x,y)}{F_y(x,y)} \\quad (F_y \\neq 0)',
  ],
  hypotheses: ['Implicit slope formula requires F_y(x, y) ≠ 0 and continuous first partials.'],
  CanvasComponent: ChainRuleImplicitCanvas,
  ControlsComponent: ChainRuleImplicitControls,
}
