import React, { useEffect, useMemo, useRef, useState } from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D, type PlotDragHandle } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { GraphFormulaCard } from '../../components/primitives/GraphFormulaCard'
import { drawArrow2D } from '../../components/primitives/canvasAnnotations'
import { prefersReducedMotion } from '../../utils/tween'

type NormKind = 'l1' | 'l2' | 'linf'

interface NormState {
  normKind: NormKind
  a: number
  b: number
  c: number
  d: number
  bx: number
  by: number
  dbx: number
  dby: number
  setField: (patch: Partial<NormState>) => void
}

export const useNormStore = create<NormState>((set) => ({
  normKind: 'l2',
  a: 1.0,
  b: 0.95,
  c: 0.0,
  d: 0.25,
  bx: 1.4,
  by: 0.5,
  dbx: 0.0,
  dby: 0.2,
  setField: (patch) => set(patch),
}))

function svdSigmas(a: number, b: number, c: number, d: number) {
  // Eigenvalues of A^T A
  const g11 = a * a + c * c
  const g12 = a * b + c * d
  const g22 = b * b + d * d
  const tr = g11 + g22
  const disc = Math.sqrt(Math.max(0, (g11 - g22) ** 2 + 4 * g12 * g12))
  const s1 = Math.sqrt(Math.max(0, 0.5 * (tr + disc)))
  const s2 = Math.sqrt(Math.max(0, 0.5 * (tr - disc)))
  const kappa = s2 > 1e-6 ? s1 / s2 : Infinity
  return { s1, s2, kappa }
}

function solve2(a: number, b: number, c: number, d: number, rhsX: number, rhsY: number): [number, number] | null {
  const det = a * d - b * c
  if (Math.abs(det) < 1e-5) return null
  return [(d * rhsX - b * rhsY) / det, (-c * rhsX + a * rhsY) / det]
}

