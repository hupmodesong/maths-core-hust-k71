import React, { useEffect, useMemo } from 'react'
import { create } from 'zustand'
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { PresetIcons, VisualPresetButton } from '../../components/primitives/VisualPresetButton'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import {
  evalLeibnizMix,
  type LeibnizUId,
  type LeibnizVId,
} from '../../math/hustCalcExtras'

const U_OPTIONS: { id: LeibnizUId; latex: string; icon: React.ReactNode }[] = [
  { id: 'x', latex: 'x', icon: PresetIcons.curveLine('#58C4DD') },
  { id: 'x-plus-1', latex: 'x+1', icon: PresetIcons.curveLine('#58C4DD') },
  { id: 'x2', latex: 'x^2', icon: PresetIcons.curvePoly2('#58C4DD') },
  { id: 'x3', latex: 'x^3', icon: PresetIcons.curvePoly3('#58C4DD') },
]

const V_OPTIONS: { id: LeibnizVId; latex: string; icon: React.ReactNode }[] = [
  { id: 'exp', latex: 'e^x', icon: PresetIcons.curveExp('#F4D03F') },
  { id: 'exp2x', latex: 'e^{2x}', icon: PresetIcons.curveExp('#F4D03F') },
  { id: 'sin', latex: '\\sin x', icon: PresetIcons.curveSin('#F4D03F') },
  { id: 'cos', latex: '\\cos x', icon: PresetIcons.curveCos('#F4D03F') },
  { id: 'ln1px', latex: '\\ln(1+x)', icon: PresetIcons.curveLog('#83C167') },
]

const TERM_COLORS = ['#58C4DD', '#83C167', '#F4D03F', '#9A72AC', '#5CD0B3']

interface LeibnizState {
  uId: LeibnizUId
  vId: LeibnizVId
  n: number
  isPlaying: boolean
  activeTermK: number | null
  showFactors: boolean
  setField: (patch: Partial<LeibnizState>) => void
}

const useLeibnizStore = create<LeibnizState>((set) => ({
  uId: 'x2',
  vId: 'sin',
  n: 2,
  isPlaying: false,
  activeTermK: null,
  showFactors: true,
  setField: (patch) => set(patch),
}))

const PascalBranchTree: React.FC<{
  uId: LeibnizUId
  vId: LeibnizVId
  n: number
  activeTermK: number | null
  onSelectK: (k: number | null) => void
}> = ({ uId, vId, n, activeTermK, onSelectK }) => {
  const mix = useMemo(() => evalLeibnizMix(uId, vId, n), [uId, vId, n])
  const rows = mix.pascalRows
  const levels = rows.length
  const W = 560
  const rowH = 38
  const padY = 22
  const H = padY * 2 + (levels - 1) * rowH

  const pos = (lvl: number, k: number): [number, number] => {
    const spread = Math.min(78, (W - 90) / Math.max(1, levels - 1))
    const x = W / 2 + (k - lvl / 2) * spread
    const y = padY + lvl * rowH
    return [x, y]
  }

  return (
    <div className="px-3 py-2 border-b overflow-x-auto" style={{ borderColor: '#1f1f1f', backgroundColor: '#050505' }}>
      <div className="flex items-center justify-between gap-2 mb-1 px-1">
        <span className="font-mono-num text-[10px] text-[#737373]">
          d/dx split tree · <span className="text-[#58C4DD]">↙ u′</span> · <span className="text-[#F4D03F]">↘ v′</span>
          {n > 5 ? ` (showing levels 0–5 of ${n})` : ''}
        </span>
        <span className="font-mono-num text-[10px] text-[#555555]">
          {mix.terms.filter((t) => t.alive).length} alive / {mix.terms.length} total
        </span>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[680px] mx-auto block" style={{ minWidth: 360 }}>
        {/* Edges */}
        {rows.slice(0, -1).map((row, lvl) =>
          row.map((node) => {
            const [x1, y1] = pos(lvl, node.k)
            const [xR, yR] = pos(lvl + 1, node.k) // differentiate v
            const [xL, yL] = pos(lvl + 1, node.k + 1) // differentiate u
            const leftAlive = node.k + 1 <= mix.degreeU
            const rightAlive = node.alive
            return (
              <g key={`e-${lvl}-${node.k}`}>
                <line
                  x1={x1}
                  y1={y1 + 9}
                  x2={xR}
                  y2={yR - 9}
                  stroke={rightAlive ? '#F4D03F' : '#262626'}
                  strokeWidth={rightAlive ? 1.25 : 1}
                  strokeOpacity={rightAlive ? 0.65 : 0.4}
                  strokeDasharray={rightAlive ? undefined : '2 2'}
                />
                <line
                  x1={x1}
                  y1={y1 + 9}
                  x2={xL}
                  y2={yL - 9}
                  stroke={leftAlive ? '#58C4DD' : '#262626'}
                  strokeWidth={leftAlive ? 1.25 : 1}
                  strokeOpacity={leftAlive ? 0.7 : 0.4}
                  strokeDasharray={leftAlive ? undefined : '2 2'}
                />
              </g>
            )
          }),
        )}

        {/* Nodes */}
        {rows.map((row, lvl) =>
          row.map((node) => {
            const [x, y] = pos(lvl, node.k)
            const isLeaf = lvl === rows.length - 1
            const selected = isLeaf && lvl === n && activeTermK === node.k
            const fill = !node.alive
              ? '#0a0a0a'
              : selected
                ? `${TERM_COLORS[node.k % TERM_COLORS.length]}33`
                : '#111111'
            const stroke = !node.alive
              ? '#242424'
              : selected
                ? TERM_COLORS[node.k % TERM_COLORS.length]
                : isLeaf
                  ? TERM_COLORS[node.k % TERM_COLORS.length]
                  : '#3a3a3a'

            return (
              <g
                key={`n-${lvl}-${node.k}`}
                style={{ cursor: isLeaf && lvl === n ? 'pointer' : 'default' }}
                onMouseEnter={() => isLeaf && lvl === n && onSelectK(node.k)}
                onMouseLeave={() => onSelectK(null)}
                onClick={() =>
                  isLeaf && lvl === n && onSelectK(activeTermK === node.k ? null : node.k)
                }
              >
                <rect
                  x={x - 28}
                  y={y - 10}
                  width={56}
                  height={20}
                  rx={5}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={selected ? 1.8 : 1}
                />
                <text
                  x={x}
                  y={y + 3.5}
                  textAnchor="middle"
                  fontSize={9}
                  fontFamily="JetBrains Mono, monospace"
                  fill={node.alive ? '#e5e5e5' : '#4a4a4a'}
                  textDecoration={node.alive ? undefined : 'line-through'}
                >
                  {node.alive ? `${node.binom > 1 ? `${node.binom}·` : ''}u${node.k}v${lvl - node.k}` : '0'}
                </text>
              </g>
            )
          }),
        )}
      </svg>
    </div>
  )
}

