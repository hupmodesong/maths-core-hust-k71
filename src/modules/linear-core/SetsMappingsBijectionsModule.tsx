import React, { useEffect, useMemo, useRef, useState } from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D, type PlotDragHandle } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { GraphFormulaCard } from '../../components/primitives/GraphFormulaCard'
import { drawArrow2D, drawCanvasTag } from '../../components/primitives/canvasAnnotations'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import { easeInOutCubic, prefersReducedMotion } from '../../utils/tween'

export type SmbMode = 'mappings' | 'sets'
export type SmbMapId = 'bijective' | 'quadratic' | 'injective-only' | 'surjective-only'
export type SmbSetOp = 'union' | 'inter' | 'diff' | 'symdiff'

interface SmbState {
  mode: SmbMode
  mapId: SmbMapId
  domA: number
  domB: number
  probeY: number
  showInverseFold: boolean
  foldT: number
  setOp: SmbSetOp
  ax: number
  ay: number
  bx: number
  by: number
  setField: (patch: Partial<SmbState>) => void
}

export const useSmbStore = create<SmbState>((set) => ({
  mode: 'mappings',
  mapId: 'bijective',
  domA: -1.2,
  domB: 1.6,
  probeY: 0.4,
  showInverseFold: false,
  foldT: 0,
  setOp: 'inter',
  ax: -0.95,
  ay: 0,
  bx: 0.95,
  by: 0,
  setField: (patch) => set(patch),
}))

export interface MappingClassification {
  id: SmbMapId
  label: string
  latex: string
  injective: boolean
  surjective: boolean
  bijective: boolean
  rangeText: string
}

const MAPPING_META: Record<SmbMapId, MappingClassification> = {
  bijective: {
    id: 'bijective',
    label: '0.35x³ + 0.55x',
    latex: 'f(x) = 0.35x^3 + 0.55x',
    injective: true,
    surjective: true,
    bijective: true,
    rangeText: '(-∞, +∞)',
  },
  quadratic: {
    id: 'quadratic',
    label: '0.5(x−1)² − 1.2',
    latex: 'f(x) = 0.5(x - 1)^2 - 1.2',
    injective: false,
    surjective: false,
    bijective: false,
    rangeText: '[-1.2, +∞)',
  },
  'injective-only': {
    id: 'injective-only',
    label: 'e^(0.55x) − 0.5',
    latex: 'f(x) = e^{0.55x} - 0.5',
    injective: true,
    surjective: false,
    bijective: false,
    rangeText: '(-0.5, +∞)',
  },
  'surjective-only': {
    id: 'surjective-only',
    label: '0.35x³ − 1.3x',
    latex: 'f(x) = 0.35x^3 - 1.3x',
    injective: false,
    surjective: true,
    bijective: false,
    rangeText: '(-∞, +∞)',
  },
}

export function classifyMapping(mapId: SmbMapId): MappingClassification {
  return MAPPING_META[mapId]
}

export function evalMappingFn(mapId: SmbMapId, x: number): number {
  switch (mapId) {
    case 'bijective':
      return 0.35 * x * x * x + 0.55 * x
    case 'quadratic':
      return 0.5 * (x - 1) * (x - 1) - 1.2
    case 'injective-only':
      return Math.exp(0.55 * x) - 0.5
    case 'surjective-only':
      return 0.35 * x * x * x - 1.3 * x
  }
}

export function computeImageInterval(
  mapId: SmbMapId,
  domA: number,
  domB: number,
  samples = 160,
): [number, number] {
  const lo = Math.min(domA, domB)
  const hi = Math.max(domA, domB)
  let minY = Infinity
  let maxY = -Infinity
  for (let i = 0; i <= samples; i++) {
    const x = lo + ((hi - lo) * i) / samples
    const y = evalMappingFn(mapId, x)
    if (Number.isFinite(y)) {
      if (y < minY) minY = y
      if (y > maxY) maxY = y
    }
  }
  if (!Number.isFinite(minY)) return [0, 0]
  return [minY, maxY]
}

