import React from 'react'
import { create } from 'zustand'
import type { MathModuleContract, MathPreset } from '../../types/curriculum'
import {
  evalFourierSawtooth,
  evalFourierSquare,
  evalTaylorExp,
  evalTaylorGeom,
  evalTaylorSin,
} from '../../math/seriesOde'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ParameterPanel } from '../../components/primitives/ParameterPanel'
import { GraphFormulaCard } from '../../components/primitives/GraphFormulaCard'
import { drawArrow2D, drawCanvasTag } from '../../components/primitives/canvasAnnotations'

interface SeriesState {
  kind: 'fourier-square' | 'fourier-saw' | 'taylor-sin' | 'taylor-geom' | 'taylor-exp'
  terms: number
}

const PRESETS: MathPreset<SeriesState>[] = [
  {
    id: 'c3-taylor-sin',
    label: 'Taylor Series of sin(x) (Smooth Global Convergence)',
    tier: 'starter',
    description: 'Adding odd-degree polynomials wraps tightly around sin(x) across wider intervals.',
    state: { kind: 'taylor-sin', terms: 5 },
  },
  {
    id: 'c3-fourier-square',
    label: 'Fourier Square Wave (Gibbs Phenomenon)',
    tier: 'edge',
    description: 'At jump discontinuities, partial sums overshoot by ~9% (Gibbs effect) no matter how large N gets!',
    state: { kind: 'fourier-square', terms: 7 },
  },
  {
    id: 'c3-taylor-geom',
    label: 'Geometric Series 1/(1-x) (Radius |x| < 1)',
    tier: 'edge',
    description: 'Converges inside (-1, 1) and explodes outside |x| >= 1 because of the pole at x = 1.',
    state: { kind: 'taylor-geom', terms: 6 },
  },
]

export const useC3Store = create<
  SeriesState & {
    activePresetId: string
    setKind: (k: SeriesState['kind']) => void
    setTerms: (n: number) => void
    applyPreset: (p: MathPreset<SeriesState>) => void
  }
>((set) => ({
  ...PRESETS[1].state,
  activePresetId: PRESETS[1].id,
  setKind: (kind) => set({ kind, activePresetId: '' }),
  setTerms: (terms) => set({ terms }),
  applyPreset: (p) => set({ ...p.state, activePresetId: p.id }),
}))

