import React, { useEffect, useRef, useState } from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { GraphFormulaCard } from '../../components/primitives/GraphFormulaCard'
import { drawArrow2D, drawCanvasTag, drawRightAngleMarker } from '../../components/primitives/canvasAnnotations'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import { easeInOutCubic, prefersReducedMotion } from '../../utils/tween'

interface OgState {
  thetaDeg: number
  isReflection: boolean
  setField: (patch: Partial<OgState>) => void
}

export const useOgStore = create<OgState>((set) => ({
  thetaDeg: 40,
  isReflection: false,
  setField: (patch) => set(patch),
}))

const OgCanvas: React.FC = () => {
  const st = useOgStore()
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [flipScale, setFlipScale] = useState(st.isReflection ? -1 : 1)
  const flipRafRef = useRef(0)

  // Continuous rotation sweep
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
      const cur = useOgStore.getState().thetaDeg
      const next = (cur + dt * 42 * speed) % 360
      useOgStore.getState().setField({ thetaDeg: Math.round(next * 10) / 10 })
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [playing, speed])

  // Smooth fold animation (+1 -> 0 -> -1) across mirror axis when toggling reflection
  useEffect(() => {
    cancelAnimationFrame(flipRafRef.current)
    const target = st.isReflection ? -1 : 1
    const startVal = flipScale
    if (Math.abs(target - startVal) < 0.01) return
    if (prefersReducedMotion()) {
      setFlipScale(target)
      return
    }
    const startTime = performance.now()
    const dur = 460
    const step = (now: number) => {
      const raw = Math.min(1, (now - startTime) / dur)
      setFlipScale(startVal + (target - startVal) * easeInOutCubic(raw))
      if (raw < 1) {
        flipRafRef.current = requestAnimationFrame(step)
      }
    }
    flipRafRef.current = requestAnimationFrame(step)
    return () => cancelAnimationFrame(flipRafRef.current)
  }, [st.isReflection])

  const th = (st.thetaDeg * Math.PI) / 180
  const c = Math.cos(th)
  const s = Math.sin(th)
  const q1: [number, number] = [c, s]
  const q2: [number, number] = st.isReflection ? [s, -c] : [-s, c]
  const det = st.isReflection ? -1 : 1

  // Animated visual basis columns interpolating smoothly across the mirror axis
  const visQ2: [number, number] = (() => {
    if (Math.abs(flipScale - (st.isReflection ? -1 : 1)) < 0.01) return q2
    const rotQ2: [number, number] = [-s, c]
    const refQ2: [number, number] = [s, -c]
    const alpha = (1 - flipScale) / 2
    return [
      rotQ2[0] + (refQ2[0] - rotQ2[0]) * alpha,
      rotQ2[1] + (refQ2[1] - rotQ2[1]) * alpha,
    ]
  })()

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="flex-1 min-h-[320px]">
        <PlotCanvas2D
          initialScale={82}
          animation={{
            playing,
            onToggle: () => setPlaying((p) => !p),
            speed,
            onCycleSpeed: () => setSpeed((v) => (v === 0.5 ? 1 : v === 1 ? 2 : 0.5)),
            label: 'Sweep θ',
          }}
          topLeftBanner={
            <GraphFormulaCard
              latex={
                st.isReflection
                  ? `Q = \\begin{pmatrix}${c.toFixed(2)} & ${s.toFixed(2)}\\\\${s.toFixed(2)} & ${(-c).toFixed(2)}\\end{pmatrix},\\; \\det Q = -1`
                  : `Q = \\begin{pmatrix}${c.toFixed(2)} & ${(-s).toFixed(2)}\\\\${s.toFixed(2)} & ${c.toFixed(2)}\\end{pmatrix},\\; \\det Q = +1`
              }
              explanation="Every orthogonal matrix satisfies QᵀQ = I, preserving lengths, angles, and |det Q| = 1. Watch the F-flag stay upright under rotation and mirror-flip under reflection!"
            />
          }
          hudItems={[
            { label: 'det(Q)', value: det > 0 ? '+1 (Rotation)' : '−1 (Reflection)', accent: det > 0 ? 'emerald' : 'rose' },
            { label: '‖q₁‖, ‖q₂‖', value: '1.00, 1.00', accent: 'sky' },
            { label: 'q₁ · q₂', value: '0.00', accent: 'emerald' },
            { label: 'Real λ', value: st.isReflection ? '+1, −1' : th % (2 * Math.PI) < 0.05 ? '+1' : 'None (complex)', accent: 'amber' },
          ]}
          legendItems={[
            { label: 'Reference square + F-flag', style: 'dashed' },
            { label: 'q₁ = Qî', style: 'sky' },
            { label: 'q₂ = Qĵ', style: st.isReflection ? 'rose' : 'emerald' },
            ...(st.isReflection ? [{ label: 'Mirror axis (λ = +1)', style: 'amber' as const }] : []),
          ]}
          draw={({ ctx, toScreen }) => {
            const [ox, oy] = toScreen(0, 0)
            // Unit circle
            ctx.save()
            ctx.strokeStyle = '#333333'
            ctx.lineWidth = 1.2
            ctx.beginPath()
            for (let i = 0; i <= 96; i++) {
              const t = (i / 96) * Math.PI * 2
              const [sx, sy] = toScreen(Math.cos(t), Math.sin(t))
              if (i === 0) ctx.moveTo(sx, sy)
              else ctx.lineTo(sx, sy)
            }
            ctx.stroke()

            // Glowing swept angle arc from +x axis to theta
            ctx.strokeStyle = st.isReflection ? 'rgba(252,98,85,0.55)' : 'rgba(244,208,63,0.65)'
            ctx.lineWidth = 2.2
            ctx.beginPath()
            const arcSteps = Math.max(8, Math.round(Math.abs(st.thetaDeg) / 4))
            for (let i = 0; i <= arcSteps; i++) {
              const ang = (i / arcSteps) * th
              const [sx, sy] = toScreen(0.45 * Math.cos(ang), 0.45 * Math.sin(ang))
              if (i === 0) ctx.moveTo(sx, sy)
              else ctx.lineTo(sx, sy)
            }
            ctx.stroke()

            // Original unit square
            ctx.setLineDash([4, 4])
            ctx.strokeStyle = '#525252'
            const sq0: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]]
            ctx.beginPath()
            sq0.forEach(([x, y], i) => {
              const [sx, sy] = toScreen(x, y)
              if (i === 0) ctx.moveTo(sx, sy)
              else ctx.lineTo(sx, sy)
            })
            ctx.stroke()

            // Reference asymmetric F-flag inside unit square
            const fStrokes: [[number, number], [number, number]][] = [
              [[0.25, 0.2], [0.25, 0.82]],
              [[0.25, 0.82], [0.72, 0.82]],
              [[0.25, 0.54], [0.58, 0.54]],
            ]
            ctx.strokeStyle = '#525252'
            ctx.lineWidth = 1.6
            fStrokes.forEach(([a, b]) => {
              const [ax, ay] = toScreen(a[0], a[1])
              const [bx, by] = toScreen(b[0], b[1])
              ctx.beginPath()
              ctx.moveTo(ax, ay)
              ctx.lineTo(bx, by)
              ctx.stroke()
            })
            ctx.restore()

            // Mirror axis (eigenspace lambda = +1) when reflecting
            if (st.isReflection) {
              const mAng = th / 2
              const mx = Math.cos(mAng)
              const my = Math.sin(mAng)
              const [m1x, m1y] = toScreen(-mx * 2.2, -my * 2.2)
              const [m2x, m2y] = toScreen(mx * 2.2, my * 2.2)
              ctx.save()
              ctx.setLineDash([6, 4])
              ctx.strokeStyle = '#83C167'
              ctx.lineWidth = 1.8
              ctx.beginPath()
              ctx.moveTo(m1x, m1y)
              ctx.lineTo(m2x, m2y)
              ctx.stroke()
              ctx.restore()
              drawCanvasTag(ctx, m2x - 24, m2y - 10, 'Mirror (λ=+1)', '#000000', '#83C167', '#83C167')

              // Perpendicular lambda = -1 axis
              const px = -my
              const py = mx
              const [p1x, p1y] = toScreen(-px * 1.4, -py * 1.4)
              const [p2x, p2y] = toScreen(px * 1.4, py * 1.4)
              ctx.save()
              ctx.setLineDash([3, 4])
              ctx.strokeStyle = '#FC625599'
              ctx.lineWidth = 1.4
              ctx.beginPath()
              ctx.moveTo(p1x, p1y)
              ctx.lineTo(p2x, p2y)
              ctx.stroke()
              ctx.restore()
              drawCanvasTag(ctx, p2x + 6, p2y, 'λ=−1', '#000000', '#FC6255', '#FC6255')
            }

            // Transformed square using animated visQ2
            ctx.save()
            ctx.fillStyle = st.isReflection ? 'rgba(252, 98, 85, 0.14)' : 'rgba(88, 196, 221, 0.14)'
            ctx.strokeStyle = st.isReflection ? '#FC6255' : '#58C4DD'
            ctx.lineWidth = 1.8
            const sq1: [number, number][] = [
              [0, 0],
              q1,
              [q1[0] + visQ2[0], q1[1] + visQ2[1]],
              visQ2,
              [0, 0],
            ]
            ctx.beginPath()
            sq1.forEach(([x, y], i) => {
              const [sx, sy] = toScreen(x, y)
              if (i === 0) ctx.moveTo(sx, sy)
              else ctx.lineTo(sx, sy)
            })
            ctx.closePath()
            ctx.fill()
            ctx.stroke()

            // Transformed asymmetric F-flag showing handedness flip unambiguously
            ctx.strokeStyle = st.isReflection ? '#FC6255' : '#F4D03F'
            ctx.lineWidth = 2.6
            ctx.lineCap = 'round'
            fStrokes.forEach(([a, b]) => {
              const [ax, ay] = toScreen(a[0] * q1[0] + a[1] * visQ2[0], a[0] * q1[1] + a[1] * visQ2[1])
              const [bx, by] = toScreen(b[0] * q1[0] + b[1] * visQ2[0], b[0] * q1[1] + b[1] * visQ2[1])
              ctx.beginPath()
              ctx.moveTo(ax, ay)
              ctx.lineTo(bx, by)
              ctx.stroke()
            })
            ctx.restore()

            const [q1x, q1y] = toScreen(q1[0], q1[1])
            const [q2x, q2y] = toScreen(visQ2[0], visQ2[1])
            if (Math.abs(flipScale) > 0.25) {
              drawRightAngleMarker(ctx, ox, oy, q1x - ox, q1y - oy, q2x - ox, q2y - oy, '#83C167', 12)
            }
            drawArrow2D(ctx, ox, oy, q1x, q1y, '#58C4DD', 2.8)
            drawArrow2D(ctx, ox, oy, q2x, q2y, st.isReflection ? '#FC6255' : '#83C167', 2.8)

            drawCanvasTag(ctx, q1x + 8, q1y, 'q₁', '#000000', '#58C4DD', '#58C4DD')
            drawCanvasTag(ctx, q2x + 8, q2y, 'q₂', '#000000', st.isReflection ? '#FC6255' : '#83C167', st.isReflection ? '#FC6255' : '#83C167')
          }}
        />
      </div>

      <div className="px-4 py-2 border-t border-[#1a1a1a] bg-[#050505] flex flex-wrap items-center justify-between gap-2 text-[12px] font-mono-num text-[#a3a3a3]">
        <span>QᵀQ = I₂ · Q⁻¹ = Qᵀ · |det Q| = 1 · ‖Qx‖ = ‖x‖</span>
        <span className={det > 0 ? 'text-[#83C167]' : 'text-[#FC6255]'}>
          {det > 0 ? 'Rotation (orientation preserved)' : 'Reflection (orientation flipped)'}
        </span>
      </div>
    </div>
  )
}

