import React, { useEffect, useState } from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import { evalBanachCobweb, type BanachPresetId } from '../../math/hustCalcExtras'
import { prefersReducedMotion } from '../../utils/tween'

const PRESET_LIST: { id: BanachPresetId; label: string }[] = [
  { id: 'cos-fixed', label: 'T(x) = cos(x) (Dottie number)' },
  { id: 'linear-contraction', label: 'T(x) = qx + 1 (tunable q)' },
  { id: 'heron-root', label: 'T(x) = ½(x + 2/x) (√2)' },
]

interface BfpState {
  presetId: BanachPresetId
  x0: number
  steps: number
  qLinear: number
  setField: (patch: Partial<BfpState>) => void
}

export const useBfpStore = create<BfpState>((set) => ({
  presetId: 'cos-fixed',
  x0: 0.1,
  steps: 8,
  qLinear: 0.6,
  setField: (patch) => set(patch),
}))

const BfpCanvas: React.FC = () => {
  const { presetId, x0, steps, qLinear } = useBfpStore()
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [progress, setProgress] = useState(steps)
  const res = evalBanachCobweb(presetId, x0, steps, qLinear)
  const xn = res.iterates[res.iterates.length - 1]

  useEffect(() => {
    if (!playing) {
      setProgress(steps)
    }
  }, [steps, presetId, x0, qLinear, playing])

  useEffect(() => {
    if (!playing) return
    if (prefersReducedMotion()) {
      setProgress(steps)
      setPlaying(false)
      return
    }
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      setProgress((prev) => {
        const next = prev + dt * 1.4 * speed
        if (next >= steps) {
          setPlaying(false)
          return steps
        }
        return next
      })
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, speed, steps])

  const activeProg = playing ? progress : steps

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="px-3 py-1.5 border-b text-center" style={{ borderColor: '#1a1a1a' }}>
        <KaTeXBlock math={res.latex} displayMode throttleMs={0} />
      </div>

      <div className="flex-1 min-h-[260px]">
        <PlotCanvas2D
          initialScale={presetId === 'linear-contraction' ? 62 : 160}
          initialOffset={presetId === 'linear-contraction' ? [2.0, 2.0] : presetId === 'heron-root' ? [1.6, 1.5] : [0.65, 0.65]}
          animation={{
            playing,
            onToggle: () => {
              if (!playing && progress >= steps - 0.05) {
                setProgress(0)
              }
              setPlaying((p) => !p)
            },
            speed,
            onCycleSpeed: () => setSpeed((v) => (v === 0.5 ? 1 : v === 1 ? 2 : 0.5)),
            label: 'Cobweb',
          }}
          legendItems={[
            { label: 'y = T(x)', style: 'sky' },
            { label: 'Cobweb iterates', style: 'amber' },
            { label: 'y = x', style: 'dashed' },
          ]}
          hudItems={[
            { label: 'Contraction q', value: res.q.toFixed(3), accent: res.isContraction ? 'emerald' : 'rose' },
            { label: `x_${steps}`, value: xn.toFixed(5), accent: 'amber' },
            ...(res.actualError !== null
              ? [{ label: '|x_n − x*|', value: res.actualError.toExponential(2), accent: 'emerald' as const }]
              : []),
            ...(res.aPrioriBound !== null
              ? [{ label: 'Banach bound', value: res.aPrioriBound.toExponential(2), accent: 'sky' as const }]
              : []),
          ]}
          draw={({ ctx, width, toScreen, toWorld }) => {
            const [wxMin] = toWorld(0, 0)
            const [wxMax] = toWorld(width, 0)

            // Diagonal y = x
            const [dx1, dy1] = toScreen(wxMin, wxMin)
            const [dx2, dy2] = toScreen(wxMax, wxMax)
            ctx.save()
            ctx.strokeStyle = '#555555'
            ctx.lineWidth = 1.4
            ctx.setLineDash([5, 5])
            ctx.beginPath()
            ctx.moveTo(dx1, dy1)
            ctx.lineTo(dx2, dy2)
            ctx.stroke()
            ctx.restore()

            // Curve y = T(x)
            ctx.save()
            ctx.strokeStyle = '#58c4dd'
            ctx.lineWidth = 2.4
            ctx.beginPath()
            let on = false
            for (let i = 0; i <= 360; i++) {
              const x = wxMin + (i / 360) * (wxMax - wxMin)
              if (presetId === 'heron-root' && x < 0.25) {
                on = false
                continue
              }
              const y = res.evalT(x)
              if (!Number.isFinite(y) || Math.abs(y) > 25) {
                on = false
                continue
              }
              const [sx, sy] = toScreen(x, y)
              if (!on) {
                ctx.moveTo(sx, sy)
                on = true
              } else ctx.lineTo(sx, sy)
            }
            ctx.stroke()
            ctx.restore()

            // Animated cobweb staircase with glowing tracer dot
            ctx.save()
            ctx.strokeStyle = '#f4d03f'
            ctx.lineWidth = 1.9
            ctx.beginPath()
            const [startX, startY] = toScreen(res.iterates[0], 0)
            ctx.moveTo(startX, startY)
            let tracerX = res.iterates[0]
            let tracerY = 0
            for (let i = 0; i < res.iterates.length - 1; i++) {
              if (activeProg <= i) break
              const frac = Math.min(1, activeProg - i)
              const xi = res.iterates[i]
              const xNext = res.iterates[i + 1]
              if (frac <= 0.5) {
                const t = frac * 2
                tracerX = xi
                tracerY = (i === 0 ? 0 : xi) + (xNext - (i === 0 ? 0 : xi)) * t
                const [sx, sy] = toScreen(tracerX, tracerY)
                ctx.lineTo(sx, sy)
              } else {
                const [sx1, sy1] = toScreen(xi, xNext)
                ctx.lineTo(sx1, sy1)
                const t = (frac - 0.5) * 2
                tracerX = xi + (xNext - xi) * t
                tracerY = xNext
                const [sx2, sy2] = toScreen(tracerX, tracerY)
                ctx.lineTo(sx2, sy2)
              }
            }
            ctx.stroke()

            if (playing) {
              const [tx, ty] = toScreen(tracerX, tracerY)
              ctx.fillStyle = '#f4d03f'
              ctx.beginPath()
              ctx.arc(tx, ty, 5.2, 0, Math.PI * 2)
              ctx.fill()
              ctx.strokeStyle = '#000000'
              ctx.lineWidth = 1.6
              ctx.stroke()
            }
            ctx.restore()

            // Fixed point dot
            if (res.fixedPoint !== null && Math.abs(res.fixedPoint) < 20) {
              const [fx, fy] = toScreen(res.fixedPoint, res.fixedPoint)
              ctx.beginPath()
              ctx.arc(fx, fy, 5.5, 0, Math.PI * 2)
              ctx.fillStyle = '#83c167'
              ctx.fill()
              ctx.strokeStyle = '#000000'
              ctx.lineWidth = 2
              ctx.stroke()
            }
          }}
        />
      </div>
    </div>
  )
}

