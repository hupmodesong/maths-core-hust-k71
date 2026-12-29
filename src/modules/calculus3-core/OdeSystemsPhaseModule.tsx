import React, { useEffect, useMemo, useState } from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import {
  classifyLinearSystem2x2,
  rk4Trajectory2D,
} from '../../math/multivarOde'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'

export const useSysStore = create<{
  a: number
  b: number
  c: number
  d: number
  setField: (patch: Partial<{ a: number; b: number; c: number; d: number }>) => void
}>((set) => ({
  a: -0.4,
  b: -1.2,
  c: 1.2,
  d: -0.4,
  setField: (patch) => set(patch),
}))

const PRESETS = [
  { label: 'Stable Spiral', s: { a: -0.4, b: -1.2, c: 1.2, d: -0.4 } },
  { label: 'Saddle Point', s: { a: 0.8, b: 0.4, c: 0.4, d: -0.8 } },
  { label: 'Stable Node', s: { a: -1.2, b: 0.3, c: 0.0, d: -0.5 } },
  { label: 'Center (Orbits)', s: { a: 0.0, b: -1.2, c: 1.2, d: 0.0 } },
  { label: 'Unstable Spiral', s: { a: 0.3, b: -1.2, c: 1.2, d: 0.3 } },
]

const SEEDS: [number, number][] = [
  [2.2, 0.2], [-2.2, -0.2], [0.2, 2.2], [-0.2, -2.2],
  [1.8, 1.8], [-1.8, 1.8], [1.8, -1.8], [-1.8, -1.8],
  [1.0, 0.0], [-1.0, 0.0], [0.0, 1.0], [0.0, -1.0],
]

const OdeSystemsCanvas: React.FC = () => {
  const { a, b, c, d, setField } = useSysStore()
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  useEffect(() => {
    if (!playing) return
    let raf = 0
    let last = performance.now()
    const step = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      const cur = useSysStore.getState().a
      const next = cur + dt * 0.45 * speed
      setField({ a: next > 1.2 ? -1.4 : next })
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [playing, speed, setField])
  const info = useMemo(() => classifyLinearSystem2x2(a, b, c, d), [a, b, c, d])
  const accent =
    info.classification.includes('Stable')
      ? 'emerald'
      : info.classification.includes('Center')
        ? 'amber'
        : 'rose'

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="px-3 py-1.5 border-b text-center" style={{ borderColor: '#1f1f1f' }}>
        <KaTeXBlock
          math={`\\begin{pmatrix} x' \\\\ y' \\end{pmatrix} = \\begin{pmatrix} \\textcolor{#58C4DD}{${a.toFixed(1)}} & \\textcolor{#F4D03F}{${b.toFixed(1)}} \\\\ \\textcolor{#F4D03F}{${c.toFixed(1)}} & \\textcolor{#58C4DD}{${d.toFixed(1)}} \\end{pmatrix} \\begin{pmatrix} x \\\\ y \\end{pmatrix},\\quad \\tau = ${info.trace.toFixed(2)},\\; \\Delta = ${info.det.toFixed(2)}`}
          displayMode
          throttleMs={0}
        />
      </div>
      <div className="flex-1 min-h-[260px]">
        <PlotCanvas2D
          initialScale={64}
          enableHoverProbe
          animation={{
            playing,
            onToggle: () => setPlaying((p) => !p),
            speed,
            onCycleSpeed: () => setSpeed((s) => (s === 0.5 ? 1 : s === 1 ? 2 : 0.5)),
            label: 'a',
          }}
          hudItems={[
            { label: 'Trace τ = a+d', value: info.trace.toFixed(2), accent: 'sky' },
            { label: 'Det Δ = ad−bc', value: info.det.toFixed(2), accent: 'amber' },
            { label: 'Type', value: info.classification, accent },
          ]}
          legendItems={[
            { label: 'Trajectories', style: 'sky' },
            { label: 'Eigenvector lines', style: 'emerald' },
          ]}
          draw={({ ctx, toScreen }) => {
            ctx.save()
            // Subtle vector arrows
            ctx.strokeStyle = '#262626'
            ctx.lineWidth = 1
            for (let gx = -3.5; gx <= 3.5; gx += 0.7) {
              for (let gy = -2.8; gy <= 2.8; gy += 0.7) {
                const vx = a * gx + b * gy
                const vy = c * gx + d * gy
                const len = Math.hypot(vx, vy) || 1
                const s = 0.22 / len
                const [x1, y1] = toScreen(gx, gy)
                const [x2, y2] = toScreen(gx + vx * s, gy + vy * s)
                ctx.beginPath()
                ctx.moveTo(x1, y1)
                ctx.lineTo(x2, y2)
                ctx.stroke()
              }
            }

            // Real eigenvector invariant lines
            ctx.strokeStyle = '#83C167aa'
            ctx.setLineDash([5, 5])
            ctx.lineWidth = 1.6
            for (const [evx, evy] of info.realEigenvectors) {
              const [x1, y1] = toScreen(-evx * 6, -evy * 6)
              const [x2, y2] = toScreen(evx * 6, evy * 6)
              ctx.beginPath()
              ctx.moveTo(x1, y1)
              ctx.lineTo(x2, y2)
              ctx.stroke()
            }
            ctx.setLineDash([])

            // Streamline trajectories
            ctx.strokeStyle = '#58C4DD'
            ctx.lineWidth = 1.7
            for (const [sx0, sy0] of SEEDS) {
              const pts = rk4Trajectory2D(a, b, c, d, sx0, sy0, 0.04, 140)
              ctx.beginPath()
              pts.forEach(([px, py], i) => {
                const [ux, uy] = toScreen(px, py)
                if (i === 0) ctx.moveTo(ux, uy)
                else ctx.lineTo(ux, uy)
              })
              ctx.stroke()
            }

            const [ox, oy] = toScreen(0, 0)
            ctx.fillStyle = '#ffffff'
            ctx.beginPath()
            ctx.arc(ox, oy, 4, 0, Math.PI * 2)
            ctx.fill()
            ctx.restore()
          }}
        />
      </div>
    </div>
  )
}