const OgControls: React.FC = () => {
  const st = useOgStore()

  return (
    <div className="space-y-3.5">
      <div className="grid grid-cols-2 gap-1 p-0.5 rounded border border-[#222222] bg-[#060606]">
        <button
          type="button"
          onClick={() => st.setField({ isReflection: false })}
          className="h-8 rounded-sm text-[12px] font-medium cursor-pointer"
          style={{
            backgroundColor: !st.isReflection ? '#1f1f1f' : 'transparent',
            color: !st.isReflection ? '#ffffff' : '#8a8a8a',
          }}
        >
          Rotation (det +1)
        </button>
        <button
          type="button"
          onClick={() => st.setField({ isReflection: true })}
          className="h-8 rounded-sm text-[12px] font-medium cursor-pointer"
          style={{
            backgroundColor: st.isReflection ? '#1f1f1f' : 'transparent',
            color: st.isReflection ? '#ffffff' : '#8a8a8a',
          }}
        >
          Reflection (det −1)
        </button>
      </div>

      <ScrubbableNumberInput
        latexLabel={'\\text{Angle } \\theta^\\circ'}
        value={st.thetaDeg}
        onChange={(v) => st.setField({ thetaDeg: v })}
        step={2}
        min={0}
        max={360}
        precision={0}
      />

      <div className="p-3 rounded border border-[#1f1f1f] bg-[#060606] text-[12px] text-[#a3a3a3] space-y-1.5">
        <div className="text-white font-medium">Isometry properties (MI1141E Ch. 5)</div>
        <div className="overflow-x-auto">
          <KaTeXBlock math={'\\|Q\\mathbf{x}\\| = \\|\\mathbf{x}\\|,\\quad \\langle Q\\mathbf{u}, Q\\mathbf{v}\\rangle = \\langle \\mathbf{u}, \\mathbf{v}\\rangle'} throttleMs={0} />
        </div>
        <p className="leading-snug">
          Columns of Q form an orthonormal basis, so Q⁻¹ = Qᵀ, det Q = ±1, and every real eigenvalue is ±1.
        </p>
      </div>
    </div>
  )
}

