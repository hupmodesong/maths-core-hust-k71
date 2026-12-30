import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { create } from 'zustand'
import { MathText } from '../../components/common/MathText'
import {
  getDefaultSimParams,
  getUpperDivSimConfig,
  type SimGridCell,
  type SimVisual,
} from './upperDivisionSimEngine'

interface UpperDivSimStore {
  valuesByChapter: Record<string, Record<string, number>>
  setParam: (chapterId: string, key: string, value: number) => void
  resetChapter: (chapterId: string) => void
}

const useUpperDivSimStore = create<UpperDivSimStore>((set) => ({
  valuesByChapter: {},
  setParam: (chapterId, key, value) =>
    set((s) => ({
      valuesByChapter: {
        ...s.valuesByChapter,
        [chapterId]: {
          ...(s.valuesByChapter[chapterId] ?? {}),
          [key]: value,
        },
      },
    })),
  resetChapter: (chapterId) =>
    set((s) => {
      const next = { ...s.valuesByChapter }
      delete next[chapterId]
      return { valuesByChapter: next }
    }),
}))

function colorVar(color?: 'blue' | 'yellow' | 'green' | 'red' | 'purple' | 'teal'): string {
  switch (color) {
    case 'yellow':
      return 'var(--m-yellow)'
    case 'green':
      return 'var(--m-green)'
    case 'red':
      return 'var(--m-red)'
    case 'purple':
      return 'var(--m-purple)'
    case 'teal':
      return 'var(--m-teal)'
    case 'blue':
    default:
      return 'var(--m-blue)'
  }
}

function cellBg(tone: SimGridCell['tone']): string {
  switch (tone) {
    case 'blue':
      return 'var(--hl-sky-soft)'
    case 'green':
      return 'var(--hl-emerald-soft)'
    case 'red':
      return 'var(--hl-rose-soft)'
    case 'yellow':
      return 'var(--hl-amber-soft)'
    case 'purple':
      return 'var(--hl-purple-soft)'
    default:
      return 'var(--bg-elevated)'
  }
}