const NormCanvas: React.FC = () => {
  const st = useNormStore()
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const angRef = useRef(Math.PI / 2)
  const sig = useMemo(() => svdSigmas(st.a, st.b, st.c, st.d), [st.a, st.b, st.c, st.d])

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
      angRef.current = (angRef.current + dt * 1.45 * speed) % (Math.PI * 2)
      useNormStore.getState().setField({
        dbx: Number((0.22 * Math.cos(angRef.current)).toFixed(3)),
        dby: Number((0.22 * Math.sin(angRef.current)).toFixed(3)),
      })
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, speed])
  const x0 = solve2(st.a, st.b, st.c, st.d, st.bx, st.by)
  const dx = solve2(st.a, st.b, st.c, st.d, st.dbx, st.dby)
  const relB = Math.hypot(st.bx, st.by) > 1e-6 ? Math.hypot(st.dbx, st.dby) / Math.hypot(st.bx, st.by) : 0
  const relX =
    x0 && dx && Math.hypot(x0[0], x0[1]) > 1e-6
      ? Math.hypot(dx[0], dx[1]) / Math.hypot(x0[0], x0[1])
      : 0
  const amp = relB > 1e-6 ? relX / relB : 0

  const dragHandles = useMemo<PlotDragHandle[]>(
    () => [
      {
        id: 'norm-db',
        x: st.bx + st.dbx,
        y: st.by + st.dby,
        color: 'rose',
        label: 'b+Δb',
        onDrag: (wx, wy) => {
          setPlaying(false)
          st.setField({
            dbx: Number((wx - st.bx).toFixed(2)),
            dby: Number((wy - st.by).toFixed(2)),
          })
        },
      },
    ],
    [st.bx, st.by, st.dbx, st.dby],
  )

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="flex-1 min-h-[320px]">
        <PlotCanvas2D
          initialScale={64}
          dragHandles={dragHandles}
          animation={{
            playing,
            onToggle: () => setPlaying((p) => !p),
            speed,
            onCycleSpeed: () => setSpeed((v) => (v === 0.5 ? 1 : v === 1 ? 2 : 0.5)),
            label: 'Sweep Δb',
          }}
          topLeftBanner={
            <GraphFormulaCard
              latex={`\\kappa_2(A) = \\frac{\\sigma_1}{\\sigma_2} = ${Number.isFinite(sig.kappa) ? sig.kappa.toFixed(2) : '\\infty'},\\quad \\frac{\\|\\Delta x\\|}{\\|x\\|} \\le \\kappa(A)\\frac{\\|\\Delta b\\|}{\\|b\\|}`}
              explanation="Unit ball switches between L₁ diamond, L₂ circle, and L∞ square. Drag the red tip b + Δb to watch how an ill-conditioned matrix explodes tiny input noise into a huge error Δx!"
            />
          }
          hudItems={[
            { label: 'κ₂(A)', value: Number.isFinite(sig.kappa) ? sig.kappa.toFixed(2) : '∞', accent: sig.kappa > 6 ? 'rose' : 'emerald' },
            { label: '‖Δb‖/‖b‖', value: `${(relB * 100).toFixed(1)}%`, accent: 'amber' },
            { label: '‖Δx‖/‖x‖', value: `${(relX * 100).toFixed(1)}%`, accent: 'rose' },
            { label: 'Amplification', value: `${amp.toFixed(2)}×`, accent: 'sky' },
          ]}
          legendItems={[
            { label: `Unit ball (${st.normKind.toUpperCase()})`, style: 'solid' },
            { label: 'Image A(B)', style: 'sky' },
            { label: 'Δb perturbation', style: 'amber' },
            { label: 'Resulting Δx', style: 'rose' },
          ]}
          draw={({ ctx, toScreen }) => {
            // Unit ball for chosen norm
            const pts: [number, number][] = []
            if (st.normKind === 'l1') {
              pts.push([1, 0], [0, 1], [-1, 0], [0, -1], [1, 0])
            } else if (st.normKind === 'linf') {
              pts.push([1, 1], [-1, 1], [-1, -1], [1, -1], [1, 1])
            } else {
              for (let i = 0; i <= 96; i++) {
                const t = (i / 96) * Math.PI * 2
                pts.push([Math.cos(t), Math.sin(t)])
              }
            }

            // Original unit ball
            ctx.save()
            ctx.setLineDash([4, 4])
            ctx.strokeStyle = '#666666'
            ctx.lineWidth = 1.6
            ctx.beginPath()
            pts.forEach(([x, y], i) => {
              const [sx, sy] = toScreen(x, y)
              if (i === 0) ctx.moveTo(sx, sy)
              else ctx.lineTo(sx, sy)
            })
            ctx.stroke()
            ctx.restore()

            // Image A(unit ball)
            ctx.save()
            ctx.strokeStyle = '#58C4DD'
            ctx.fillStyle = 'rgba(88, 196, 221, 0.12)'
            ctx.lineWidth = 2.2
            ctx.beginPath()
            pts.forEach(([x, y], i) => {
              const [sx, sy] = toScreen(st.a * x + st.b * y, st.c * x + st.d * y)
              if (i === 0) ctx.moveTo(sx, sy)
              else ctx.lineTo(sx, sy)
            })
            ctx.closePath()
            ctx.fill()
            ctx.stroke()
            ctx.restore()

            // Small input noise circle of radius 0.22 around b + full amplified output ellipse A^-1(Δb)
            ctx.save()
            ctx.strokeStyle = 'rgba(244, 208, 63, 0.45)'
            ctx.lineWidth = 1.4
            ctx.setLineDash([3, 3])
            ctx.beginPath()
            for (let i = 0; i <= 64; i++) {
              const t = (i / 64) * Math.PI * 2
              const [sx, sy] = toScreen(st.bx + 0.22 * Math.cos(t), st.by + 0.22 * Math.sin(t))
              if (i === 0) ctx.moveTo(sx, sy)
              else ctx.lineTo(sx, sy)
            }
            ctx.stroke()

            const testInv = solve2(st.a, st.b, st.c, st.d, 1, 0)
            if (testInv) {
              ctx.strokeStyle = 'rgba(252, 98, 85, 0.55)'
              ctx.fillStyle = 'rgba(252, 98, 85, 0.08)'
              ctx.setLineDash([])
              ctx.beginPath()
              for (let i = 0; i <= 64; i++) {
                const t = (i / 64) * Math.PI * 2
                const dxt = solve2(st.a, st.b, st.c, st.d, 0.22 * Math.cos(t), 0.22 * Math.sin(t))
                if (!dxt) continue
                const [sx, sy] = toScreen(dxt[0], dxt[1])
                if (i === 0) ctx.moveTo(sx, sy)
                else ctx.lineTo(sx, sy)
              }
              ctx.closePath()
              ctx.fill()
              ctx.stroke()
            }
            ctx.restore()

            // Perturbation arrows
            const [ox, oy] = toScreen(0, 0)
            const [bxS, byS] = toScreen(st.bx, st.by)
            const [bdxS, bdyS] = toScreen(st.bx + st.dbx, st.by + st.dby)
            drawArrow2D(ctx, ox, oy, bxS, byS, '#F4D03F', 2.2)
            drawArrow2D(ctx, bxS, byS, bdxS, bdyS, '#F4D03F', 2.8)

            if (dx) {
              const [dxS, dyS] = toScreen(dx[0], dx[1])
              drawArrow2D(ctx, ox, oy, dxS, dyS, '#FC6255', 2.6)
            }
          }}
        />
      </div>

      <div className="px-4 py-2 border-t border-[#1a1a1a] bg-[#050505] flex flex-wrap items-center justify-between gap-2 text-[12px] font-mono-num text-[#a3a3a3]">
        <span>
          σ₁ = <strong className="text-[#83C167]">{sig.s1.toFixed(3)}</strong> · σ₂ ={' '}
          <strong className="text-[#58C4DD]">{sig.s2.toFixed(3)}</strong>
        </span>
        <span className={sig.kappa > 6 ? 'text-[#FC6255]' : 'text-[#83C167]'}>
          {sig.kappa > 6 ? 'Ill-conditioned!' : 'Well-conditioned'}
        </span>
      </div>
    </div>
  )
}

