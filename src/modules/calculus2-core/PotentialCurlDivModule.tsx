import React, { useEffect, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import {
  evalVectorField2D,
  lineIntegral2D,
  type VectorField2DPresetId,
} from '../../math/hustCalcExtras'

const FIELD_META: Record<VectorField2DPresetId, { label: string; latex: string }> = {
  'conservative-poly': {
    label: 'Conservative: (2xy+1, x²+3y²)',
    latex: '\\mathbf{F} = (2xy+1,\\; x^2+3y^2),\\quad \\phi = x^2y + x + y^3',
  },
  'radial-source': {
    label: 'Radial Source: (x, y)',
    latex: '\\mathbf{F} = (x,\\; y),\\quad \\phi = \\tfrac{1}{2}(x^2+y^2)',
  },
  vortex: {
    label: 'Vortex: (−y, x)',
    latex: '\\mathbf{F} = (-y,\\; x),\\quad \\operatorname{curl}\\mathbf{F} = 2 \\neq 0',
  },
  'shear-saddle': {
    label: 'Shear: (y, 0)',
    latex: '\\mathbf{F} = (y,\\; 0),\\quad \\operatorname{curl}\\mathbf{F} = -1 \\neq 0',
  },
}

interface PcdState {
  preset: VectorField2DPresetId
  bx: number
  by: number
  setPreset: (preset: VectorField2DPresetId) => void
  setField: (patch: Partial<PcdState>) => void
}

export const usePcdStore = create<PcdState>((set) => ({
  preset: 'conservative-poly',
  bx: 1.5,
  by: 1.0,
  setPreset: (preset) => set({ preset }),
  setField: (patch) => set(patch),
}))

const PcdCanvas: React.FC = () => {
  const { preset, bx, by } = usePcdStore()
  const sample = evalVectorField2D(preset, 0, 0)
  const sampleB = evalVectorField2D(preset, bx, by)

  // Path C1: straight line from (0,0) to (bx, by)
  const iC1 = lineIntegral2D(preset, (t) => [t * bx, t * by], 200)
  // Path C2: parabolic arc from (0,0) to (bx, by)
  const iC2 = lineIntegral2D(preset, (t) => [t * bx, t * t * by], 200)
  const phiDiff =
    sample.phi !== null && sampleB.phi !== null ? sampleB.phi - sample.phi : null

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="px-3 py-1.5 border-b text-center" style={{ borderColor: '#1f1f1f' }}>
        <KaTeXBlock math={FIELD_META[preset].latex} displayMode throttleMs={0} />
      </div>

      <div className="flex-1 min-h-[260px]">
        <PlotCanvas2D
          key={preset}
          initialScale={85}
          initialOffset={[bx * 0.5, by * 0.5]}
          legendItems={[
            { label: 'C₁: Straight path', style: 'sky' },
            { label: 'C₂: Parabolic arc', style: 'amber' },
          ]}
          hudItems={[
            { label: '∫_{C₁} F·dr', value: iC1.toFixed(3), accent: 'sky' },
            { label: '∫_{C₂} F·dr', value: iC2.toFixed(3), accent: 'amber' },
            { label: 'curl (Q_x−P_y)', value: sample.curl.toFixed(1), accent: sample.conservative ? 'emerald' : 'rose' },
            {
              label: phiDiff !== null ? 'φ(B) − φ(A)' : 'Path independent?',
              value: phiDiff !== null ? phiDiff.toFixed(3) : 'No (curl ≠ 0)',
              accent: sample.conservative ? 'emerald' : 'rose',
            },
          ]}
          draw={({ ctx, toScreen }) => {
            // Vector field arrows
            ctx.save()
            for (let gx = -2.5; gx <= 3.0; gx += 0.5) {
              for (let gy = -2.0; gy <= 2.5; gy += 0.5) {
                const { P, Q } = evalVectorField2D(preset, gx, gy)
                const mag = Math.hypot(P, Q)
                if (mag < 1e-4) continue
                const scale = Math.min(0.32, 0.08 + 0.045 * mag) / mag
                const [sx0, sy0] = toScreen(gx, gy)
                const [sx1, sy1] = toScreen(gx + P * scale, gy + Q * scale)
                ctx.strokeStyle = 'rgba(163, 163, 163, 0.42)'
                ctx.fillStyle = 'rgba(163, 163, 163, 0.42)'
                ctx.lineWidth = 1.2
                ctx.beginPath()
                ctx.moveTo(sx0, sy0)
                ctx.lineTo(sx1, sy1)
                ctx.stroke()
                const ang = Math.atan2(sy1 - sy0, sx1 - sx0)
                ctx.beginPath()
                ctx.moveTo(sx1, sy1)
                ctx.lineTo(sx1 - 4.5 * Math.cos(ang - 0.5), sy1 - 4.5 * Math.sin(ang - 0.5))
                ctx.lineTo(sx1 - 4.5 * Math.cos(ang + 0.5), sy1 - 4.5 * Math.sin(ang + 0.5))
                ctx.closePath()
                ctx.fill()
              }
            }
            ctx.restore()

            // Straight path C1
            const [ax, ay] = toScreen(0, 0)
            const [bpx, bpy] = toScreen(bx, by)
            ctx.save()
            ctx.strokeStyle = '#58c4dd'
            ctx.lineWidth = 2.6
            ctx.beginPath()
            ctx.moveTo(ax, ay)
            ctx.lineTo(bpx, bpy)
            ctx.stroke()
            ctx.restore()

            // Curved path C2
            ctx.save()
            ctx.strokeStyle = '#f4d03f'
            ctx.lineWidth = 2.4
            ctx.setLineDash([7, 4])
            ctx.beginPath()
            for (let i = 0; i <= 80; i++) {
              const t = i / 80
              const [sx, sy] = toScreen(t * bx, t * t * by)
              if (i === 0) ctx.moveTo(sx, sy)
              else ctx.lineTo(sx, sy)
            }
            ctx.stroke()
            ctx.restore()

            // Endpoints A and B
            for (const [px, py, col] of [[ax, ay, '#ffffff'], [bpx, bpy, '#83c167']] as [number, number, string][]) {
              ctx.beginPath()
              ctx.arc(px, py, 5.5, 0, Math.PI * 2)
              ctx.fillStyle = col
              ctx.fill()
              ctx.strokeStyle = '#000000'
              ctx.lineWidth = 2
              ctx.stroke()
            }
          }}
        />
      </div>
    </div>
  )
}

