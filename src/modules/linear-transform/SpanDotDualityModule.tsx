import React, { useEffect, useRef, useState } from 'react'
import { create } from 'zustand'
import type { MathModuleContract, MathPreset } from '../../types/curriculum'
import { dotProduct } from '../../math/linearAlgebra'
import { fmtNum } from '../../math/constants'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ParameterPanel } from '../../components/primitives/ParameterPanel'
import { GraphFormulaCard } from '../../components/primitives/GraphFormulaCard'
import { drawCanvasTag, drawRightAngleMarker } from '../../components/primitives/canvasAnnotations'
import { drawMathCanvasText } from '../../components/primitives/canvasMathFont'
import { prefersReducedMotion } from '../../utils/tween'

interface SpanDotState {
  mode: 'span' | 'dot'
  v1x: number
  v1y: number
  v2x: number
  v2y: number
  c1: number
  c2: number
}

const PRESETS: MathPreset<SpanDotState>[] = [
  {
    id: 'sd-span-indep',
    label: 'Span of Two Independent Vectors (Fills ℝ²)',
    tier: 'starter',
    description: 'Adjust scalars c₁, c₂ to reach any point in the 2D plane via c₁v₁ + c₂v₂.',
    state: { mode: 'span', v1x: 1.8, v1y: 0.6, v2x: -0.5, v2y: 1.6, c1: 1.2, c2: 0.9 },
  },
  {
    id: 'sd-span-dep',
    label: 'Linearly Dependent Pair (Span Collapses to 1D Line!)',
    tier: 'edge',
    description: 'v₂ = -1.5 v₁ lies on the same line: no choice of c₁, c₂ can leave that 1D line.',
    state: { mode: 'span', v1x: 1.6, v1y: 0.8, v2x: -2.4, v2y: -1.2, c1: 1.0, c2: 0.5 },
  },
  {
    id: 'sd-dot-ortho',
    label: 'Dot Product Duality & Orthogonal Projection (u·v = 0)',
    tier: 'standard',
    description: 'Projecting v onto u’s number line acts like a 1×2 matrix [uₓ, uᵧ]. At 90°, projection = 0.',
    state: { mode: 'dot', v1x: 2.0, v1y: 1.0, v2x: -1.0, v2y: 2.0, c1: 1, c2: 1 },
  },
]

export const useSdStore = create<
  SpanDotState & {
    activePresetId: string
    setMode: (m: 'span' | 'dot') => void
    setVal: (k: keyof SpanDotState, v: number) => void
    applyPreset: (p: MathPreset<SpanDotState>) => void
  }
>((set) => ({
  ...PRESETS[0].state,
  activePresetId: PRESETS[0].id,
  setMode: (mode) => set({ mode, activePresetId: '' }),
  setVal: (k, v) => set({ [k]: v, activePresetId: '' } as Partial<SpanDotState>),
  applyPreset: (p) => set({ ...p.state, activePresetId: p.id }),
}))

