import React, { useEffect, useMemo, useRef, useState } from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D, type PlotDragHandle } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { GraphFormulaCard } from '../../components/primitives/GraphFormulaCard'
import { drawArrow2D, drawCanvasTag } from '../../components/primitives/canvasAnnotations'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import { prefersReducedMotion } from '../../utils/tween'

interface DualState {
  c1: number
  c2: number
  vx: number
  vy: number
  setField: (patch: Partial<DualState>) => void
}

export const useDualStore = create<DualState>((set) => ({
  c1: 1.0,
  c2: 0.6,
  vx: 1.6,
  vy: 1.4,
  setField: (patch) => set(patch),
}))

const DualCanvas: React.FC = () => {
  const st = useDualStore()
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const angRef = useRef(Math.atan2(st.vy, st.vx))
  const val = st.c1 * st.vx + st.c2 * st.vy
  const cNorm = Math.hypot(st.c1, st.c2)
  const inKernel = Math.abs(val) < 0.1

  useEffect(() => {
    if (!playing) return
    if (prefersReducedMotion()) {
      setPlaying(false)
      return
    }
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      angRef.current = (angRef.current + dt * 0.92 * speed) % (Math.PI * 2)
      useDualStore.getState().setField({
        vx: Number((1.8 * Math.cos(angRef.current)).toFixed(2)),
        vy: Number((1.8 * Math.sin(angRef.current)).toFixed(2)),
      })
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, speed])

  const dragHandles = useMemo<PlotDragHandle[]>(
    () => [
      {
        id: 'dual-v',
        x: st.vx,
        y: st.vy,
        color: 'amber',
        label: 'v',
        onDrag: (wx, wy) => {
          setPlaying(false)
          st.setField({ vx: Number(wx.toFixed(2)), vy: Number(wy.toFixed(2)) })
        },
      },
      {
        id: 'dual-c',
        x: st.c1,
        y: st.c2,
        color: 'sky',
        label: 'φ',
        onDrag: (wx, wy) => st.setField({ c1: Number(wx.toFixed(2)), c2: Number(wy.toFixed(2)) }),
      },
    ],
    [st.vx, st.vy, st.c1, st.c2],
  )

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="flex-1 min-h-[320px]">
        <PlotCanvas2D
          initialScale={70}
          dragHandles={dragHandles}
          animation={{
            playing,
            onToggle: () => setPlaying((p) => !p),
            speed,
            onCycleSpeed: () => setSpeed((v) => (v === 0.5 ? 1 : v === 1 ? 2 : 0.5)),
            label: 'Orbit v',
          }}
          topLeftBanner={
            <GraphFormulaCard
              latex={`\\varphi(\\mathbf{v}) = \\begin{pmatrix}${st.c1.toFixed(2)} & ${st.c2.toFixed(2)}\\end{pmatrix}\\begin{pmatrix}${st.vx.toFixed(2)}\\\\${st.vy.toFixed(2)}\\end{pmatrix} = ${val.toFixed(2)}`}
              explanation="A covector φ ∈ V* draws evenly spaced contour lines {x : φ(x) = k}. Evaluating φ(v) simply counts which level line v lands on!"
            />
          }
          hudItems={[
            { label: 'φ(v)', value: val.toFixed(3), accent: Math.abs(val) < 0.08 ? 'emerald' : 'amber' },
            { label: '‖φ‖*', value: cNorm.toFixed(3), accent: 'sky' },
            { label: 'dim ker(φ)', value: cNorm > 1e-4 ? '1' : '2', accent: 'emerald' },
          ]}
          legendItems={[
            { label: 'Level lines φ(x) = k', style: 'sky' },
            { label: 'ker(φ) = {φ(x) = 0}', style: 'emerald' },
            { label: 'Vector v', style: 'amber' },
          ]}
          draw={({ ctx, toScreen }) => {
            if (cNorm > 1e-4) {
              const ux = -st.c2 / cNorm
              const uy = st.c1 / cNorm
              const nx = st.c1 / cNorm
              const ny = st.c2 / cNorm

              // Draw contour stack phi(x) = k for k in -5..5
              for (let k = -5; k <= 5; k++) {
                const dist = k / cNorm
                const bx = nx * dist
                const by = ny * dist
                const [x1, y1] = toScreen(bx - ux * 6, by - uy * 6)
                const [x2, y2] = toScreen(bx + ux * 6, by + uy * 6)
                ctx.save()
                ctx.strokeStyle = k === 0 ? '#83C167' : k > 0 ? 'rgba(88, 196, 221, 0.36)' : 'rgba(252, 98, 85, 0.3)'
                ctx.lineWidth = k === 0 ? (inKernel ? 4.0 : 2.4) : 1.2
                if (k < 0) ctx.setLineDash([4, 4])
                ctx.beginPath()
                ctx.moveTo(x1, y1)
                ctx.lineTo(x2, y2)
                ctx.stroke()
                ctx.restore()

                const [lx, ly] = toScreen(bx + ux * 2.1, by + uy * 2.1)
                if (Math.abs(k) <= 3 && k !== 0) {
                  ctx.fillStyle = k > 0 ? '#58C4DD' : '#FC6255'
                  ctx.font = '11px ui-monospace, monospace'
                  ctx.fillText(String(k), lx + 4, ly + 4)
                }
              }

              // Label kernel line
              const [kx, ky] = toScreen(ux * 2.3, uy * 2.3)
              drawCanvasTag(ctx, kx, ky - 10, 'ker(φ) = W', '#000000', '#83C167', '#83C167')
            }

            const [ox, oy] = toScreen(0, 0)
            const [cx, cy] = toScreen(st.c1, st.c2)
            const [vxS, vyS] = toScreen(st.vx, st.vy)
            drawArrow2D(ctx, ox, oy, cx, cy, '#58C4DD', 2.4)
            drawArrow2D(ctx, ox, oy, vxS, vyS, inKernel ? '#83C167' : '#F4D03F', 2.8)
            if (inKernel) {
              ctx.save()
              ctx.strokeStyle = '#83C167'
              ctx.lineWidth = 2.4
              ctx.beginPath()
              ctx.arc(vxS, vyS, 13, 0, Math.PI * 2)
              ctx.stroke()
              ctx.restore()
              drawCanvasTag(ctx, vxS + 10, vyS - 12, 'v ∈ ker(φ)!', '#000000', '#83C167', '#83C167')
            }
            drawCanvasTag(ctx, cx + 8, cy, 'φ ∈ V*', '#000000', '#58C4DD', '#58C4DD')
          }}
        />
      </div>

      <div className="px-4 py-2 border-t border-[#1a1a1a] bg-[#050505] flex flex-wrap items-center justify-between gap-2 text-[12px] font-mono-num text-[#a3a3a3]">
        <span>
          Annihilator identity: dim ker(φ) + dim span(φ) = <strong className="text-white">1 + 1 = 2</strong>
        </span>
        <span className="text-[#83C167]">Riesz: φ(v) = ⟨c, v⟩</span>
      </div>
    </div>
  )
}

