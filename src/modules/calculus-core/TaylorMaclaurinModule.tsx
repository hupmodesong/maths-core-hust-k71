import React from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import {
  evalTaylorPoly,
  evalTaylorTarget,
  taylorLagrangeBound,
  type TaylorTargetId,
} from '../../math/calculusTechniques'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'

const useTaylorStore = create<{
  target: TaylorTargetId
  degree: number
  probeX: number
  setField: (patch: Partial<{ target: TaylorTargetId; degree: number; probeX: number }>) => void
}>((set) => ({
  target: 'sin',
  degree: 5,
  probeX: 2.0,
  setField: (patch) => set(patch),
}))

const TaylorMaclaurinCanvas: React.FC = () => {
  const { target, degree, probeX } = useTaylorStore()
  const exact = evalTaylorTarget(target, probeX)
  const approx = evalTaylorPoly(target, probeX, degree)
  const err = Math.abs(exact - approx)
  const bound = taylorLagrangeBound(target, probeX, degree)

  return (
    <div className="flex-1 min-h-[380px]">
      <PlotCanvas2D
        initialScale={52}
        initialOffset={[0, 0]}
        legendItems={[
          { label: 'Exact f(x)', style: 'solid' },
          { label: `Taylor T_${degree}(x)`, style: 'sky' },
          { label: 'Lagrange error band', style: 'fill' },
        ]}
        hudItems={[
          { label: `f(${probeX.toFixed(1)})`, value: Number.isFinite(exact) ? exact.toFixed(4) : 'undef', accent: 'emerald' },
          { label: `T_${degree}(${probeX.toFixed(1)})`, value: approx.toFixed(4), accent: 'sky' },
          { label: 'Actual |R_n|', value: Number.isFinite(err) ? err.toExponential(2) : '—', accent: 'amber' },
          { label: 'Lagrange bound', value: Number.isFinite(bound) ? bound.toExponential(2) : '∞', accent: 'rose' },
        ]}
        draw={({ ctx, width, toScreen, toWorld }) => {
          const [wxMin] = toWorld(0, 0)
          const [wxMax] = toWorld(width, 0)

          // Exact curve
          ctx.save()
          ctx.strokeStyle = '#ffffff'
          ctx.lineWidth = 2.0
          ctx.globalAlpha = 0.65
          ctx.beginPath()
          let on = false
          for (let i = 0; i <= 360; i++) {
            const x = wxMin + (i / 360) * (wxMax - wxMin)
            const y = evalTaylorTarget(target, x)
            if (!Number.isFinite(y) || Math.abs(y) > 20) {
              on = false
              continue
            }
            const [sx, sy] = toScreen(x, y)
            if (!on) {
              ctx.moveTo(sx, sy)
              on = true
            } else ctx.lineTo(sx, sy)
          }
          ctx.stroke()
          ctx.restore()

          // Taylor Polynomial
          ctx.save()
          ctx.strokeStyle = '#58c4dd'
          ctx.lineWidth = 2.6
          ctx.beginPath()
          on = false
          for (let i = 0; i <= 360; i++) {
            const x = wxMin + (i / 360) * (wxMax - wxMin)
            const y = evalTaylorPoly(target, x, degree)
            if (!Number.isFinite(y) || Math.abs(y) > 20) {
              on = false
              continue
            }
            const [sx, sy] = toScreen(x, y)
            if (!on) {
              ctx.moveTo(sx, sy)
              on = true
            } else ctx.lineTo(sx, sy)
          }
          ctx.stroke()
          ctx.restore()

          // Probe point & error bar
          if (Number.isFinite(exact) && Math.abs(exact) < 20) {
            const [px, pyE] = toScreen(probeX, exact)
            const [, pyA] = toScreen(probeX, Math.max(-20, Math.min(20, approx)))
            ctx.save()
            ctx.strokeStyle = '#f4d03f'
            ctx.lineWidth = 2
            ctx.beginPath()
            ctx.moveTo(px, pyE)
            ctx.lineTo(px, pyA)
            ctx.stroke()
            ctx.fillStyle = '#83c167'
            ctx.beginPath()
            ctx.arc(px, pyE, 4.5, 0, Math.PI * 2)
            ctx.fill()
            ctx.fillStyle = '#58c4dd'
            ctx.beginPath()
            ctx.arc(px, pyA, 4.5, 0, Math.PI * 2)
            ctx.fill()
            ctx.restore()
          }
        }}
      />
    </div>
  )
}

