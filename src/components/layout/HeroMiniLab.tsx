import React, { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Pause, Play, RotateCcw } from 'lucide-react'
import { KaTeXBlock } from '../common/KaTeXBlock'
import { UI_TEXT, pickText } from '../../data/i18n'
import { useAppStore } from '../../store/useAppStore'
import { prefersReducedMotion } from '../../utils/tween'

type MiniLabTab = 'calc' | 'linalg' | 'fourier'

export function evalHeroCalc(x0: number): { y: number; slope: number; area: number } {
  const y = Math.sin(x0) + 0.35 * x0 + 1.1
  const slope = Math.cos(x0) + 0.35
  const area = (1 - Math.cos(x0)) + 0.175 * x0 * x0 + 1.1 * x0
  return { y, slope, area }
}

export function evalHeroDet(ix: number, iy: number, jx: number, jy: number): number {
  return ix * jy - iy * jx
}

export function evalHeroFourier(x: number, nTerms: number): number {
  const n = Math.max(1, Math.floor(nTerms))
  let sum = 0
  for (let k = 0; k < n; k++) {
    const m = 2 * k + 1
    sum += Math.sin(m * x) / m
  }
  return (4 / Math.PI) * sum
}

const SVG_W = 420
const SVG_H = 248

const DEFAULT_X0 = 1.15
const DEFAULT_BASIS = { ix: 1.35, iy: 0.35, jx: -0.4, jy: 1.15 }
const DEFAULT_HARMONICS = 5

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