const DualControls: React.FC = () => {
  const st = useDualStore()

  return (
    <div className="space-y-3.5">
      <div className="grid grid-cols-2 gap-1.5">
        {[
          { label: 'Default', c1: 1, c2: 0.6 },
          { label: 'Double density', c1: 2, c2: 1.2 },
          { label: 'x-functional ε¹', c1: 1, c2: 0 },
          { label: 'y-functional ε²', c1: 0, c2: 1 },
        ].map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => st.setField({ c1: p.c1, c2: p.c2 })}
            className="h-8 px-2 rounded border border-[#242424] bg-[#080808] hover:border-[#444444] text-[12px] text-[#e5e5e5] cursor-pointer"
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="space-y-2">
        <ScrubbableNumberInput latexLabel={'c_1'} value={st.c1} onChange={(v) => st.setField({ c1: v })} step={0.1} min={-3} max={3} precision={2} />
        <ScrubbableNumberInput latexLabel={'c_2'} value={st.c2} onChange={(v) => st.setField({ c2: v })} step={0.1} min={-3} max={3} precision={2} />
        <ScrubbableNumberInput latexLabel={'v_1'} value={st.vx} onChange={(v) => st.setField({ vx: v })} step={0.1} min={-3} max={3} precision={2} />
        <ScrubbableNumberInput latexLabel={'v_2'} value={st.vy} onChange={(v) => st.setField({ vy: v })} step={0.1} min={-3} max={3} precision={2} />
      </div>

      <div className="p-3 rounded border border-[#1f1f1f] bg-[#060606] text-[12px] text-[#a3a3a3] space-y-1.5">
        <div className="text-white font-medium">Covectors as stacks of planes</div>
        <div className="overflow-x-auto">
          <KaTeXBlock math={'W^0 = \\{\\varphi\\in V^* : \\varphi(w)=0\\;\\forall w\\in W\\}'} throttleMs={0} />
        </div>
        <p className="leading-snug">
          Doubling φ packs the level lines twice as tightly, doubling φ(v) for every vector v!
        </p>
      </div>
    </div>
  )
}