export function computePreimageRoots(
  mapId: SmbMapId,
  targetY: number,
  xMin = -4.2,
  xMax = 4.2,
  samples = 420,
): number[] {
  const roots: number[] = []
  const h = (xMax - xMin) / samples
  const g = (x: number) => evalMappingFn(mapId, x) - targetY

  let prevX = xMin
  let prevG = g(prevX)
  for (let i = 1; i <= samples; i++) {
    const x = xMin + i * h
    const curG = g(x)
    if (!Number.isFinite(prevG) || !Number.isFinite(curG)) {
      prevX = x
      prevG = curG
      continue
    }
    if (Math.abs(prevG) < 1e-6) {
      if (roots.length === 0 || Math.abs(prevX - roots[roots.length - 1]) > 0.06) {
        roots.push(prevX)
      }
    } else if (prevG * curG < 0) {
      // Bisection refinement
      let a = prevX
      let b = x
      let fa = prevG
      for (let it = 0; it < 20; it++) {
        const m = 0.5 * (a + b)
        const fm = g(m)
        if (Math.abs(fm) < 1e-9) {
          a = m
          b = m
          break
        }
        if (fa * fm <= 0) {
          b = m
        } else {
          a = m
          fa = fm
        }
      }
      const root = 0.5 * (a + b)
      if (roots.length === 0 || Math.abs(root - roots[roots.length - 1]) > 0.06) {
        roots.push(root)
      }
    }
    prevX = x
    prevG = curG
  }
  return roots
}

const CIRCLE_R = 1.5

function setOpLabel(op: SmbSetOp): { label: string; latex: string; meaning: string } {
  switch (op) {
    case 'union':
      return { label: 'A ∪ B', latex: 'A \\cup B', meaning: 'Elements in A, or B, or both.' }
    case 'inter':
      return { label: 'A ∩ B', latex: 'A \\cap B', meaning: 'Elements belonging to both A and B.' }
    case 'diff':
      return { label: 'A \\ B', latex: 'A \\setminus B', meaning: 'Elements in A that are NOT in B.' }
    case 'symdiff':
      return { label: 'A △ B', latex: 'A \\triangle B = (A \\setminus B) \\cup (B \\setminus A)', meaning: 'Elements in exactly one of A or B.' }
  }
}

function approxCircleOverlapArea(d: number, r: number): number {
  if (d >= 2 * r) return 0
  if (d <= 0) return Math.PI * r * r
  const term = 2 * r * r * Math.acos(Math.max(-1, Math.min(1, d / (2 * r))))
  const radical = 0.5 * d * Math.sqrt(Math.max(0, 4 * r * r - d * d))
  return term - radical
}

