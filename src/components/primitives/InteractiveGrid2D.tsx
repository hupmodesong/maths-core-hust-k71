import React, { useState } from 'react'
import { Coordinates, Line, Mafs, MovablePoint, Polygon, Vector } from 'mafs'
import { RotateCcw } from 'lucide-react'
import { KaTeXBlock } from '../common/KaTeXBlock'
import { MathText } from '../common/MathText'

interface InteractiveGrid2DProps {
  e1: [number, number]
  e2: [number, number]
  onChangeE1?: (v: [number, number]) => void
  onChangeE2?: (v: [number, number]) => void
  kernelVectors?: number[][]
  imageVectors?: number[][]
  extraVectors?: {
    tail: [number, number]
    tip: [number, number]
    dashed?: boolean
    color?: string
  }[]
  showTransformedGrid?: boolean
  topLeftBanner?: React.ReactNode
  hudItems?: { label: string; latex?: string; value: string; accent?: 'sky' | 'amber' | 'rose' | 'emerald' }[]
}

export const InteractiveGrid2D: React.FC<InteractiveGrid2DProps> = ({
  e1,
  e2,
  onChangeE1,
  onChangeE2,
  kernelVectors = [],
  imageVectors = [],
  extraVectors = [],
  showTransformedGrid = true,
  topLeftBanner,
  hudItems,
}) => {
  const [viewKey, setViewKey] = useState(0)
  const sky = '#58c4dd'
  const amber = '#f4d03f'
  const rose = '#fc6255'
  const emerald = '#83c167'
  const gridLine = '#1f1f1f'

  const gridRange = [-3, -2, -1, 0, 1, 2, 3]

  return (
    <div className="relative flex-1 w-full h-full overflow-hidden">
      <Mafs key={viewKey} viewBox={{ x: [-4.5, 4.5], y: [-4.5, 4.5] }} zoom={{ min: 0.4, max: 3 }}>
        <Coordinates.Cartesian />

        {showTransformedGrid &&
          gridRange.map((k) => {
            const p1: [number, number] = [k * e1[0] - 4 * e2[0], k * e1[1] - 4 * e2[1]]
            const p2: [number, number] = [k * e1[0] + 4 * e2[0], k * e1[1] + 4 * e2[1]]
            const q1: [number, number] = [-4 * e1[0] + k * e2[0], -4 * e1[1] + k * e2[1]]
            const q2: [number, number] = [4 * e1[0] + k * e2[0], 4 * e1[1] + k * e2[1]]
            return (
              <React.Fragment key={k}>
                <Line.Segment point1={p1} point2={p2} color={gridLine} weight={1} opacity={0.7} />
                <Line.Segment point1={q1} point2={q2} color={gridLine} weight={1} opacity={0.7} />
              </React.Fragment>
            )
          })}

        <Polygon
          points={[
            [0, 0],
            e1,
            [e1[0] + e2[0], e1[1] + e2[1]],
            e2,
          ]}
          color={sky}
          fillOpacity={0.12}
          strokeStyle="solid"
          weight={1.2}
        />

        {imageVectors.map((v, idx) => {
          const norm = Math.hypot(v[0], v[1])
          if (norm < 1e-6) return null
          const s = 10 / norm
          return (
            <Line.Segment
              key={`im-${idx}`}
              point1={[-v[0] * s, -v[1] * s]}
              point2={[v[0] * s, v[1] * s]}
              color={sky}
              weight={2}
              opacity={0.4}
            />
          )
        })}

        {kernelVectors.map((v, idx) => {
          const norm = Math.hypot(v[0], v[1])
          if (norm < 1e-6) return null
          const s = 10 / norm
          return (
            <Line.Segment
              key={`ker-${idx}`}
              point1={[-v[0] * s, -v[1] * s]}
              point2={[v[0] * s, v[1] * s]}
              color={rose}
              style="dashed"
              weight={2.2}
            />
          )
        })}

        {extraVectors.map((vec, idx) => (
          <Vector
            key={`extra-${idx}`}
            tail={vec.tail}
            tip={vec.tip}
            color={vec.color ?? (vec.dashed ? amber : emerald)}
            style={vec.dashed ? 'dashed' : 'solid'}
            weight={vec.dashed ? 1.8 : 2.2}
          />
        ))}

        <Vector tail={[0, 0]} tip={e1} color={sky} weight={2.8} />
        <Vector tail={[0, 0]} tip={e2} color={amber} weight={2.8} />

        {onChangeE1 && <MovablePoint point={e1} onMove={onChangeE1} color={sky} />}
        {onChangeE2 && <MovablePoint point={e2} onMove={onChangeE2} color={amber} />}
      </Mafs>

      {(topLeftBanner || (hudItems && hudItems.length > 0)) && (
        <div className="absolute top-2 left-2 right-2 flex flex-wrap items-start justify-between gap-1.5 pointer-events-none">
          {topLeftBanner ? (
            <div className="max-w-[min(100%,24rem)] min-w-0">
              {topLeftBanner}
            </div>
          ) : (
            <div />
          )}

          {hudItems && hudItems.length > 0 && (
            <div
              className="glass-panel max-w-full rounded border px-2 py-1 space-y-0.5 shrink-0"
              style={{
                borderColor: 'var(--border-grid)',
              }}
            >
              {hudItems.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-2.5 text-[10.5px]"
                >
                  <span style={{ color: 'var(--fg-secondary)' }}>
                    {item.latex ? (
                      <KaTeXBlock math={item.latex} throttleMs={0} />
                    ) : (
                      <MathText text={item.label} />
                    )}
                  </span>
                  <span
                    className="font-mono-num font-semibold"
                    style={{
                      color: item.accent
                        ? `var(--hl-${item.accent})`
                        : 'var(--fg-primary)',
                    }}
                  >
                    {/^[+\-−]?\d[\d.,/\s%eE°×\-−+]*$/.test(item.value.trim()) ? (
                      item.value
                    ) : (
                      <MathText text={item.value} />
                    )}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="absolute bottom-2 right-2 pointer-events-auto">
        <button
          type="button"
          onClick={() => setViewKey((k) => k + 1)}
          title="Reset 2D View"
          aria-label="Reset 2D View"
          className="glass-panel p-1 rounded border cursor-pointer hover:bg-[var(--bg-hover)] transition-colors"
          style={{
            borderColor: 'var(--border-grid)',
            color: 'var(--fg-secondary)',
          }}
        >
          <RotateCcw className="w-3 h-3" />
        </button>
      </div>
    </div>
  )
}
