import React from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import {
  evalHigherPartialPreset,
  type HigherPartialPresetId,
} from '../../math/hustCalcExtras'

const PRESET_OPTIONS: { id: HigherPartialPresetId; label: string }[] = [
  { id: 'hust-exp', label: 'HUST Exam: (x+1)e^(x+3y)' },
  { id: 'poly-cubic', label: 'Polynomial: 0.25x³y² + xy' },
  { id: 'trig-wave', label: 'Wave: sin(x)cos(y)' },
  { id: 'peano', label: 'Peano Counterexample (f_xy ≠ f_yx)' },
]

interface HopState {
  preset: HigherPartialPresetId
  x0: number
  y0: number
  dx: number
  dy: number
  angleDeg: number
  setPreset: (preset: HigherPartialPresetId) => void
  setField: (patch: Partial<HopState>) => void
}

const useHopStore = create<HopState>((set) => ({
  preset: 'hust-exp',
  x0: 0,
  y0: 0,
  dx: 0.4,
  dy: 0.2,
  angleDeg: 30,
  setPreset: (preset) =>
    set({
      preset,
      x0: 0,
      y0: 0,
    }),
  setField: (patch) => set(patch),
}))

const HopCanvas: React.FC = () => {
  const { preset, x0, y0, dx, dy, angleDeg } = useHopStore()
  const info = evalHigherPartialPreset(preset, x0, y0, dx, dy)
  const rad = (angleDeg * Math.PI) / 180
  const ux = Math.cos(rad)
  const uy = Math.sin(rad)

  // Directional 1st and 2nd derivatives along unit vector (ux, uy)
  const g1 = info.fx * ux + info.fy * uy
  const g2 = info.fxx * ux * ux + (info.fxy + info.fyx) * ux * uy + info.fyy * uy * uy

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="px-4 py-3 border-b text-center space-y-1" style={{ borderColor: '#1f1f1f' }}>
        <KaTeXBlock
          math={`${info.latex} \\qquad d^2 f = f_{xx}\\,dx^2 + 2f_{xy}\\,dx\\,dy + f_{yy}\\,dy^2`}
          displayMode
          throttleMs={0}
        />
      </div>

      <div className="flex-1 min-h-[290px]">
        <PlotCanvas2D
          key={preset}
          initialScale={72}
          initialOffset={[0, info.f]}
          legendItems={[
            { label: 'Slice f(x₀+tu)', style: 'sky' },
            { label: '1st order: f + df', style: 'amber' },
            { label: '2nd order: f + df + ½d²f', style: 'emerald' },
          ]}
          hudItems={[
            { label: 'df', value: info.df.toFixed(4), accent: 'amber' },
            { label: 'd²f', value: info.d2f.toFixed(4), accent: 'emerald' },
            {
              label: 'Schwarz',
              value: info.schwarzHolds ? 'f_xy = f_yx' : 'f_xy ≠ f_yx',
              accent: info.schwarzHolds ? 'emerald' : 'rose',
            },
          ]}
          draw={({ ctx, width, toScreen, toWorld }) => {
            const [tMin] = toWorld(0, 0)
            const [tMax] = toWorld(width, 0)

            const plot = (fn: (t: number) => number, color: string, lw: number, dashed = false) => {
              ctx.save()
              ctx.strokeStyle = color
              ctx.lineWidth = lw
              if (dashed) ctx.setLineDash([7, 5])
              ctx.beginPath()
              let on = false
              for (let i = 0; i <= 360; i++) {
                const t = tMin + (i / 360) * (tMax - tMin)
                const y = fn(t)
                if (!Number.isFinite(y) || Math.abs(y) > 80) {
                  on = false
                  continue
                }
                const [sx, sy] = toScreen(t, y)
                if (!on) {
                  ctx.moveTo(sx, sy)
                  on = true
                } else ctx.lineTo(sx, sy)
              }
              ctx.stroke()
              ctx.restore()
            }

            plot((t) => info.evalAt(x0 + t * ux, y0 + t * uy), '#58c4dd', 2.4)
            plot((t) => info.f + g1 * t, '#f4d03f', 1.8, true)
            plot((t) => info.f + g1 * t + 0.5 * g2 * t * t, '#83c167', 2.0)

            const [px, py] = toScreen(0, info.f)
            ctx.beginPath()
            ctx.arc(px, py, 5, 0, Math.PI * 2)
            ctx.fillStyle = '#ffffff'
            ctx.fill()
          }}
        />
      </div>

      {/* 2×2 Hessian & Differential Summary Strip */}
      <div
        className="px-4 py-3 border-t grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-3 text-[12px]"
        style={{ borderColor: '#1f1f1f', backgroundColor: '#000000' }}
      >
        <div className="grid grid-cols-2 gap-1.5 font-mono-num">
          <div className="px-2.5 py-1.5 rounded border flex justify-between" style={{ borderColor: '#1f1f1f' }}>
            <span className="text-[#666666]">f_xx</span>
            <span className="text-[#58c4dd]">{info.fxx.toFixed(4)}</span>
          </div>
          <div
            className="px-2.5 py-1.5 rounded border flex justify-between"
            style={{ borderColor: info.schwarzHolds ? '#1f1f1f' : '#fc625588' }}
          >
            <span className="text-[#666666]">f_xy</span>
            <span style={{ color: info.schwarzHolds ? '#83c167' : '#fc6255' }}>{info.fxy.toFixed(4)}</span>
          </div>
          <div
            className="px-2.5 py-1.5 rounded border flex justify-between"
            style={{ borderColor: info.schwarzHolds ? '#1f1f1f' : '#fc625588' }}
          >
            <span className="text-[#666666]">f_yx</span>
            <span style={{ color: info.schwarzHolds ? '#83c167' : '#fc6255' }}>{info.fyx.toFixed(4)}</span>
          </div>
          <div className="px-2.5 py-1.5 rounded border flex justify-between" style={{ borderColor: '#1f1f1f' }}>
            <span className="text-[#666666]">f_yy</span>
            <span className="text-[#f4d03f]">{info.fyy.toFixed(4)}</span>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-1.5 px-3 py-2 rounded border" style={{ borderColor: '#1f1f1f' }}>
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono-num text-[10px] uppercase tracking-wider text-[#666666]">
              Schwarz Symmetry
            </span>
            <span
              className="font-mono-num text-[11px] font-semibold"
              style={{ color: info.schwarzHolds ? '#83c167' : '#fc6255' }}
            >
              {info.schwarzHolds ? 'f_xy = f_yx' : 'Peano Violation: −1 ≠ +1'}
            </span>
          </div>
          <div className="font-mono-num text-[11px] text-[#a3a3a3]">
            f = {info.f.toFixed(3)} · f + df = {info.taylor1.toFixed(3)} · f + df + ½d²f = {info.taylor2.toFixed(3)}
          </div>
          <div className="text-[11px] text-[#737373]">{info.note}</div>
        </div>
      </div>
    </div>
  )
}