const SmbCanvas: React.FC = () => {
  const st = useSmbStore()
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const particlePhaseRef = useRef(0)
  const sweepDirRef = useRef(1)
  const foldRafRef = useRef(0)
  const orbitAngleRef = useRef(0)
  const offCanvasRef = useRef<HTMLCanvasElement | null>(null)

  const meta = classifyMapping(st.mapId)
  const imageInterval = useMemo(
    () => computeImageInterval(st.mapId, st.domA, st.domB),
    [st.mapId, st.domA, st.domB],
  )
  const preimageRoots = useMemo(
    () => computePreimageRoots(st.mapId, st.probeY),
    [st.mapId, st.probeY],
  )

  // Continuous animation loop for both modes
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
      const cur = useSmbStore.getState()
      if (cur.mode === 'mappings') {
        particlePhaseRef.current = (particlePhaseRef.current + dt * 0.65 * speed) % 1
        let nextY = cur.probeY + sweepDirRef.current * dt * 1.15 * speed
        if (nextY >= 2.4) {
          nextY = 2.4
          sweepDirRef.current = -1
        } else if (nextY <= -2.2) {
          nextY = -2.2
          sweepDirRef.current = 1
        }
        cur.setField({ probeY: Number(nextY.toFixed(3)) })
      } else {
        orbitAngleRef.current += dt * 0.85 * speed
        const radius = 1.25 + 1.15 * Math.sin(orbitAngleRef.current * 0.7)
        const ang = orbitAngleRef.current
        cur.setField({
          bx: Number((cur.ax + radius * Math.cos(ang)).toFixed(2)),
          by: Number((cur.ay + 0.55 * radius * Math.sin(ang)).toFixed(2)),
        })
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, speed])

  // Smooth fold animation when showInverseFold toggles on bijective map
  useEffect(() => {
    cancelAnimationFrame(foldRafRef.current)
    const target = st.mapId === 'bijective' && st.showInverseFold ? 1 : 0
    const startVal = useSmbStore.getState().foldT
    if (Math.abs(target - startVal) < 0.005) return
    if (prefersReducedMotion()) {
      useSmbStore.getState().setField({ foldT: target })
      return
    }
    const startTime = performance.now()
    const duration = 560
    const step = (now: number) => {
      const raw = Math.min(1, (now - startTime) / duration)
      const val = startVal + (target - startVal) * easeInOutCubic(raw)
      useSmbStore.getState().setField({ foldT: val })
      if (raw < 1) {
        foldRafRef.current = requestAnimationFrame(step)
      }
    }
    foldRafRef.current = requestAnimationFrame(step)
    return () => cancelAnimationFrame(foldRafRef.current)
  }, [st.showInverseFold, st.mapId])

  const dragHandles = useMemo<PlotDragHandle[]>(() => {
    if (st.mode === 'mappings') {
      return [
        {
          id: 'smb-dom-a',
          x: st.domA,
          y: 0,
          color: 'sky',
          label: 'a',
          labelPlacement: 'below',
          axisLock: 'x',
          onDrag: (wx) => {
            setPlaying(false)
            st.setField({ domA: Number(Math.max(-3.5, Math.min(3.5, wx)).toFixed(2)) })
          },
        },
        {
          id: 'smb-dom-b',
          x: st.domB,
          y: 0,
          color: 'emerald',
          label: 'b',
          labelPlacement: 'below',
          axisLock: 'x',
          onDrag: (wx) => {
            setPlaying(false)
            st.setField({ domB: Number(Math.max(-3.5, Math.min(3.5, wx)).toFixed(2)) })
          },
        },
        {
          id: 'smb-probe-y',
          x: 0,
          y: st.probeY,
          color: 'amber',
          label: 'y₀',
          labelPlacement: 'left',
          axisLock: 'y',
          onDrag: (wx, wy) => {
            void wx
            setPlaying(false)
            st.setField({ probeY: Number(Math.max(-2.8, Math.min(2.8, wy)).toFixed(2)) })
          },
        },
      ]
    }
    return [
      {
        id: 'smb-set-a',
        x: st.ax,
        y: st.ay,
        color: 'sky',
        label: 'A',
        onDrag: (wx, wy) => {
          setPlaying(false)
          st.setField({
            ax: Number(Math.max(-3.2, Math.min(3.2, wx)).toFixed(2)),
            ay: Number(Math.max(-2.2, Math.min(2.2, wy)).toFixed(2)),
          })
        },
      },
      {
        id: 'smb-set-b',
        x: st.bx,
        y: st.by,
        color: 'amber',
        label: 'B',
        onDrag: (wx, wy) => {
          setPlaying(false)
          st.setField({
            bx: Number(Math.max(-3.2, Math.min(3.2, wx)).toFixed(2)),
            by: Number(Math.max(-2.2, Math.min(2.2, wy)).toFixed(2)),
          })
        },
      },
    ]
  }, [st.mode, st.domA, st.domB, st.probeY, st.ax, st.ay, st.bx, st.by])

  if (st.mode === 'sets') {
    const d = Math.hypot(st.bx - st.ax, st.by - st.ay)
    const circleArea = Math.PI * CIRCLE_R * CIRCLE_R
    const interArea = approxCircleOverlapArea(d, CIRCLE_R)
    const unionArea = 2 * circleArea - interArea
    const diffArea = circleArea - interArea
    const symDiffArea = unionArea - interArea
    const opInfo = setOpLabel(st.setOp)
    const activeArea =
      st.setOp === 'union'
        ? unionArea
        : st.setOp === 'inter'
          ? interArea
          : st.setOp === 'diff'
            ? diffArea
            : symDiffArea

    const relation =
      d >= 2 * CIRCLE_R - 0.02
        ? 'Disjoint (A ∩ B = ∅)'
        : d < 0.12
          ? 'Coincident (A = B)'
          : 'Overlapping'

    return (
      <div className="flex-1 min-h-[340px]">
        <PlotCanvas2D
          initialScale={74}
          dragHandles={dragHandles}
          animation={{
            playing,
            onToggle: () => setPlaying((p) => !p),
            speed,
            onCycleSpeed: () => setSpeed((s) => (s === 0.5 ? 1 : s === 1 ? 2 : 0.5)),
            label: 'Orbit B',
          }}
          topLeftBanner={
            <GraphFormulaCard
              latex={opInfo.latex}
              explanation={opInfo.meaning}
            />
          }
          hudItems={[
            { label: 'Active region', value: opInfo.label, accent: 'emerald' },
            { label: 'Area μ(S)', value: activeArea.toFixed(2), accent: 'sky' },
            { label: 'Relation', value: relation, accent: d >= 2 * CIRCLE_R - 0.02 ? 'rose' : 'amber' },
          ]}
          legendItems={[
            { label: 'Set A (drag)', style: 'sky' },
            { label: 'Set B (drag)', style: 'amber' },
            { label: opInfo.label, style: 'emerald' },
          ]}
          draw={({ ctx, width, height, toScreen }) => {
            const [axS, ayS] = toScreen(st.ax, st.ay)
            const [bxS, byS] = toScreen(st.bx, st.by)
            const [rxS] = toScreen(st.ax + CIRCLE_R, st.ay)
            const rPx = Math.abs(rxS - axS)

            // Cached offscreen canvas for pixel-accurate region shading at 60fps
            let off = offCanvasRef.current
            if (!off) {
              off = document.createElement('canvas')
              offCanvasRef.current = off
            }
            const tw = Math.max(1, Math.floor(width))
            const th = Math.max(1, Math.floor(height))
            if (off.width !== tw || off.height !== th) {
              off.width = tw
              off.height = th
            }
            const octx = off.getContext('2d')
            if (octx) {
              octx.globalCompositeOperation = 'source-over'
              octx.clearRect(0, 0, tw, th)
              octx.fillStyle = 'rgba(131, 193, 103, 0.34)'
              if (st.setOp === 'union') {
                octx.beginPath()
                octx.arc(axS, ayS, rPx, 0, Math.PI * 2)
                octx.fill()
                octx.beginPath()
                octx.arc(bxS, byS, rPx, 0, Math.PI * 2)
                octx.fill()
              } else if (st.setOp === 'inter') {
                octx.beginPath()
                octx.arc(axS, ayS, rPx, 0, Math.PI * 2)
                octx.fill()
                octx.globalCompositeOperation = 'destination-in'
                octx.beginPath()
                octx.arc(bxS, byS, rPx, 0, Math.PI * 2)
                octx.fill()
              } else if (st.setOp === 'diff') {
                octx.beginPath()
                octx.arc(axS, ayS, rPx, 0, Math.PI * 2)
                octx.fill()
                octx.globalCompositeOperation = 'destination-out'
                octx.beginPath()
                octx.arc(bxS, byS, rPx, 0, Math.PI * 2)
                octx.fill()
              } else {
                octx.beginPath()
                octx.arc(axS, ayS, rPx, 0, Math.PI * 2)
                octx.fill()
                octx.globalCompositeOperation = 'xor'
                octx.beginPath()
                octx.arc(bxS, byS, rPx, 0, Math.PI * 2)
                octx.fill()
              }
              ctx.drawImage(off, 0, 0)
            }

            // Circle outlines
            ctx.save()
            ctx.lineWidth = 2.2
            ctx.strokeStyle = '#58C4DD'
            ctx.beginPath()
            ctx.arc(axS, ayS, rPx, 0, Math.PI * 2)
            ctx.stroke()

            ctx.strokeStyle = '#F4D03F'
            ctx.beginPath()
            ctx.arc(bxS, byS, rPx, 0, Math.PI * 2)
            ctx.stroke()
            ctx.restore()

            drawCanvasTag(ctx, axS - rPx * 0.55, ayS - rPx - 8, 'A', '#000000', '#58C4DD', '#58C4DD')
            drawCanvasTag(ctx, bxS + rPx * 0.35, byS - rPx - 8, 'B', '#000000', '#F4D03F', '#F4D03F')
          }}
        />
      </div>
    )
  }

  const hitCount = preimageRoots.length
  const fiberStatus =
    hitCount === 0
      ? '0 hits (not surjective at y₀)'
      : hitCount === 1
        ? '1 unique hit'
        : `${hitCount} hits (not injective!)`
  const fiberAccent = hitCount === 0 ? 'rose' : hitCount === 1 ? 'emerald' : 'amber'
  const loX = Math.min(st.domA, st.domB)
  const hiX = Math.max(st.domA, st.domB)

  return (
    <div className="flex-1 min-h-[340px]">
      <PlotCanvas2D
        initialScale={68}
        dragHandles={dragHandles}
        animation={{
          playing,
          onToggle: () => setPlaying((p) => !p),
          speed,
          onCycleSpeed: () => setSpeed((s) => (s === 0.5 ? 1 : s === 1 ? 2 : 0.5)),
          label: 'Sweep y₀',
        }}
        topLeftBanner={
          <GraphFormulaCard
            latex={`${meta.latex},\\quad f^{-1}(\\{${st.probeY.toFixed(2)}\\})`}
            explanation="Drag a, b on the x-axis to paint image f([a, b]) onto the y-axis. Drag or sweep amber y₀ to count preimage hits (horizontal line test)."
          />
        }
        hudItems={[
          { label: 'Class', value: meta.bijective ? 'Bijective' : meta.injective ? 'Injective only' : meta.surjective ? 'Surjective only' : 'Neither', accent: meta.bijective ? 'emerald' : meta.injective || meta.surjective ? 'amber' : 'rose' },
          { label: 'Fiber f⁻¹(y₀)', value: fiberStatus, accent: fiberAccent },
          { label: 'Image f([a,b])', value: `[${imageInterval[0].toFixed(2)}, ${imageInterval[1].toFixed(2)}]`, accent: 'sky' },
          { label: 'Range(f)', value: meta.rangeText, accent: 'sky' },
        ]}
        legendItems={[
          { label: 'f(x)', style: 'sky' },
          { label: 'Domain [a, b] → f([a, b])', style: 'emerald' },
          { label: 'Fiber y = y₀', style: 'amber' },
          ...(st.mapId === 'bijective' ? [{ label: 'Folded f⁻¹(x)', style: 'dashed' as const }] : []),
        ]}
        draw={({ ctx, width, toScreen, toWorld }) => {
          const [wxMin] = toWorld(0, 0)
          const [wxMax] = toWorld(width, 0)
          const [ox, oy] = toScreen(0, 0)

          // Domain interval [a, b] on x-axis
          const [aSx, aSy] = toScreen(loX, 0)
          const [bSx, bSy] = toScreen(hiX, 0)
          ctx.save()
          ctx.strokeStyle = '#83C167'
          ctx.lineWidth = 6
          ctx.lineCap = 'round'
          ctx.beginPath()
          ctx.moveTo(aSx, aSy)
          ctx.lineTo(bSx, bSy)
          ctx.stroke()

          // Vertical shading ribbon from [a, b] to graph
          ctx.fillStyle = 'rgba(131, 193, 103, 0.11)'
          ctx.beginPath()
          ctx.moveTo(aSx, oy)
          for (let i = 0; i <= 80; i++) {
            const x = loX + ((hiX - loX) * i) / 80
            const [sx, sy] = toScreen(x, evalMappingFn(st.mapId, x))
            ctx.lineTo(sx, sy)
          }
          ctx.lineTo(bSx, oy)
          ctx.closePath()
          ctx.fill()

          // Image interval f([a, b]) on y-axis
          const [imLoX, imLoY] = toScreen(0, imageInterval[0])
          const [imHiX, imHiY] = toScreen(0, imageInterval[1])
          ctx.strokeStyle = '#58C4DD'
          ctx.lineWidth = 6
          ctx.beginPath()
          ctx.moveTo(imLoX, imLoY)
          ctx.lineTo(imHiX, imHiY)
          ctx.stroke()
          ctx.restore()

          // Animated sample particles mapping x -> (x, f(x)) -> (0, f(x))
          const p = particlePhaseRef.current
          for (let k = 0; k < 5; k++) {
            const frac = (k + 0.5) / 5
            const x = loX + (hiX - loX) * frac
            const y = evalMappingFn(st.mapId, x)
            if (!Number.isFinite(y) || Math.abs(y) > 4.2) continue
            const phase = (p + k * 0.18) % 1
            let px = x
            let py = 0
            if (phase < 0.5) {
              const t = phase / 0.5
              px = x
              py = y * t
            } else {
              const t = (phase - 0.5) / 0.5
              px = x * (1 - t)
              py = y
            }
            const [sx, sy] = toScreen(px, py)
            ctx.save()
            ctx.fillStyle = phase < 0.5 ? '#83C167' : '#58C4DD'
            ctx.beginPath()
            ctx.arc(sx, sy, playing ? 3.8 : 2.6, 0, Math.PI * 2)
            ctx.fill()
            ctx.restore()
          }

          // Optional diagonal y = x & folding curve for bijective inverse
          if (st.foldT > 0.01 || st.mapId === 'bijective') {
            ctx.save()
            ctx.setLineDash([5, 5])
            ctx.strokeStyle = st.foldT > 0.01 ? '#83C16799' : '#3a3a3a'
            ctx.lineWidth = 1.3
            const [d1x, d1y] = toScreen(-4, -4)
            const [d2x, d2y] = toScreen(4, 4)
            ctx.beginPath()
            ctx.moveTo(d1x, d1y)
            ctx.lineTo(d2x, d2y)
            ctx.stroke()
            ctx.restore()
          }

          // Main function curve y = f(x)
          ctx.save()
          ctx.strokeStyle = '#58C4DD'
          ctx.lineWidth = 2.6
          ctx.beginPath()
          let started = false
          for (let i = 0; i <= 240; i++) {
            const x = wxMin + ((wxMax - wxMin) * i) / 240
            const y = evalMappingFn(st.mapId, x)
            if (!Number.isFinite(y) || Math.abs(y) > 8) {
              started = false
              continue
            }
            const [sx, sy] = toScreen(x, y)
            if (!started) {
              ctx.moveTo(sx, sy)
              started = true
            } else {
              ctx.lineTo(sx, sy)
            }
          }
          ctx.stroke()
          ctx.restore()

          // Morphing inverse reflection curve (x, f(x)) -> (f(x), x)
          if (st.foldT > 0.01 && st.mapId === 'bijective') {
            const t = st.foldT
            ctx.save()
            ctx.strokeStyle = '#83C167'
            ctx.lineWidth = 2.4
            ctx.beginPath()
            let started = false
            for (let i = 0; i <= 180; i++) {
              const x = -2.8 + (5.6 * i) / 180
              const y = evalMappingFn('bijective', x)
              const mx = x + (y - x) * t
              const my = y + (x - y) * t
              const [sx, sy] = toScreen(mx, my)
              if (!started) {
                ctx.moveTo(sx, sy)
                started = true
              } else {
                ctx.lineTo(sx, sy)
              }
            }
            ctx.stroke()
            // Subtle reflection arc for sample point
            const sx0 = 1.15
            const sy0 = evalMappingFn('bijective', sx0)
            const [p0x, p0y] = toScreen(sx0, sy0)
            const [p1x, p1y] = toScreen(sx0 + (sy0 - sx0) * t, sy0 + (sx0 - sy0) * t)
            drawArrow2D(ctx, p0x, p0y, p1x, p1y, '#83C167', 1.4, true, 6)
            ctx.restore()
            if (t > 0.85) {
              const [lx, ly] = toScreen(evalMappingFn('bijective', 1.45), 1.45)
              drawCanvasTag(ctx, lx + 8, ly - 10, 'f⁻¹(x)', '#000000', '#83C167', '#83C167')
            }
          }

          // Horizontal fiber line y = probeY
          const [fyL, fyY] = toScreen(wxMin, st.probeY)
          const [fyR] = toScreen(wxMax, st.probeY)
          ctx.save()
          ctx.setLineDash(hitCount === 0 ? [3, 4] : [6, 4])
          ctx.strokeStyle = hitCount === 0 ? '#FC6255' : hitCount === 1 ? '#83C167' : '#F4D03F'
          ctx.lineWidth = 1.8
          ctx.beginPath()
          ctx.moveTo(fyL, fyY)
          ctx.lineTo(fyR, fyY)
          ctx.stroke()
          ctx.restore()

          // Highlight preimage intersection points & drop lines
          const hitColor = hitCount === 1 ? '#83C167' : '#F4D03F'
          preimageRoots.forEach((rx, idx) => {
            const [px, py] = toScreen(rx, st.probeY)
            const [bx, by] = toScreen(rx, 0)
            ctx.save()
            ctx.setLineDash([3, 3])
            ctx.strokeStyle = hitColor
            ctx.lineWidth = 1.3
            ctx.beginPath()
            ctx.moveTo(px, py)
            ctx.lineTo(bx, by)
            ctx.stroke()

            ctx.fillStyle = hitColor
            ctx.beginPath()
            ctx.arc(px, py, 5.2, 0, Math.PI * 2)
            ctx.fill()
            ctx.strokeStyle = '#000000'
            ctx.lineWidth = 1.6
            ctx.stroke()
            ctx.restore()

            drawCanvasTag(ctx, px, py - 14 - (idx % 2) * 14, `x${idx + 1}=${rx.toFixed(2)}`, '#000000', hitColor, hitColor)
          })

          // Zero-hit collision tag
          if (hitCount === 0) {
            drawCanvasTag(ctx, ox + 110, fyY - 12, 'No preimage (∅)', '#000000', '#FC6255', '#FC6255')
          }

          // Label image interval
          const midIm = 0.5 * (imageInterval[0] + imageInterval[1])
          const [tx, ty] = toScreen(0, midIm)
          drawCanvasTag(ctx, tx - 46, ty, 'f([a,b])', '#000000', '#58C4DD', '#58C4DD')
        }}
      />
    </div>
  )
}