const NormControls: React.FC = () => {
  const st = useNormStore()

  return (
    <div className="space-y-3.5">
      <div className="grid grid-cols-3 gap-1 p-0.5 rounded border border-[#222222] bg-[#060606]">
        {(
          [
            ['l1', 'L₁'],
            ['l2', 'L₂'],
            ['linf', 'L∞'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => st.setField({ normKind: id })}
            className="h-8 rounded-sm text-[12px] font-medium cursor-pointer"
            style={{
              backgroundColor: st.normKind === id ? '#1f1f1f' : 'transparent',
              color: st.normKind === id ? '#ffffff' : '#8a8a8a',
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        {[
          { label: 'Orthogonal (κ=1)', a: 0.71, b: -0.71, c: 0.71, d: 0.71 },
          { label: 'Mild (κ=2)', a: 2, b: 0, c: 0, d: 1 },
          { label: 'Ill-cond (κ≈8)', a: 1, b: 0.95, c: 0, d: 0.25 },
          { label: 'Extreme (κ≈30)', a: 1, b: 1, c: 1, d: 1.07 },
        ].map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => st.setField({ a: p.a, b: p.b, c: p.c, d: p.d })}
            className="h-8 px-2 rounded border border-[#242424] bg-[#080808] hover:border-[#444444] text-[11.5px] text-[#e5e5e5] cursor-pointer truncate"
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        <ScrubbableNumberInput latexLabel={'a_{11}'} value={st.a} onChange={(v) => st.setField({ a: v })} step={0.05} min={-2.5} max={2.5} precision={2} />
        <ScrubbableNumberInput latexLabel={'a_{12}'} value={st.b} onChange={(v) => st.setField({ b: v })} step={0.05} min={-2.5} max={2.5} precision={2} />
        <ScrubbableNumberInput latexLabel={'a_{21}'} value={st.c} onChange={(v) => st.setField({ c: v })} step={0.05} min={-2.5} max={2.5} precision={2} />
        <ScrubbableNumberInput latexLabel={'a_{22}'} value={st.d} onChange={(v) => st.setField({ d: v })} step={0.05} min={-2.5} max={2.5} precision={2} />
      </div>
    </div>
  )
}

export const MatrixNormsConditioningModule: MathModuleContract = {
  id: 'matrix-norms-conditioning',
  courseCode: 'MI3041E',
  title: 'Vector/Matrix Norms & Condition Number κ(A)',
  kind: 'visual',
  beginnerSummary:
    'Different norms measure distance with differently shaped unit balls (diamond L₁, circle L₂, square L∞). The condition number κ(A) = σ₁/σ₂ measures how squashed the image ellipse A(B) is — and caps how fiercely A⁻¹ can amplify tiny measurement noise Δb in Ax = b.',
  formulaAnatomy: {
    title: 'Condition Number & Sensitivity Bound',
    fullLatex: '\\frac{\\|\\Delta\\mathbf{x}\\|}{\\|\\mathbf{x}\\|} \\le \\kappa(A)\\,\\frac{\\|\\Delta\\mathbf{b}\\|}{\\|\\mathbf{b}\\|}, \\qquad \\kappa_2(A) = \\frac{\\sigma_{\\max}}{\\sigma_{\\min}}',
    terms: [
      { id: 'mn-k', latex: '\\kappa(A)', color: 'red', label: 'Condition number', meaning: 'Ratio of maximum stretch to minimum stretch; κ = 1 for orthogonal Q.' },
      { id: 'mn-db', latex: '\\Delta\\mathbf{b}', color: 'yellow', label: 'Input noise', meaning: 'Small perturbation in right-hand side measurement b.' },
      { id: 'mn-dx', latex: '\\Delta\\mathbf{x}', color: 'blue', label: 'Output error', meaning: 'Error in solved vector A⁻¹(b + Δb) − A⁻¹b.' },
    ],
  },
  workedDerivations: [
    {
      title: 'Why orthogonal matrices are numerically ideal',
      latex: 'Q^TQ = I \\implies \\sigma_1 = \\cdots = \\sigma_n = 1 \\implies \\kappa_2(Q) = 1',
      explanation: 'Orthogonal transformations never amplify relative errors at all.',
    },
  ],
  guidedSteps: [
    { id: 'mn-g1', prompt: 'Toggle L₁, L₂, and L∞ unit balls.', hint: 'Watch the diamond, circle, and square warp under A.' },
    { id: 'mn-g2', prompt: 'Pick Extreme (κ≈30) and wiggle Δb slightly.', hint: 'A tiny yellow nudge causes a giant red jump in Δx!' },
  ],
  glossary: [
    { term: 'Induced norm', symbol: '\\|A\\| = \\max_{\\|x\\|=1}\\|Ax\\|', plainEnglish: 'Maximum stretch factor of A on the unit ball.' },
    { term: 'Condition number', symbol: '\\kappa(A) = \\|A\\|\\|A^{-1}\\|', plainEnglish: 'Worst-case relative error amplification factor.' },
    { term: 'Ill-conditioned', symbol: '\\kappa(A) \\gg 1', plainEnglish: 'Nearly singular matrix where tiny input noise ruins solutions.' },
  ],
  theoryLatex: [
    '\\|\\mathbf{x}\\|_1 = \\sum |x_i|, \\qquad \\|\\mathbf{x}\\|_2 = \\sqrt{\\sum x_i^2}, \\qquad \\|\\mathbf{x}\\|_\\infty = \\max_i |x_i|',
    '\\kappa_2(A) = \\|A\\|_2\\,\\|A^{-1}\\|_2 = \\frac{\\sigma_{\\max}(A)}{\\sigma_{\\min}(A)} \\ge 1',
  ],
  hypotheses: [
    'All norms on a finite-dimensional vector space are equivalent up to constant factors.',
    'κ₂(A) = 1 if and only if A is a nonzero scalar multiple of an orthogonal matrix.',
  ],
  CanvasComponent: NormCanvas,
  ControlsComponent: NormControls,
}
