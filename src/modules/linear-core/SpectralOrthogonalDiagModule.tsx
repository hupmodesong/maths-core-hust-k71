import React, { useEffect, useMemo, useRef, useState } from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { GraphFormulaCard } from '../../components/primitives/GraphFormulaCard'
import { drawArrow2D, drawCanvasTag, drawRightAngleMarker } from '../../components/primitives/canvasAnnotations'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import { prefersReducedMotion } from '../../utils/tween'

interface SpecState {
  a: number
  b: number
  c: number
  thetaDeg: number
  animMode: 'rayleigh' | 'spectral'
  spectralT: number
  setField: (patch: Partial<SpecState>) => void
}

export const useSpecStore = create<SpecState>((set) => ({
  a: 2.2,
  b: 0.9,
  c: 1.1,
  thetaDeg: 35,
  animMode: 'rayleigh',
  spectralT: 3,
  setField: (patch) => set(patch),
}))

export function eigenSym2x2(a: number, b: number, c: number) {
  const tr = a + c
  const diff = a - c
  const disc = Math.sqrt(diff * diff + 4 * b * b)
  const l1 = 0.5 * (tr + disc)
  const l2 = 0.5 * (tr - disc)
  let q1: [number, number]
  if (Math.abs(b) > 1e-6) {
    const len = Math.hypot(l1 - c, b)
    q1 = [(l1 - c) / len, b / len]
  } else {
    q1 = a >= c ? [1, 0] : [0, 1]
  }
  const q2: [number, number] = [-q1[1], q1[0]]
  const eps = 1e-4
  let kind = 'Indefinite (saddle)'
  if (l1 > eps && l2 > eps) kind = 'Positive definite (SPD)'
  else if (l1 < -eps && l2 < -eps) kind = 'Negative definite'
  else if (l1 >= -eps && l2 >= -eps) kind = 'Positive semidefinite'
  else if (l1 <= eps && l2 <= eps) kind = 'Negative semidefinite'
  return { l1, l2, q1, q2, kind }
}