const SmbControls: React.FC = () => {
  const st = useSmbStore()
  const meta = classifyMapping(st.mapId)

  return (
    <div className="space-y-3">
      {/* Top mode switcher */}
      <div className="grid grid-cols-2 gap-1.5">
        {([
          { id: 'mappings', label: 'Mappings & fibers' },
          { id: 'sets', label: 'Set algebra (Venn)' },
        ] as const).map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => st.setField({ mode: m.id })}
            className="py-1.5 rounded border text-[12px] cursor-pointer transition-colors"
            style={{
              borderColor: st.mode === m.id ? '#58C4DD' : '#262626',
              backgroundColor: st.mode === m.id ? '#58C4DD18' : '#0a0a0a',
              color: st.mode === m.id ? '#ffffff' : '#a3a3a3',
            }}
          >
            {m.label}
          </button>
        ))}
      </div>

      {st.mode === 'mappings' ? (
        <>
          <div className="space-y-1.5">
            <div className="text-[11.5px] text-[#8a8a8a]">Select mapping f : ℝ → ℝ</div>
            <div className="grid grid-cols-2 gap-1.5">
              {(['bijective', 'quadratic', 'injective-only', 'surjective-only'] as SmbMapId[]).map((id) => {
                const item = classifyMapping(id)
                const active = st.mapId === id
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => st.setField({ mapId: id, showInverseFold: id === 'bijective' ? st.showInverseFold : false })}
                    className="px-2 py-1.5 rounded border text-left cursor-pointer transition-colors"
                    style={{
                      borderColor: active ? '#83C167' : '#262626',
                      backgroundColor: active ? '#83C16714' : '#0a0a0a',
                      color: active ? '#ffffff' : '#a3a3a3',
                    }}
                  >
                    <div className="font-mono-num text-[11.5px]">{item.label}</div>
                    <div className="text-[10.5px] text-[#8a8a8a]">
                      {item.bijective ? 'Bijective' : item.injective ? 'Inj. only' : item.surjective ? 'Surj. only' : 'Neither'}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="p-2.5 rounded border text-[12px]" style={{ borderColor: '#1f1f1f', backgroundColor: '#050505' }}>
            <KaTeXBlock math={meta.latex} displayMode throttleMs={0} />
            <div className="mt-1.5 grid grid-cols-3 gap-1.5 text-center font-mono-num text-[11px]">
              <span style={{ color: meta.injective ? '#83C167' : '#FC6255' }}>
                {meta.injective ? '✓ Injective' : '✗ Injective'}
              </span>
              <span style={{ color: meta.surjective ? '#83C167' : '#FC6255' }}>
                {meta.surjective ? '✓ Surjective' : '✗ Surjective'}
              </span>
              <span style={{ color: meta.bijective ? '#83C167' : '#FC6255' }}>
                {meta.bijective ? '✓ Bijective' : '✗ Bijective'}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <ScrubbableNumberInput label="Domain start a" value={st.domA} onChange={(v) => st.setField({ domA: v })} step={0.1} min={-3.5} max={3.5} precision={2} />
            <ScrubbableNumberInput label="Domain end b" value={st.domB} onChange={(v) => st.setField({ domB: v })} step={0.1} min={-3.5} max={3.5} precision={2} />
            <ScrubbableNumberInput label="Horizontal fiber y₀" value={st.probeY} onChange={(v) => st.setField({ probeY: v })} step={0.05} min={-2.8} max={2.8} precision={2} />
          </div>

          <button
            type="button"
            disabled={st.mapId !== 'bijective'}
            onClick={() => st.setField({ showInverseFold: !st.showInverseFold })}
            className="w-full py-2 rounded border text-[12px] font-medium cursor-pointer transition-colors"
            style={{
              borderColor: st.mapId === 'bijective' && st.showInverseFold ? '#83C167' : '#303030',
              backgroundColor: st.mapId === 'bijective' && st.showInverseFold ? '#83C1671c' : '#0a0a0a',
              color: st.mapId === 'bijective' ? '#ffffff' : '#8a8a8a',
            }}
          >
            {st.mapId !== 'bijective'
              ? 'Inverse f⁻¹ disabled (not bijective)'
              : st.showInverseFold
                ? 'Unfold back to f(x)'
                : 'Fold f ↔ f⁻¹ across y = x'}
          </button>
        </>
      ) : (
        <div className="space-y-2.5">
          <div className="text-[11.5px] text-[#8a8a8a]">Select set operation</div>
          <div className="grid grid-cols-2 gap-1.5">
            {([
              { id: 'union', label: 'A ∪ B (Union)' },
              { id: 'inter', label: 'A ∩ B (Intersection)' },
              { id: 'diff', label: 'A \\ B (Difference)' },
              { id: 'symdiff', label: 'A △ B (Sym. Diff.)' },
            ] as const).map((op) => (
              <button
                key={op.id}
                type="button"
                onClick={() => st.setField({ setOp: op.id })}
                className="py-1.5 px-2 rounded border font-mono-num text-[11.5px] cursor-pointer transition-colors"
                style={{
                  borderColor: st.setOp === op.id ? '#83C167' : '#262626',
                  backgroundColor: st.setOp === op.id ? '#83C16714' : '#0a0a0a',
                  color: st.setOp === op.id ? '#ffffff' : '#a3a3a3',
                }}
              >
                {op.label}
              </button>
            ))}
          </div>
          <div className="p-2.5 rounded border text-[12px]" style={{ borderColor: '#1f1f1f', backgroundColor: '#050505' }}>
            <KaTeXBlock math={setOpLabel(st.setOp).latex} displayMode throttleMs={0} />
          </div>
          <div className="space-y-2">
            <ScrubbableNumberInput label="Center Bₓ" value={st.bx} onChange={(v) => st.setField({ bx: v })} step={0.1} min={-3.2} max={3.2} precision={2} />
            <ScrubbableNumberInput label="Center Bᵧ" value={st.by} onChange={(v) => st.setField({ by: v })} step={0.1} min={-2.2} max={2.2} precision={2} />
          </div>
        </div>
      )}
    </div>
  )
}