const LeibnizCanvas: React.FC = () => {
  const { uId, vId, n, isPlaying, activeTermK, showFactors, setField } = useLeibnizStore()
  const mix = useMemo(() => evalLeibnizMix(uId, vId, n), [uId, vId, n])
  const aliveTerms = mix.terms.filter((t) => t.alive)

  useEffect(() => {
    if (!isPlaying) return
    const timer = window.setInterval(() => {
      const cur = useLeibnizStore.getState().n
      if (cur >= 6) {
        setField({ isPlaying: false })
      } else {
        setField({ n: cur + 1 })
      }
    }, 1100)
    return () => window.clearInterval(timer)
  }, [isPlaying, setField])

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Live Expansion Formula */}
      <div className="px-3 py-1.5 border-b text-center overflow-x-auto" style={{ borderColor: '#1f1f1f' }}>
        <KaTeXBlock
          math={`\\bigl(\\textcolor{#58C4DD}{${mix.uLatex}}\\,\\textcolor{#F4D03F}{${mix.vLatex}}\\bigr)^{(${n})} = ${mix.resultLatex}`}
          displayMode
          throttleMs={0}
        />
      </div>

      {/* Visual Pascal / Derivative Split Tree */}
      <PascalBranchTree
        uId={uId}
        vId={vId}
        n={n}
        activeTermK={activeTermK}
        onSelectK={(k) => setField({ activeTermK: k })}
      />

      {/* Synchronized Plot of u, v, terms, and sum (uv)^(n) */}
      <div className="flex-1 min-h-[250px]">
        <PlotCanvas2D
          key={`${uId}-${vId}`}
          initialScale={46}
          initialOffset={vId === 'ln1px' ? [1.2, 0] : [0, 0]}
          legendItems={[
            { label: `(uv)^(${n}) sum`, style: 'solid' },
            ...(showFactors
              ? [
                  { label: `u(x)`, style: 'sky' as const },
                  { label: `v(x)`, style: 'amber' as const },
                ]
              : []),
          ]}
          hudItems={[
            { label: 'Order n', value: String(n), accent: 'sky' },
            { label: 'Alive terms', value: `${aliveTerms.length} / ${mix.terms.length}`, accent: 'emerald' },
          ]}
          draw={({ ctx, width, toScreen, toWorld }) => {
            const [wxMin] = toWorld(0, 0)
            const [wxMax] = toWorld(width, 0)

            const plot = (
              fn: (x: number) => number,
              color: string,
              lineWidth: number,
              dashed = false,
              alpha = 1,
            ) => {
              ctx.save()
              ctx.strokeStyle = color
              ctx.lineWidth = lineWidth
              ctx.globalAlpha = alpha
              if (dashed) ctx.setLineDash([5, 4])
              ctx.beginPath()
              let on = false
              for (let i = 0; i <= 360; i++) {
                const x = wxMin + (i / 360) * (wxMax - wxMin)
                const y = fn(x)
                if (!Number.isFinite(y) || Math.abs(y) > 80) {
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
            }

            if (showFactors) {
              plot((x) => mix.evalU(0, x), '#58C4DD', 1.3, true, 0.55)
              plot((x) => mix.evalV(0, x), '#F4D03F', 1.3, true, 0.55)
            }

            aliveTerms.forEach((t) => {
              const col = TERM_COLORS[t.k % TERM_COLORS.length]
              const isFocus = activeTermK === t.k
              plot(
                t.evalTerm,
                col,
                isFocus ? 2.6 : 1.35,
                false,
                activeTermK === null ? 0.55 : isFocus ? 1 : 0.16,
              )
            })

            plot(mix.evalDn, '#ffffff', 2.4, false, activeTermK === null ? 1 : 0.35)
          }}
        />
      </div>

      {/* Interactive Term Pills Strip (hover/click to isolate curve) */}
      <div
        className="px-3 py-2 border-t flex flex-wrap items-center gap-1.5 overflow-x-auto"
        style={{ borderColor: '#1f1f1f', backgroundColor: '#000000' }}
      >
        {mix.terms.map((t) => {
          const col = t.alive ? TERM_COLORS[t.k % TERM_COLORS.length] : '#444444'
          const active = activeTermK === t.k
          return (
            <button
              key={t.k}
              type="button"
              disabled={!t.alive}
              onMouseEnter={() => t.alive && setField({ activeTermK: t.k })}
              onMouseLeave={() => setField({ activeTermK: null })}
              onClick={() => t.alive && setField({ activeTermK: active ? null : t.k })}
              className="px-2 py-1 rounded border text-[11px] font-mono-num flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-default transition-colors"
              style={{
                borderColor: active ? col : t.alive ? '#262626' : '#161616',
                backgroundColor: active ? `${col}1E` : '#050505',
                color: t.alive ? '#e5e5e5' : '#555555',
              }}
            >
              <span style={{ color: col }}>k={t.k}</span>
              <KaTeXBlock math={t.alive ? t.termLatex : '0'} throttleMs={0} />
            </button>
          )
        })}
      </div>
    </div>
  )
}