const PlotVisual: React.FC<{ visual: Extract<SimVisual, { kind: 'plot' | 'scatter' }> }> = ({
  visual,
}) => {
  const W = 680
  const H = 340
  const pad = { l: 48, r: 22, t: 20, b: 38 }
  const [xMin, xMax] = visual.xDomain
  const [yMin, yMax] = visual.yDomain
  const sx = (x: number) => pad.l + ((x - xMin) / Math.max(1e-6, xMax - xMin)) * (W - pad.l - pad.r)
  const sy = (y: number) => H - pad.b - ((y - yMin) / Math.max(1e-6, yMax - yMin)) * (H - pad.t - pad.b)

  const xTicks = Array.from({ length: 5 }, (_, i) => xMin + ((xMax - xMin) * i) / 4)
  const yTicks = Array.from({ length: 5 }, (_, i) => yMin + ((yMax - yMin) * i) / 4)
  const svgRef = useRef<SVGSVGElement | null>(null)
  const [hoverX, setHoverX] = useState<number | null>(null)

  const hoveredSamples = useMemo(() => {
    if (hoverX === null || visual.kind !== 'plot') return []
    return visual.series
      .map((s) => {
        if (s.points.length === 0) return null
        let best = s.points[0]
        let bestDist = Math.abs(best[0] - hoverX)
        for (const pt of s.points) {
          const d = Math.abs(pt[0] - hoverX)
          if (d < bestDist) {
            bestDist = d
            best = pt
          }
        }
        return { label: s.label, color: s.color, x: best[0], y: best[1] }
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
  }, [hoverX, visual])

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current
    if (!svg) return
    const rect = svg.getBoundingClientRect()
    const vx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * W
    if (vx < pad.l || vx > W - pad.r) {
      setHoverX(null)
      return
    }
    const wx = xMin + ((vx - pad.l) / Math.max(1, W - pad.l - pad.r)) * (xMax - xMin)
    setHoverX(wx)
  }

  const probeScreenX =
    hoverX !== null
      ? hoveredSamples.length > 0
        ? sx(hoveredSamples[0].x)
        : sx(hoverX)
      : null
  const tooltipLeft = probeScreenX !== null && probeScreenX > W * 0.62

  return (
    <div className="w-full space-y-2">
      <div className="relative">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto max-h-[380px] block cursor-crosshair"
        role="img"
        aria-label={`${visual.xLabel} vs ${visual.yLabel}`}
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setHoverX(null)}
      >
        <rect
          x={pad.l}
          y={pad.t}
          width={W - pad.l - pad.r}
          height={H - pad.t - pad.b}
          fill="var(--bg-stage)"
          stroke="var(--border-grid)"
          rx={6}
        />

        {/* Grid lines */}
        {xTicks.map((t, idx) => (
          <g key={`x-${idx}`}>
            <line
              x1={sx(t)}
              y1={pad.t}
              x2={sx(t)}
              y2={H - pad.b}
              stroke="var(--grid-minor)"
              strokeWidth={1}
            />
            <text
              x={sx(t)}
              y={H - pad.b + 15}
              textAnchor="middle"
              fontSize={10}
              fill="var(--fg-muted)"
              fontFamily="JetBrains Mono, monospace"
            >
              {t.toFixed(1)}
            </text>
          </g>
        ))}
        {yTicks.map((t, idx) => (
          <g key={`y-${idx}`}>
            <line
              x1={pad.l}
              y1={sy(t)}
              x2={W - pad.r}
              y2={sy(t)}
              stroke="var(--grid-minor)"
              strokeWidth={1}
            />
            <text
              x={pad.l - 8}
              y={sy(t) + 3}
              textAnchor="end"
              fontSize={10}
              fill="var(--fg-muted)"
              fontFamily="JetBrains Mono, monospace"
            >
              {t.toFixed(1)}
            </text>
          </g>
        ))}

        {/* Axes through 0 if visible */}
        {xMin <= 0 && xMax >= 0 && (
          <line
            x1={sx(0)}
            y1={pad.t}
            x2={sx(0)}
            y2={H - pad.b}
            stroke="var(--grid-axis)"
            strokeWidth={1.2}
          />
        )}
        {yMin <= 0 && yMax >= 0 && (
          <line
            x1={pad.l}
            y1={sy(0)}
            x2={W - pad.r}
            y2={sy(0)}
            stroke="var(--grid-axis)"
            strokeWidth={1.2}
          />
        )}

        {/* Plot content */}
        {visual.kind === 'plot' &&
          visual.polygons?.map((poly, idx) => (
            <polygon
              key={idx}
              points={poly.points.map(([x, y]) => `${sx(x)},${sy(y)}`).join(' ')}
              fill={colorVar(poly.color)}
              fillOpacity={0.18}
              stroke={colorVar(poly.color)}
              strokeWidth={1.8}
            />
          ))}

        {visual.kind === 'plot' &&
          visual.series.map((s) => (
            <polyline
              key={s.label}
              fill="none"
              stroke={colorVar(s.color)}
              strokeWidth={2.2}
              strokeDasharray={s.dashed ? '6 4' : undefined}
              strokeLinejoin="round"
              strokeLinecap="round"
              points={s.points.map(([x, y]) => `${sx(x)},${sy(y)}`).join(' ')}
            />
          ))}

        {visual.kind === 'plot' &&
          visual.markers?.map((m, idx) => (
            <g key={idx}>
              <circle
                cx={sx(m.x)}
                cy={sy(m.y)}
                r={5.5}
                fill={colorVar(m.color)}
                stroke="var(--bg-stage)"
                strokeWidth={2}
              />
              <text
                x={sx(m.x) + 8}
                y={sy(m.y) - 6}
                fontSize={10.5}
                fontWeight={600}
                fill={colorVar(m.color)}
                fontFamily="JetBrains Mono, monospace"
              >
                {m.label}
              </text>
            </g>
          ))}

        {visual.kind === 'scatter' && (
          <>
            {visual.circle && (
              <path
                d={`M ${sx(0)} ${sy(visual.circle.r)} A ${sx(visual.circle.r) - sx(0)} ${sy(0) - sy(visual.circle.r)} 0 0 1 ${sx(visual.circle.r)} ${sy(0)}`}
                fill="none"
                stroke="var(--m-yellow)"
                strokeWidth={2}
                strokeDasharray="5 4"
              />
            )}
            {visual.points.map((pt, idx) => (
              <circle
                key={idx}
                cx={sx(pt.x)}
                cy={sy(pt.y)}
                r={2.8}
                fill={colorVar(pt.color)}
                fillOpacity={0.85}
              />
            ))}
          </>
        )}

        {/* Interactive hover probe crosshair & dots */}
        {probeScreenX !== null && (
          <g pointerEvents="none">
            <line
              x1={probeScreenX}
              y1={pad.t}
              x2={probeScreenX}
              y2={H - pad.b}
              stroke="rgba(255,255,255,0.28)"
              strokeWidth={1}
              strokeDasharray="3 3"
            />
            {hoveredSamples.map((pt) => (
              <circle
                key={pt.label}
                cx={sx(pt.x)}
                cy={sy(pt.y)}
                r={4.2}
                fill={colorVar(pt.color)}
                stroke="#000000"
                strokeWidth={1.5}
              />
            ))}
          </g>
        )}

        {/* Axis labels */}
        <text
          x={(pad.l + W - pad.r) / 2}
          y={H - 8}
          textAnchor="middle"
          fontSize={11}
          fill="var(--fg-secondary)"
          fontFamily="JetBrains Mono, monospace"
        >
          {visual.xLabel}
        </text>
        <text
          x={14}
          y={(pad.t + H - pad.b) / 2}
          textAnchor="middle"
          fontSize={11}
          fill="var(--fg-secondary)"
          fontFamily="JetBrains Mono, monospace"
          transform={`rotate(-90 14 ${(pad.t + H - pad.b) / 2})`}
        >
          {visual.yLabel}
        </text>
      </svg>

      {hoverX !== null && (
        <div
          className={`pointer-events-none absolute top-2 ${
            tooltipLeft ? 'left-14' : 'right-6'
          } rounded border px-2 py-1 font-mono-num text-[10px] space-y-0.5 backdrop-blur-md`}
          style={{
            backgroundColor: 'rgba(6, 6, 6, 0.92)',
            borderColor: '#2a2a2a',
          }}
        >
          <div className="text-[#a3a3a3]">
            <MathText text={visual.xLabel} />: <span className="text-white font-semibold">{(hoveredSamples[0]?.x ?? hoverX).toFixed(3)}</span>
          </div>
          {hoveredSamples.slice(0, 4).map((pt) => (
            <div key={pt.label} className="flex items-center justify-between gap-2.5">
              <span style={{ color: colorVar(pt.color) }}><MathText text={pt.label} /></span>
              <span className="text-white font-semibold">{pt.y.toFixed(3)}</span>
            </div>
          ))}
        </div>
      )}
      </div>

      {visual.kind === 'plot' && (
        <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] font-mono-num">
          {visual.series.map((s) => (
            <div key={s.label} className="inline-flex items-center gap-1.5">
              <span
                className="w-4 h-0.5 inline-block"
                style={{
                  backgroundColor: colorVar(s.color),
                  borderTop: s.dashed ? `2px dashed ${colorVar(s.color)}` : undefined,
                }}
              />
              <span style={{ color: 'var(--fg-secondary)' }}><MathText text={s.label} /></span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

const BarsVisual: React.FC<{ visual: Extract<SimVisual, { kind: 'bars' }> }> = ({
  visual,
}) => {
  const maxVal = Math.max(0.01, ...visual.items.map((it) => it.value))
  return (
    <div className="w-full space-y-3 py-4 px-2">
      <div
        className="font-mono-num text-[10px]"
        style={{ color: 'var(--fg-muted)' }}
      >
        <MathText text={visual.yLabel} />
      </div>
      <div className="grid gap-2.5">
        {visual.items.map((item) => {
          const pct = Math.max(2, (item.value / maxVal) * 100)
          return (
            <div key={item.label} className="grid grid-cols-[64px_1fr_56px] items-center gap-3">
              <span
                className="font-mono-num text-[11.5px] text-right"
                style={{ color: 'var(--fg-secondary)' }}
              >
                <MathText text={item.label} />
              </span>
              <div
                className="h-6 rounded-md overflow-hidden border"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-grid)',
                }}
              >
                <div
                  className="h-full rounded-r-md transition-all duration-200"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: colorVar(item.color),
                    opacity: 0.85,
                  }}
                />
              </div>
              <span
                className="font-mono-num text-[11.5px] font-medium"
                style={{ color: colorVar(item.color) }}
              >
                {item.value}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

const MatrixVisual: React.FC<{ visual: Extract<SimVisual, { kind: 'matrix' }> }> = ({
  visual,
}) => {
  const rows = Array.from({ length: visual.size }, (_, r) =>
    visual.cells.filter((c) => c.r === r).sort((a, b) => a.c - b.c),
  )
  return (
    <div className="w-full space-y-2.5 overflow-x-auto py-2">
      <div
        className="text-center text-[12px] font-medium"
        style={{ color: 'var(--fg-primary)' }}
      >
        <MathText text={visual.title} />
      </div>
      <div className="flex justify-center">
        <table className="border-collapse font-mono-num text-[11.5px]">
          <thead>
            <tr>
              <th className="w-7 h-7" />
              {visual.colLabels.map((lbl) => (
                <th
                  key={lbl}
                  className="w-8 h-7 text-center font-semibold"
                  style={{ color: 'var(--fg-muted)' }}
                >
                  {lbl}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((cells, rIdx) => (
              <tr key={rIdx}>
                <th
                  className="w-7 h-8 text-center font-semibold"
                  style={{ color: 'var(--fg-muted)' }}
                >
                  {visual.rowLabels[rIdx]}
                </th>
                {cells.map((cell) => (
                  <td
                    key={`${cell.r}-${cell.c}`}
                    className="w-8 h-8 text-center border font-medium"
                    style={{
                      backgroundColor: cellBg(cell.tone),
                      borderColor: 'var(--border-grid)',
                      color:
                        cell.tone === 'neutral'
                          ? 'var(--fg-secondary)'
                          : 'var(--fg-primary)',
                    }}
                  >
                    {cell.text}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div
        className="text-center font-mono-num text-[10.5px]"
        style={{ color: 'var(--fg-muted)' }}
      >
        <MathText text={visual.legend} />
      </div>
    </div>
  )
}

export const UpperDivisionSimCanvas: React.FC<{ chapterId: string }> = ({
  chapterId,
}) => {
  const cfg = getUpperDivSimConfig(chapterId)
  const stored = useUpperDivSimStore((s) => s.valuesByChapter[chapterId])

  const values = useMemo(() => {
    if (!cfg) return {}
    return { ...getDefaultSimParams(cfg), ...(stored ?? {}) }
  }, [cfg, stored])

  const output = useMemo(() => (cfg ? cfg.compute(values) : null), [cfg, values])

  if (!cfg || !output) return null

  return (
    <div
      className="flex-1 flex flex-col justify-between p-3 gap-2.5"
      style={{ backgroundColor: 'var(--bg-stage)' }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3
          className="text-[13.5px] font-semibold"
          style={{ color: 'var(--fg-primary)' }}
        >
          <MathText text={cfg.title} />
        </h3>

        <div className="flex flex-wrap items-center gap-1.5">
          {output.metrics.map((m) => (
            <div
              key={m.label}
              className="px-2 py-0.5 rounded border flex items-baseline gap-1.5"
              style={{
                borderColor: 'var(--border-grid)',
                backgroundColor: 'var(--bg-panel)',
              }}
            >
              <span
                className="font-mono-num text-[9.5px]"
                style={{ color: 'var(--fg-muted)' }}
              >
                <MathText text={m.label} />
              </span>
              <span
                className="font-mono-num text-[11.5px] font-semibold"
                style={{ color: colorVar(m.color) }}
              >
                <MathText text={m.value} />
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center min-h-[240px]">
        {(output.visual.kind === 'plot' || output.visual.kind === 'scatter') && (
          <PlotVisual visual={output.visual} />
        )}
        {output.visual.kind === 'bars' && <BarsVisual visual={output.visual} />}
        {output.visual.kind === 'matrix' && <MatrixVisual visual={output.visual} />}
      </div>

      <p
        className="text-[11.5px] leading-snug border-t pt-2"
        style={{
          color: 'var(--fg-secondary)',
          borderColor: 'var(--border-grid)',
        }}
      >
        <MathText text={output.caption} />
      </p>
    </div>
  )
}

export const UpperDivisionSimControls: React.FC<{ chapterId: string }> = ({
  chapterId,
}) => {
  const cfg = getUpperDivSimConfig(chapterId)
  const stored = useUpperDivSimStore((s) => s.valuesByChapter[chapterId])
  const setParam = useUpperDivSimStore((s) => s.setParam)
  const resetChapter = useUpperDivSimStore((s) => s.resetChapter)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState<number>(1)
  const dirRef = useRef(1)

  useEffect(() => {
    setPlaying(false)
  }, [chapterId])

  useEffect(() => {
    if (!playing || !cfg || cfg.params.length === 0) return
    const primary = cfg.params[0]
    let rafId = 0
    let last = performance.now()
    let cur =
      useUpperDivSimStore.getState().valuesByChapter[chapterId]?.[primary.key] ??
      primary.defaultValue

    const tick = (now: number) => {
      const dt = Math.min(0.08, (now - last) / 1000)
      last = now
      const span = Math.max(1e-6, primary.max - primary.min)
      cur += dirRef.current * dt * span * 0.22 * speed
      if (cur >= primary.max) {
        cur = primary.max
        dirRef.current = -1
      } else if (cur <= primary.min) {
        cur = primary.min
        dirRef.current = 1
      }
      const snapped =
        primary.step > 0
          ? Number(
              (Math.round((cur - primary.min) / primary.step) * primary.step + primary.min).toFixed(4),
            )
          : cur
      setParam(chapterId, primary.key, Math.min(primary.max, Math.max(primary.min, snapped)))
      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [playing, speed, cfg, chapterId, setParam])

  if (!cfg) return null

  const values = { ...getDefaultSimParams(cfg), ...(stored ?? {}) }

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <span
          className="font-mono-num text-[10px]"
          style={{ color: 'var(--fg-muted)' }}
        >
          Simulation Parameters
        </span>
        <div className="flex items-center gap-1.5">
          {cfg.params.length > 0 && (
            <div className="flex items-center rounded border border-[#242424] overflow-hidden">
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                className="h-5 px-1.5 inline-flex items-center gap-1 text-[10px] cursor-pointer hover:bg-[#141414]"
                style={{ color: playing ? '#ffffff' : '#a3a3a3' }}
              >
                {playing ? <Pause className="w-2.5 h-2.5" /> : <Play className="w-2.5 h-2.5" />}
                <span>{playing ? 'Pause' : 'Sweep'}</span>
              </button>
              <button
                type="button"
                onClick={() => setSpeed((s) => (s === 0.5 ? 1 : s === 1 ? 2 : 0.5))}
                className="h-5 px-1 border-l border-[#242424] font-mono-num text-[9.5px] text-[#a3a3a3] hover:text-white cursor-pointer"
              >
                {speed}×
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              setPlaying(false)
              resetChapter(chapterId)
            }}
            className="font-mono-num text-[10px] cursor-pointer hover:underline hover:text-white"
            style={{ color: 'var(--fg-secondary)' }}
          >
            Reset
          </button>
        </div>
      </div>

      {cfg.params.map((p) => {
        const val = values[p.key] ?? p.defaultValue
        return (
          <label key={p.key} className="block space-y-1">
            <div className="flex items-center justify-between text-[12px]">
              <span style={{ color: 'var(--fg-secondary)' }}><MathText text={p.label} /></span>
              <span
                className="font-mono-num font-semibold"
                style={{ color: 'var(--fg-primary)' }}
              >
                {val}
              </span>
            </div>
            <input
              type="range"
              min={p.min}
              max={p.max}
              step={p.step}
              value={val}
              onChange={(e) => setParam(chapterId, p.key, Number(e.target.value))}
              className="w-full"
            />
          </label>
        )
      })}
    </div>
  )
}
