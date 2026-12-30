import React, { useEffect, useMemo, useState } from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { svd2x2 } from '../../math/linearAlgebraCore'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { PresetIcons, VisualPresetButton } from '../../components/primitives/VisualPresetButton'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import { prefersReducedMotion, tweenValues } from '../../utils/tween'

export const useSvdStore = create<{
  a: number
  b: number
  c: number
  d: number
  stage: number
  animT: number
  setField: (patch: Partial<{ a: number; b: number; c: number; d: number; stage: number; animT: number }>) => void
}>((set) => ({
  a: 1.8,
  b: 0.7,
  c: 0.4,
  d: 1.1,
  stage: 3,
  animT: 3,
  setField: (patch) =>
    set((prev) => ({
      ...prev,
      ...patch,
      ...(patch.stage !== undefined && patch.animT === undefined ? { animT: patch.stage } : {}),
    })),
}))

const SvdGeometryCanvas: React.FC = () => {
  const { a, b, c, d, stage, animT } = useSvdStore()
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const svd = useMemo(() => svd2x2(a, b, c, d), [a, b, c, d])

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
      const cur = useSvdStore.getState().animT
      const next = cur + dt * 0.72 * speed
      if (next >= 3.4) {
        useSvdStore.getState().setField({ animT: 0, stage: 0 })
      } else {
        const clamped = Math.min(3, next)
        useSvdStore.getState().setField({ animT: clamped, stage: Math.round(clamped) })
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, speed])

  // Interpolate orthogonal matrix smoothly (handles both det = +1 rotations and det = -1 reflections)
  const lerpOrtho = (M: [[number, number], [number, number]], v: [number, number], t: number): [number, number] => {
    const det = M[0][0] * M[1][1] - M[0][1] * M[1][0]
    if (det >= 0) {
      const ang = Math.atan2(M[1][0], M[0][0]) * t
      const cs = Math.cos(ang)
      const sn = Math.sin(ang)
      return [cs * v[0] - sn * v[1], sn * v[0] + cs * v[1]]
    }
    // Smooth linear blend for improper reflection
    const mvx = M[0][0] * v[0] + M[0][1] * v[1]
    const mvy = M[1][0] * v[0] + M[1][1] * v[1]
    return [v[0] + (mvx - v[0]) * t, v[1] + (mvy - v[1]) * t]
  }

  const stageTransform = (v: [number, number]): [number, number] => {
    const t = Math.max(0, Math.min(3, animT))
    const t1 = Math.max(0, Math.min(1, t))
    const t2 = Math.max(0, Math.min(1, t - 1))
    const t3 = Math.max(0, Math.min(1, t - 2))
    const p1 = lerpOrtho(svd.Vt, v, t1)
    const p2: [number, number] = [
      p1[0] * (1 + (svd.S[0] - 1) * t2),
      p1[1] * (1 + (svd.S[1] - 1) * t2),
    ]
    return lerpOrtho(svd.U, p2, t3)
  }

  const stageNames = ['0: Unit Circle', '1: Rotate by Vᵀ', '2: Stretch by Σ', '3: Rotate by U (= A)']

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="px-3 py-1.5 border-b flex flex-wrap items-center justify-between gap-2" style={{ borderColor: '#1f1f1f' }}>
        <div className="flex items-center gap-1.5">
          {[0, 1, 2, 3].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setPlaying(false)
                const cur = useSvdStore.getState().animT
                tweenValues({
                  from: { t: cur },
                  to: { t: s },
                  durationMs: 420,
                  key: 'svd-stage',
                  onUpdate: (v) => useSvdStore.getState().setField({ animT: v.t, stage: s }),
                })
              }}
              className="px-2.5 py-1 rounded border font-mono-num text-[11.5px] cursor-pointer"
              style={{
                borderColor: stage === s ? '#ffffff' : '#1f1f1f',
                backgroundColor: stage === s ? '#141414' : '#000000',
                color: stage === s ? '#ffffff' : '#8a8a8a',
              }}
            >
              {stageNames[s]}
            </button>
          ))}
        </div>
        <div className="text-[12px]">
          <KaTeXBlock
            math={`\\sigma_1=${svd.S[0].toFixed(2)},\\; \\sigma_2=${svd.S[1].toFixed(2)}`}
            throttleMs={0}
          />
        </div>
      </div>

      <div className="flex-1 min-h-[260px]">
        <PlotCanvas2D
          initialScale={74}
          animation={{
            playing,
            onToggle: () => setPlaying((p) => !p),
            speed,
            onCycleSpeed: () => setSpeed((s) => (s === 0.5 ? 1 : s === 1 ? 2 : 0.5)),
            label: 'Vᵀ→Σ→U',
          }}
          hudItems={[
            { label: 'σ₁ (major)', value: svd.S[0].toFixed(3), accent: 'sky' },
            { label: 'σ₂ (minor)', value: svd.S[1].toFixed(3), accent: 'amber' },
            { label: 'κ = σ₁/σ₂', value: svd.S[1] > 1e-4 ? (svd.S[0] / svd.S[1]).toFixed(2) : '∞', accent: 'rose' },
          ]}
          legendItems={[
            { label: 'Unit circle', style: 'dashed' },
            { label: 'Transformed ellipse', style: 'emerald' },
            { label: 'v₁ → σ₁u₁', style: 'sky' },
            { label: 'v₂ → σ₂u₂', style: 'amber' },
          ]}
          draw={({ ctx, toScreen }) => {
            // Morphing faint coordinate grid showing rigid V^T -> Σ -> U action
            ctx.save()
            ctx.strokeStyle = 'rgba(88, 196, 221, 0.14)'
            ctx.lineWidth = 1
            for (let k = -3; k <= 3; k++) {
              ctx.beginPath()
              const [p1x, p1y] = toScreen(...stageTransform([k, -3]))
              const [p2x, p2y] = toScreen(...stageTransform([k, 3]))
              ctx.moveTo(p1x, p1y)
              ctx.lineTo(p2x, p2y)
              const [q1x, q1y] = toScreen(...stageTransform([-3, k]))
              const [q2x, q2y] = toScreen(...stageTransform([3, k]))
              ctx.moveTo(q1x, q1y)
              ctx.lineTo(q2x, q2y)
              ctx.stroke()
            }
            ctx.restore()

            // Dashed reference unit circle
            ctx.save()
            ctx.setLineDash([4, 4])
            ctx.strokeStyle = '#333333'
            ctx.lineWidth = 1.2
            ctx.beginPath()
            for (let i = 0; i <= 100; i++) {
              const t = (i / 100) * Math.PI * 2
              const [sx, sy] = toScreen(Math.cos(t), Math.sin(t))
              if (i === 0) ctx.moveTo(sx, sy)
              else ctx.lineTo(sx, sy)
            }
            ctx.stroke()
            ctx.restore()

            // Transformed ellipse
            ctx.save()
            ctx.strokeStyle = '#83c167'
            ctx.lineWidth = 2.4
            ctx.beginPath()
            for (let i = 0; i <= 120; i++) {
              const t = (i / 120) * Math.PI * 2
              const p = stageTransform([Math.cos(t), Math.sin(t)])
              const [sx, sy] = toScreen(p[0], p[1])
              if (i === 0) ctx.moveTo(sx, sy)
              else ctx.lineTo(sx, sy)
            }
            ctx.stroke()

            // Principal singular vectors v1, v2 mapped through stage
            const v1: [number, number] = [svd.Vt[0][0], svd.Vt[0][1]]
            const v2: [number, number] = [svd.Vt[1][0], svd.Vt[1][1]]
            const p1 = stageTransform(v1)
            const p2 = stageTransform(v2)
            const [ox, oy] = toScreen(0, 0)
            const [x1, y1] = toScreen(p1[0], p1[1])
            const [x2, y2] = toScreen(p2[0], p2[1])

            ctx.strokeStyle = '#58c4dd'
            ctx.lineWidth = 2.8
            ctx.beginPath()
            ctx.moveTo(ox, oy)
            ctx.lineTo(x1, y1)
            ctx.stroke()

            ctx.strokeStyle = '#f4d03f'
            ctx.lineWidth = 2.8
            ctx.beginPath()
            ctx.moveTo(ox, oy)
            ctx.lineTo(x2, y2)
            ctx.stroke()
            ctx.restore()
          }}
        />
      </div>
    </div>
  )
}