const SpanDotCanvas: React.FC = () => {
  const st = useSdStore()
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const phaseRef = useRef(0)
  const trailRef = useRef<[number, number][]>([])

  useEffect(() => {
    trailRef.current = []
  }, [st.mode, st.v1x, st.v1y, st.v2x, st.v2y])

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
      phaseRef.current += dt * 1.1 * speed
      const p = phaseRef.current
      const cur = useSdStore.getState()
      if (cur.mode === 'span') {
        const nc1 = Number((1.65 * Math.sin(p * 1.1)).toFixed(2))
        const nc2 = Number((1.55 * Math.cos(p * 0.7)).toFixed(2))
        cur.setVal('c1', nc1)
        cur.setVal('c2', nc2)
        trailRef.current.push([nc1 * cur.v1x + nc2 * cur.v2x, nc1 * cur.v1y + nc2 * cur.v2y])
        if (trailRef.current.length > 90) trailRef.current.shift()
      } else {
        const r = Math.max(0.8, Math.hypot(cur.v2x, cur.v2y))
        const ang = p * 0.85
        cur.setVal('v2x', Number((r * Math.cos(ang)).toFixed(2)))
        cur.setVal('v2y', Number((r * Math.sin(ang)).toFixed(2)))
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, speed])

  const v1 = [st.v1x, st.v1y]
  const v2 = [st.v2x, st.v2y]
  const dot = dotProduct(v1, v2)
  const n1 = Math.hypot(st.v1x, st.v1y)
  const n2 = Math.hypot(st.v2x, st.v2y)
  const cosTheta = n1 > 1e-6 && n2 > 1e-6 ? Math.max(-1, Math.min(1, dot / (n1 * n2))) : 0
  const angleDeg = (Math.acos(cosTheta) * 180) / Math.PI
  const det = st.v1x * st.v2y - st.v1y * st.v2x
  const combo: [number, number] = [st.c1 * st.v1x + st.c2 * st.v2x, st.c1 * st.v1y + st.c2 * st.v2y]

  const bannerTex =
    st.mode === 'span'
      ? `${fmtNum(st.c1, 1)}\\begin{bmatrix}${fmtNum(st.v1x, 1)}\\\\${fmtNum(st.v1y, 1)}\\end{bmatrix}${st.c2 >= 0 ? '+' : '-'}${fmtNum(Math.abs(st.c2), 1)}\\begin{bmatrix}${fmtNum(st.v2x, 1)}\\\\${fmtNum(st.v2y, 1)}\\end{bmatrix}=\\begin{bmatrix}${fmtNum(combo[0], 2)}\\\\${fmtNum(combo[1], 2)}\\end{bmatrix}`
      : `\\mathbf{u}\\cdot\\mathbf{v} = (${fmtNum(st.v1x, 1)})(${fmtNum(st.v2x, 1)})+(${fmtNum(st.v1y, 1)})(${fmtNum(st.v2y, 1)}) = ${fmtNum(dot, 2)}`

  return (
    <PlotCanvas2D
      initialScale={68}
      animation={{
        playing,
        onToggle: () => setPlaying((p) => !p),
        speed,
        onCycleSpeed: () => setSpeed((v) => (v === 0.5 ? 1 : v === 1 ? 2 : 0.5)),
        label: st.mode === 'span' ? 'Sweep Span' : 'Rotate v',
      }}
      topLeftBanner={
        <GraphFormulaCard
          latex={bannerTex}
          explanation={
            st.mode === 'span'
              ? 'Scaling and adding basis vectors v₁, v₂ reaches every point in their span; parallel vectors collapse to 1D.'
              : 'Dot product projects vector v orthogonally onto u’s number line: u·v = 0 means perpendicular.'
          }
        />
      }
      hudItems={
        st.mode === 'span'
          ? [
              { label: 'SPAN DIM', value: Math.abs(det) < 1e-3 ? '1D (dependent)' : '2D (full ℝ²)', accent: Math.abs(det) < 1e-3 ? 'rose' : 'emerald' },
              { label: 'Area |det|', value: fmtNum(Math.abs(det), 2), accent: 'sky' },
            ]
          : [
              { label: 'u · v', value: fmtNum(dot, 3), accent: Math.abs(dot) < 0.05 ? 'emerald' : 'sky' },
              { label: 'Angle θ', value: `${fmtNum(angleDeg, 1)}°`, accent: 'amber' },
              { label: '|u||v|', value: fmtNum(n1 * n2, 2) },
            ]
      }
      legendItems={
        st.mode === 'span'
          ? [
              { label: 'v₁ & scaled c₁v₁', style: 'sky' },
              { label: 'v₂ & scaled c₂v₂', style: 'emerald' },
              { label: 'Result c₁v₁ + c₂v₂', style: 'amber' },
            ]
          : [
              { label: 'Vector u (Projection Line)', style: 'sky' },
              { label: 'Vector v', style: 'emerald' },
              { label: 'Projection proj_u(v)', style: 'amber' },
            ]
      }
      draw={({ ctx, theme, toScreen }) => {
        const arrow = (x1: number, y1: number, x2: number, y2: number, color: string, width = 2.5, dashed = false) => {
          const [sx1, sy1] = toScreen(x1, y1)
          const [sx2, sy2] = toScreen(x2, y2)
          ctx.save()
          ctx.strokeStyle = color
          ctx.fillStyle = color
          ctx.lineWidth = width
          if (dashed) ctx.setLineDash([5, 4])
          ctx.beginPath()
          ctx.moveTo(sx1, sy1)
          ctx.lineTo(sx2, sy2)
          ctx.stroke()
          const ang = Math.atan2(sy2 - sy1, sx2 - sx1)
          ctx.setLineDash([])
          ctx.beginPath()
          ctx.moveTo(sx2, sy2)
          ctx.lineTo(sx2 - 9 * Math.cos(ang - 0.4), sy2 - 9 * Math.sin(ang - 0.4))
          ctx.lineTo(sx2 - 9 * Math.cos(ang + 0.4), sy2 - 9 * Math.sin(ang + 0.4))
          ctx.closePath()
          ctx.fill()
          ctx.restore()
        }

        if (st.mode === 'span') {
          // Span grid lines + translucent basis parallelogram when linearly independent
          if (Math.abs(det) > 1e-3) {
            ctx.save()
            ctx.fillStyle = theme.sky
            ctx.globalAlpha = 0.08
            const [p0x, p0y] = toScreen(0, 0)
            const [p1x, p1y] = toScreen(st.v1x, st.v1y)
            const [p12x, p12y] = toScreen(st.v1x + st.v2x, st.v1y + st.v2y)
            const [p2x, p2y] = toScreen(st.v2x, st.v2y)
            ctx.beginPath()
            ctx.moveTo(p0x, p0y)
            ctx.lineTo(p1x, p1y)
            ctx.lineTo(p12x, p12y)
            ctx.lineTo(p2x, p2y)
            ctx.closePath()
            ctx.fill()
            ctx.restore()

            ctx.strokeStyle = theme.gridMinor
            ctx.lineWidth = 1
            for (let k = -4; k <= 4; k++) {
              const [a1, a2] = toScreen(k * st.v1x - 4 * st.v2x, k * st.v1y - 4 * st.v2y)
              const [b1, b2] = toScreen(k * st.v1x + 4 * st.v2x, k * st.v1y + 4 * st.v2y)
              ctx.beginPath()
              ctx.moveTo(a1, a2)
              ctx.lineTo(b1, b2)
              ctx.stroke()
            }
          } else if (n1 > 1e-3) {
            // 1D collapsed span line
            const [lx1, ly1] = toScreen((-st.v1x / n1) * 8, (-st.v1y / n1) * 8)
            const [lx2, ly2] = toScreen((st.v1x / n1) * 8, (st.v1y / n1) * 8)
            ctx.strokeStyle = theme.rose
            ctx.lineWidth = 2
            ctx.beginPath()
            ctx.moveTo(lx1, ly1)
            ctx.lineTo(lx2, ly2)
            ctx.stroke()
          }

          // Fading amber Lissajous trail of reachable combinations
          if (trailRef.current.length > 1) {
            ctx.save()
            for (let i = 1; i < trailRef.current.length; i++) {
              const alpha = (i / trailRef.current.length) * 0.65
              const [px0, py0] = toScreen(trailRef.current[i - 1][0], trailRef.current[i - 1][1])
              const [px1, py1] = toScreen(trailRef.current[i][0], trailRef.current[i][1])
              ctx.strokeStyle = `rgba(244, 208, 63, ${alpha})`
              ctx.lineWidth = 2
              ctx.beginPath()
              ctx.moveTo(px0, py0)
              ctx.lineTo(px1, py1)
              ctx.stroke()
            }
            ctx.restore()
          }

          arrow(0, 0, st.c1 * st.v1x, st.c1 * st.v1y, theme.sky, 2.2, true)
          arrow(st.c1 * st.v1x, st.c1 * st.v1y, combo[0], combo[1], theme.emerald, 2.2, true)
          arrow(0, 0, st.v1x, st.v1y, theme.sky, 2.8)
          arrow(0, 0, st.v2x, st.v2y, theme.emerald, 2.8)
          arrow(0, 0, combo[0], combo[1], theme.amber, 3)

          const [l1x, l1y] = toScreen(st.v1x, st.v1y)
          const [l2x, l2y] = toScreen(st.v2x, st.v2y)
          const [lcx, lcy] = toScreen(combo[0], combo[1])
          drawCanvasTag(ctx, l1x + 6, l1y - 6, 'v₁', theme.bg, theme.sky)
          drawCanvasTag(ctx, l2x + 6, l2y - 6, 'v₂', theme.bg, theme.emerald)
          drawCanvasTag(ctx, lcx + 6, lcy - 6, 'c₁v₁+c₂v₂', theme.bg, theme.amber)
          return
        }

        // Dot product & projection duality
        if (n1 > 1e-4) {
          const ux = st.v1x / n1
          const uy = st.v1y / n1
          const [lx1, ly1] = toScreen(-ux * 8, -uy * 8)
          const [lx2, ly2] = toScreen(ux * 8, uy * 8)
          ctx.save()
          ctx.strokeStyle = theme.sky
          ctx.globalAlpha = 0.28
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.moveTo(lx1, ly1)
          ctx.lineTo(lx2, ly2)
          ctx.stroke()
          ctx.restore()

          const scalarProj = dot / n1
          const px = scalarProj * ux
          const py = scalarProj * uy
          const [pvx, pvy] = toScreen(st.v2x, st.v2y)
          const [ppx, ppy] = toScreen(px, py)
          ctx.save()
          ctx.strokeStyle = theme.rose
          ctx.setLineDash([4, 4])
          ctx.lineWidth = 1.6
          ctx.beginPath()
          ctx.moveTo(pvx, pvy)
          ctx.lineTo(ppx, ppy)
          ctx.stroke()
          ctx.restore()

          // Right-angle marker at projection foot
          const [ox0, oy0] = toScreen(0, 0)
          const dropLen = Math.hypot(pvx - ppx, pvy - ppy)
          if (dropLen > 12) {
            const dirX = Math.abs(scalarProj) > 0.1 ? ox0 - ppx : toScreen(ux, uy)[0] - ox0
            const dirY = Math.abs(scalarProj) > 0.1 ? oy0 - ppy : toScreen(ux, uy)[1] - oy0
            drawRightAngleMarker(ctx, ppx, ppy, dirX, dirY, pvx - ppx, pvy - ppy, theme.rose, 10)
          }

          // Angle arc θ between u (v1) and v (v2)
          if (n2 > 1e-4) {
            const [s1x, s1y] = toScreen(st.v1x, st.v1y)
            const [s2x, s2y] = toScreen(st.v2x, st.v2y)
            const a1 = Math.atan2(s1y - oy0, s1x - ox0)
            const a2 = Math.atan2(s2y - oy0, s2x - ox0)
            let diff = a2 - a1
            while (diff > Math.PI) diff -= 2 * Math.PI
            while (diff < -Math.PI) diff += 2 * Math.PI
            if (Math.abs(diff) > 0.08) {
              ctx.save()
              ctx.strokeStyle = theme.sky
              ctx.lineWidth = 1.6
              ctx.beginPath()
              ctx.arc(ox0, oy0, 26, a1, a1 + diff, diff < 0)
              ctx.stroke()
              const midAng = a1 + diff * 0.5
              drawMathCanvasText(
                ctx,
                'θ',
                ox0 + Math.cos(midAng) * 34 - 3,
                oy0 + Math.sin(midAng) * 34 + 1,
                theme.sky,
                { fontSize: 13 },
              )
              ctx.restore()
            }
          }

          // Flash emerald 90° halo when u · v ≈ 0
          if (Math.abs(dot) < 0.12) {
            const [oxH, oyH] = toScreen(0, 0)
            ctx.save()
            ctx.strokeStyle = '#83C167'
            ctx.lineWidth = 2.6
            ctx.beginPath()
            ctx.arc(oxH, oyH, 18, 0, Math.PI * 2)
            ctx.stroke()
            ctx.restore()
            drawCanvasTag(ctx, oxH + 18, oyH - 20, 'u ⊥ v (90°)', theme.bg, '#83C167', '#83C167')
          }

          arrow(0, 0, px, py, theme.amber, 3)
        }
        arrow(0, 0, st.v1x, st.v1y, theme.sky, 2.8)
        arrow(0, 0, st.v2x, st.v2y, theme.emerald, 2.8)
        const [uTipX, uTipY] = toScreen(st.v1x, st.v1y)
        const [vTipX, vTipY] = toScreen(st.v2x, st.v2y)
        drawCanvasTag(ctx, uTipX + 6, uTipY - 6, 'u', theme.bg, theme.sky)
        drawCanvasTag(ctx, vTipX + 6, vTipY - 6, 'v', theme.bg, theme.emerald)
      }}
    />
  )
}

