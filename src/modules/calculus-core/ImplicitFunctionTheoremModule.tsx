import React, { useMemo } from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import {
  IMPLICIT_PRESETS,
  evalImplicitPreset,
  extractImplicitContourSegments,
  type ImplicitPresetId,
} from '../../math/hustCalcExtras'

interface IftState {
  presetId: ImplicitPresetId
  x0: number
  y0: number
  setPreset: (id: ImplicitPresetId) => void
  setPoint: (x0: number, y0: number) => void
  resetPoint: () => void
}

const useIftStore = create<IftState>((set, get) => ({
  presetId: 'hust-arctan',
  x0: -1,
  y0: 0,
  setPreset: (presetId) => {
    const meta = IMPLICIT_PRESETS.find((p) => p.id === presetId) ?? IMPLICIT_PRESETS[0]
    set({ presetId, x0: meta.defaultPt[0], y0: meta.defaultPt[1] })
  },
  setPoint: (x0, y0) => set({ x0, y0 }),
  resetPoint: () => {
    const { presetId } = get()
    const meta = IMPLICIT_PRESETS.find((p) => p.id === presetId) ?? IMPLICIT_PRESETS[0]
    set({ x0: meta.defaultPt[0], y0: meta.defaultPt[1] })
  },
}))

const IftCanvas: React.FC = () => {
  const { presetId, x0, y0, setPoint } = useIftStore()
  const meta = IMPLICIT_PRESETS.find((p) => p.id === presetId) ?? IMPLICIT_PRESETS[0]
  const ev = evalImplicitPreset(presetId, x0, y0)
  const onCurve = Math.abs(ev.F) < 0.05

  const segments = useMemo(() => {
    const [xMin, xMax, yMin, yMax] = meta.domain
    return extractImplicitContourSegments(
      (x, y) => evalImplicitPreset(presetId, x, y).F,
      xMin,
      xMax,
      yMin,
      yMax,
      64,
      48,
    )
  }, [presetId, meta.domain])

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="px-4 py-2.5 border-b space-y-1 text-center" style={{ borderColor: '#1f1f1f' }}>
        <KaTeXBlock math={meta.latex} displayMode throttleMs={0} />
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-1 text-[12px] text-[#a3a3a3]">
          <KaTeXBlock math={meta.fxLatex} throttleMs={0} />
          <KaTeXBlock math={meta.fyLatex} throttleMs={0} />
        </div>
      </div>

      <div className="flex-1 min-h-[270px]">
        <PlotCanvas2D
          key={presetId}
          initialScale={64}
          initialOffset={[meta.defaultPt[0] * 0.4, meta.defaultPt[1] * 0.4]}
          onWorldClick={(wx, wy) => setPoint(Number(wx.toFixed(2)), Number(wy.toFixed(2)))}
          legendItems={[
            { label: 'F(x,y) = 0', style: 'sky' },
            { label: 'Tangent line', style: 'emerald' },
            { label: '∇F normal', style: 'dashed' },
          ]}
          hudItems={[
            { label: 'Point', value: `(${x0.toFixed(2)}, ${y0.toFixed(2)})`, accent: 'amber' },
            { label: 'F_x', value: ev.Fx.toFixed(3), accent: 'sky' },
            { label: 'F_y', value: ev.Fy.toFixed(3), accent: ev.isNonDegenerate ? 'emerald' : 'rose' },
            {
              label: "y' = −F_x/F_y",
              value: ev.isNonDegenerate ? ev.dydx.toFixed(4) : 'Vertical / Fail',
              accent: ev.isNonDegenerate ? 'emerald' : 'rose',
            },
          ]}
          draw={({ ctx, width, toScreen, toWorld }) => {
            // Implicit curve segments
            ctx.save()
            ctx.strokeStyle = '#58c4dd'
            ctx.lineWidth = 2.4
            ctx.beginPath()
            for (const [x1, y1, x2, y2] of segments) {
              const [sx1, sy1] = toScreen(x1, y1)
              const [sx2, sy2] = toScreen(x2, y2)
              ctx.moveTo(sx1, sy1)
              ctx.lineTo(sx2, sy2)
            }
            ctx.stroke()
            ctx.restore()

            // Tangent line when Fy ≠ 0
            if (ev.isNonDegenerate) {
              const [wxMin] = toWorld(0, 0)
              const [wxMax] = toWorld(width, 0)
              const [sx1, sy1] = toScreen(wxMin, y0 + ev.dydx * (wxMin - x0))
              const [sx2, sy2] = toScreen(wxMax, y0 + ev.dydx * (wxMax - x0))
              ctx.save()
              ctx.strokeStyle = '#83c167'
              ctx.lineWidth = 1.9
              ctx.beginPath()
              ctx.moveTo(sx1, sy1)
              ctx.lineTo(sx2, sy2)
              ctx.stroke()
              ctx.restore()
            }

            // Normalized gradient arrow ∇F = (Fx, Fy)
            const norm = Math.hypot(ev.Fx, ev.Fy)
            if (norm > 1e-4) {
              const len = 1.05
              const gx = (ev.Fx / norm) * len
              const gy = (ev.Fy / norm) * len
              const [px, py] = toScreen(x0, y0)
              const [qx, qy] = toScreen(x0 + gx, y0 + gy)
              ctx.save()
              ctx.strokeStyle = '#5cd0b3'
              ctx.fillStyle = '#5cd0b3'
              ctx.lineWidth = 2.0
              ctx.beginPath()
              ctx.moveTo(px, py)
              ctx.lineTo(qx, qy)
              ctx.stroke()
              const ang = Math.atan2(qy - py, qx - px)
              ctx.beginPath()
              ctx.moveTo(qx, qy)
              ctx.lineTo(qx - 8 * Math.cos(ang - 0.42), qy - 8 * Math.sin(ang - 0.42))
              ctx.lineTo(qx - 8 * Math.cos(ang + 0.42), qy - 8 * Math.sin(ang + 0.42))
              ctx.closePath()
              ctx.fill()
              ctx.restore()
            }

            // Inspected point (x0, y0)
            const [px, py] = toScreen(x0, y0)
            ctx.beginPath()
            ctx.arc(px, py, 6, 0, Math.PI * 2)
            ctx.fillStyle = '#f4d03f'
            ctx.fill()
            ctx.strokeStyle = '#000000'
            ctx.lineWidth = 2
            ctx.stroke()
          }}
        />
      </div>

      {/* 4-step HUST exam proof checklist */}
      <div
        className="px-4 py-3 border-t grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[11px]"
        style={{ borderColor: '#1f1f1f', backgroundColor: '#000000' }}
      >
        <div className="p-2.5 rounded-md border" style={{ borderColor: '#1f1f1f' }}>
          <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#666666]">Step 1 · On Curve</div>
          <div className="mt-1 font-mono-num font-semibold" style={{ color: onCurve ? '#83c167' : '#fc6255' }}>
            F({x0.toFixed(2)}, {y0.toFixed(2)}) = {ev.F.toFixed(4)}
          </div>
          <div className="text-[#a3a3a3] mt-0.5">{onCurve ? 'Satisfies F = 0' : 'Off the level curve'}</div>
        </div>

        <div className="p-2.5 rounded-md border" style={{ borderColor: '#1f1f1f' }}>
          <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#666666]">Step 2 · Smoothness</div>
          <div className="mt-1 font-semibold text-[#83c167]">F ∈ C¹ on domain</div>
          <div className="text-[#a3a3a3] mt-0.5">F_x, F_y exist & continuous</div>
        </div>

        <div className="p-2.5 rounded-md border" style={{ borderColor: '#1f1f1f' }}>
          <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#666666]">Step 3 · Non-Zero F_y</div>
          <div className="mt-1 font-mono-num font-semibold" style={{ color: ev.isNonDegenerate ? '#83c167' : '#fc6255' }}>
            F_y = {ev.Fy.toFixed(4)} {ev.isNonDegenerate ? '≠ 0' : '= 0'}
          </div>
          <div className="text-[#a3a3a3] mt-0.5">
            {ev.isNonDegenerate ? 'Local y = y(x) exists' : 'IFT fails (vertical tangent)'}
          </div>
        </div>

        <div className="p-2.5 rounded-md border" style={{ borderColor: '#1f1f1f' }}>
          <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#666666]">Step 4 · Slope Formula</div>
          <div className="mt-1 font-mono-num font-semibold" style={{ color: ev.isNonDegenerate ? '#83c167' : '#fc6255' }}>
            y&apos;(x₀) = {ev.isNonDegenerate ? ev.dydx.toFixed(4) : 'undefined'}
          </div>
          <div className="text-[#a3a3a3] mt-0.5">Computed via −F_x / F_y</div>
        </div>
      </div>
    </div>
  )
}