const PcdControls: React.FC = () => {
  const { preset, bx, by, setPreset, setField } = usePcdStore()
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    if (!playing) return
    let rafId = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = (now - start) / 1000
      usePcdStore.getState().setField({
        bx: Number((0.4 + 1.5 * Math.cos(t * 0.7)).toFixed(2)),
        by: Number((1.35 * Math.sin(t * 0.9)).toFixed(2)),
      })
      rafId = window.requestAnimationFrame(tick)
    }
    rafId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(rafId)
  }, [playing])

  return (
    <div className="space-y-2.5">
      <button
        type="button"
        onClick={() => setPlaying((p) => !p)}
        className="w-full h-7 px-2.5 rounded border inline-flex items-center justify-center gap-1.5 text-[11px] font-medium cursor-pointer transition-colors"
        style={{
          borderColor: playing ? '#58C4DD66' : '#262626',
          backgroundColor: playing ? '#58C4DD14' : '#0a0a0a',
          color: playing ? '#58C4DD' : '#d4d4d4',
        }}
      >
        {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
        <span>{playing ? 'Pause endpoint B' : 'Animate endpoint B'}</span>
      </button>
      <div className="space-y-1.5">
        <div className="text-[11.5px] text-[#737373]">
          Vector field F = (P, Q)
        </div>
        {(Object.keys(FIELD_META) as VectorField2DPresetId[]).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setPreset(k)}
            className="w-full px-3 py-2 rounded-md border text-left text-[12px] cursor-pointer transition-colors"
            style={{
              borderColor: preset === k ? '#ffffff' : '#1f1f1f',
              backgroundColor: preset === k ? '#141414' : '#000000',
              color: preset === k ? '#ffffff' : '#a3a3a3',
            }}
          >
            {FIELD_META[k].label}
          </button>
        ))}
      </div>

      <div className="space-y-2.5 pt-2 border-t" style={{ borderColor: '#1f1f1f' }}>
        <ScrubbableNumberInput label="Endpoint Bₓ" value={bx} onChange={(v) => { setPlaying(false); setField({ bx: v }) }} step={0.1} min={-2.0} max={2.5} precision={1} />
        <ScrubbableNumberInput label="Endpoint Bᵧ" value={by} onChange={(v) => { setPlaying(false); setField({ by: v }) }} step={0.1} min={-2.0} max={2.0} precision={1} />
      </div>
    </div>
  )
}

