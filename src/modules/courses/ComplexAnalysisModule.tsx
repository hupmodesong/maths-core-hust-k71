import React from 'react'
import { create } from 'zustand'
import type { MathModuleContract, MathPreset } from '../../types/curriculum'
import { evalConformalMap, type ConformalMapKind } from '../../math/pdeComplex'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ParameterPanel } from '../../components/primitives/ParameterPanel'
import { GraphFormulaCard } from '../../components/primitives/GraphFormulaCard'
import { drawArrow2D, drawCanvasTag, drawRightAngleMarker } from '../../components/primitives/canvasAnnotations'

interface ComplexState {
  mapKind: ConformalMapKind
  morph: number
}

const PRESETS: MathPreset<ComplexState>[] = [
  {
    id: 'cx-square',
    label: 'Squaring Map w = z² (Critical Point at z = 0)',
    tier: 'starter',
    description: '90° grid intersections stay 90° everywhere EXCEPT z=0 where angles double!',
    state: { mapKind: 'square', morph: 1 },
  },
  {
    id: 'cx-exp',
    label: 'Exponential Map w = e^z (Grid -> Polar Rings)',
    tier: 'standard',
    description: 'Vertical lines turn into concentric circles; horizontal lines become radial rays.',
    state: { mapKind: 'exp', morph: 1 },
  },
  {
    id: 'cx-joukowsky',
    label: 'Joukowsky Transform w = z + 1/z (Airfoil Singularity)',
    tier: 'edge',
    description: 'Maps circles near z = ±1 into sharp airfoil-like cusps where f\'(±1) = 0!',
    state: { mapKind: 'joukowsky', morph: 1 },
  },
]

const useCxStore = create<
  ComplexState & {
    activePresetId: string
    setMapKind: (k: ConformalMapKind) => void
    setMorph: (m: number) => void
    applyPreset: (p: MathPreset<ComplexState>) => void
  }
>((set) => ({
  ...PRESETS[0].state,
  activePresetId: PRESETS[0].id,
  setMapKind: (mapKind) => set({ mapKind, activePresetId: '' }),
  setMorph: (morph) => set({ morph }),
  applyPreset: (p) => set({ ...p.state, activePresetId: p.id }),
}))

const ComplexCanvas: React.FC = () => {
  const st = useCxStore()
  const mapTex =
    st.mapKind === 'square'
      ? 'f(z) = z^2'
      : st.mapKind === 'exp'
        ? 'f(z) = e^z'
        : st.mapKind === 'reciprocal'
          ? 'f(z) = \\frac{1}{z}'
          : 'f(z) = z + \\frac{1}{z}'

  return (
    <PlotCanvas2D
      initialScale={64}
      topLeftBanner={
        <GraphFormulaCard
          latex={`${mapTex},\\quad f'(z_0) \\neq 0 \\implies \\text{conformal}`}
          explanation="Holomorphic maps bend straight grid lines yet preserve 90° intersection angles everywhere except critical points."
        />
      }
      hudItems={[
        {
          label: 'Map f(z)',
          value: st.mapKind === 'square' ? 'z²' : st.mapKind === 'exp' ? 'eᶻ' : st.mapKind === 'reciprocal' ? '1/z' : 'Joukowsky',
          accent: 'sky',
        },
        { label: 'Morph t', value: `${Math.round(st.morph * 100)}%`, accent: 'amber' },
      ]}
      legendItems={[
        { label: 'Re(z) = const', style: 'sky' },
        { label: 'Im(z) = const', style: 'amber' },
      ]}
      draw={({ ctx, height, theme, toScreen }) => {
        const vals = [-1.6, -1.2, -0.8, -0.4, 0, 0.4, 0.8, 1.2, 1.6]
        const lerpMap = (x: number, y: number): [number, number] => {
          const [wx, wy] = evalConformalMap(x, y, st.mapKind)
          if (!Number.isFinite(wx) || !Number.isFinite(wy)) return [Number.NaN, Number.NaN]
          return [(1 - st.morph) * x + st.morph * wx, (1 - st.morph) * y + st.morph * wy]
        }

        const drawCurve = (pts: [number, number][], isHoriz: boolean) => {
          ctx.strokeStyle = isHoriz ? theme.amber : theme.sky
          ctx.lineWidth = 1.8
          ctx.beginPath()
          let started = false
          for (const [wx, wy] of pts) {
            if (!Number.isFinite(wx) || !Number.isFinite(wy) || Math.hypot(wx, wy) > 8) {
              started = false
              continue
            }
            const [sx, sy] = toScreen(wx, wy)
            if (!started) {
              ctx.moveTo(sx, sy)
              started = true
            } else ctx.lineTo(sx, sy)
          }
          ctx.stroke()
        }

        for (const c of vals) {
          const vert: [number, number][] = []
          const horiz: [number, number][] = []
          for (let i = 0; i <= 80; i++) {
            const u = -1.8 + (i / 80) * 3.6
            vert.push(lerpMap(c, u))
            horiz.push(lerpMap(u, c))
          }
          drawCurve(vert, false)
          drawCurve(horiz, true)
        }

        // Show 90° angle preservation at z0 = (0.8, 0.8) + small z-plane inset
        const [zx0, zy0] = lerpMap(0.8, 0.8)
        const [zx1, zy1] = lerpMap(0.95, 0.8)
        const [zx2, zy2] = lerpMap(0.8, 0.95)
        if (Number.isFinite(zx0) && Number.isFinite(zx1) && Number.isFinite(zx2)) {
          const [sx0, sy0] = toScreen(zx0, zy0)
          const [sx1, sy1] = toScreen(zx1, zy1)
          const [sx2, sy2] = toScreen(zx2, zy2)
          drawRightAngleMarker(ctx, sx0, sy0, sx1 - sx0, sy1 - sy0, sx2 - sx0, sy2 - sy0, theme.emerald, 12)
          drawCanvasTag(ctx, sx0 + 10, sy0 - 10, '90° preserved ✓', theme.bg, theme.emerald, theme.emerald)
        }

        const bx = 20
        const by = height - 106
        ctx.fillStyle = theme.bg
        ctx.fillRect(bx - 6, by - 18, 128, 66)
        ctx.strokeStyle = theme.axis
        ctx.strokeRect(bx - 6, by - 18, 128, 66)
        for (let k = 0; k <= 3; k++) {
          ctx.strokeStyle = theme.sky
          ctx.beginPath()
          ctx.moveTo(bx + k * 14, by)
          ctx.lineTo(bx + k * 14, by + 42)
          ctx.stroke()
          ctx.strokeStyle = theme.amber
          ctx.beginPath()
          ctx.moveTo(bx, by + k * 14)
          ctx.lineTo(bx + 42, by + k * 14)
          ctx.stroke()
        }
        drawCanvasTag(ctx, bx - 4, by - 10, 'z-plane', theme.bg, theme.secondary)
        drawArrow2D(ctx, bx + 48, by + 21, bx + 78, by + 21, theme.emerald, 2)
        drawCanvasTag(ctx, bx + 80, by + 21, 'f(z)', theme.bg, theme.emerald)
      }}
    />
  )
}