const BfpControls: React.FC = () => {
  const { presetId, x0, steps, qLinear, setField } = useBfpStore()
  return (
    <div className="space-y-2.5">
      <div className="space-y-1.5">
        <div className="text-[11.5px] text-[#737373]">Contraction map</div>
        {PRESET_LIST.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setField({ presetId: p.id })}
            className="w-full px-3 py-2 rounded-md border text-left text-[12px] cursor-pointer transition-colors"
            style={{
              borderColor: presetId === p.id ? '#ffffff' : '#1f1f1f',
              backgroundColor: presetId === p.id ? '#141414' : '#000000',
              color: presetId === p.id ? '#ffffff' : '#a3a3a3',
            }}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="space-y-3 pt-2 border-t" style={{ borderColor: '#1a1a1a' }}>
        <ScrubbableNumberInput label="Start x₀" value={x0} onChange={(v) => setField({ x0: v })} step={0.1} min={0.0} max={2.5} precision={2} />
        <ScrubbableNumberInput label="Iterations n" value={steps} onChange={(v) => setField({ steps: Math.round(v) })} step={1} min={1} max={15} precision={0} />
        {presetId === 'linear-contraction' && (
          <ScrubbableNumberInput label="Lipschitz factor q" value={qLinear} onChange={(v) => setField({ qLinear: v })} step={0.05} min={0.1} max={1.15} precision={2} />
        )}
      </div>
    </div>
  )
}

