import React, { useEffect, useMemo, useRef, useState } from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { GraphFormulaCard } from '../../components/primitives/GraphFormulaCard'
import { drawArrow2D, drawCanvasTag } from '../../components/primitives/canvasAnnotations'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import { easeInOutCubic, prefersReducedMotion } from '../../utils/tween'

interface BilinearState {
  a: number
  b: number
  c: number
  p11: number
  p12: number
  p21: number
  p22: number
  applyCongruence: boolean
  viewMode: 'canonical' | 'congruence'
  rotT: number
  setField: (patch: Partial<BilinearState>) => void
}

export const useBilinearStore = create<BilinearState>((set) => ({
  a: 1.5,
  b: 0.8,
  c: -0.5,
  p11: 1.0,
  p12: 0.4,
  p21: 0.0,
  p22: 1.0,
  applyCongruence: false,
  viewMode: 'canonical',
  rotT: 0,
  setField: (patch) => set(patch),
}))

export function computeInertia(a: number, b: number, c: number) {
  const tr = a + c
  const disc = Math.sqrt((a - c) ** 2 + 4 * b * b)
  const l1 = 0.5 * (tr + disc)
  const l2 = 0.5 * (tr - disc)
  const eps = 1e-4
  let pos = 0
  let neg = 0
  let zero = 0
  for (const l of [l1, l2]) {
    if (l > eps) pos++
    else if (l < -eps) neg++
    else zero++
  }
  return { l1, l2, pos, neg, zero, rank: pos + neg, sig: `(${pos}, ${neg}, ${zero})` }
}

function classifyQuadratic(a: number, b: number, c: number) {
  const d1 = a
  const d2 = a * c - b * b
  const inA = computeInertia(a, b, c)
  const eps = 1e-4
  let defType = 'Indefinite'
  let conic = 'Hyperbola'
  if (inA.pos === 2) {
    defType = 'Positive definite'
    conic = 'Ellipse'
  } else if (inA.neg === 2) {
    defType = 'Negative definite'
    conic = 'Imaginary / ellipse (−)'
  } else if (inA.zero === 2) {
    defType = 'Zero form'
    conic = 'Entire plane'
  } else if (inA.zero === 1) {
    defType = inA.pos === 1 ? 'Positive semidefinite' : 'Negative semidefinite'
    conic = 'Parallel lines'
  }
  const thetaStar = Math.abs(b) > eps ? 0.5 * Math.atan2(2 * b, a - c) : 0
  return { d1, d2, defType, conic, thetaStar, ...inA }
}