const SpanDotControls: React.FC = () => {
  const st = useSdStore()
  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 rounded border p-0.5" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-grid)' }}>
        {([
          ['span', 'Span & Combo'],
          ['dot', 'Dot & Duality'],
        ] as const).map(([m, lbl]) => (
          <button
            key={m}
            onClick={() => st.setMode(m)}
            className="py-1 rounded font-mono-num text-[11px] cursor-pointer"
            style={
              st.mode === m
                ? { backgroundColor: 'var(--hl-sky)', color: 'var(--hl-on-accent)', fontWeight: 600 }
                : { color: 'var(--fg-secondary)' }
            }
          >
            {lbl}
          </button>
        ))}
      </div>

      <ParameterPanel
        sliders={[
          ...(st.mode === 'span'
            ? [
                { id: 'sd-c1', label: 'Scalar c₁', value: st.c1, min: -2.5, max: 2.5, step: 0.1, accent: 'sky' as const, onChange: (v: number) => st.setVal('c1', v) },
                { id: 'sd-c2', label: 'Scalar c₂', value: st.c2, min: -2.5, max: 2.5, step: 0.1, accent: 'emerald' as const, onChange: (v: number) => st.setVal('c2', v) },
              ]
            : []),
          { id: 'sd-v1x', label: st.mode === 'span' ? 'v₁ₓ' : 'uₓ', value: st.v1x, min: -3, max: 3, step: 0.1, accent: 'sky', onChange: (v) => st.setVal('v1x', v) },
          { id: 'sd-v1y', label: st.mode === 'span' ? 'v₁ᵧ' : 'uᵧ', value: st.v1y, min: -3, max: 3, step: 0.1, accent: 'sky', onChange: (v) => st.setVal('v1y', v) },
          { id: 'sd-v2x', label: st.mode === 'span' ? 'v₂ₓ' : 'vₓ', value: st.v2x, min: -3, max: 3, step: 0.1, accent: 'emerald', onChange: (v) => st.setVal('v2x', v) },
          { id: 'sd-v2y', label: st.mode === 'span' ? 'v₂ᵧ' : 'vᵧ', value: st.v2y, min: -3, max: 3, step: 0.1, accent: 'emerald', onChange: (v) => st.setVal('v2y', v) },
        ]}
        presets={PRESETS}
        activePresetId={st.activePresetId}
        onSelectPreset={st.applyPreset}
      />
    </div>
  )
}