const SpecCanvas: React.FC = () => {
  const st = useSpecStore()
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const trailRef = useRef<[number, number][]>([])
  const eig = useMemo(() => eigenSym2x2(st.a, st.b, st.c), [st.a, st.b, st.c])

  useEffect(() => {
    trailRef.current = []
  }, [st.a, st.b, st.c, st.animMode])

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
      const cur = useSpecStore.getState()
      if (cur.animMode === 'rayleigh') {
        const nextDeg = (cur.thetaDeg + dt * 52 * speed) % 360
        const rad = (nextDeg * Math.PI) / 180
        const tx = Math.cos(rad)
        const ty = Math.sin(rad)
        trailRef.current.push([cur.a * tx + cur.b * ty, cur.b * tx + cur.c * ty])
        if (trailRef.current.length > 48) trailRef.current.shift()
        cur.setField({ thetaDeg: Math.round(nextDeg * 10) / 10 })
      } else {
        const nextT = (cur.spectralT + dt * 0.65 * speed) % 3.35
        cur.setField({ spectralT: Math.min(3, nextT) })
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, speed])

  const th = (st.thetaDeg * Math.PI) / 180
  const xx = Math.cos(th)
  const xy = Math.sin(th)
  const ax = st.a * xx + st.b * xy
  const ay = st.b * xx + st.c * xy
  const rayleigh = xx * ax + xy * ay

  // Spectral stage transform: Q^T -> Lambda -> Q
  const qAng = Math.atan2(eig.q1[1], eig.q1[0])
  const applySpectral = (vx: number, vy: number, tVal: number): [number, number] => {
    const t1 = Math.max(0, Math.min(1, tVal))
    const t2 = Math.max(0, Math.min(1, tVal - 1))
    const t3 = Math.max(0, Math.min(1, tVal - 2))
    const ang1 = -qAng * t1
    const c1 = Math.cos(ang1)
    const s1 = Math.sin(ang1)
    let x = c1 * vx - s1 * vy
    let y = s1 * vx + c1 * vy
    x *= 1 + (eig.l1 - 1) * t2
    y *= 1 + (eig.l2 - 1) * t2
    const ang3 = qAng * t3
    const c3 = Math.cos(ang3)
    const s3 = Math.sin(ang3)
    return [c3 * x - s3 * y, s3 * x + c3 * y]
  }

  const nearEigen =
    Math.abs(xx * eig.q2[0] + xy * eig.q2[1]) < 0.08 ||
    Math.abs(xx * eig.q1[0] + xy * eig.q1[1]) < 0.08

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="flex-1 min-h-[320px]">
        <PlotCanvas2D
          initialScale={74}
          animation={{
            playing,
            onToggle: () => {
              if (!playing && st.animMode === 'spectral' && st.spectralT >= 2.95) {
                st.setField({ spectralT: 0 })
              }
              setPlaying((p) => !p)
            },
            speed,
            onCycleSpeed: () => setSpeed((v) => (v === 0.5 ? 1 : v === 1 ? 2 : 0.5)),
            label: st.animMode === 'rayleigh' ? 'Sweep θ' : 'Play QΛQᵀ',
          }}
          topLeftBanner={
            <GraphFormulaCard
              latex={`A = Q\\Lambda Q^T = ${eig.l1.toFixed(2)}\\,\\mathbf{q}_1\\mathbf{q}_1^T + ${eig.l2.toFixed(2)}\\,\\mathbf{q}_2\\mathbf{q}_2^T`}
              explanation={
                st.animMode === 'spectral'
                  ? 'Watch Qᵀ rotate q₁, q₂ onto the axes, Λ stretch along them, and Q rotate back to form A(S¹) with zero shear!'
                  : 'Symmetric matrices NEVER shear: sweep θ and watch Ax pulse emerald right as x crosses eigenvectors ±q₁, ±q₂.'
              }
            />
          }
          hudItems={[
            { label: 'λ₁, λ₂', value: `${eig.l1.toFixed(2)}, ${eig.l2.toFixed(2)}`, accent: 'sky' },
            { label: 'R_A(x) = xᵀAx', value: rayleigh.toFixed(3), accent: nearEigen ? 'emerald' : 'amber' },
            { label: st.animMode === 'spectral' ? 'Stage Qᵀ→Λ→Q' : 'Type', value: st.animMode === 'spectral' ? `${st.spectralT.toFixed(2)} / 3` : eig.kind, accent: eig.kind.includes('SPD') ? 'emerald' : eig.kind.includes('Indefinite') ? 'rose' : 'amber' },
          ]}
          legendItems={[
            { label: 'Unit circle S¹', style: 'dashed' },
            { label: 'Transformed A(S¹)', style: 'sky' },
            { label: 'Eigenvector q₁ ⊥ q₂', style: 'emerald' },
            { label: 'Ax(θ)', style: 'amber' },
          ]}
          draw={({ ctx, toScreen }) => {
            const [oxS, oyS] = toScreen(0, 0)

            // Morphing faint coordinate grid in spectral mode
            if (st.animMode === 'spectral') {
              ctx.save()
              ctx.strokeStyle = 'rgba(88, 196, 221, 0.14)'
              ctx.lineWidth = 1
              for (let k = -3; k <= 3; k++) {
                ctx.beginPath()
                const [p1x, p1y] = toScreen(...applySpectral(k, -3, st.spectralT))
                const [p2x, p2y] = toScreen(...applySpectral(k, 3, st.spectralT))
                ctx.moveTo(p1x, p1y)
                ctx.lineTo(p2x, p2y)
                const [q1x, q1y] = toScreen(...applySpectral(-3, k, st.spectralT))
                const [q2x, q2y] = toScreen(...applySpectral(3, k, st.spectralT))
                ctx.moveTo(q1x, q1y)
                ctx.lineTo(q2x, q2y)
                ctx.stroke()
              }
              ctx.restore()
            }

            // Unit circle
            ctx.save()
            ctx.setLineDash([4, 4])
            ctx.strokeStyle = '#525252'
            ctx.lineWidth = 1.5
            ctx.beginPath()
            for (let i = 0; i <= 96; i++) {
              const t = (i / 96) * Math.PI * 2
              const [sx, sy] = toScreen(Math.cos(t), Math.sin(t))
              if (i === 0) ctx.moveTo(sx, sy)
              else ctx.lineTo(sx, sy)
            }
            ctx.stroke()
            ctx.restore()

            // Image ellipse (live Q^T -> Lambda -> Q morph in spectral mode)
            ctx.save()
            ctx.strokeStyle = '#58C4DD'
            ctx.fillStyle = 'rgba(88, 196, 221, 0.08)'
            ctx.lineWidth = 2.2
            ctx.beginPath()
            for (let i = 0; i <= 128; i++) {
              const t = (i / 128) * Math.PI * 2
              const cx = Math.cos(t)
              const cy = Math.sin(t)
              const [tx, ty] =
                st.animMode === 'spectral'
                  ? applySpectral(cx, cy, st.spectralT)
                  : [st.a * cx + st.b * cy, st.b * cx + st.c * cy]
              const [sx, sy] = toScreen(tx, ty)
              if (i === 0) ctx.moveTo(sx, sy)
              else ctx.lineTo(sx, sy)
            }
            ctx.closePath()
            ctx.fill()
            ctx.stroke()
            ctx.restore()

            // Glowing trail of Ax(θ) in Rayleigh mode
            if (st.animMode === 'rayleigh' && trailRef.current.length > 2) {
              ctx.save()
              for (let i = 1; i < trailRef.current.length; i++) {
                const alpha = (i / trailRef.current.length) * 0.7
                const [x0, y0] = toScreen(trailRef.current[i - 1][0], trailRef.current[i - 1][1])
                const [x1, y1] = toScreen(trailRef.current[i][0], trailRef.current[i][1])
                ctx.strokeStyle = `rgba(244, 208, 63, ${alpha})`
                ctx.lineWidth = 2.6
                ctx.beginPath()
                ctx.moveTo(x0, y0)
                ctx.lineTo(x1, y1)
                ctx.stroke()
              }
              ctx.restore()
            }

            if (st.animMode === 'spectral') {
              const p1 = applySpectral(eig.q1[0], eig.q1[1], st.spectralT)
              const p2 = applySpectral(eig.q2[0], eig.q2[1], st.spectralT)
              const [s1x, s1y] = toScreen(p1[0], p1[1])
              const [s2x, s2y] = toScreen(p2[0], p2[1])
              drawRightAngleMarker(ctx, oxS, oyS, s1x - oxS, s1y - oyS, s2x - oxS, s2y - oyS, '#83C167', 12)
              drawArrow2D(ctx, oxS, oyS, s1x, s1y, '#83C167', 2.8)
              drawArrow2D(ctx, oxS, oyS, s2x, s2y, '#5CD0B3', 2.8)
              drawCanvasTag(ctx, s1x + 8, s1y, 'q₁', '#000000', '#83C167', '#83C167')
              drawCanvasTag(ctx, s2x + 8, s2y, 'q₂', '#000000', '#5CD0B3', '#5CD0B3')
            } else {
              const [q1uX, q1uY] = toScreen(eig.q1[0], eig.q1[1])
              const [q2uX, q2uY] = toScreen(eig.q2[0], eig.q2[1])
              drawRightAngleMarker(ctx, oxS, oyS, q1uX - oxS, q1uY - oyS, q2uX - oxS, q2uY - oyS, '#83C167', 12)

              const [q1x, q1y] = toScreen(eig.q1[0] * eig.l1, eig.q1[1] * eig.l1)
              const [q2x, q2y] = toScreen(eig.q2[0] * eig.l2, eig.q2[1] * eig.l2)
              drawArrow2D(ctx, oxS, oyS, q1x, q1y, '#83C167', 2.4)
              drawArrow2D(ctx, oxS, oyS, q2x, q2y, '#5CD0B3', 2.4)

              const [xS, yS] = toScreen(xx, xy)
              const [axS, ayS] = toScreen(ax, ay)
              if (nearEigen) {
                ctx.save()
                ctx.strokeStyle = '#83C167'
                ctx.lineWidth = 2.4
                ctx.beginPath()
                ctx.arc(axS, ayS, 13, 0, Math.PI * 2)
                ctx.stroke()
                ctx.restore()
              }
              drawArrow2D(ctx, oxS, oyS, xS, yS, '#ffffff', 2.2)
              drawArrow2D(ctx, oxS, oyS, axS, ayS, nearEigen ? '#83C167' : '#F4D03F', 2.8)

              drawCanvasTag(ctx, q1x + 8, q1y, 'λ₁q₁', '#000000', '#83C167', '#83C167')
              drawCanvasTag(ctx, q2x + 8, q2y, 'λ₂q₂', '#000000', '#5CD0B3', '#5CD0B3')
              drawCanvasTag(ctx, axS + 8, ayS - 6, nearEigen ? 'Ax ∥ x!' : 'Ax', '#000000', nearEigen ? '#83C167' : '#F4D03F', nearEigen ? '#83C167' : '#F4D03F')
            }
          }}
        />
      </div>

      {/* Rayleigh quotient meter */}
      <div className="px-4 py-2 border-t border-[#1a1a1a] bg-[#050505] flex flex-wrap items-center gap-3 text-[12px] font-mono-num">
        <span className="text-[#8a8a8a]">
          λ₂ = <strong className="text-[#5CD0B3]">{eig.l2.toFixed(2)}</strong>
        </span>
        <div className="relative flex-1 min-w-[140px] h-2 rounded-full bg-[#1a1a1a]">
          <div
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-[#F4D03F] border-2 border-black"
            style={{
              left: `${
                Math.abs(eig.l1 - eig.l2) < 1e-6
                  ? 50
                  : Math.max(0, Math.min(100, ((rayleigh - eig.l2) / (eig.l1 - eig.l2)) * 100))
              }%`,
            }}
          />
        </div>
        <span className="text-[#8a8a8a]">
          λ₁ = <strong className="text-[#83C167]">{eig.l1.toFixed(2)}</strong>
        </span>
      </div>
    </div>
  )
}