const TaylorMaclaurinControls: React.FC = () => {
  const { target, degree, probeX, setField } = useTaylorStore()
  const targets: { id: TaylorTargetId; label: string }[] = [
    { id: 'sin', label: 'sin(x)' },
    { id: 'cos', label: 'cos(x)' },
    { id: 'exp', label: 'eˣ' },
    { id: 'ln1px', label: 'ln(1 + x)' },
  ]
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-1">
        {targets.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setField({ target: t.id, probeX: t.id === 'ln1px' ? 0.8 : 2.0 })}
            className="px-2 py-1.5 rounded-md border font-mono-num text-[12px] cursor-pointer"
            style={{
              borderColor: target === t.id ? '#ffffff' : '#1f1f1f',
              backgroundColor: target === t.id ? '#141414' : '#000000',
              color: target === t.id ? '#ffffff' : '#a3a3a3',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>
      <ScrubbableNumberInput label="Degree N" value={degree} min={0} max={15} step={1} onChange={(v) => setField({ degree: Math.round(v) })} />
      <ScrubbableNumberInput label="Probe x" value={probeX} min={target === 'ln1px' ? -0.8 : -4} max={4} step={0.1} onChange={(v) => setField({ probeX: v })} />
    </div>
  )
}

export const TaylorMaclaurinModule: MathModuleContract = {
  id: 'taylor-maclaurin',
  courseCode: 'MI1111E',
  title: 'Taylor & Maclaurin Polynomials',
  kind: 'visual',
  beginnerSummary:
    'Match the function value, slope, curvature, and higher derivatives at x = 0 to build a polynomial twin. Watch the radius of convergence barrier appear instantly on ln(1 + x).',
  formulaAnatomy: {
    title: 'Taylor Expansion with Lagrange Remainder',
    fullLatex:
      'f(x) = \\sum_{k=0}^{N} \\frac{\\textcolor{#58C4DD}{f^{(k)}(a)}}{k!}\\textcolor{#F4D03F}{(x-a)^k} + \\textcolor{#FC6255}{R_N(x)}',
    terms: [
      { id: 'tm-der', latex: 'f^{(k)}(a)', color: 'blue', label: 'k-th Derivative', meaning: 'Matches the local shape of f at center a to order k.' },
      { id: 'tm-pow', latex: '(x-a)^k', color: 'yellow', label: 'Displacement Power', meaning: 'Dominates error far from the expansion center a.' },
      { id: 'tm-rem', latex: 'R_N(x)', color: 'red', label: 'Lagrange Remainder', meaning: 'Exact upper bound on truncation error: M|x−a|^{N+1}/(N+1)!.' },
    ],
  },
  guidedSteps: [
    { id: 'tm-1', prompt: 'Increase degree N on sin(x) from 1 to 11 and watch the blue curve hug more full periods.', hint: 'sin(x) has infinite radius of convergence, so T_N(x) → sin(x) everywhere.' },
    { id: 'tm-2', prompt: 'Switch to ln(1 + x) and move probe x past 1.0.', hint: 'The radius of convergence is R = 1, so higher degrees actually diverge outside (−1, 1]!' },
  ],
  glossary: [
    { term: 'Maclaurin Series', symbol: 'a = 0', plainEnglish: 'Taylor series centered at the origin x = 0.' },
    { term: 'Radius of Convergence', symbol: 'R', plainEnglish: 'Half-width around center a inside which the power series converges.' },
    { term: 'Lagrange Error Bound', symbol: '|R_N| \\le \\frac{M|x-a|^{N+1}}{(N+1)!}', plainEnglish: 'Worst-case error guarantee using the maximum of |f^(N+1)|.' },
  ],
  theoryLatex: [
    'e^x = \\sum_{k=0}^\\infty \\frac{x^k}{k!},\\qquad \\sin x = \\sum_{k=0}^\\infty \\frac{(-1)^k x^{2k+1}}{(2k+1)!}',
    '\\ln(1+x) = \\sum_{k=1}^\\infty \\frac{(-1)^{k-1} x^k}{k} \\quad (-1 < x \\le 1)',
  ],
  hypotheses: [
    'Being infinitely differentiable (smooth) does not alone guarantee a Taylor series equals f(x); R_N(x) must go to 0.',
  ],
  CanvasComponent: TaylorMaclaurinCanvas,
  ControlsComponent: TaylorMaclaurinControls,
}