const OdeSystemsControls: React.FC = () => {
  const { a, b, c, d, setField } = useSysStore()
  return (
    <div className="space-y-2.5">
      <div className="space-y-1">
        <div className="font-mono-num text-[10px] text-[#666666]">
          Phase Portrait Presets
        </div>
        {PRESETS.map((p) => (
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
      <ScrubbableNumberInput label="a (row1, col1)" value={a} min={-2} max={2} step={0.1} onChange={(v) => setField({ a: v })} />
      <ScrubbableNumberInput label="b (row1, col2)" value={b} min={-2} max={2} step={0.1} onChange={(v) => setField({ b: v })} />
      <ScrubbableNumberInput label="c (row2, col1)" value={c} min={-2} max={2} step={0.1} onChange={(v) => setField({ c: v })} />
      <ScrubbableNumberInput label="d (row2, col2)" value={d} min={-2} max={2} step={0.1} onChange={(v) => setField({ d: v })} />
    </div>
  )
}

export const OdeSystemsPhaseModule: MathModuleContract = {
  id: 'ode-systems-phase',
  courseCode: 'MI1131E',
  title: "Systems of Linear ODEs (x' = Ax) & Phase Portraits",
  kind: 'visual',
  beginnerSummary:
    "Eigenvalues of A control stability and rotation in 2D linear systems x' = Ax. Even without solving for eigenvalues, the trace τ = a+d and determinant Δ = ad−bc classify every phase portrait immediately.",
  formulaAnatomy: {
    title: 'Matrix Exponential & Trace-Determinant Plane',
    fullLatex:
      "\\mathbf{x}(t) = e^{\\textcolor{#58C4DD}{A}t}\\mathbf{x}_0 = \\sum c_i\\,e^{\\textcolor{#F4D03F}{\\lambda_i} t}\\textcolor{#83C167}{\\mathbf{v}_i}",
    terms: [
      { id: 'os-a', latex: 'A', color: 'blue', label: 'System Matrix', meaning: 'Encodes coupling between x and y rates of change.' },
      { id: 'os-l', latex: '\\lambda_i', color: 'yellow', label: 'Eigenvalues', meaning: 'Real part sets growth/decay; imaginary part sets spiral frequency.' },
      { id: 'os-v', latex: '\\mathbf{v}_i', color: 'green', label: 'Eigenvectors', meaning: 'Straight-line invariant trajectories drawn dashed green.' },
    ],
  },
  guidedSteps: [
    { id: 'os-1', prompt: 'Load Saddle Point and trace trajectories approaching along the negative-eigenvalue line and fleeing along the positive one.', hint: 'Δ < 0 guarantees one positive and one negative real eigenvalue.' },
    { id: 'os-2', prompt: 'Load Center and then nudge a from 0 to +0.2 to watch closed orbits unwind into an unstable spiral.', hint: 'Trace τ crosses from 0 into positive territory!' },
  ],
  glossary: [
    { term: 'Trace-Determinant Plane', plainEnglish: 'Maps every 2×2 linear ODE system to (τ, Δ) to classify stability instantaneously.' },
    { term: 'Invariant Eigenspace', plainEnglish: 'Straight-line trajectories where x(t) stays parallel to eigenvector v.' },
  ],
  theoryLatex: [
    '\\lambda^2 - \\tau\\lambda + \\Delta = 0,\\qquad \\tau = \\operatorname{tr}(A),\\; \\Delta = \\det(A)',
  ],
  hypotheses: ['Origin is asymptotically stable iff every eigenvalue has strictly negative real part.'],
  CanvasComponent: OdeSystemsCanvas,
  ControlsComponent: OdeSystemsControls,
}