export const DualSpaceAnnihilatorModule: MathModuleContract = {
  id: 'dual-space-annihilator',
  courseCode: 'MI2060E',
  title: 'Linear Functionals, Dual Space V* & Annihilators',
  kind: 'visual',
  beginnerSummary:
    'A linear functional (covector) φ ∈ V* eats a vector and spits out a scalar. Visually it is a stack of evenly spaced contour lines — drag v across them to count φ(v), or scale φ to pack the lines closer together and see ker(φ) as the zero level set.',
  formulaAnatomy: {
    title: 'Dual Pairing & Annihilator Dimension',
    fullLatex: '\\varphi(\\mathbf{v}) = \\sum_{i=1}^{n} c_i v_i, \\qquad \\dim W + \\dim W^0 = \\dim V',
    terms: [
      { id: 'du-phi', latex: '\\varphi', color: 'blue', label: 'Covector', meaning: 'Linear map V → ℝ represented as a 1×n row vector.' },
      { id: 'du-v', latex: '\\mathbf{v}', color: 'yellow', label: 'Primal vector', meaning: 'Evaluates φ by counting crossed contour levels.' },
      { id: 'du-ker', latex: '\\ker(\\varphi)', color: 'green', label: 'Hyperplane kernel', meaning: 'All vectors annihilated by φ (φ(w) = 0).' },
    ],
  },
  workedDerivations: [
    {
      title: 'Dual basis biorthogonality condition',
      latex: '\\varepsilon^i(\\mathbf{e}_j) = \\delta^i_j = \\begin{cases}1 & i=j\\\\0 & i\\ne j\\end{cases}',
      explanation: 'The i-th dual basis functional simply extracts the i-th coordinate of a vector.',
    },
  ],
  guidedSteps: [
    { id: 'du-g1', prompt: 'Click Double density and watch contour spacing halve.', hint: 'φ(v) doubles while ker(φ) stays unchanged.' },
    { id: 'du-g2', prompt: 'Drag v onto the green ker(φ) line.', hint: 'φ(v) equals 0 — φ lies in the annihilator of span(v).' },
  ],
  glossary: [
    { term: 'Dual space', symbol: 'V^*', plainEnglish: 'Vector space of all linear functionals f : V → ℝ.' },
    { term: 'Covector', symbol: '\\varphi\\in V^*', plainEnglish: 'A 1-form / row vector visualized as parallel contour lines.' },
    { term: 'Annihilator', symbol: 'W^0', plainEnglish: 'All functionals that evaluate to 0 on every vector in W.' },
  ],
  theoryLatex: [
    '\\varepsilon^i(\\mathbf{e}_j) = \\delta^i_j, \\qquad \\dim V^* = \\dim V',
    '\\dim W + \\dim W^0 = \\dim V',
  ],
  hypotheses: [
    'For finite-dimensional V, V** ≅ V canonically without needing an inner product.',
    'Once an inner product exists, the Riesz representation theorem identifies every φ ∈ V* with a unique vector c ∈ V.',
  ],
  CanvasComponent: DualCanvas,
  ControlsComponent: DualControls,
}
