import React, { useMemo } from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { classifyHessian } from '../../math/multivarOde'
import {
  InteractiveSpace3D,
  MonochromeSurfaceMesh,
} from '../../components/primitives/InteractiveSpace3D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'

const useHessianStore = create<{
  a: number
  b: number
  c: number
  setField: (patch: Partial<{ a: number; b: number; c: number }>) => void
}>((set) => ({
  a: 0.5,
  b: 0.0,
  c: 0.5,
  setField: (patch) => set(patch),
}))

const HessianCanvas: React.FC = () => {
  const { a, b, c } = useHessianStore()
  const fxx = 2 * a
  const fxy = 2 * b
  const fyy = 2 * c
  const cls = useMemo(() => classifyHessian(fxx, fxy, fyy), [fxx, fxy, fyy])
  const evalHeight = useMemo(
    () => (x: number, y: number) => a * x * x + 2 * b * x * y + c * y * y,
    [a, b, c],
  )
  const accent =
    cls.label === 'Local Minimum'
      ? 'emerald'
      : cls.label === 'Local Maximum'
        ? 'sky'
        : cls.label === 'Saddle Point'
          ? 'rose'
          : 'amber'

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="px-4 py-2.5 border-b text-center" style={{ borderColor: '#1f1f1f' }}>
        <KaTeXBlock
          math={`H = \\begin{pmatrix} \\textcolor{#58C4DD}{${fxx.toFixed(1)}} & \\textcolor{#F4D03F}{${fxy.toFixed(1)}} \\\\ \\textcolor{#F4D03F}{${fxy.toFixed(1)}} & \\textcolor{#83C167}{${fyy.toFixed(1)}} \\end{pmatrix},\\quad D = \\det(H) = ${cls.det.toFixed(2)}`}
          displayMode
          throttleMs={0}
        />
      </div>
      <div className="flex-1 min-h-[360px]">
        <InteractiveSpace3D
          cameraPosition={[5.2, 4.0, 5.2]}
          hudItems={[
            { label: 'D = det(H)', value: cls.det.toFixed(3), accent },
            { label: 'f_xx', value: fxx.toFixed(2), accent: 'sky' },
            { label: 'Verdict', value: cls.label, accent },
          ]}
        >
          <MonochromeSurfaceMesh evalHeight={evalHeight} range={2.4} segments={36} showGroundProjection={false} />
        </InteractiveSpace3D>
      </div>
    </div>
  )
}

const HessianControls: React.FC = () => {
  const { a, b, c, setField } = useHessianStore()
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#666666]">
          Critical Point Presets
        </div>
        {[
          { label: 'Local Minimum (bowl)', s: { a: 0.5, b: 0, c: 0.5 } },
          { label: 'Local Maximum (cap)', s: { a: -0.5, b: 0, c: -0.5 } },
          { label: 'Saddle (twisted b=0.7)', s: { a: 0.3, b: 0.7, c: 0.3 } },
          { label: 'Degenerate Trough (D=0)', s: { a: 0.5, b: 0.5, c: 0.5 } },
        ].map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => setField(p.s)}
            className="w-full px-2.5 py-1.5 rounded border border-[#1f1f1f] text-left font-mono-num text-[11px] text-[#a3a3a3] hover:text-white hover:bg-[#141414] cursor-pointer"
          >
            {p.label}
          </button>
        ))}
      </div>
      <ScrubbableNumberInput label="a (x²)" value={a} min={-1} max={1} step={0.1} onChange={(v) => setField({ a: v })} />
      <ScrubbableNumberInput label="b (xy cross)" value={b} min={-1} max={1} step={0.1} onChange={(v) => setField({ b: v })} />
      <ScrubbableNumberInput label="c (y²)" value={c} min={-1} max={1} step={0.1} onChange={(v) => setField({ c: v })} />
    </div>
  )
}

export const HessianExtremaModule: MathModuleContract = {
  id: 'hessian-local-extrema',
  courseCode: 'MI1121E',
  title: 'Multivariable Extrema & Hessian Test',
  kind: 'visual',
  beginnerSummary:
    'At any critical point where ∇f = 0, second partial derivatives assemble into the Hessian matrix H. Its determinant D = f_xx f_yy − f_xy² instantly distinguishes bowls, caps, and saddles.',
  formulaAnatomy: {
    title: 'Second-Derivative Hessian Determinant',
    fullLatex:
      'D = \\det(H) = \\textcolor{#58C4DD}{f_{xx}}\\,\\textcolor{#83C167}{f_{yy}} - \\textcolor{#F4D03F}{f_{xy}^2}',
    terms: [
      { id: 'hs-xx', latex: 'f_{xx}', color: 'blue', label: 'x-Curvature', meaning: 'When D > 0, f_xx > 0 means bowl (min) and f_xx < 0 means cap (max).' },
      { id: 'hs-yy', latex: 'f_{yy}', color: 'green', label: 'y-Curvature', meaning: 'Curvature along the y-axis.' },
      { id: 'hs-xy', latex: 'f_{xy}^2', color: 'yellow', label: 'Twist Term', meaning: 'Large cross-twist flips D negative and creates a saddle point!' },
    ],
  },
  guidedSteps: [
    { id: 'hs-1', prompt: 'Load Local Minimum, then slowly increase the twist b until D drops below 0.', hint: 'Even with positive f_xx and f_yy, a strong xy twist forces one principal direction downward into a saddle!' },
  ],
  glossary: [
    { term: 'Critical Point', symbol: '\\nabla f = \\mathbf{0}', plainEnglish: 'Point where the tangent plane is horizontal (candidate extremum).' },
    { term: 'Hessian Matrix', symbol: 'H = \\nabla^2 f', plainEnglish: 'Symmetric matrix of all second partial derivatives.' },
  ],
  theoryLatex: [
    'D > 0, f_{xx} > 0 \\Rightarrow \\text{Local Min};\\quad D > 0, f_{xx} < 0 \\Rightarrow \\text{Local Max}',
    'D < 0 \\Rightarrow \\text{Saddle Point};\\quad D = 0 \\Rightarrow \\text{Inconclusive}',
  ],
  hypotheses: ['Only applies at interior critical points where ∇f = 0 and f is C².'],
  CanvasComponent: HessianCanvas,
  ControlsComponent: HessianControls,
}
