import React from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { solveForcedOscillator } from '../../math/multivarOde'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'

export const useNhStore = create<{
  zeta: number
  omega0: number
  omega: number
  F0: number
  setField: (patch: Partial<{ zeta: number; omega0: number; omega: number; F0: number }>) => void
}>((set) => ({
  zeta: 0.15,
  omega0: 2.0,
  omega: 1.6,
  F0: 2.0,
  setField: (patch) => set(patch),
}))

const NonHomogeneousCanvas: React.FC = () => {
  const { zeta, omega0, omega, F0 } = useNhStore()
  const sample = solveForcedOscillator(zeta, omega0, omega, F0, 0)

  return (
    <div className="flex-1 min-h-[380px]">
      <PlotCanvas2D
        initialScale={46}
        initialOffset={[6.5, 0]}
        hudItems={[
          {
            label: 'Status',
            value: sample.isNearResonance ? 'Resonance' : 'Steady Forced',
            accent: sample.isNearResonance ? 'rose' : 'emerald',
          },
          {
            label: 'Gain vs Static',
            value: Number.isFinite(sample.resonanceGain) ? `${sample.resonanceGain.toFixed(2)}×` : '∞ (grows ~ t)',
            accent: sample.isNearResonance ? 'rose' : 'amber',
          },
        ]}
        legendItems={[
          { label: 'Total y(t) = y_h + y_p', style: 'sky' },
          { label: 'Particular y_p(t)', style: 'emerald' },
          { label: 'Transient y_h(t)', style: 'amber' },
        ]}
        draw={({ ctx, toScreen }) => {
          const drawFn = (
            selector: (r: ReturnType<typeof solveForcedOscillator>) => number,
            color: string,
            w: number,
            dashed = false,
          ) => {
            ctx.save()
            ctx.strokeStyle = color
            ctx.lineWidth = w
            if (dashed) ctx.setLineDash([4, 4])
            ctx.beginPath()
            for (let i = 0; i <= 360; i++) {
              const t = (i / 360) * 16
              const y = selector(solveForcedOscillator(zeta, omega0, omega, F0, t))
              const [sx, sy] = toScreen(t, Math.max(-5, Math.min(5, y)))
              if (i === 0) ctx.moveTo(sx, sy)
              else ctx.lineTo(sx, sy)
            }
            ctx.stroke()
            ctx.restore()
          }

          drawFn((r) => r.yh, '#F4D03F', 1.4, true)
          drawFn((r) => r.yp, '#83C167', 1.8, false)
          drawFn((r) => r.yTotal, '#58C4DD', 2.6, false)
        }}
      />
    </div>
  )
}

const NonHomogeneousControls: React.FC = () => {
  const { zeta, omega0, omega, F0, setField } = useNhStore()
  return (
    <div className="space-y-2.5">
      <button
        type="button"
        onClick={() => setField({ zeta: 0, omega0: 2.0, omega: 2.0, F0: 1.5 })}
        className="w-full px-3 py-2 rounded-md border border-[#FC6255]/60 bg-[#FC6255]/10 text-[#FC6255] font-mono-num text-[11px] font-medium cursor-pointer hover:bg-[#FC6255]/20"
      >
        Trigger Pure Resonance (ζ=0, ω=ω₀)
      </button>
      <ScrubbableNumberInput label="Damping ζ" value={zeta} min={0} max={1.2} step={0.05} onChange={(v) => setField({ zeta: v })} />
      <ScrubbableNumberInput label="Natural ω₀" value={omega0} min={0.8} max={4.0} step={0.1} onChange={(v) => setField({ omega0: v })} />
      <ScrubbableNumberInput label="Driving ω" value={omega} min={0.5} max={4.5} step={0.1} onChange={(v) => setField({ omega: v })} />
      <ScrubbableNumberInput label="Force F₀" value={F0} min={0.5} max={3.5} step={0.1} onChange={(v) => setField({ F0: v })} />
    </div>
  )
}

export const NonHomogeneousOdeModule: MathModuleContract = {
  id: 'ode-nonhomogeneous',
  courseCode: 'MI1131E',
  title: 'Non-Homogeneous ODEs, Resonance & Variation of Parameters',
  kind: 'visual',
  beginnerSummary:
    'Every linear non-homogeneous solution splits cleanly into a decaying transient y_h(t) plus a forced steady state y_p(t). When driving frequency ω matches natural frequency ω₀ with zero damping, amplitude grows linearly forever (resonance).',
  formulaAnatomy: {
    title: 'General Non-Homogeneous Solution',
    fullLatex:
      'y(t) = \\textcolor{#F4D03F}{y_h(t)} + \\textcolor{#83C167}{y_p(t)},\\qquad y\'\' + 2\\zeta\\omega_0 y\' + \\omega_0^2 y = \\textcolor{#58C4DD}{F_0\\cos(\\omega t)}',
    terms: [
      { id: 'nh-yh', latex: 'y_h(t)', color: 'yellow', label: 'Homogeneous Transient', meaning: 'Solves the unforced ODE; decays to 0 when ζ > 0.' },
      { id: 'nh-yp', latex: 'y_p(t)', color: 'green', label: 'Particular Solution', meaning: 'Found by Undetermined Coefficients or Variation of Parameters.' },
      { id: 'nh-f', latex: 'F_0\\cos(\\omega t)', color: 'blue', label: 'External Forcing', meaning: 'Drives the system at frequency ω.' },
    ],
  },
  workedDerivations: [
    {
      title: 'Undetermined Coefficients Guess Rule',
      latex: 'g(t) = F_0\\cos(\\omega t) \\implies y_p(t) = A\\cos(\\omega t) + B\\sin(\\omega t)',
      explanation: 'Multiply the guess by t if ω already matches a root of the homogeneous characteristic equation (pure resonance).',
    },
    {
      title: 'Variation of Parameters (General Forcing g(t))',
      latex: 'y_p = -y_1\\int\\frac{y_2 g}{W}\\,dt + y_2\\int\\frac{y_1 g}{W}\\,dt,\\qquad W = y_1 y_2\' - y_2 y_1\'',
      explanation: 'Works for ANY continuous forcing term g(t)—even sec(t) or ln(t)—using the Wronskian determinant W.',
    },
  ],
  guidedSteps: [
    { id: 'nh-1', prompt: 'Click Trigger Pure Resonance and observe the amplitude grow linearly like t·sin(ω₀t).', hint: 'Because cos(ω₀t) solves the homogeneous ODE, we must multiply the ansatz by t.' },
    { id: 'nh-2', prompt: 'Increase ζ from 0 to 0.3 while keeping ω = ω₀.', hint: 'Damping caps the steady-state amplitude to a finite peak!' },
  ],
  glossary: [
    { term: 'Wronskian', symbol: 'W(y_1,y_2)', plainEnglish: 'Determinant measuring linear independence of two fundamental solutions.' },
    { term: 'Resonance', symbol: '\\omega = \\omega_0', plainEnglish: 'Matching driving and natural frequencies causes huge amplitude amplification.' },
  ],
  theoryLatex: [
    'y(t) = c_1 y_1(t) + c_2 y_2(t) + y_p(t)',
    'y_p(t) = \\frac{F_0}{2\\omega_0} t \\sin(\\omega_0 t) \\quad (\\zeta=0,\\; \\omega=\\omega_0)',
  ],
  hypotheses: ['Variation of parameters requires standard form with leading coefficient 1 on y″.'],
  CanvasComponent: NonHomogeneousCanvas,
  ControlsComponent: NonHomogeneousControls,
}