const IftControls: React.FC = () => {
  const { presetId, x0, y0, setPreset, setPoint, resetPoint } = useIftStore()

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#666666]">
          Implicit Equation F(x, y) = 0
        </div>
        {IMPLICIT_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setPreset(p.id)}
            className="w-full px-3 py-2 rounded-md border text-left text-[12px] cursor-pointer transition-colors"
            style={{
              borderColor: presetId === p.id ? '#ffffff' : '#1f1f1f',
              backgroundColor: presetId === p.id ? '#141414' : '#000000',
              color: presetId === p.id ? '#ffffff' : '#a3a3a3',
            }}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="space-y-3 pt-2 border-t" style={{ borderColor: '#1f1f1f' }}>
        <ScrubbableNumberInput
          label="x₀"
          value={x0}
          onChange={(v) => setPoint(v, y0)}
          step={0.05}
          min={-3.5}
          max={3.5}
          precision={2}
        />
        <ScrubbableNumberInput
          label="y₀"
          value={y0}
          onChange={(v) => setPoint(x0, v)}
          step={0.05}
          min={-3.5}
          max={3.5}
          precision={2}
        />
        <button
          type="button"
          onClick={resetPoint}
          className="w-full px-3 py-1.5 rounded-md border text-[11px] font-medium cursor-pointer text-[#a3a3a3] hover:text-white"
          style={{ borderColor: '#1f1f1f', backgroundColor: '#000000' }}
        >
          Reset to Exam Point
        </button>
      </div>

      <div className="p-3 rounded-md border text-[11px] leading-relaxed text-[#a3a3a3]" style={{ borderColor: '#1f1f1f' }}>
        Click anywhere on the canvas to test whether <span className="font-mono-num">F_y ≠ 0</span> holds there. The teal arrow is <span className="text-[#5cd0b3]">∇F</span>, always perpendicular to the green tangent line.
      </div>
    </div>
  )
}