const SpecControls: React.FC = () => {
  const st = useSpecStore()

  return (
    <div className="space-y-3.5">
      <div className="grid grid-cols-2 gap-1 p-0.5 rounded border border-[#222222] bg-[#060606]">
        {([
          ['rayleigh', 'Rayleigh Sweep'],
          ['spectral', 'Qᵀ → Λ → Q'],
        ] as const).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => st.setField({ animMode: id, spectralT: id === 'spectral' ? 0 : 3 })}
            className="h-8 rounded-sm text-[12px] font-medium cursor-pointer"
            style={{
              backgroundColor: st.animMode === id ? '#1f1f1f' : 'transparent',
              color: st.animMode === id ? '#ffffff' : '#8a8a8a',
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        {[
          { label: 'SPD Ellipse', a: 2.2, b: 0.9, c: 1.1 },
          { label: 'Indefinite', a: 1.6, b: 1.2, c: -0.9 },
          { label: 'Projector', a: 0.5, b: 0.5, c: 0.5 },
          { label: 'Negative Def', a: -2.0, b: 0.6, c: -1.2 },
        ].map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => st.setField({ a: p.a, b: p.b, c: p.c })}
            className="h-8 px-2 rounded border border-[#242424] bg-[#080808] hover:border-[#444444] text-[12px] text-[#e5e5e5] cursor-pointer"
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="space-y-2.5">
        <ScrubbableNumberInput latexLabel={'a_{11}'} value={st.a} onChange={(v) => st.setField({ a: v })} step={0.1} min={-3} max={3} precision={1} />
        <ScrubbableNumberInput latexLabel={'a_{12}=a_{21}'} value={st.b} onChange={(v) => st.setField({ b: v })} step={0.1} min={-3} max={3} precision={1} />
        <ScrubbableNumberInput latexLabel={'a_{22}'} value={st.c} onChange={(v) => st.setField({ c: v })} step={0.1} min={-3} max={3} precision={1} />
        {st.animMode === 'rayleigh' ? (
          <ScrubbableNumberInput latexLabel={'\\theta^\\circ'} value={st.thetaDeg} onChange={(v) => st.setField({ thetaDeg: v })} step={2} min={0} max={360} precision={0} />
        ) : (
          <ScrubbableNumberInput latexLabel={'\\text{Stage } Q^T\\Lambda Q'} value={st.spectralT} onChange={(v) => st.setField({ spectralT: v })} step={0.05} min={0} max={3} precision={2} />
        )}
      </div>

      <div className="p-3 rounded border border-[#1f1f1f] bg-[#060606] text-[12px] text-[#a3a3a3] space-y-1.5">
        <div className="text-white font-medium">Rayleigh quotient bound</div>
        <div className="overflow-x-auto">
          <KaTeXBlock math={'\\lambda_{\\min} \\le \\frac{\\mathbf{x}^T A \\mathbf{x}}{\\mathbf{x}^T\\mathbf{x}} \\le \\lambda_{\\max}'} throttleMs={0} />
        </div>
        <p className="leading-snug">
          Sweep θ until x(θ) aligns with q₁ (or q₂) to hit the exact maximum (or minimum) of the quadratic form.
        </p>
      </div>
    </div>
  )
}

export const SpectralOrthogonalDiagModule: MathModuleContract = {
  id: 'spectral-orthogonal-diag',
  courseCode: 'MI1141E',
  title: 'Spectral Theorem, Orthogonal Diagonalization & Rayleigh Quotient',
  kind: 'visual',
  beginnerSummary:
    'Every real symmetric matrix has real eigenvalues and an orthonormal eigenbasis Q. Geometrically, A simply stretches along two perpendicular axes q₁ ⊥ q₂ — rotate x(θ) around the unit circle to watch the Rayleigh quotient xᵀAx sweep strictly between λ₂ and λ₁.',
  formulaAnatomy: {
    title: 'Real Spectral Decomposition',
    fullLatex: 'A = Q\\Lambda Q^T = \\sum_{i=1}^{n} \\lambda_i\\,\\mathbf{q}_i\\mathbf{q}_i^T',
    terms: [
      { id: 'sp-q', latex: 'Q', color: 'green', label: 'Orthogonal eigenbasis', meaning: 'Columns q₁,…,qₙ satisfy QᵀQ = I.' },
      { id: 'sp-lam', latex: '\\Lambda', color: 'blue', label: 'Real eigenvalues', meaning: 'Diagonal stretch factors; signs determine definiteness.' },
      { id: 'sp-r', latex: '\\mathbf{x}^TA\\mathbf{x}', color: 'yellow', label: 'Rayleigh quotient', meaning: 'Always bounded between λ_min and λ_max on the unit sphere.' },
    ],
  },
  workedDerivations: [
    {
      title: 'Why eigenvectors for distinct eigenvalues are orthogonal',
      latex: '\\lambda_1 \\langle \\mathbf{q}_1, \\mathbf{q}_2 \\rangle = \\langle A\\mathbf{q}_1, \\mathbf{q}_2 \\rangle = \\langle \\mathbf{q}_1, A\\mathbf{q}_2 \\rangle = \\lambda_2 \\langle \\mathbf{q}_1, \\mathbf{q}_2 \\rangle',
      explanation: 'Since λ₁ ≠ λ₂, subtracting gives (λ₁ − λ₂)⟨q₁, q₂⟩ = 0, forcing ⟨q₁, q₂⟩ = 0.',
    },
    {
      title: 'Rank-1 spectral expansion of a symmetric matrix',
      latex: 'A = \\lambda_1 (\\mathbf{q}_1\\mathbf{q}_1^T) + \\lambda_2 (\\mathbf{q}_2\\mathbf{q}_2^T)',
      explanation: 'Each term projects onto one eigendirection qᵢ and scales it by λᵢ.',
    },
  ],
  guidedSteps: [
    { id: 'sp-g1', prompt: 'Rotate θ until Ax lines up with white vector x.', hint: 'At that angle, x is an eigenvector and R_A(x) equals λ₁ or λ₂.' },
    { id: 'sp-g2', prompt: 'Click Indefinite and notice λ₁ > 0, λ₂ < 0.', hint: 'The matrix stretches along q₁ while flipping across q₂.' },
    { id: 'sp-g3', prompt: 'Click Projector to get eigenvalues 1 and 0.', hint: 'Every orthogonal projection matrix is symmetric with spectrum {0, 1}.' },
  ],
  glossary: [
    { term: 'Spectral theorem', symbol: 'A = Q\\Lambda Q^T', plainEnglish: 'Every real symmetric matrix is orthogonally diagonalizable over ℝ.' },
    { term: 'Orthogonal matrix', symbol: 'Q^TQ = I', plainEnglish: 'Preserves lengths, angles, and inner products.' },
    { term: 'Rayleigh quotient', symbol: 'R_A(x)', plainEnglish: 'Measures the stretch/energy of A along direction x.' },
    { term: 'Positive definite', symbol: 'x^TAx > 0', plainEnglish: 'All eigenvalues are strictly positive; level curves are ellipses.' },
  ],
  theoryLatex: [
    'A = A^T \\in \\mathbb{R}^{n\\times n} \\implies \\exists\\, Q \\in O(n):\\; A = Q\\Lambda Q^T',
    '\\lambda_{\\min} = \\min_{\\|\\mathbf{x}\\|=1} \\mathbf{x}^T A \\mathbf{x}, \\qquad \\lambda_{\\max} = \\max_{\\|\\mathbf{x}\\|=1} \\mathbf{x}^T A \\mathbf{x}',
  ],
  hypotheses: [
    'Requires symmetry (A = Aᵀ) over ℝ (or Hermitian A = A* over ℂ).',
    'Repeated eigenvalues still yield orthogonal eigenvectors by running Gram–Schmidt inside each eigenspace.',
    'All principal minors positive ⇔ all eigenvalues positive ⇔ A is SPD.',
  ],
  CanvasComponent: SpecCanvas,
  ControlsComponent: SpecControls,
}
