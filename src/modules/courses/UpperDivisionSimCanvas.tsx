import React, { useMemo } from 'react'
import { create } from 'zustand'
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

  return (
    <div className="w-full space-y-2">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto max-h-[380px] block"
        role="img"
        aria-label={`${visual.xLabel} vs ${visual.yLabel}`}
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
              <span style={{ color: 'var(--fg-secondary)' }}>{s.label}</span>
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
        className="font-mono-num text-[10px] uppercase tracking-wider"
        style={{ color: 'var(--fg-muted)' }}
      >
        {visual.yLabel}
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
                {item.label}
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
        {visual.title}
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
        {visual.legend}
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
      className="flex-1 flex flex-col justify-between p-4 sm:p-6 gap-4"
      style={{ backgroundColor: 'var(--bg-stage)' }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <div
            className="font-mono-num text-[10px] uppercase tracking-[0.14em]"
            style={{ color: 'var(--hl-sky)' }}
          >
            Interactive Course Simulation
          </div>
          <h3
            className="text-[15px] font-semibold"
            style={{ color: 'var(--fg-primary)' }}
          >
            {cfg.title}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {output.metrics.map((m) => (
            <div
              key={m.label}
              className="px-2.5 py-1 rounded-lg border"
              style={{
                borderColor: 'var(--border-grid)',
                backgroundColor: 'var(--bg-panel)',
              }}
            >
              <div
                className="font-mono-num text-[9px] uppercase tracking-wider"
                style={{ color: 'var(--fg-muted)' }}
              >
                {m.label}
              </div>
              <div
                className="font-mono-num text-[12.5px] font-semibold"
                style={{ color: colorVar(m.color) }}
              >
                {m.value}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center min-h-[280px]">
        {(output.visual.kind === 'plot' || output.visual.kind === 'scatter') && (
          <PlotVisual visual={output.visual} />
        )}
        {output.visual.kind === 'bars' && <BarsVisual visual={output.visual} />}
        {output.visual.kind === 'matrix' && <MatrixVisual visual={output.visual} />}
      </div>

      <p
        className="text-[12.5px] leading-relaxed border-t pt-3"
        style={{
          color: 'var(--fg-secondary)',
          borderColor: 'var(--border-grid)',
        }}
      >
        {output.caption}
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

  if (!cfg) return null

  const values = { ...getDefaultSimParams(cfg), ...(stored ?? {}) }

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between">
        <span
          className="font-mono-num text-[10px] uppercase tracking-wider"
          style={{ color: 'var(--fg-muted)' }}
        >
          Simulation Parameters
        </span>
        <button
          type="button"
          onClick={() => resetChapter(chapterId)}
          className="font-mono-num text-[10px] cursor-pointer hover:underline"
          style={{ color: 'var(--hl-sky)' }}
        >
          Reset
        </button>
      </div>

      {cfg.params.map((p) => {
        const val = values[p.key] ?? p.defaultValue
        return (
          <label key={p.key} className="block space-y-1">
            <div className="flex items-center justify-between text-[12px]">
              <span style={{ color: 'var(--fg-secondary)' }}>{p.label}</span>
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