export const PotentialCurlDivModule: MathModuleContract = {
  id: 'potential-curl-div',
  courseCode: 'MI1121E',
  title: 'Conservative Fields, Potentials, Curl & Divergence',
  kind: 'visual',
  beginnerSummary:
    'A vector field F = (P, Q) is conservative on a simply connected domain if and only if its curl Q_x − P_y vanishes everywhere. When conservative, F = ∇φ and every path from A to B yields the exact same work φ(B) − φ(A).',
  formulaAnatomy: {
    title: 'Fundamental Theorem for Line Integrals & Curl',
    fullLatex:
      '\\textcolor{#83C167}{Q_x - P_y = 0} \\implies \\int_{A}^{B} \\textcolor{#58C4DD}{\\mathbf{F}}\\cdot d\\mathbf{r} = \\textcolor{#F4D03F}{\\phi(B) - \\phi(A)}',
    terms: [
      { id: 'pcd-curl', latex: 'Q_x - P_y', color: 'green', label: '2D Scalar Curl', meaning: 'Local rotational tendency; zero iff F is locally conservative.' },
      { id: 'pcd-f', latex: '\\mathbf{F}', color: 'blue', label: 'Vector Field', meaning: 'Force or flow field (P(x,y), Q(x,y)).' },
      { id: 'pcd-phi', latex: '\\phi', color: 'yellow', label: 'Potential Function', meaning: 'Scalar function satisfying φ_x = P and φ_y = Q.' },
    ],
  },
  workedDerivations: [
    {
      title: 'Verify Exactness for F = (2xy + 1, x² + 3y²)',
      latex: 'Q_x = 2x, \\qquad P_y = 2x \\implies Q_x - P_y = 0',
      explanation: 'Defined on all of ℝ² (simply connected), so a global potential φ exists.',
    },
    {
      title: 'Integrate P w.r.t. x to recover φ(x, y)',
      latex: '\\phi(x,y) = \\int (2xy + 1)\\,dx = x^2y + x + g(y)',
      explanation: 'Include an unknown function g(y) instead of a plain constant.',
    },
    {
      title: 'Differentiate w.r.t. y and match Q',
      latex: '\\phi_y = x^2 + g\'(y) = x^2 + 3y^2 \\implies g\'(y) = 3y^2 \\implies g(y) = y^3',
      explanation: 'Resulting potential is φ(x, y) = x²y + x + y³ + C.',
    },
    {
      title: 'Why Vortex F = (−y, x) Fails Path Independence',
      latex: 'Q_x - P_y = 1 - (-1) = 2 \\neq 0',
      explanation: 'By Green’s Theorem, the difference between two paths equals ∬ 2 dA = twice the enclosed area.',
    },
  ],
  guidedSteps: [
    { id: 'pcd-1', prompt: 'Compare ∫_{C₁} and ∫_{C₂} for the conservative polynomial field against φ(B) − φ(A).', hint: 'All three numbers match identically.' },
    { id: 'pcd-2', prompt: 'Switch to Vortex (−y, x) and compare the straight path C₁ and parabolic path C₂.', hint: 'Nonzero curl produces different line integrals between the same endpoints.' },
  ],
  glossary: [
    { term: 'Conservative Field', symbol: '\\mathbf{F} = \\nabla\\phi', plainEnglish: 'A vector field whose line integral depends only on endpoints, not the path.' },
    { term: 'Divergence', symbol: '\\nabla\\cdot\\mathbf{F} = P_x + Q_y', plainEnglish: 'Measures net outward flux (source vs. sink density) at a point.' },
  ],
  theoryLatex: [
    '\\operatorname{curl}\\mathbf{F} = \\nabla\\times\\mathbf{F} = \\mathbf{0} \\iff \\mathbf{F} = \\nabla\\phi \\;(\\text{simply connected domain})',
    '\\operatorname{div}\\mathbf{F} = P_x + Q_y + R_z',
  ],
  hypotheses: [
    'Q_x = P_y implies path independence only on simply connected domains (no holes like the origin for (−y, x)/(x²+y²)).',
  ],
  CanvasComponent: PcdCanvas,
  ControlsComponent: PcdControls,
}