const HopControls: React.FC = () => {
  const { preset, x0, y0, dx, dy, angleDeg, setPreset, setField } = useHopStore()

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#666666]">
          Surface f(x, y)
        </div>
        {PRESET_OPTIONS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setPreset(p.id)}
            className="w-full px-3 py-2 rounded-md border text-left text-[12px] cursor-pointer transition-colors"
            style={{
              borderColor: preset === p.id ? '#ffffff' : '#1f1f1f',
              backgroundColor: preset === p.id ? '#141414' : '#000000',
              color: preset === p.id ? '#ffffff' : '#a3a3a3',
            }}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="space-y-2.5 pt-2 border-t" style={{ borderColor: '#1f1f1f' }}>
        <ScrubbableNumberInput label="x₀" value={x0} onChange={(v) => setField({ x0: v })} step={0.1} min={-1.5} max={1.5} precision={2} />
        <ScrubbableNumberInput label="y₀" value={y0} onChange={(v) => setField({ y0: v })} step={0.1} min={-1.0} max={1.0} precision={2} />
        <ScrubbableNumberInput label="Slice angle θ (deg)" value={angleDeg} onChange={(v) => setField({ angleDeg: v })} step={5} min={-180} max={180} precision={0} />
      </div>

      <div className="space-y-2.5 pt-2 border-t" style={{ borderColor: '#1f1f1f' }}>
        <ScrubbableNumberInput label="dx" value={dx} onChange={(v) => setField({ dx: v })} step={0.05} min={-1} max={1} precision={2} />
        <ScrubbableNumberInput label="dy" value={dy} onChange={(v) => setField({ dy: v })} step={0.05} min={-1} max={1} precision={2} />
      </div>
    </div>
  )
}

