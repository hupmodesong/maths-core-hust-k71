import React, { useEffect, useState } from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'

export const useGradStore = create<{
  px: number
  py: number
  angleDeg: number
  setField: (patch: Partial<{ px: number; py: number; angleDeg: number }>) => void
}>((set) => ({
  px: 1.0,
  py: 0.7,
  angleDeg: 35,
  setField: (patch) => set(patch),
}))

// f(x, y) = 0.5*x^2 + y^2
const GradientCanvas: React.FC = () => {
  const { px, py, angleDeg, setField } = useGradStore()
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  useEffect(() => {
    if (!playing) return
    let raf = 0
    let last = performance.now()
    const step = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      const cur = useGradStore.getState().angleDeg
      const next = cur + dt * 45 * speed
      setField({ angleDeg: next > 180 ? next - 360 : next })
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [playing, speed, setField])
  const fx = px
  const fy = 2 * py
  const gradMag = Math.hypot(fx, fy)
  const rad = (angleDeg * Math.PI) / 180
  const ux = Math.cos(rad)
  const uy = Math.sin(rad)
  const dirDeriv = fx * ux + fy * uy

  return (
    <div className="flex-1 min-h-[380px]">
      <PlotCanvas2D
        initialScale={68}
        enableHoverProbe
        dragHandles={[
          {
            id: 'grad-pt',
            x: px,
            y: py,
            color: 'emerald',
            label: '(x₀,y₀)',
            onDrag: (wx, wy) =>
              setField({
                px: Math.max(-2.5, Math.min(2.5, Math.round(wx * 20) / 20)),
                py: Math.max(-2.0, Math.min(2.0, Math.round(wy * 20) / 20)),
              }),
          },
        ]}
        animation={{
          playing,
          onToggle: () => setPlaying((p) => !p),
          speed,
          onCycleSpeed: () => setSpeed((s) => (s === 0.5 ? 1 : s === 1 ? 2 : 0.5)),
          label: 'θ',
        }}
        hudItems={[
          { label: '∇f(x,y)', value: `(${fx.toFixed(2)}, ${fy.toFixed(2)})`, accent: 'sky' },
          { label: '||∇f|| (max)', value: gradMag.toFixed(3), accent: 'amber' },
          { label: 'D_u f', value: dirDeriv.toFixed(3), accent: dirDeriv >= 0 ? 'emerald' : 'rose' },
        ]}
        legendItems={[
          { label: 'Level curves f = c', style: 'dashed' },
          { label: 'Gradient ∇f', style: 'sky' },
          { label: 'Direction u', style: 'amber' },
        ]}
        draw={({ ctx, toScreen }) => {
          // Draw elliptic level curves 0.5 x^2 + y^2 = c
          const levels = [0.25, 0.75, 1.5, 2.5, 4.0, 6.0]
          ctx.save()
          ctx.strokeStyle = '#2a2a2a'
          ctx.lineWidth = 1.2
          for (const c of levels) {
            ctx.beginPath()
            const rx = Math.sqrt(2 * c)
            const ry = Math.sqrt(c)
            for (let i = 0; i <= 100; i++) {
              const t = (i / 100) * Math.PI * 2
              const [sx, sy] = toScreen(rx * Math.cos(t), ry * Math.sin(t))
              if (i === 0) ctx.moveTo(sx, sy)
              else ctx.lineTo(sx, sy)
            }
            ctx.stroke()
          }
          ctx.restore()

          const [x0, y0] = toScreen(px, py)
          // Gradient vector (scaled slightly for visual clarity)
          const [gx, gy] = toScreen(px + fx * 0.65, py + fy * 0.65)
          ctx.save()
          ctx.strokeStyle = '#58c4dd'
          ctx.lineWidth = 2.8
          ctx.beginPath()
          ctx.moveTo(x0, y0)
          ctx.lineTo(gx, gy)
          ctx.stroke()

          // Unit direction u
          const [dx, dy] = toScreen(px + ux * 1.1, py + uy * 1.1)
          ctx.strokeStyle = '#f4d03f'
          ctx.lineWidth = 2.4
          ctx.beginPath()
          ctx.moveTo(x0, y0)
          ctx.lineTo(dx, dy)
          ctx.stroke()

          // Probe point
          ctx.fillStyle = '#83c167'
          ctx.beginPath()
          ctx.arc(x0, y0, 5, 0, Math.PI * 2)
          ctx.fill()
          ctx.restore()
        }}
      />
    </div>
  )
}

const GradientControls: React.FC = () => {
  const { px, py, angleDeg, setField } = useGradStore()
  return (
    <div className="space-y-2.5">
      <div className="text-[12px] text-[#a3a3a3]">
        <KaTeXBlock math={'f(x, y) = \\tfrac{1}{2}x^2 + y^2'} throttleMs={0} />
      </div>
      <ScrubbableNumberInput label="Point x₀" value={px} min={-2.5} max={2.5} step={0.1} onChange={(v) => setField({ px: v })} />
      <ScrubbableNumberInput label="Point y₀" value={py} min={-2.0} max={2.0} step={0.1} onChange={(v) => setField({ py: v })} />
      <ScrubbableNumberInput label="Unit angle θ (deg)" value={angleDeg} min={-180} max={180} step={5} onChange={(v) => setField({ angleDeg: v })} />
    </div>
  )
}

export const GradientTangentPlaneModule: MathModuleContract = {
  id: 'gradient-tangent-plane',
  courseCode: 'MI1121E',
  section: 'Vector Fields & Scalar Calculus',
  title: 'Gradient Vector & Directional Derivatives',
  kind: 'visual',
  beginnerSummary:
    'The gradient ∇f always points perpendicular to the level curve and marks the direction of steepest ascent. Rotate the yellow unit vector u to watch D_u f peak when u aligns with ∇f.',
  formulaAnatomy: {
    title: 'Directional Derivative & Gradient',
    fullLatex:
      'D_{\\textcolor{#F4D03F}{\\mathbf{u}}} f = \\textcolor{#58C4DD}{\\nabla f} \\cdot \\textcolor{#F4D03F}{\\mathbf{u}} = \\|\\textcolor{#58C4DD}{\\nabla f}\\|\\cos\\theta',
    terms: [
      { id: 'gd-grad', latex: '\\nabla f', color: 'blue', label: 'Gradient Vector', meaning: 'Vector of partial derivatives (∂f/∂x, ∂f/∂y), normal to level curves.' },
      { id: 'gd-u', latex: '\\mathbf{u}', color: 'yellow', label: 'Unit Direction', meaning: 'Normalized direction vector with ||u|| = 1.' },
    ],
  },
  guidedSteps: [
    { id: 'gtp-1', prompt: 'Rotate θ until D_u f equals 0.', hint: 'At zero directional derivative, u is tangent to the ellipse level curve (orthogonal to ∇f).' },
    { id: 'gtp-2', prompt: 'Align θ with ∇f and confirm D_u f reaches ||∇f||.', hint: 'Since cos(0) = 1, steepest ascent equals the magnitude of the gradient.' },
  ],
  glossary: [
    { term: 'Level Curve', symbol: 'f(x,y) = c', plainEnglish: 'Set of points in the plane sharing the same height c.' },
    { term: 'Tangent Plane', symbol: 'z - z_0 = \\nabla f \\cdot (\\mathbf{x}-\\mathbf{x}_0)', plainEnglish: 'Best linear flat approximation to a surface at a point.' },
  ],
  theoryLatex: [
    '\\nabla f(x,y) = \\left(\\frac{\\partial f}{\\partial x},\\; \\frac{\\partial f}{\\partial y}\\right)',
    'D_{\\mathbf{u}} f = \\nabla f \\cdot \\mathbf{u},\\quad \\|\\mathbf{u}\\|=1',
  ],
  hypotheses: ['Requires f to be differentiable at (x₀, y₀) (continuous partial derivatives suffice).'],
  CanvasComponent: GradientCanvas,
  ControlsComponent: GradientControls,
}