const BilinearCanvas: React.FC = () => {
  const st = useBilinearStore()
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [congT, setCongT] = useState(st.applyCongruence ? 1 : 0)
  const dirRef = useRef(1)
  const congRafRef = useRef(0)

  const detP = st.p11 * st.p22 - st.p12 * st.p21
  const invertibleP = Math.abs(detP) > 0.05

  // Smooth canonical rotation animation (0 -> 1 -> 0)
  useEffect(() => {
    if (!playing) return
    if (prefersReducedMotion()) {
      setPlaying(false)
      return
    }
    let raf = 0
    let last = performance.now()
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const cur = useBilinearStore.getState()
      let next = cur.rotT + dirRef.current * dt * 0.58 * speed
      if (next >= 1) {
        next = 1
        dirRef.current = -1
      } else if (next <= 0) {
        next = 0
        dirRef.current = 1
      }
      cur.setField({ rotT: Number(next.toFixed(3)) })
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [playing, speed])

  // Smooth congruence morph when toggling A <-> P^T A P
  useEffect(() => {
    cancelAnimationFrame(congRafRef.current)
    const target = st.applyCongruence ? 1 : 0
    const startVal = congT
    if (Math.abs(target - startVal) < 0.01) return
    if (prefersReducedMotion()) {
      setCongT(target)
      return
    }
    const startTime = performance.now()
    const dur = 480
    const step = (now: number) => {
      const raw = Math.min(1, (now - startTime) / dur)
      setCongT(startVal + (target - startVal) * easeInOutCubic(raw))
      if (raw < 1) {
        congRafRef.current = requestAnimationFrame(step)
      }
    }
    congRafRef.current = requestAnimationFrame(step)
    return () => cancelAnimationFrame(congRafRef.current)
  }, [st.applyCongruence])

  const clsA = useMemo(() => classifyQuadratic(st.a, st.b, st.c), [st.a, st.b, st.c])

  // Interpolated congruence matrix P(t) = (1 - t)I + tP
  const active = useMemo(() => {
    if (st.viewMode === 'canonical') {
      const ang = -st.rotT * clsA.thetaStar
      const cs = Math.cos(ang)
      const sn = Math.sin(ang)
      // Rotate coordinates by ang: Q_rot = R(-ang)^T A R(-ang) so level curves align at rotT = 1
      const cInv = Math.cos(-ang)
      const sInv = Math.sin(-ang)
      const r11 = st.a * cInv + st.b * sInv
      const r12 = -st.a * sInv + st.b * cInv
      const r21 = st.b * cInv + st.c * sInv
      const r22 = -st.b * sInv + st.c * cInv
      return {
        a: cInv * r11 + sInv * r21,
        b: cInv * r12 + sInv * r22,
        c: -sInv * r12 + cInv * r22,
        axisAngle: clsA.thetaStar * (1 - st.rotT),
        cs,
        sn,
      }
    }
    const m11 = 1 + (st.p11 - 1) * congT
    const m12 = st.p12 * congT
    const m21 = st.p21 * congT
    const m22 = 1 + (st.p22 - 1) * congT
    const a11 = st.a * m11 + st.b * m21
    const a12 = st.a * m12 + st.b * m22
    const a21 = st.b * m11 + st.c * m21
    const a22 = st.b * m12 + st.c * m22
    return {
      a: m11 * a11 + m21 * a21,
      b: m11 * a12 + m21 * a22,
      c: m12 * a12 + m22 * a22,
      axisAngle: 0,
      cs: 1,
      sn: 0,
    }
  }, [st.viewMode, st.rotT, st.a, st.b, st.c, st.p11, st.p12, st.p21, st.p22, congT, clsA.thetaStar])

  // B = P^T A P (target matrix)
  const B = useMemo(() => {
    const a11 = st.a * st.p11 + st.b * st.p21
    const a12 = st.a * st.p12 + st.b * st.p22
    const a21 = st.b * st.p11 + st.c * st.p21
    const a22 = st.b * st.p12 + st.c * st.p22
    return {
      a: st.p11 * a11 + st.p21 * a21,
      b: st.p11 * a12 + st.p21 * a22,
      c: st.p12 * a12 + st.p22 * a22,
    }
  }, [st.a, st.b, st.c, st.p11, st.p12, st.p21, st.p22])

  const inA = computeInertia(st.a, st.b, st.c)
  const inB = computeInertia(B.a, B.b, B.c)
  const lagrangeText = useMemo(() => {
    if (Math.abs(st.a) > 1e-4) {
      const k = st.b / st.a
      const rem = st.c - (st.b * st.b) / st.a
      return `${st.a.toFixed(1)}\\bigl(x ${k >= 0 ? '+' : '-'} ${Math.abs(k).toFixed(2)}y\\bigr)^2 ${rem >= 0 ? '+' : '-'} ${Math.abs(rem).toFixed(2)}y^2`
    }
    return `${(2 * st.b).toFixed(1)}xy + ${st.c.toFixed(1)}y^2`
  }, [st.a, st.b, st.c])

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="flex-1 min-h-[320px]">
        <PlotCanvas2D
          initialScale={64}
          animation={{
            playing,
            onToggle: () => {
              if (st.viewMode !== 'canonical') st.setField({ viewMode: 'canonical' })
              setPlaying((p) => !p)
            },
            speed,
            onCycleSpeed: () => setSpeed((v) => (v === 0.5 ? 1 : v === 1 ? 2 : 0.5)),
            label: 'Diagonalize',
          }}
          topLeftBanner={
            <GraphFormulaCard
              latex={
                st.viewMode === 'congruence'
                  ? `P^T A P = \\begin{pmatrix}${active.a.toFixed(2)}&${active.b.toFixed(2)}\\\\${active.b.toFixed(2)}&${active.c.toFixed(2)}\\end{pmatrix}`
                  : `q(u,v) = ${active.a.toFixed(2)}u^2 ${active.b >= 0 ? '+' : '-'} ${Math.abs(2 * active.b).toFixed(2)}uv ${active.c >= 0 ? '+' : '-'} ${Math.abs(active.c).toFixed(2)}v^2`
              }
              explanation={
                st.viewMode === 'canonical'
                  ? 'Press Diagonalize to rotate the conic onto its principal axes — watch the 2buv cross term drop cleanly to zero!'
                  : 'Sky satisfies q = +1, red q = −1, gold null cone q = 0. Sylvester’s Law locks (p, q, r) under every invertible P.'
              }
            />
          }
          hudItems={[
            { label: 'Δ₁, Δ₂', value: `${clsA.d1.toFixed(2)}, ${clsA.d2.toFixed(2)}`, accent: clsA.d1 > 0 && clsA.d2 > 0 ? 'emerald' : clsA.d2 < 0 ? 'rose' : 'amber' },
            { label: 'Type', value: clsA.defType, accent: clsA.defType.includes('Positive definite') ? 'emerald' : clsA.defType.includes('Indefinite') ? 'rose' : 'amber' },
            { label: 'Conic', value: clsA.conic, accent: 'sky' },
            { label: 'Inertia', value: st.viewMode === 'congruence' ? inB.sig : inA.sig, accent: invertibleP ? 'emerald' : 'rose' },
          ]}
          legendItems={[
            { label: 'q(x) = +1', style: 'sky' },
            { label: 'q(x) = −1', style: 'rose' },
            { label: 'Null cone q = 0', style: 'amber' },
            ...(st.viewMode === 'canonical' ? [{ label: 'Principal axes', style: 'emerald' as const }] : []),
          ]}
          draw={({ ctx, width, height, toScreen, toWorld }) => {
            const [wxMin, wyMax] = toWorld(0, 0)
            const [wxMax, wyMin] = toWorld(width, height)
            const step = Math.max(4, Math.floor(Math.min(width, height) / 110))
            const imgW = Math.ceil(width / step)
            const imgH = Math.ceil(height / step)
            for (let iy = 0; iy < imgH; iy++) {
              const sy = iy * step
              const wy = wyMax - (sy / height) * (wyMax - wyMin)
              for (let ix = 0; ix < imgW; ix++) {
                const sx = ix * step
                const wx = wxMin + (sx / width) * (wxMax - wxMin)
                const q = active.a * wx * wx + 2 * active.b * wx * wy + active.c * wy * wy
                if (Math.abs(q) < 0.08) {
                  ctx.fillStyle = 'rgba(244, 208, 63, 0.55)'
                  ctx.fillRect(sx, sy, step, step)
                } else if (Math.abs(q - 1) < 0.14 || Math.abs(q - 2.5) < 0.18) {
                  ctx.fillStyle = 'rgba(88, 196, 221, 0.72)'
                  ctx.fillRect(sx, sy, step, step)
                } else if (Math.abs(q + 1) < 0.14 || Math.abs(q + 2.5) < 0.18) {
                  ctx.fillStyle = 'rgba(252, 98, 85, 0.72)'
                  ctx.fillRect(sx, sy, step, step)
                } else if (q > 0) {
                  ctx.fillStyle = `rgba(88, 196, 221, ${Math.min(0.14, 0.03 + q * 0.015)})`
                  ctx.fillRect(sx, sy, step, step)
                } else {
                  ctx.fillStyle = `rgba(252, 98, 85, ${Math.min(0.14, 0.03 + Math.abs(q) * 0.015)})`
                  ctx.fillRect(sx, sy, step, step)
                }
              }
            }

            const [ox, oy] = toScreen(0, 0)
            if (st.viewMode === 'canonical') {
              const ux = Math.cos(active.axisAngle)
              const uy = Math.sin(active.axisAngle)
              const [a1x, a1y] = toScreen(-ux * 3.5, -uy * 3.5)
              const [a2x, a2y] = toScreen(ux * 3.5, uy * 3.5)
              const [b1x, b1y] = toScreen(uy * 3.5, -ux * 3.5)
              const [b2x, b2y] = toScreen(-uy * 3.5, ux * 3.5)
              ctx.save()
              ctx.setLineDash([6, 4])
              ctx.strokeStyle = '#83C167'
              ctx.lineWidth = 1.6
              ctx.beginPath()
              ctx.moveTo(a1x, a1y)
              ctx.lineTo(a2x, a2y)
              ctx.moveTo(b1x, b1y)
              ctx.lineTo(b2x, b2y)
              ctx.stroke()
              ctx.restore()
              const [e1x, e1y] = toScreen(ux * 1.8, uy * 1.8)
              drawArrow2D(ctx, ox, oy, e1x, e1y, '#83C167', 2.2)
              drawCanvasTag(ctx, e1x + 8, e1y - 4, `λ₁=${clsA.l1.toFixed(1)}`, '#000000', '#83C167', '#83C167')
            }

            ctx.beginPath()
            ctx.arc(ox, oy, 4, 0, Math.PI * 2)
            ctx.fillStyle = '#F4D03F'
            ctx.fill()
          }}
        />
      </div>

      <div className="px-4 py-2 border-t border-[#1a1a1a] bg-[#050505] flex flex-wrap items-center justify-between gap-2 text-[12px] font-mono-num">
        <span className="text-[#a3a3a3] flex items-center gap-2">
          <span>Lagrange squares:</span>
          <KaTeXBlock math={lagrangeText} throttleMs={0} />
        </span>
        <span className={invertibleP && inA.sig === inB.sig ? 'text-[#83C167]' : 'text-[#FC6255]'}>
          {invertibleP ? `Inertia ${inA.sig} preserved` : 'Singular P — invalid!'}
        </span>
      </div>
    </div>
  )
}