const ComplexControls: React.FC = () => {
  const st = useCxStore()
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-1">
        {(['square', 'exp', 'reciprocal', 'joukowsky'] as const).map((k) => (
          <button
            key={k}
            onClick={() => st.setMapKind(k)}
            className="py-1 font-mono-num text-[10px] border cursor-pointer"
            style={
              st.mapKind === k
                ? { backgroundColor: 'var(--inv-bg)', color: 'var(--inv-fg)', borderColor: 'var(--inv-bg)' }
                : { backgroundColor: 'var(--bg-canvas)', color: 'var(--fg-secondary)', borderColor: 'var(--border-grid)' }
            }
          >
            {k === 'square' ? 'Square (z²)' : k === 'exp' ? 'Exp (eᶻ)' : k === 'reciprocal' ? 'Reciprocal (1/z)' : 'Joukowsky'}
          </button>
        ))}
      </div>

      <ParameterPanel
        sliders={[
          {
            id: 'cx-morph',
            label: 'Conformal Morph z -> f(z)',
            value: st.morph,
            min: 0,
            max: 1,
            step: 0.02,
            onChange: st.setMorph,
          },
        ]}
        presets={PRESETS}
        activePresetId={st.activePresetId}
        onSelectPreset={st.applyPreset}
      />
    </div>
  )
}

export const ComplexAnalysisModule: MathModuleContract = {
  id: 'complex-conformal',
  courseCode: 'MI3080E',
  title: 'Holomorphic Functions & Conformal Mappings',
  subtitleVi: 'Giải tích phức & Ánh xạ bảo giác',
  beginnerSummary:
    'Smooth complex functions f(z) bend straight grid lines into curves, yet amazingly preserve every 90° intersection angle wherever f\'(z) != 0! Only at critical points like z=0 (for z²) do angles double or form cusps.',
  guidedSteps: [
    {
      id: 'cx-s1',
      prompt: 'Scrub Conformal Morph from 0 to 1 on w = z² and watch the 90° grid intersections.',
      hint: 'Away from z=0 every solid and dashed curve still crosses perpendicularly; at z=0 angles double because f\'(0) = 0.',
    },
  ],
  glossary: [
    {
      term: 'Conformal Map',
      plainEnglish: 'A complex map that preserves local angles between intersecting curves.',
    },
  ],
  theoryLatex: [
    'f\'(z_0) \\neq 0 \\implies f \\text{ rotates by } \\arg f\'(z_0) \\text{ and scales by } |f\'(z_0)|',
  ],
  hypotheses: [
    'Angle preservation fails at zeros of the derivative f\'(z) = 0 (like z = 0 for z² or z = ±1 for z + 1/z).',
  ],
  CanvasComponent: ComplexCanvas,
  ControlsComponent: ComplexControls,
}