export const HeroMiniLab: React.FC = () => {
  const { language, selectCourse } = useAppStore()
  const [tab, setTab] = useState<MiniLabTab>('calc')

  // Calculus state
  const [x0, setX0] = useState<number>(DEFAULT_X0)

  // Linear algebra state (columns of A: i_hat = (ix, iy), j_hat = (jx, jy))
  const [basis, setBasis] = useState(DEFAULT_BASIS)
  const [draggingHandle, setDraggingHandle] = useState<'x0' | 'i' | 'j' | null>(null)

  // Fourier state
  const [harmonics, setHarmonics] = useState<number>(DEFAULT_HARMONICS)
  const [isPlaying, setIsPlaying] = useState<boolean>(() => !prefersReducedMotion())

  const svgRef = useRef<SVGSVGElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [inView, setInView] = useState(true)
  const [pageVisible, setPageVisible] = useState(() =>
    typeof document === 'undefined' ? true : !document.hidden,
  )

  useEffect(() => {
    const onVis = () => setPageVisible(!document.hidden)
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  useEffect(() => {
    const el = containerRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const obs = new IntersectionObserver(
      (entries) => {
        setInView(entries.some((entry) => entry.isIntersecting))
      },
      { threshold: 0.1 },
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  // Gentle auto-animation across all 3 tabs (pauses immediately on drag/click, hidden tab, or offscreen)
  useEffect(() => {
    if (!isPlaying || !inView || !pageVisible) return
    if (tab === 'fourier') {
      const timer = window.setInterval(() => {
        setHarmonics((prev) => (prev >= 15 ? 1 : prev + 1))
      }, 520)
      return () => window.clearInterval(timer)
    }
    let rafId = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = (now - start) / 1000
      if (tab === 'calc') {
        setX0(0.5 + 1.85 * Math.sin(t * 0.65))
      } else if (tab === 'linalg') {
        setBasis({
          ix: 1.25 + 0.45 * Math.cos(t * 0.7),
          iy: 0.45 * Math.sin(t * 0.7),
          jx: -0.45 * Math.sin(t * 0.55) - 0.15,
          jy: 1.15 + 0.25 * Math.cos(t * 0.55),
        })
      }
      rafId = window.requestAnimationFrame(tick)
    }
    rafId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(rafId)
  }, [isPlaying, tab, inView, pageVisible])

  const resetCurrent = () => {
    setIsPlaying(false)
    if (tab === 'calc') setX0(DEFAULT_X0)
    else if (tab === 'linalg') setBasis(DEFAULT_BASIS)
    else {
      setHarmonics(DEFAULT_HARMONICS)
    }
  }

  const pointerToSvg = (e: React.PointerEvent<SVGSVGElement>): [number, number] | null => {
    const el = svgRef.current
    if (!el) return null
    const rect = el.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return null
    return [
      ((e.clientX - rect.left) / rect.width) * SVG_W,
      ((e.clientY - rect.top) / rect.height) * SVG_H,
    ]
  }

  // Coordinate mappers
  const calcMap = useMemo(() => {
    const xMin = -2.2
    const xMax = 3.2
    const yMin = -0.6
    const yMax = 3.2
    const toX = (x: number) => ((x - xMin) / (xMax - xMin)) * SVG_W
    const toY = (y: number) => SVG_H - ((y - yMin) / (yMax - yMin)) * SVG_H
    const fromX = (sx: number) => xMin + (sx / SVG_W) * (xMax - xMin)
    return { xMin, xMax, yMin, yMax, toX, toY, fromX }
  }, [])

  const laMap = useMemo(() => {
    const range = 2.6
    const scale = Math.min(SVG_W, SVG_H) / (2 * range)
    const cx = SVG_W / 2
    const cy = SVG_H / 2
    const toX = (x: number) => cx + x * scale
    const toY = (y: number) => cy - y * scale
    const fromX = (sx: number) => (sx - cx) / scale
    const fromY = (sy: number) => (cy - sy) / scale
    return { cx, cy, scale, toX, toY, fromX, fromY }
  }, [])

  const fourierMap = useMemo(() => {
    const xMin = -Math.PI
    const xMax = Math.PI
    const yMin = -1.6
    const yMax = 1.6
    const toX = (x: number) => ((x - xMin) / (xMax - xMin)) * SVG_W
    const toY = (y: number) => SVG_H - ((y - yMin) / (yMax - yMin)) * SVG_H
    return { xMin, xMax, yMin, yMax, toX, toY }
  }, [])

  // Drag handlers
  const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    const pt = pointerToSvg(e)
    if (!pt) return
    const [sx, sy] = pt

    if (tab === 'calc') {
      const val = evalHeroCalc(x0)
      const dx = sx - calcMap.toX(x0)
      const dy = sy - calcMap.toY(val.y)
      if (Math.hypot(dx, dy) <= 24 || Math.abs(dx) <= 18) {
        setIsPlaying(false)
        setDraggingHandle('x0')
        e.currentTarget.setPointerCapture(e.pointerId)
        setX0(clamp(calcMap.fromX(sx), -2.0, 3.0))
      }
      return
    }

    if (tab === 'linalg') {
      const dI = Math.hypot(sx - laMap.toX(basis.ix), sy - laMap.toY(basis.iy))
      const dJ = Math.hypot(sx - laMap.toX(basis.jx), sy - laMap.toY(basis.jy))
      if (dI <= 26 || dJ <= 26) {
        setIsPlaying(false)
        const picked = dI <= dJ ? 'i' : 'j'
        setDraggingHandle(picked)
        e.currentTarget.setPointerCapture(e.pointerId)
      }
    }
  }

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingHandle) return
    const pt = pointerToSvg(e)
    if (!pt) return
    const [sx, sy] = pt

    if (draggingHandle === 'x0') {
      setX0(clamp(calcMap.fromX(sx), -2.0, 3.0))
      return
    }

    const wx = clamp(laMap.fromX(sx), -2.4, 2.4)
    const wy = clamp(laMap.fromY(sy), -2.1, 2.1)
    if (draggingHandle === 'i') {
      setBasis((prev) => ({
        ...prev,
        ix: Math.round(wx * 20) / 20,
        iy: Math.round(wy * 20) / 20,
      }))
    } else if (draggingHandle === 'j') {
      setBasis((prev) => ({
        ...prev,
        jx: Math.round(wx * 20) / 20,
        jy: Math.round(wy * 20) / 20,
      }))
    }
  }

  const handleSvgPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (draggingHandle) {
      setDraggingHandle(null)
      try {
        e.currentTarget.releasePointerCapture(e.pointerId)
      } catch {
        // Ignore if not captured
      }
    }
  }

  // Derived geometry for Calculus
  const calcStats = useMemo(() => evalHeroCalc(x0), [x0])
  const calcCurvePath = useMemo(() => {
    const pts: string[] = []
    const steps = 110
    for (let i = 0; i <= steps; i++) {
      const x = calcMap.xMin + (i / steps) * (calcMap.xMax - calcMap.xMin)
      const { y } = evalHeroCalc(x)
      pts.push(`${i === 0 ? 'M' : 'L'}${calcMap.toX(x).toFixed(1)},${calcMap.toY(y).toFixed(1)}`)
    }
    return pts.join(' ')
  }, [calcMap])

  const calcAreaPath = useMemo(() => {
    const steps = 60
    const start = Math.min(0, x0)
    const end = Math.max(0, x0)
    const parts: string[] = [`M${calcMap.toX(start).toFixed(1)},${calcMap.toY(0).toFixed(1)}`]
    for (let i = 0; i <= steps; i++) {
      const x = start + (i / steps) * (end - start)
      const { y } = evalHeroCalc(x)
      parts.push(`L${calcMap.toX(x).toFixed(1)},${calcMap.toY(y).toFixed(1)}`)
    }
    parts.push(`L${calcMap.toX(end).toFixed(1)},${calcMap.toY(0).toFixed(1)} Z`)
    return parts.join(' ')
  }, [calcMap, x0])

  // Derived geometry for Linear Algebra
  const det = evalHeroDet(basis.ix, basis.iy, basis.jx, basis.jy)
  const laColor = det >= 0 ? '#83C167' : '#FC6255'

  // Derived geometry for Fourier
  const fourierData = useMemo(() => {
    const steps = 220
    const pts: string[] = []
    let peakX = 0
    let peakY = 0
    for (let i = 0; i <= steps; i++) {
      const x = fourierMap.xMin + (i / steps) * (fourierMap.xMax - fourierMap.xMin)
      const y = evalHeroFourier(x, harmonics)
      pts.push(`${i === 0 ? 'M' : 'L'}${fourierMap.toX(x).toFixed(1)},${fourierMap.toY(y).toFixed(1)}`)
      if (x > 0 && x < Math.PI / 2 && y > peakY) {
        peakY = y
        peakX = x
      }
    }
    return { path: pts.join(' '), peakX, peakY }
  }, [fourierMap, harmonics])

  const tabMeta: Array<{ id: MiniLabTab; label: string; color: string }> = [
    { id: 'calc', label: pickText(UI_TEXT.miniLabCalc, language), color: '#58C4DD' },
    { id: 'linalg', label: pickText(UI_TEXT.miniLabLinAlg, language), color: '#83C167' },
    { id: 'fourier', label: pickText(UI_TEXT.miniLabFourier, language), color: '#9A72AC' },
  ]

  const fmt = (n: number) => (Object.is(n, -0) ? 0 : n).toFixed(2)

  const openFullTarget = () => {
    if (tab === 'calc') selectCourse('MI1111E', 'derivative-geometry')
    else if (tab === 'linalg') selectCourse('MI1141E', 'lin-transform')
    else selectCourse('MI1131E', 'calculus-3-series')
  }

  return (
    <div ref={containerRef} className="rounded-lg border border-[#1f1f1f] bg-[#050505] overflow-hidden flex flex-col">
      {/* Header tabs */}
      <div className="h-9 px-2 border-b border-[#1a1a1a] bg-black flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 overflow-x-auto">
          {tabMeta.map((item) => {
            const active = tab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setDraggingHandle(null)
                  setTab(item.id)
                }}
                className="h-6 px-2 rounded text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
                style={{
                  backgroundColor: active ? '#141414' : 'transparent',
                  color: active ? '#ffffff' : '#808080',
                  border: active ? `1px solid ${item.color}44` : '1px solid transparent',
                }}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: item.color, opacity: active ? 1 : 0.45 }}
                />
                <span>{item.label}</span>
              </button>
            )
          })}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            title={pickText(isPlaying ? UI_TEXT.pauseAnimateLabel : UI_TEXT.animateLabel, language)}
            aria-label={pickText(isPlaying ? UI_TEXT.pauseAnimateLabel : UI_TEXT.animateLabel, language)}
            className="h-6 px-1.5 rounded border inline-flex items-center gap-1 text-[10.5px] font-medium cursor-pointer transition-colors"
            style={{
              borderColor: isPlaying ? '#58C4DD55' : '#242424',
              backgroundColor: isPlaying ? '#58C4DD14' : '#0a0a0a',
              color: isPlaying ? '#58C4DD' : '#a3a3a3',
            }}
          >
            {isPlaying ? <Pause className="w-2.5 h-2.5" /> : <Play className="w-2.5 h-2.5" />}
            <span className="hidden sm:inline">
              {pickText(isPlaying ? UI_TEXT.pauseAnimateLabel : UI_TEXT.animateLabel, language)}
            </span>
          </button>
          <button
            type="button"
            onClick={resetCurrent}
            title={pickText(UI_TEXT.reset, language)}
            aria-label={pickText(UI_TEXT.reset, language)}
            className="h-6 w-6 rounded flex items-center justify-center text-[#737373] hover:text-white hover:bg-[#141414] cursor-pointer shrink-0"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Interactive SVG Canvas */}
      <div className="relative bg-black px-2 pt-2 pb-1">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          className="w-full h-auto block select-none touch-none"
          style={{ cursor: draggingHandle ? 'grabbing' : tab === 'fourier' ? 'default' : 'grab' }}
          onPointerDown={handleSvgPointerDown}
          onPointerMove={handleSvgPointerMove}
          onPointerUp={handleSvgPointerUp}
          onPointerCancel={handleSvgPointerUp}
        >
          {tab === 'calc' && (
            <g>
              {/* Grid */}
              {[-2, -1, 0, 1, 2, 3].map((gx) => (
                <line
                  key={`cgx-${gx}`}
                  x1={calcMap.toX(gx)}
                  y1={0}
                  x2={calcMap.toX(gx)}
                  y2={SVG_H}
                  stroke={gx === 0 ? '#3a3a3a' : '#141414'}
                  strokeWidth={gx === 0 ? 1.2 : 1}
                />
              ))}
              {[0, 1, 2, 3].map((gy) => (
                <line
                  key={`cgy-${gy}`}
                  x1={0}
                  y1={calcMap.toY(gy)}
                  x2={SVG_W}
                  y2={calcMap.toY(gy)}
                  stroke={gy === 0 ? '#3a3a3a' : '#141414'}
                  strokeWidth={gy === 0 ? 1.2 : 1}
                />
              ))}

              {/* Shaded integral area from 0 to x0 */}
              <path
                d={calcAreaPath}
                fill={x0 >= 0 ? '#5CD0B3' : '#FC6255'}
                fillOpacity={0.18}
              />

              {/* Curve f(x) */}
              <path d={calcCurvePath} fill="none" stroke="#58C4DD" strokeWidth={2.2} />

              {/* Vertical drop line */}
              <line
                x1={calcMap.toX(x0)}
                y1={calcMap.toY(0)}
                x2={calcMap.toX(x0)}
                y2={calcMap.toY(calcStats.y)}
                stroke="#F4D03F"
                strokeWidth={1.1}
                strokeDasharray="3 3"
                strokeOpacity={0.7}
              />

              {/* Tangent line */}
              {(() => {
                const span = 1.15
                const x1 = x0 - span
                const y1 = calcStats.y - calcStats.slope * span
                const x2 = x0 + span
                const y2 = calcStats.y + calcStats.slope * span
                return (
                  <line
                    x1={calcMap.toX(x1)}
                    y1={calcMap.toY(y1)}
                    x2={calcMap.toX(x2)}
                    y2={calcMap.toY(y2)}
                    stroke="#F4D03F"
                    strokeWidth={1.8}
                  />
                )
              })()}

              {/* Draggable handle */}
              <circle
                cx={calcMap.toX(x0)}
                cy={calcMap.toY(calcStats.y)}
                r={14}
                fill="#F4D03F"
                fillOpacity={draggingHandle === 'x0' ? 0.25 : 0.14}
              />
              <circle
                cx={calcMap.toX(x0)}
                cy={calcMap.toY(calcStats.y)}
                r={5.5}
                fill="#F4D03F"
                stroke="#000000"
                strokeWidth={1.5}
              />
              <rect
                x={calcMap.toX(x0) - 34}
                y={Math.max(4, calcMap.toY(calcStats.y) - 34)}
                width={68}
                height={20}
                rx={4}
                fill="rgba(0,0,0,0.88)"
                stroke="#F4D03F55"
                strokeWidth={1}
              />
              <text
                x={calcMap.toX(x0)}
                y={Math.max(18, calcMap.toY(calcStats.y) - 20)}
                textAnchor="middle"
                fill="#F4D03F"
                fontSize={12}
                fontStyle="italic"
                fontFamily="'KaTeX_Math', 'STIX Two Text', Georgia, serif"
              >
                <tspan>x</tspan>
                <tspan fontSize={8.5} dy={2.5} fontStyle="normal" fontFamily="'KaTeX_Main', 'STIX Two Text', Georgia, serif">0</tspan>
                <tspan dy={-2.5} fontStyle="normal" fontFamily="'KaTeX_Main', 'STIX Two Text', Georgia, serif">{` = ${fmt(x0)}`}</tspan>
              </text>
            </g>
          )}

          {tab === 'linalg' && (
            <g>
              {/* Faint static background grid */}
              {[-2, -1, 0, 1, 2].map((g) => (
                <React.Fragment key={`lg-${g}`}>
                  <line
                    x1={laMap.toX(g)}
                    y1={0}
                    x2={laMap.toX(g)}
                    y2={SVG_H}
                    stroke={g === 0 ? '#2f2f2f' : '#121212'}
                    strokeWidth={1}
                  />
                  <line
                    x1={0}
                    y1={laMap.toY(g)}
                    x2={SVG_W}
                    y2={laMap.toY(g)}
                    stroke={g === 0 ? '#2f2f2f' : '#121212'}
                    strokeWidth={1}
                  />
                </React.Fragment>
              ))}

              {/* Transformed grid lines */}
              {[-3, -2, -1, 0, 1, 2, 3].map((k) => {
                const isAxis = k === 0
                const p1x = k * basis.ix - 3 * basis.jx
                const p1y = k * basis.iy - 3 * basis.jy
                const p2x = k * basis.ix + 3 * basis.jx
                const p2y = k * basis.iy + 3 * basis.jy

                const q1x = -3 * basis.ix + k * basis.jx
                const q1y = -3 * basis.iy + k * basis.jy
                const q2x = 3 * basis.ix + k * basis.jx
                const q2y = 3 * basis.iy + k * basis.jy

                return (
                  <React.Fragment key={`tg-${k}`}>
                    <line
                      x1={laMap.toX(p1x)}
                      y1={laMap.toY(p1y)}
                      x2={laMap.toX(p2x)}
                      y2={laMap.toY(p2y)}
                      stroke="#58C4DD"
                      strokeOpacity={isAxis ? 0.55 : 0.24}
                      strokeWidth={isAxis ? 1.2 : 0.9}
                    />
                    <line
                      x1={laMap.toX(q1x)}
                      y1={laMap.toY(q1y)}
                      x2={laMap.toX(q2x)}
                      y2={laMap.toY(q2y)}
                      stroke="#58C4DD"
                      strokeOpacity={isAxis ? 0.55 : 0.24}
                      strokeWidth={isAxis ? 1.2 : 0.9}
                    />
                  </React.Fragment>
                )
              })}

              {/* Shaded unit parallelogram */}
              <polygon
                points={[
                  `${laMap.toX(0)},${laMap.toY(0)}`,
                  `${laMap.toX(basis.ix)},${laMap.toY(basis.iy)}`,
                  `${laMap.toX(basis.ix + basis.jx)},${laMap.toY(basis.iy + basis.jy)}`,
                  `${laMap.toX(basis.jx)},${laMap.toY(basis.jy)}`,
                ].join(' ')}
                fill={laColor}
                fillOpacity={0.22}
                stroke={laColor}
                strokeOpacity={0.65}
                strokeWidth={1.1}
              />

              {/* Origin */}
              <circle cx={laMap.toX(0)} cy={laMap.toY(0)} r={3} fill="#ffffff" />

              {/* Vector i_hat */}
              <line
                x1={laMap.toX(0)}
                y1={laMap.toY(0)}
                x2={laMap.toX(basis.ix)}
                y2={laMap.toY(basis.iy)}
                stroke="#83C167"
                strokeWidth={2.4}
              />
              <circle
                cx={laMap.toX(basis.ix)}
                cy={laMap.toY(basis.iy)}
                r={14}
                fill="#83C167"
                fillOpacity={draggingHandle === 'i' ? 0.28 : 0.14}
              />
              <circle
                cx={laMap.toX(basis.ix)}
                cy={laMap.toY(basis.iy)}
                r={5.5}
                fill="#83C167"
                stroke="#000000"
                strokeWidth={1.5}
              />
              <text
                x={laMap.toX(basis.ix) + 10}
                y={laMap.toY(basis.iy) - 8}
                fill="#83C167"
                fontSize={14}
                fontWeight={600}
                fontFamily="'KaTeX_Main', 'STIX Two Text', Georgia, serif"
              >
                î
              </text>

              {/* Vector j_hat */}
              <line
                x1={laMap.toX(0)}
                y1={laMap.toY(0)}
                x2={laMap.toX(basis.jx)}
                y2={laMap.toY(basis.jy)}
                stroke="#FC6255"
                strokeWidth={2.4}
              />
              <circle
                cx={laMap.toX(basis.jx)}
                cy={laMap.toY(basis.jy)}
                r={14}
                fill="#FC6255"
                fillOpacity={draggingHandle === 'j' ? 0.28 : 0.14}
              />
              <circle
                cx={laMap.toX(basis.jx)}
                cy={laMap.toY(basis.jy)}
                r={5.5}
                fill="#FC6255"
                stroke="#000000"
                strokeWidth={1.5}
              />
              <text
                x={laMap.toX(basis.jx) + 10}
                y={laMap.toY(basis.jy) - 8}
                fill="#FC6255"
                fontSize={14}
                fontWeight={600}
                fontFamily="'KaTeX_Main', 'STIX Two Text', Georgia, serif"
              >
                ĵ
              </text>
            </g>
          )}

          {tab === 'fourier' && (
            <g>
              {/* Axes */}
              <line
                x1={0}
                y1={fourierMap.toY(0)}
                x2={SVG_W}
                y2={fourierMap.toY(0)}
                stroke="#333333"
                strokeWidth={1.1}
              />
              <line
                x1={fourierMap.toX(0)}
                y1={0}
                x2={fourierMap.toX(0)}
                y2={SVG_H}
                stroke="#333333"
                strokeWidth={1.1}
              />
              {[-1, 1].map((gy) => (
                <line
                  key={`fgy-${gy}`}
                  x1={0}
                  y1={fourierMap.toY(gy)}
                  x2={SVG_W}
                  y2={fourierMap.toY(gy)}
                  stroke="#181818"
                  strokeWidth={1}
                />
              ))}

              {/* Target square wave */}
              <path
                d={[
                  `M${fourierMap.toX(-Math.PI)},${fourierMap.toY(-1)}`,
                  `L${fourierMap.toX(0)},${fourierMap.toY(-1)}`,
                  `L${fourierMap.toX(0)},${fourierMap.toY(1)}`,
                  `L${fourierMap.toX(Math.PI)},${fourierMap.toY(1)}`,
                ].join(' ')}
                fill="none"
                stroke="#4a4a4a"
                strokeWidth={1.4}
                strokeDasharray="4 4"
              />

              {/* Partial sum wave */}
              <path d={fourierData.path} fill="none" stroke="#9A72AC" strokeWidth={2.2} />

              {/* Gibbs overshoot marker */}
              <circle
                cx={fourierMap.toX(fourierData.peakX)}
                cy={fourierMap.toY(fourierData.peakY)}
                r={5}
                fill="#F4D03F"
                stroke="#000000"
                strokeWidth={1.3}
              />
              <text
                x={fourierMap.toX(fourierData.peakX) + 8}
                y={Math.max(14, fourierMap.toY(fourierData.peakY) - 6)}
                fill="#F4D03F"
                fontSize={11.5}
                fontFamily="'KaTeX_Main', 'STIX Two Text', Georgia, serif"
              >
                {`peak ${fmt(fourierData.peakY)}`}
              </text>
            </g>
          )}
        </svg>
        <div className="px-1 pt-1 text-[10.5px] text-[#737373] flex items-center justify-between gap-2">
          <span>
            {tab === 'fourier'
              ? pickText(UI_TEXT.miniLabFourierHint, language)
              : pickText(UI_TEXT.miniLabDragHint, language)}
          </span>
        </div>
      </div>

      {/* Fourier slider strip */}
      {tab === 'fourier' && (
        <div className="px-3 py-1.5 border-t border-[#161616] bg-[#070707] flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            aria-label={isPlaying ? pickText(UI_TEXT.pause, language) : pickText(UI_TEXT.play, language)}
            className="h-6 w-6 rounded border border-[#262626] bg-black flex items-center justify-center text-[#d4d4d4] hover:text-white cursor-pointer shrink-0"
          >
            {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
          </button>
          <span className="text-[11px] text-[#a3a3a3] shrink-0">
            {pickText(UI_TEXT.miniLabHarmonics, language)}
          </span>
          <input
            type="range"
            min={1}
            max={15}
            step={1}
            value={harmonics}
            onChange={(e) => {
              setIsPlaying(false)
              setHarmonics(Number(e.target.value))
            }}
            className="flex-1 accent-[#9A72AC] cursor-pointer h-1"
          />
          <span className="font-mono-num text-[11px] text-white w-5 text-right">{harmonics}</span>
        </div>
      )}

      {/* Live KaTeX readout footer */}
      <div className="px-3 py-2 border-t border-[#1a1a1a] bg-[#050505] flex flex-wrap items-center justify-between gap-2 min-h-[42px]">
        <div className="text-[12px] text-[#e5e5e5] overflow-x-auto">
          {tab === 'calc' && (
            <KaTeXBlock
              math={`f'(${fmt(x0)}) = ${fmt(calcStats.slope)}, \\quad \\int_0^{${fmt(x0)}} f = ${fmt(calcStats.area)}`}
            />
          )}
          {tab === 'linalg' && (
            <KaTeXBlock
              math={`A = \\begin{bmatrix}${fmt(basis.ix)} & ${fmt(basis.jx)}\\\\${fmt(basis.iy)} & ${fmt(basis.jy)}\\end{bmatrix}, \\; \\det(A) = ${fmt(det)}`}
            />
          )}
          {tab === 'fourier' && (
            <KaTeXBlock
              math={`S_{${harmonics}}(x) = \\frac{4}{\\pi}\\sum_{k=0}^{${harmonics - 1}}\\frac{\\sin((2k+1)x)}{2k+1}`}
            />
          )}
        </div>

        <button
          type="button"
          onClick={openFullTarget}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#d4d4d4] hover:text-white cursor-pointer shrink-0 transition-colors"
        >
          <span>{pickText(UI_TEXT.miniLabOpenFull, language)}</span>
          <ArrowRight className="w-3 h-3" />
        </button>
      </div>
    </div>
  )
}