export const BanachFixedPointModule: MathModuleContract = {
  id: 'banach-fixed-point',
  courseCode: 'MI2060E',
  title: 'Metric spaces & Banach fixed-point theorem',
  kind: 'visual',
  beginnerSummary:
    'If a self-map T on a complete metric space strictly shrinks every pairwise distance by a factor q < 1, iterating x_{n+1} = T(x_n) from any starting point converges geometrically to one unique fixed point x* = T(x*).',
  formulaAnatomy: {
    title: 'Contraction & a priori error bound',
    fullLatex:
      'd(T(x), T(y)) \\le \\textcolor{#F4D03F}{q}\\,d(x,y) \\implies d(x_n, \\textcolor{#83C167}{x^*}) \\le \\frac{\\textcolor{#F4D03F}{q^n}}{1-\\textcolor{#F4D03F}{q}}\\,d(\\textcolor{#58C4DD}{x_1, x_0})',
    terms: [
      { id: 'bfp-q', latex: 'q', color: 'yellow', label: 'Contraction factor', meaning: 'Must satisfy 0 ≤ q < 1 strictly across the entire space.' },
      { id: 'bfp-x', latex: 'x^*', color: 'green', label: 'Unique fixed point', meaning: 'Intersection of y = T(x) with the diagonal y = x.' },
      { id: 'bfp-d', latex: 'x_1, x_0', color: 'blue', label: 'Initial step', meaning: 'Sets the scale for the geometric error guarantee.' },
    ],
  },
  workedDerivations: [
    {
      title: 'Why completeness matters',
      latex: 'd(x_m, x_n) \\le \\frac{q^n}{1-q}\\,d(x_1, x_0) \\longrightarrow 0',
      explanation: 'Banach proves (x_n) is Cauchy; completeness of the metric space guarantees the limit x* actually lives inside the space.',
    },
  ],
  guidedSteps: [
    { id: 'bfp-1', prompt: 'On T(x) = qx + 1, push q above 1.00 and watch the cobweb escape to infinity.', hint: 'Strict contraction requires q < 1.' },
    { id: 'bfp-2', prompt: 'Compare |x_n − x*| against the blue Banach upper bound on T(x) = cos(x).', hint: 'The actual error always stays below the theoretical geometric bound.' },
  ],
  glossary: [
    { term: 'Complete metric space', plainEnglish: 'A metric space in which every Cauchy sequence converges to a point in the space.' },
    { term: 'Contraction mapping', plainEnglish: 'A Lipschitz map with constant q strictly less than 1.' },
  ],
  theoryLatex: [
    'd(T(x), T(y)) \\le q\\,d(x,y),\\; q \\in [0, 1) \\implies \\exists!\\, x^*:\\; T(x^*) = x^*',
    'd(x_n, x^*) \\le \\frac{q^n}{1-q}\\,d(x_1, x_0)',
  ],
  hypotheses: [
    'Condition d(T(x), T(y)) < d(x, y) without a uniform constant q < 1 is NOT sufficient on non-compact spaces.',
  ],
  CanvasComponent: BfpCanvas,
  ControlsComponent: BfpControls,
}