export const ImplicitFunctionTheoremModule: MathModuleContract = {
  id: 'implicit-function-theorem',
  courseCode: 'MI1111E',
  title: 'Implicit Function Theorem & Tangent Proof',
  kind: 'visual',
  beginnerSummary:
    "When an equation F(x, y) = 0 cannot be solved algebraically for y, the Implicit Function Theorem guarantees a smooth local curve y = y(x) whenever F_y ≠ 0. It immediately delivers the exact tangent slope y' = −F_x/F_y without isolating y.",
  formulaAnatomy: {
    title: 'Implicit Function Theorem Derivative',
    fullLatex:
      'y\'(x_0) = -\\frac{\\textcolor{#58C4DD}{F_x(x_0, y_0)}}{\\textcolor{#83C167}{F_y(x_0, y_0)}}, \\quad \\textcolor{#83C167}{F_y(x_0, y_0)} \\neq 0',
    terms: [
      { id: 'ift-fx', latex: 'F_x(x_0, y_0)', color: 'blue', label: 'Horizontal Sensitivity', meaning: 'How fast F changes as x moves right.' },
      { id: 'ift-fy', latex: 'F_y(x_0, y_0)', color: 'green', label: 'Vertical Non-Degeneracy', meaning: 'Must be nonzero so the curve is not vertical at (x₀, y₀).' },
    ],
  },
  workedDerivations: [
    {
      title: 'HUST Exam Problem: Prove y(x) exists near (−1, 0) and find y′(−1)',
      latex: 'F(x,y) = \\arctan(y+x+1) + x^2y - 4x - 4 = 0, \\quad (x_0, y_0) = (-1, 0)',
      explanation: 'Verify all three theorem conditions first, then plug into −F_x/F_y.',
    },
    {
      title: 'Check F(−1, 0) = 0 and smoothness',
      latex: 'F(-1, 0) = \\arctan(0) + 0 - 4(-1) - 4 = 0, \\quad F \\in C^1(\\mathbb{R}^2)',
      explanation: 'Both arctan(u) and polynomials are infinitely differentiable everywhere on ℝ².',
    },
    {
      title: 'Compute partial derivatives F_x and F_y',
      latex: 'F_y = \\frac{1}{(y+x+1)^2+1} + x^2, \\quad F_x = \\frac{1}{(y+x+1)^2+1} + 2xy - 4',
      explanation: 'Notice F_y > 0 strictly everywhere on ℝ², so y(x) is guaranteed globally unique!',
    },
    {
      title: 'Evaluate at (−1, 0)',
      latex: 'F_y(-1,0) = 1 + 1 = 2 \\neq 0, \\quad F_x(-1,0) = 1 + 0 - 4 = -3',
      explanation: 'Since F_y(−1, 0) = 2 ≠ 0, a unique differentiable y = y(x) exists near x = −1.',
    },
    {
      title: 'Compute y′(−1)',
      latex: 'y\'(-1) = -\\frac{F_x(-1,0)}{F_y(-1,0)} = -\\frac{-3}{2} = \\frac{3}{2}',
      explanation: 'Matches the green tangent line of slope 1.5000 plotted at (−1, 0).',
    },
  ],
  guidedSteps: [
    { id: 'ift-1', prompt: 'Inspect all 4 green proof cards for the HUST exam arctan equation at (−1, 0).', hint: 'Confirm F = 0, F ∈ C¹, F_y = 2 ≠ 0, and y′(−1) = 3/2.' },
    { id: 'ift-2', prompt: 'Switch to the Ellipse preset and move (x₀, y₀) to (2, 0).', hint: 'At (2, 0), F_y = 2y = 0, so the tangent becomes vertical and IFT fails.' },
  ],
  glossary: [
    { term: 'Implicit Function Theorem', plainEnglish: 'Guarantees F(x, y) = 0 locally defines y as a smooth function of x whenever F_y ≠ 0.' },
    { term: 'Gradient Vector', symbol: '\\nabla F = (F_x, F_y)', plainEnglish: 'Always orthogonal to the level curve F(x, y) = 0 and its tangent line.' },
  ],
  theoryLatex: [
    'F(x_0, y_0) = 0,\\; F \\in C^1,\\; F_y(x_0, y_0) \\neq 0 \\implies \\exists!\\, y = y(x)',
    'y\'(x_0) = -\\frac{F_x(x_0, y_0)}{F_y(x_0, y_0)}',
  ],
  hypotheses: [
    'Always verify F(x₀, y₀) = 0 and F_y(x₀, y₀) ≠ 0 explicitly on HUST written exams before quoting −F_x/F_y.',
    'If F_y = 0 (vertical tangent or self-intersection like the Folium origin), y cannot be written as a differentiable function of x.',
  ],
  CanvasComponent: IftCanvas,
  ControlsComponent: IftControls,
}