const LeibnizControls: React.FC = () => {
  const { uId, vId, n, isPlaying, showFactors, setField } = useLeibnizStore()

  return (
    <div className="space-y-2.5">
      <div className="space-y-1.5">
        <div className="font-mono-num text-[10px] text-[#58C4DD]">Slot 1 · u(x)</div>
        <div className="grid grid-cols-2 gap-1.5">
          {U_OPTIONS.map((o) => (
            <VisualPresetButton
              key={o.id}
              compact
              active={uId === o.id}
              onClick={() => setField({ uId: o.id, activeTermK: null })}
              latex={o.latex}
              thumbnail={o.icon}
              accentColor="#58C4DD"
            />
          ))}
        </div>
      </div>

      <div className="space-y-1.5 pt-2 border-t" style={{ borderColor: '#1f1f1f' }}>
        <div className="font-mono-num text-[10px] text-[#F4D03F]">Slot 2 · v(x)</div>
        <div className="grid grid-cols-2 gap-1.5">
          {V_OPTIONS.map((o) => (
            <VisualPresetButton
              key={o.id}
              compact
              active={vId === o.id}
              onClick={() => setField({ vId: o.id, activeTermK: null })}
              latex={o.latex}
              thumbnail={o.icon}
              accentColor="#F4D03F"
            />
          ))}
        </div>
      </div>

      <div className="space-y-2.5 pt-2 border-t" style={{ borderColor: '#1f1f1f' }}>
        <ScrubbableNumberInput
          label="Order n"
          value={n}
          onChange={(val) => setField({ n: Math.max(1, Math.min(10, Math.round(val))), isPlaying: false, activeTermK: null })}
          step={1}
          min={1}
          max={10}
          precision={0}
        />
        <div className="grid grid-cols-[auto_1fr_auto] gap-1.5">
          <button
            type="button"
            onClick={() => setField({ n: Math.max(1, n - 1), isPlaying: false })}
            className="h-8 px-2.5 rounded border border-[#262626] text-white hover:bg-[#141414] cursor-pointer"
            aria-label="Decrease order n"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (!isPlaying && n >= 6) setField({ n: 1, isPlaying: true })
              else setField({ isPlaying: !isPlaying })
            }}
            className="h-8 px-2.5 rounded border border-[#3a3a3a] bg-[#111111] text-white text-[11.5px] font-medium flex items-center justify-center gap-1.5 hover:bg-[#1a1a1a] cursor-pointer"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isPlaying ? 'Pause' : 'Step n'}</span>
          </button>
          <button
            type="button"
            onClick={() => setField({ n: Math.min(10, n + 1), isPlaying: false })}
            className="h-8 px-2.5 rounded border border-[#262626] text-white hover:bg-[#141414] cursor-pointer"
            aria-label="Increase order n"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <label className="flex items-center gap-2 text-[11.5px] text-[#a3a3a3] cursor-pointer pt-1">
        <input
          type="checkbox"
          checked={showFactors}
          onChange={(e) => setField({ showFactors: e.target.checked })}
          className="accent-white"
        />
        <span>Overlay u(x) &amp; v(x) dashed</span>
      </label>
    </div>
  )
}