const BilinearControls: React.FC = () => {
  const st = useBilinearStore()

  return (
    <div className="space-y-3.5">
      <div className="grid grid-cols-2 gap-1 p-0.5 rounded border border-[#222222] bg-[#060606]">
        <button
          type="button"
          onClick={() => st.setField({ viewMode: 'canonical', applyCongruence: false })}
          className="h-8 rounded-sm text-[12px] font-medium cursor-pointer"
          style={{
            backgroundColor: st.viewMode === 'canonical' ? '#1f1f1f' : 'transparent',
            color: st.viewMode === 'canonical' ? '#ffffff' : '#8a8a8a',
          }}
        >
          Principal axes
        </button>
        <button
          type="button"
          onClick={() => st.setField({ viewMode: 'congruence' })}
          className="h-8 rounded-sm text-[12px] font-medium cursor-pointer"
          style={{
            backgroundColor: st.viewMode === 'congruence' ? '#1f1f1f' : 'transparent',
            color: st.viewMode === 'congruence' ? '#ffffff' : '#8a8a8a',
          }}
        >
          Congruence PᵀAP
        </button>
      </div>

      {st.viewMode === 'canonical' ? (
        <ScrubbableNumberInput
          latexLabel={'\\text{Rotation progress } t'}
          value={st.rotT}
          onChange={(v) => st.setField({ rotT: v })}
          step={0.05}
          min={0}
          max={1}
          precision={2}
        />
      ) : (
        <div className="grid grid-cols-2 gap-1 p-0.5 rounded border border-[#222222] bg-[#060606]">
          <button
            type="button"
            onClick={() => st.setField({ applyCongruence: false })}
            className="h-7 rounded-sm text-[11.5px] font-medium cursor-pointer"
            style={{
              backgroundColor: !st.applyCongruence ? '#1f1f1f' : 'transparent',
              color: !st.applyCongruence ? '#ffffff' : '#8a8a8a',
            }}
          >
            Original A
          </button>
          <button
            type="button"
            onClick={() => st.setField({ applyCongruence: true })}
            className="h-7 rounded-sm text-[11.5px] font-medium cursor-pointer"
            style={{
              backgroundColor: st.applyCongruence ? '#1f1f1f' : 'transparent',
              color: st.applyCongruence ? '#ffffff' : '#8a8a8a',
            }}
          >
            Morphed PᵀAP
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-1.5">
        {[
          { label: 'Ellipse (PD)', a: 2, b: 0.5, c: 1.4 },
          { label: 'Hyperbola (Indef)', a: 1.5, b: 0.8, c: -0.5 },
          { label: 'Neg Def (ND)', a: -1.8, b: 0.4, c: -1.2 },
          { label: 'Parallel lines', a: 1, b: 1, c: 1 },
        ].map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => st.setField({ a: p.a, b: p.b, c: p.c })}
            className="h-8 px-2 rounded border border-[#242424] bg-[#080808] hover:border-[#444444] text-[11.5px] text-[#e5e5e5] cursor-pointer truncate"
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="space-y-2 pt-2 border-t border-[#1a1a1a]">
        <div className="text-[12px] text-[#58C4DD]">Symmetric form A</div>
        <ScrubbableNumberInput latexLabel={'a_{11}'} value={st.a} onChange={(v) => st.setField({ a: v })} step={0.1} min={-3} max={3} precision={1} />
        <ScrubbableNumberInput latexLabel={'a_{12}'} value={st.b} onChange={(v) => st.setField({ b: v })} step={0.1} min={-3} max={3} precision={1} />
        <ScrubbableNumberInput latexLabel={'a_{22}'} value={st.c} onChange={(v) => st.setField({ c: v })} step={0.1} min={-3} max={3} precision={1} />
      </div>

      {st.viewMode === 'congruence' && (
        <div className="space-y-2 pt-2 border-t border-[#1a1a1a]">
          <div className="text-[12px] text-[#83C167]">Change of basis P</div>
          <div className="grid grid-cols-2 gap-1.5">
            <ScrubbableNumberInput latexLabel={'p_{11}'} value={st.p11} onChange={(v) => st.setField({ p11: v })} step={0.1} min={-2.5} max={2.5} precision={1} />
            <ScrubbableNumberInput latexLabel={'p_{12}'} value={st.p12} onChange={(v) => st.setField({ p12: v })} step={0.1} min={-2.5} max={2.5} precision={1} />
            <ScrubbableNumberInput latexLabel={'p_{21}'} value={st.p21} onChange={(v) => st.setField({ p21: v })} step={0.1} min={-2.5} max={2.5} precision={1} />
            <ScrubbableNumberInput latexLabel={'p_{22}'} value={st.p22} onChange={(v) => st.setField({ p22: v })} step={0.1} min={-2.5} max={2.5} precision={1} />
          </div>
        </div>
      )}
    </div>
  )
}

export const BilinearFormsInertiaModule: MathModuleContract = {
  id: 'bilinear-forms-inertia',
  courseCode: 'MI1141E',
  title: 'Quadratic Forms, Sylvester’s Criterion & Conics',
  kind: 'visual',
  beginnerSummary:
    'In HUST Linear Algebra Chapter 5, every real quadratic form q(x, y) = ax² + 2bxy + cy² reduces to canonical form either by completing the square (Lagrange) or by orthogonal rotation to its principal axes. Sylvester’s leading principal minors Δ₁, Δ₂ classify ellipses, hyperbolas, and definiteness instantly.',
  formulaAnatomy: {
    title: 'Quadratic Form & Sylvester’s Criterion',
    fullLatex: 'q(\\mathbf{x}) = \\mathbf{x}^T A \\mathbf{x} \\xrightarrow{\\mathbf{x}=Q\\mathbf{u}} \\lambda_1 u^2 + \\lambda_2 v^2',
    terms: [
      { id: 'bf-a', latex: 'A = A^T', color: 'blue', label: 'Symmetric matrix', meaning: 'Encodes q(x,y) = ax² + 2bxy + cy² with off-diagonal entry b.' },
      { id: 'bf-d', latex: '\\Delta_k > 0', color: 'green', label: 'Leading principal minors', meaning: 'Δ₁ = a and Δ₂ = ac − b² classify positive definiteness.' },
      { id: 'bf-sig', latex: '(p,q,r)', color: 'yellow', label: 'Inertia / Signature', meaning: 'Invariant counts of +, −, and 0 signs under any invertible PᵀAP.' },
    ],
  },
  workedDerivations: [
    {
      title: 'Why quadratic forms change by PᵀAP',
      latex: '\\mathbf{x} = P\\mathbf{y} \\implies \\mathbf{x}^T A \\mathbf{x} = \\mathbf{y}^T (P^T A P)\\mathbf{y}',
      explanation: 'Orthogonal Q gives diagonal λ₁u² + λ₂v²; general invertible P preserves signature (p, q, r).',
    },
    {
      title: 'Sylvester’s Criterion (MI1141E Ch. 5)',
      latex: 'q \\text{ positive definite} \\iff \\Delta_1 > 0,\\; \\Delta_2 > 0,\\; \\dots,\\; \\Delta_n > 0',
      explanation: 'For negative definiteness, the signs alternate: Δ₁ < 0, Δ₂ > 0, Δ₃ < 0, …',
    },
  ],
  guidedSteps: [
    { id: 'bf-g1', prompt: 'Press Diagonalize to rotate the tilted conic onto its principal axes.', hint: 'Watch the cross term 2buv vanish at t = 1.' },
    { id: 'bf-g2', prompt: 'Switch between Ellipse (PD), Hyperbola (Indef), and Parallel lines.', hint: 'Compare the leading minors Δ₁, Δ₂ with the conic geometry.' },
    { id: 'bf-g3', prompt: 'Open Congruence PᵀAP and toggle Original A ↔ Morphed PᵀAP.', hint: 'The curves shear smoothly while signature (p, q, r) stays locked.' },
  ],
  glossary: [
    { term: 'Quadratic form', symbol: 'q(x) = x^TAx', plainEnglish: 'Homogeneous degree-2 polynomial encoded by a symmetric matrix.' },
    { term: 'Sylvester’s criterion', symbol: '\\Delta_k > 0', plainEnglish: 'Leading principal minor test for positive/negative definiteness.' },
    { term: 'Canonical form', symbol: '\\lambda_1 u^2 + \\lambda_2 v^2', plainEnglish: 'Cross-term-free form exposing the conic’s true geometry.' },
  ],
  theoryLatex: [
    'q(\\mathbf{x}) = \\mathbf{x}^T A \\mathbf{x} \\succ 0 \\iff \\Delta_1 > 0, \\Delta_2 > 0, \\dots, \\Delta_n > 0',
    'B = P^T A P \\;(\\det P \\ne 0) \\implies (p_B, q_B, r_B) = (p_A, q_A, r_A)',
  ],
  hypotheses: [
    'Always symmetrize the matrix representation so a₁₂ = a₂₁ = (coeff of xy) / 2.',
    'Lagrange’s completion of squares finds canonical signs without solving for eigenvalues.',
  ],
  CanvasComponent: BilinearCanvas,
  ControlsComponent: BilinearControls,
}