const C3Canvas: React.FC = () => {
  const { kind, terms } = useC3Store()

  const exactFn = (x: number) => {
    if (kind === 'fourier-square') return Math.sin(x) >= 0 ? 1 : -1
    if (kind === 'fourier-saw') {
      const m = ((x + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI
      return m
    }
    if (kind === 'taylor-sin') return Math.sin(x)
    if (kind === 'taylor-exp') return Math.exp(x)
    return Math.abs(1 - x) < 0.05 ? Number.NaN : 1 / (1 - x)
  }

  const approxFn = (x: number) => {
    if (kind === 'fourier-square') return evalFourierSquare(x, terms)
    if (kind === 'fourier-saw') return evalFourierSawtooth(x, terms)
    if (kind === 'taylor-sin') return evalTaylorSin(x, terms * 2 - 1)
    if (kind === 'taylor-exp') return evalTaylorExp(x, terms)
    return evalTaylorGeom(x, terms)
  }

  return (
    <PlotCanvas2D
      initialScale={56}
      topLeftBanner={
        <GraphFormulaCard
          latex={
            kind === 'fourier-square'
              ? `S_{${terms}}(x) = \\frac{4}{\\pi}\\sum_{k=1}^{${terms}} \\frac{\\sin((2k-1)x)}{2k-1}`
              : kind === 'taylor-geom'
                ? `S_{${terms}}(x) = \\sum_{k=0}^{${terms}} x^k \\approx \\frac{1}{1-x}`
                : kind === 'taylor-sin'
                  ? `S_{${terms}}(x) = \\sum_{k=0}^{${terms - 1}} \\frac{(-1)^k x^{2k+1}}{(2k+1)!}`
                  : `S_{${terms}}(x) = \\sum_{k=1}^{${terms}} \\frac{2(-1)^{k+1}\\sin(kx)}{k}`
          }
          explanation={
            kind === 'fourier-square'
              ? 'Stacking odd sine harmonics approximates the square wave everywhere except ~9% Gibbs spikes at jumps.'
              : kind === 'taylor-geom'
                ? 'Polynomials converge inside (-1, 1) and blow up outside |x| ≥ 1 due to the pole at x = 1.'
                : 'Higher partial sums lock onto the green target curve over a wider interval.'
          }
        />
      }
      hudItems={[
        {
          label: 'Series',
          value:
            kind === 'fourier-square'
              ? 'Fourier square'
              : kind === 'fourier-saw'
                ? 'Fourier sawtooth'
                : kind === 'taylor-sin'
                  ? 'Taylor sin(x)'
                  : kind === 'taylor-exp'
                    ? 'Taylor eˣ'
                    : 'Geometric 1/(1−x)',
          accent: 'sky',
        },
        { label: 'Terms N', value: `${terms}`, accent: 'amber' },
      ]}
      legendItems={[
        { label: 'Partial Sum S_N(x)', style: 'sky' },
        { label: 'Exact Target f(x)', style: 'emerald' },
      ]}
      draw={({ ctx, width, theme, toScreen, toWorld }) => {
        const [xMin] = toWorld(0, 0)
        const [xMax] = toWorld(width, 0)
        const steps = 320

        if (kind === 'taylor-geom') {
          const [sx1] = toScreen(-1, 0)
          const [sx2] = toScreen(1, 0)
          ctx.fillStyle = theme.emerald
          ctx.globalAlpha = 0.08
          ctx.fillRect(sx1, 0, sx2 - sx1, 2000)
          ctx.globalAlpha = 1
        }

        // Exact curve (emerald dashed)
        ctx.save()
        ctx.strokeStyle = theme.emerald
        ctx.setLineDash([5, 4])
        ctx.lineWidth = 1.8
        ctx.beginPath()
        let started = false
        for (let i = 0; i <= steps; i++) {
          const x = xMin + (i / steps) * (xMax - xMin)
          const y = exactFn(x)
          if (!Number.isFinite(y) || Math.abs(y) > 8) {
            started = false
            continue
          }
          const [sx, sy] = toScreen(x, y)
          if (!started) {
            ctx.moveTo(sx, sy)
            started = true
          } else ctx.lineTo(sx, sy)
        }
        ctx.stroke()
        ctx.restore()

        // Partial sum S_N(x) (sky solid)
        ctx.strokeStyle = theme.sky
        ctx.lineWidth = 2.5
        ctx.beginPath()
        started = false
        for (let i = 0; i <= steps; i++) {
          const x = xMin + (i / steps) * (xMax - xMin)
          const y = approxFn(x)
          if (!Number.isFinite(y) || Math.abs(y) > 10) {
            started = false
            continue
          }
          const [sx, sy] = toScreen(x, y)
          if (!started) {
            ctx.moveTo(sx, sy)
            started = true
          } else ctx.lineTo(sx, sy)
        }
        ctx.stroke()

        if (kind === 'fourier-square') {
          const [gx, gy] = toScreen(0.18, 1.18)
          const [tx, ty] = toScreen(0.95, 1.45)
          drawArrow2D(ctx, tx, ty, gx, gy, theme.amber, 1.8)
          drawCanvasTag(ctx, tx + 4, ty, 'Gibbs ~9% overshoot', theme.bg, theme.amber, theme.amber)
        } else if (kind === 'taylor-geom') {
          const [rx, ry] = toScreen(0, -1.4)
          drawCanvasTag(ctx, rx - 46, ry, 'Converges |x|<1 ✓', theme.bg, theme.emerald, theme.emerald)
          const [dx, dy] = toScreen(1.4, 2.2)
          drawCanvasTag(ctx, dx, dy, 'Explodes |x|≥1 ✗', theme.bg, theme.rose, theme.rose)
        }
      }}
    />
  )
}

const C3Controls: React.FC = () => {
  const st = useC3Store()
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-1">
        {(
          [
            ['fourier-square', 'Fourier Square'],
            ['fourier-saw', 'Fourier Sawtooth'],
            ['taylor-sin', 'Taylor sin(x)'],
            ['taylor-geom', 'Taylor 1/(1-x)'],
          ] as const
        ).map(([k, lbl]) => (
          <button
            key={k}
            onClick={() => st.setKind(k)}
            className="py-1 px-2 border font-mono-num text-[10px] cursor-pointer"
            style={
              st.kind === k
                ? { backgroundColor: 'var(--inv-bg)', color: 'var(--inv-fg)', borderColor: 'var(--inv-bg)' }
                : { backgroundColor: 'var(--bg-canvas)', color: 'var(--fg-secondary)', borderColor: 'var(--border-grid)' }
            }
          >
            {lbl}
          </button>
        ))}
      </div>

      <ParameterPanel
        sliders={[
          {
            id: 'c3-terms',
            label: 'Number of Terms N',
            value: st.terms,
            min: 1,
            max: 35,
            step: 1,
            precision: 0,
            onChange: st.setTerms,
          },
        ]}
        presets={PRESETS}
        activePresetId={st.activePresetId}
        onSelectPreset={st.applyPreset}
      />
    </div>
  )
}

export const Calculus3Module: MathModuleContract = {
  id: 'calculus-3-series',
  courseCode: 'MI1131E',
  title: 'Taylor & Fourier Series Convergence',
  subtitleVi: 'Chuỗi Taylor, Chuỗi Fourier & Hiện tượng Gibbs',
  beginnerSummary:
    'Infinite series build complex waves or functions by stacking simple polynomials (Taylor) or sine waves (Fourier). Watch how adding more terms locks onto smooth curves, yet struggles near sudden jumps or poles!',
  guidedSteps: [
    {
      id: 'c3-s1',
      prompt: 'In "Fourier Square Wave", drag Terms N from 1 up to 35 and watch the corners.',
      hint: 'Even at N=35, those sharp rabbit-ear spikes at every jump stay ~9% taller than 1 — that is the Gibbs phenomenon!',
    },
    {
      id: 'c3-s2',
      prompt: 'Switch to "Geometric Series 1/(1-x)" and compare inside vs outside [-1, 1].',
      hint: 'Inside the shaded convergence interval |x| < 1, S_N(x) locks onto 1/(1-x); outside |x| >= 1, polynomial terms blow up.',
    },
  ],
  glossary: [
    {
      term: 'Gibbs Phenomenon',
      plainEnglish: 'Persistent ~9% overshoot of Fourier partial sums next to a jump discontinuity.',
    },
    {
      term: 'Radius of Convergence',
      symbol: 'R',
      plainEnglish: 'The distance from the center where a power series stops converging.',
    },
  ],
  theoryLatex: [
    'f(x) \\approx \\sum_{k=0}^N \\frac{f^{(k)}(0)}{k!}x^k, \\qquad S_N(x) = \\frac{4}{\\pi}\\sum_{k=1}^N \\frac{\\sin((2k-1)x)}{2k-1}',
  ],
  hypotheses: [
    'Pointwise convergence of Taylor series outside (-R, R) fails at the nearest complex-plane singularity (e.g. x=1 for 1/(1-x)).',
    'Uniform convergence fails at discontinuities, causing Gibbs overshoot.',
  ],
  CanvasComponent: C3Canvas,
  ControlsComponent: C3Controls,
}