export const OrthogonalGroupRotationsModule: MathModuleContract = {
  id: 'orthogonal-group-rotations',
  courseCode: 'MI1141E',
  title: 'Orthogonal Matrices & Isometries (QᵀQ = I)',
  kind: 'visual',
  beginnerSummary:
    'In HUST Linear Algebra Chapter 5, an orthogonal matrix satisfies QᵀQ = Iₙ (so Q⁻¹ = Qᵀ). It preserves every vector length, dot product, and right angle: det Q = +1 yields a rotation preserving the F-flag’s orientation, while det Q = −1 mirrors it across the λ = +1 axis.',
  formulaAnatomy: {
    title: 'Orthogonal Matrices & Isometries',
    fullLatex: 'Q^T Q = I_n \\iff Q^{-1} = Q^T \\implies \\|Q\\mathbf{x}\\| = \\|\\mathbf{x}\\|,\\; \\det Q = \\pm 1',
    terms: [
      { id: 'og-q', latex: 'Q^T Q = I_n', color: 'blue', label: 'Orthonormal columns', meaning: 'Columns are unit-length and mutually perpendicular.' },
      { id: 'og-rot', latex: '\\det Q = +1', color: 'green', label: 'Rotation', meaning: 'Rigid motion preserving orientation and angles.' },
      { id: 'og-ref', latex: '\\det Q = -1', color: 'red', label: 'Reflection', meaning: 'Mirrors vectors across the λ = +1 hyperplane, reversing orientation.' },
    ],
  },
  workedDerivations: [
    {
      title: 'Why det(Q) can only be +1 or −1',
      latex: 'Q^T Q = I_n \\implies (\\det Q)^2 = \\det(Q^T)\\det(Q) = \\det(I_n) = 1 \\implies \\det Q = \\pm 1',
      explanation: 'Orthogonal maps cannot scale area or volume; they can only preserve or reverse orientation.',
    },
    {
      title: 'Why every real eigenvalue of Q equals ±1',
      latex: 'Q\\mathbf{v} = \\lambda\\mathbf{v} \\implies |\\lambda|\\|\\mathbf{v}\\| = \\|Q\\mathbf{v}\\| = \\|\\mathbf{v}\\| \\implies \\lambda = \\pm 1',
      explanation: 'Matches HUST Linear Algebra Exercise 106 directly.',
    },
  ],
  guidedSteps: [
    { id: 'og-g1', prompt: 'Press Sweep θ in Rotation mode and watch the golden F-flag.', hint: 'Length, right angle, and handedness all stay locked.' },
    { id: 'og-g2', prompt: 'Toggle to Reflection (det −1) to watch the square fold across the green mirror axis.', hint: 'The F-flag flips sideways and q₂ reverses sign.' },
  ],
  glossary: [
    { term: 'Orthogonal matrix', symbol: 'Q^TQ = I_n', plainEnglish: 'Square real matrix whose inverse equals its transpose.' },
    { term: 'Isometry', symbol: '\\|Qx\\| = \\|x\\|', plainEnglish: 'Linear map preserving Euclidean distances and angles.' },
    { term: 'Proper rotation', symbol: '\\det Q = +1', plainEnglish: 'Orthogonal map preserving orientation (handedness).' },
  ],
  theoryLatex: [
    '\\langle Q\\mathbf{u}, Q\\mathbf{v}\\rangle = \\langle \\mathbf{u}, \\mathbf{v}\\rangle \\iff Q^T Q = I_n',
    'Q^T Q = I_n \\implies \\det Q = \\pm 1 \\text{ and real eigenvalues } \\lambda \\in \\{-1, +1\\}',
  ],
  hypotheses: [
    'Every real orthogonal matrix has orthonormal rows as well as orthonormal columns.',
    'All complex eigenvalues of Q satisfy |λ| = 1.',
  ],
  CanvasComponent: OgCanvas,
  ControlsComponent: OgControls,
}