export const SpanDotDualityModule: MathModuleContract = {
  id: 'span-dot-duality',
  courseCode: 'MI1141E',
  title: 'Span, Linear Combinations & Dot Product Duality',
  beginnerSummary:
    'In 3Blue1Brown’s first two chapters: Span is every point you can reach by sliding scalars c₁ and c₂ along two vectors. The Dot Product measures alignment by projecting v orthogonally onto u’s number line — turning a 2D vector into a 1D linear functional!',
  guidedSteps: [
    {
      id: 'sd-s1',
      prompt: 'Slide c₁ and c₂ in Span mode, then load "Linearly Dependent Pair".',
      hint: 'When v₂ is a multiple of v₁, the 2D grid collapses into a single rose line — you lose a whole dimension of reach!',
    },
    {
      id: 'sd-s2',
      prompt: 'Switch to "Dot & Duality" and rotate v until θ = 90°.',
      hint: 'At 90°, the amber projection onto u’s line shrinks to zero, so u · v = 0.',
    },
  ],
  glossary: [
    { term: 'Span', symbol: '\\text{span}(\\mathbf{v}_1, \\mathbf{v}_2)', plainEnglish: 'All possible linear combinations c₁v₁ + c₂v₂.' },
    { term: 'Dot Product Duality', symbol: '\\mathbf{u}\\cdot\\mathbf{v} = \\|\\mathbf{u}\\|\\|\\mathbf{v}\\|\\cos\\theta', plainEnglish: 'Projecting v onto u’s line is the exact dual of a 1×2 matrix [uₓ, uᵧ].' },
  ],
  theoryLatex: [
    '\\text{span}(\\mathbf{v}_1, \\mathbf{v}_2) = \\{c_1\\mathbf{v}_1 + c_2\\mathbf{v}_2 : c_1, c_2 \\in \\mathbb{R}\\}',
    '|\\mathbf{u}\\cdot\\mathbf{v}| \\le \\|\\mathbf{u}\\|\\|\\mathbf{v}\\| \\quad \\text{(Cauchy–Schwarz Inequality)}',
  ],
  hypotheses: [
    'Two vectors in ℝ² span the full plane if and only if det([v₁, v₂]) ≠ 0 (linear independence).',
  ],
  CanvasComponent: SpanDotCanvas,
  ControlsComponent: SpanDotControls,
}