export const HigherOrderPartialsModule: MathModuleContract = {
  id: 'higher-order-partials',
  courseCode: 'MI1121E',
  title: 'Higher-Order Partial Derivatives & Differentials',
  kind: 'visual',
  beginnerSummary:
    'Second and higher-order partial derivatives capture surface curvature and cross-twist, assembling into the total differentials d²f and dⁿf. Unlike first-order df, higher-order differentials are NOT form-invariant when x and y are composite functions of (u, v).',
  formulaAnatomy: {
    title: 'Second-Order Total Differential & Hessian',
    fullLatex:
      'd^2 f = \\textcolor{#58C4DD}{f_{xx}}\\,dx^2 + 2\\textcolor{#83C167}{f_{xy}}\\,dx\\,dy + \\textcolor{#F4D03F}{f_{yy}}\\,dy^2',
    terms: [
      { id: 'hop-fxx', latex: 'f_{xx}', color: 'blue', label: 'Pure x-Curvature', meaning: 'Bending rate along the constant-y direction.' },
      { id: 'hop-fxy', latex: 'f_{xy}', color: 'green', label: 'Mixed Twist', meaning: 'Equals f_yx whenever second partials are continuous (Schwarz/Clairaut).' },
      { id: 'hop-fyy', latex: 'f_{yy}', color: 'yellow', label: 'Pure y-Curvature', meaning: 'Bending rate along the constant-x direction.' },
    ],
  },
  workedDerivations: [
    {
      title: 'HUST Example: Compute f_xx, f_xy, f_yy & d²f for f(x,y) = (x+1)e^{x+3y}',
      latex: 'f_x = (x+2)e^{x+3y},\\quad f_y = 3(x+1)e^{x+3y}',
      explanation: 'Differentiate once with respect to x (product rule) and once with respect to y (chain rule).',
    },
    {
      title: 'Second-Order Partial Derivatives & d²f',
      latex: 'd^2 f = \\bigl[(x+3)\\,dx^2 + 6(x+2)\\,dx\\,dy + 9(x+1)\\,dy^2\\bigr]e^{x+3y}',
      explanation: 'All mixed partials match: f_xy = f_yx = 3(x+2)e^{x+3y}.',
    },
    {
      title: 'General n-th Order Differential Operator',
      latex: 'd^n f = \\left(\\frac{\\partial}{\\partial x}dx + \\frac{\\partial}{\\partial y}dy\\right)^{(n)} f = \\sum_{k=0}^{n} \\binom{n}{k} \\frac{\\partial^n f}{\\partial x^k \\partial y^{n-k}}\\,dx^k\\,dy^{n-k}',
      explanation: 'Binomial expansion holds strictly when x and y are independent variables (d²x = d²y = 0).',
    },
    {
      title: 'Non-Invariance of d²f for Composite Variables x(u,v), y(u,v)',
      latex: 'd^2 f = \\bigl(f_{xx}\\,dx^2 + 2f_{xy}\\,dx\\,dy + f_{yy}\\,dy^2\\bigr) + f_x\\,d^2 x + f_y\\,d^2 y',
      explanation: 'The extra terms f_x d²x + f_y d²y vanish only when x and y are independent or linear in (u, v).',
    },
    {
      title: 'Peano Counterexample: Failure of Schwarz Symmetry at (0, 0)',
      latex: 'f(x,y) = \\frac{xy(x^2-y^2)}{x^2+y^2} \\implies f_{xy}(0,0) = -1 \\neq +1 = f_{yx}(0,0)',
      explanation: 'Because f_xy and f_yx are discontinuous at the origin, the order of mixed differentiation changes the sign.',
    },
  ],
  guidedSteps: [
    { id: 'hop-1', prompt: 'Compare the yellow linear approximation (f + df) with the green quadratic approximation (f + df + ½d²f) along the slice.', hint: 'The quadratic curve hugs the blue slice curvature across a much wider interval.' },
    { id: 'hop-2', prompt: 'Switch to the Peano Counterexample at (0, 0) and verify f_xy = −1 while f_yx = +1.', hint: 'Discontinuous mixed partials violate Schwarz’s theorem.' },
  ],
  glossary: [
    { term: 'Second-Order Differential', symbol: 'd^2 f', plainEnglish: 'Quadratic form measuring second-order change of f from small increments dx, dy.' },
    { term: "Schwarz's Theorem", symbol: 'f_{xy} = f_{yx}', plainEnglish: 'Mixed partials commute if continuous on an open neighborhood of (x₀, y₀).' },
    { term: 'Higher-Order Non-Invariance', plainEnglish: 'For dependent variables x(u,v), y(u,v), d²f acquires extra f_x d²x + f_y d²y terms.' },
  ],
  theoryLatex: [
    'd^2 f = f_{xx}\\,dx^2 + 2f_{xy}\\,dx\\,dy + f_{yy}\\,dy^2 \\quad (x, y \\text{ independent})',
    'd^n f = \\left(\\frac{\\partial}{\\partial x}dx + \\frac{\\partial}{\\partial y}dy\\right)^{(n)} f',
  ],
  hypotheses: [
    'The symbolic binomial formula for dⁿf is valid ONLY for independent variables (d²x = d²y = 0).',
    'Never swap mixed partial order without verifying continuity of the mixed partials at the point (Peano counterexample).',
  ],
  CanvasComponent: HopCanvas,
  ControlsComponent: HopControls,
}