const SvdGeometryControls: React.FC = () => {
  const { a, b, c, d, setField } = useSvdStore()
  return (
    <div className="space-y-3">
      <div className="font-mono-num text-[10px] text-[#8a8a8a]">
        Matrix A Entries
      </div>
      <ScrubbableNumberInput label="a (row1,col1)" value={a} min={-3} max={3} step={0.1} onChange={(v) => setField({ a: v })} />
      <ScrubbableNumberInput label="b (row1,col2)" value={b} min={-3} max={3} step={0.1} onChange={(v) => setField({ b: v })} />
      <ScrubbableNumberInput label="c (row2,col1)" value={c} min={-3} max={3} step={0.1} onChange={(v) => setField({ c: v })} />
      <ScrubbableNumberInput label="d (row2,col2)" value={d} min={-3} max={3} step={0.1} onChange={(v) => setField({ d: v })} />
      <VisualPresetButton
        compact
        onClick={() => setField({ a: 1, b: 1, c: 0.5, d: 0.5 })}
        latex={'\\sigma_2 = 0'}
        label="Rank-1 collapse"
        thumbnail={PresetIcons.singular('#FC6255')}
      />
    </div>
  )
}

export const SvdGeometryModule: MathModuleContract = {
  id: 'svd-geometry',
  courseCode: 'MI1141E',
  title: 'Singular Value Decomposition (SVD)',
  kind: 'visual',
  beginnerSummary:
    'Every matrix A—even non-square or singular—decomposes via SVD into an orthogonal rotation Vᵀ, pure axis scaling Σ along singular values σ_i, and a final orthogonal rotation U.',
  formulaAnatomy: {
    title: 'Singular Value Decomposition',
    fullLatex:
      'A = \\textcolor{#83C167}{U}\\,\\textcolor{#F4D03F}{\\Sigma}\\,\\textcolor{#58C4DD}{V^T}',
    terms: [
      { id: 'svd-vt', latex: 'V^T', color: 'blue', label: 'Input Rotation', meaning: 'Aligns right singular vectors v₁, v₂ with the standard x, y axes.' },
      { id: 'svd-s', latex: '\\Sigma', color: 'yellow', label: 'Singular Stretches', meaning: 'Nonnegative diagonal stretch factors σ₁ ≥ σ₂ ≥ 0 along each axis.' },
      { id: 'svd-u', latex: 'U', color: 'green', label: 'Output Rotation', meaning: 'Rotates the stretched axes onto the final left singular directions u₁, u₂.' },
    ],
  },
  guidedSteps: [
    { id: 'svd-1', prompt: 'Step through 0 → 1 → 2 → 3 and notice that the blue and yellow vectors stay perpendicular at every step!', hint: 'Orthogonal matrices preserve right angles; stretching along x and y also keeps x ⟂ y.' },
    { id: 'svd-2', prompt: 'Click Rank-1 Collapse and watch σ₂ drop to 0.', hint: 'The entire unit circle squashes flat onto a single line segment along u₁.' },
  ],
  glossary: [
    { term: 'Singular Values', symbol: '\\sigma_i = \\sqrt{\\lambda_i(A^TA)}', plainEnglish: 'Semi-axis lengths of the image of the unit circle.' },
    { term: 'Condition Number', symbol: '\\kappa = \\sigma_1 / \\sigma_n', plainEnglish: 'Measures how severely A amplifies rounding error when solving Ax = b.' },
  ],
  theoryLatex: [
    'A = U\\Sigma V^T = \\sum_{i=1}^r \\sigma_i \\mathbf{u}_i \\mathbf{v}_i^T',
    'U^TU = I,\\quad V^TV = I,\\quad \\sigma_1 \\ge \\sigma_2 \\ge \\cdots \\ge \\sigma_r > 0',
  ],
  hypotheses: [
    'SVD exists for EVERY real or complex matrix A ∈ ℝ^{m×n}, regardless of rank or squareness.',
  ],
  CanvasComponent: SvdGeometryCanvas,
  ControlsComponent: SvdGeometryControls,
}