export const SetsMappingsBijectionsModule: MathModuleContract = {
  id: 'sets-mappings-bijections',
  courseCode: 'MI1141E',
  title: 'Sets, Mappings, Image/Preimage & Bijections',
  kind: 'visual',
  beginnerSummary:
    'In HUST Linear Algebra Chapter 1, mappings f : X → Y send intervals A to their image f(A) and pull targets y₀ back to their preimage fiber f⁻¹({y₀}). Counting horizontal line intersections classifies injective (≤ 1), surjective (≥ 1), and bijective (= 1, invertible across y = x).',
  formulaAnatomy: {
    title: 'Image, Preimage & Bijectivity',
    fullLatex: 'f(A) = \\{f(x) : x \\in A\\}, \\qquad f^{-1}(\\{y_0\\}) = \\{x \\in X : f(x) = y_0\\}',
    terms: [
      { id: 'smb-img', latex: 'f(A)', color: 'blue', label: 'Image set', meaning: 'All outputs achieved as x runs across domain interval A = [a, b].' },
      { id: 'smb-pre', latex: 'f^{-1}(\\{y_0\\})', color: 'yellow', label: 'Preimage fiber', meaning: 'All inputs hitting height y₀; cardinality tests injectivity & surjectivity.' },
      { id: 'smb-inv', latex: 'f^{-1}', color: 'green', label: 'Inverse map', meaning: 'Exists uniquely iff every horizontal line hits the curve exactly once.' },
    ],
  },
  workedDerivations: [
    {
      title: 'When does f(A ∩ B) = f(A) ∩ f(B)?',
      latex: 'f(A \\cap B) = f(A) \\cap f(B) \\;\\forall A,B \\subseteq X \\iff f \\text{ is injective}',
      explanation: 'Always f(A ∩ B) ⊆ f(A) ∩ f(B). Reverse inclusion fails when distinct x₁ ∈ A and x₂ ∈ B collide at the same output y₀.',
    },
    {
      title: 'Symmetric difference identity',
      latex: 'A \\triangle B = (A \\setminus B) \\cup (B \\setminus A) = (A \\cup B) \\setminus (A \\cap B)',
      explanation: 'Compare A △ B in Set Algebra mode while orbiting circle B across circle A.',
    },
  ],
  guidedSteps: [
    { id: 'smb-g1', prompt: 'Press Sweep y₀ on the quadratic map and spot when hits jump 0 → 2.', hint: '0 hits below −1.2 (not surjective), 2 hits above −1.2 (not injective).' },
    { id: 'smb-g2', prompt: 'Switch to 0.35x³ + 0.55x and click Fold f ↔ f⁻¹.', hint: 'The reflection across y = x passes the vertical line test everywhere.' },
    { id: 'smb-g3', prompt: 'Open Set algebra and orbit B around A under A △ B.', hint: 'Notice the intersection vanishes as soon as A and B become disjoint.' },
  ],
  glossary: [
    { term: 'Injective (1-to-1)', plainEnglish: 'Every y in the codomain has at most one preimage.' },
    { term: 'Surjective (onto)', plainEnglish: 'Every y in the codomain has at least one preimage.' },
    { term: 'Bijective', plainEnglish: 'Both injective and surjective; admits an exact two-sided inverse f⁻¹.' },
    { term: 'Symmetric difference', symbol: 'A \\triangle B', plainEnglish: 'Elements belonging to exactly one of A or B.' },
  ],
  theoryLatex: [
    'f \\text{ injective} \\iff |f^{-1}(\\{y\\})| \\le 1 \\;\\forall y \\in Y',
    'f \\text{ surjective} \\iff |f^{-1}(\\{y\\})| \\ge 1 \\;\\forall y \\in Y',
    'A \\setminus (B \\cap C) = (A \\setminus B) \\cup (A \\setminus C)',
  ],
  hypotheses: [
    'Image and preimage depend on the specified domain and codomain, not just the formula.',
    'A two-sided inverse f⁻¹ exists as a function if and only if f is bijective.',
  ],
  CanvasComponent: SmbCanvas,
  ControlsComponent: SmbControls,
}