export const LeibnizHigherDerivativesModule: MathModuleContract = {
  id: 'leibniz-higher-derivatives',
  courseCode: 'MI1111E',
  title: "Leibniz's Rule & Higher-Order Derivatives",
  kind: 'visual',
  beginnerSummary:
    'Mix any polynomial u(x) with a cyclic/log factor v(x). Each differentiation splits every term into a blue u-branch and yellow v-branch, mirroring Pascal’s triangle until u^(k) collapses to zero.',
  formulaAnatomy: {
    title: "Leibniz's General Product Rule",
    fullLatex:
      '(\\textcolor{#58C4DD}{u}\\textcolor{#F4D03F}{v})^{(n)} = \\sum_{k=0}^{n} \\textcolor{#83C167}{\\binom{n}{k}} \\textcolor{#58C4DD}{u^{(k)}} \\textcolor{#F4D03F}{v^{(n-k)}}',
    terms: [
      { id: 'lb-u', latex: 'u^{(k)}', color: 'blue', label: 'Polynomial u', meaning: 'Dies to 0 once k > deg(u).' },
      { id: 'lb-v', latex: 'v^{(n-k)}', color: 'yellow', label: 'Cyclic v', meaning: 'Differentiated the remaining n − k times.' },
      { id: 'lb-b', latex: '\\binom{n}{k}', color: 'green', label: 'Pascal Weight', meaning: 'Paths in the split tree reaching (k, n−k).' },
    ],
  },
  workedDerivations: [
    {
      title: 'n = 1 (Product Rule)',
      latex: '(uv)\' = u\'v + uv\'',
      explanation: 'One split: differentiate u or v.',
    },
    {
      title: 'n = 2 (Second Split)',
      latex: '(uv)\'\' = u\'\'v + 2u\'v\' + uv\'\'',
      explanation: 'Mixed term u′v′ appears twice → binomial 2.',
    },
    {
      title: 'General Order n',
      latex: '(uv)^{(n)} = \\sum_{k=0}^{n} \\binom{n}{k} u^{(k)} v^{(n-k)}',
      explanation: 'Truncates at k = deg(u) when u is a polynomial.',
    },
  ],
  guidedSteps: [
    { id: 'lb-1', prompt: 'Pick u(x) = x² and press Step n from 1 to 5.', hint: 'Watch every node with k ≥ 3 cross out to 0.' },
    { id: 'lb-2', prompt: 'Hover a leaf term pill to isolate its curve vs the white sum.', hint: 'Surviving colored curves sum pointwise to (uv)^(n).' },
  ],
  glossary: [
    { term: "Leibniz's Rule", symbol: '(uv)^{(n)}', plainEnglish: 'Binomial expansion for the n-th derivative of a product.' },
  ],
  theoryLatex: [
    '(uv)^{(n)} = \\sum_{k=0}^{n} \\binom{n}{k} u^{(k)} v^{(n-k)}',
    '\\deg(u) = d \\implies \\text{at most } d+1 \\text{ nonzero terms}',
  ],
  hypotheses: [
    'Both u(x) and v(x) must be n-times differentiable on the interval.',
  ],
  CanvasComponent: LeibnizCanvas,
  ControlsComponent: LeibnizControls,
}
