import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Minus, Pause, Play, RotateCcw } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import { KaTeXBlock } from '../common/KaTeXBlock'
import { MathText } from '../common/MathText'
import {
  CANVAS_AXIS_FONT,
  drawMathCanvasText,
  measureMathCanvasText,
} from './canvasMathFont'

export interface Plot2DTheme {
  bg: string
  gridMinor: string
  axis: string
  fg: string
  secondary: string
  muted: string
  sky: string
  amber: string
  rose: string
  emerald: string
}

export interface Plot2DCamera {
  offsetX: number
  offsetY: number
  scale: number
}

export interface PlotDragHandle {
  id: string
  x: number
  y: number
  color?: 'sky' | 'amber' | 'rose' | 'emerald' | 'fg'
  label?: string
  labelPlacement?: 'right' | 'left' | 'above' | 'below'
  radius?: number
  axisLock?: 'x' | 'y' | 'none'
  onDrag: (wx: number, wy: number) => void
}

export interface PlotAnimationControl {
  playing: boolean
  onToggle: () => void
  speed: number
  onCycleSpeed: () => void
  label?: string
}

export interface PlotProbeLine {
  label: string
  value: string
  accent?: 'sky' | 'amber' | 'rose' | 'emerald'
}

export interface Plot2DRenderContext {
  ctx: CanvasRenderingContext2D
  width: number
  height: number
  theme: Plot2DTheme
  cam: Plot2DCamera
  hoveredTermId: string | null
  hoverWorld: [number, number] | null
  toScreen: (wx: number, wy: number) => [number, number]
  toWorld: (sx: number, sy: number) => [number, number]
}

export interface LegendItem {
  label: string
  latex?: string
  style: 'solid' | 'dashed' | 'fill' | 'sky' | 'amber' | 'rose' | 'emerald'
}

export function computeGridStep(scale: number): number {
  if (scale > 150) return 0.5
  if (scale < 16) return 5
  if (scale < 32) return 2
  return 1
}

export function findHitHandle(
  handles: PlotDragHandle[],
  sx: number,
  sy: number,
  toScreen: (wx: number, wy: number) => [number, number],
  hitRadiusPx = 16,
): PlotDragHandle | null {
  let best: PlotDragHandle | null = null
  let bestDist = hitRadiusPx
  for (const h of handles) {
    if (!Number.isFinite(h.x) || !Number.isFinite(h.y)) continue
    const [hx, hy] = toScreen(h.x, h.y)
    const d = Math.hypot(sx - hx, sy - hy)
    if (d <= bestDist) {
      bestDist = d
      best = h
    }
  }
  return best
}

function handleHex(color?: PlotDragHandle['color']): string {
  switch (color) {
    case 'amber':
      return '#f4d03f'
    case 'rose':
      return '#fc6255'
    case 'emerald':
      return '#83c167'
    case 'fg':
      return '#ffffff'
    case 'sky':
    default:
      return '#58c4dd'
  }
}

interface PlotCanvas2DProps {
  draw: (context: Plot2DRenderContext) => void
  initialScale?: number
  initialOffset?: [number, number]
  /** Changing cameraKey resets manual pan/zoom so mode switches frame the new plot cleanly. */
  cameraKey?: string | number
  showGrid?: boolean
  polarGrid?: boolean
  interactivePanZoom?: boolean
  dragHandles?: PlotDragHandle[]
  enableHoverProbe?: boolean
  probeReadout?: (wx: number, wy: number) => PlotProbeLine[] | null
  animation?: PlotAnimationControl
  onWorldClick?: (wx: number, wy: number) => void
  hudItems?: { label: string; latex?: string; value: string; accent?: 'sky' | 'amber' | 'rose' | 'emerald' }[]
  legendItems?: LegendItem[]
  topLeftBanner?: React.ReactNode
  bottomBar?: React.ReactNode
}

export const PlotCanvas2D: React.FC<PlotCanvas2DProps> = ({
  draw,
  initialScale = 64,
  initialOffset = [0, 0],
  cameraKey,
  showGrid = true,
  polarGrid = false,
  interactivePanZoom = true,
  dragHandles,
  enableHoverProbe = true,
  probeReadout,
  animation,
  onWorldClick,
  hudItems,
  legendItems,
  topLeftBanner,
  bottomBar,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const appTheme = useAppStore((s) => s.theme)
  const hoveredTermId = useAppStore((s) => s.hoveredTermId)
  const [isDragging, setIsDragging] = useState(false)
  const [activeHandleId, setActiveHandleId] = useState<string | null>(null)
  const [hoverHandleId, setHoverHandleId] = useState<string | null>(null)
  const hoverStateRef = useRef<{ sx: number; sy: number; wx: number; wy: number } | null>(null)
  const [probeSnapshot, setProbeSnapshot] = useState<{
    wx: number
    wy: number
    lines: PlotProbeLine[] | null
  } | null>(null)

  const camRef = useRef<Plot2DCamera>({
    offsetX: initialOffset[0],
    offsetY: initialOffset[1],
    scale: initialScale,
  })
  const userAdjustedRef = useRef(false)
  const glideRafRef = useRef<number | null>(null)
  const initialMountedRef = useRef(false)
  const prevCameraKeyRef = useRef<string | number | undefined>(cameraKey)
  const prevInitRef = useRef<{ scale: number; ox: number; oy: number }>({
    scale: initialScale,
    ox: initialOffset[0],
    oy: initialOffset[1],
  })
  const probeRafRef = useRef<number | null>(null)
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map())
  const pinchRef = useRef<{ dist: number; scale: number; midX: number; midY: number } | null>(null)
  const dragRef = useRef<{
    down: boolean
    pointerId: number | null
    handleId: string | null
    downX: number
    downY: number
    lastX: number
    lastY: number
    moved: boolean
  }>({ down: false, pointerId: null, handleId: null, downX: 0, downY: 0, lastX: 0, lastY: 0, moved: false })

  const cancelGlide = useCallback(() => {
    if (glideRafRef.current !== null) {
      cancelAnimationFrame(glideRafRef.current)
      glideRafRef.current = null
    }
  }, [])

  const drawRef = useRef(draw)
  drawRef.current = draw
  const propsRef = useRef({
    appTheme,
    showGrid,
    polarGrid,
    interactivePanZoom,
    dragHandles: dragHandles ?? [],
    enableHoverProbe,
    hoveredTermId,
    activeHandleId,
    hoverHandleId,
    probeReadout,
  })
  propsRef.current = {
    appTheme,
    showGrid,
    polarGrid,
    interactivePanZoom,
    dragHandles: dragHandles ?? [],
    enableHoverProbe,
    hoveredTermId,
    activeHandleId,
    hoverHandleId,
    probeReadout,
  }

  const renderCanvas = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return

    const dpr = window.devicePixelRatio || 1
    const targetW = Math.round(rect.width * dpr)
    const targetH = Math.round(rect.height * dpr)
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW
      canvas.height = targetH
    }

    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.save()

    const {
      showGrid: curShowGrid,
      polarGrid: curPolarGrid,
      dragHandles: curHandles,
      enableHoverProbe: curProbe,
      hoveredTermId: curTermId,
      activeHandleId: curActiveHandle,
      hoverHandleId: curHoverHandle,
    } = propsRef.current

    const theme: Plot2DTheme = {
      bg: '#000000',
      gridMinor: '#111111',
      axis: '#333333',
      fg: '#ffffff',
      secondary: '#a3a3a3',
      muted: '#666666',
      sky: '#58c4dd',
      amber: '#f4d03f',
      rose: '#fc6255',
      emerald: '#83c167',
    }

    const width = rect.width
    const height = rect.height
    const cam = camRef.current

    const toScreen = (wx: number, wy: number): [number, number] => [
      width / 2 + (wx - cam.offsetX) * cam.scale,
      height / 2 - (wy - cam.offsetY) * cam.scale,
    ]
    const toWorld = (sx: number, sy: number): [number, number] => [
      (sx - width / 2) / cam.scale + cam.offsetX,
      -(sy - height / 2) / cam.scale + cam.offsetY,
    ]

    ctx.fillStyle = theme.bg
    ctx.fillRect(0, 0, width, height)

    if (curShowGrid) {
      const [wxMin, wyMax] = toWorld(0, 0)
      const [wxMax, wyMin] = toWorld(width, height)
      const step = computeGridStep(cam.scale)

      ctx.strokeStyle = theme.gridMinor
      ctx.lineWidth = 1
      ctx.beginPath()
      for (
        let x = Math.floor(wxMin / step) * step;
        x <= Math.ceil(wxMax / step) * step;
        x += step
      ) {
        const [sx] = toScreen(x, 0)
        ctx.moveTo(sx, 0)
        ctx.lineTo(sx, height)
      }
      for (
        let y = Math.floor(wyMin / step) * step;
        y <= Math.ceil(wyMax / step) * step;
        y += step
      ) {
        const [, sy] = toScreen(0, y)
        ctx.moveTo(0, sy)
        ctx.lineTo(width, sy)
      }
      ctx.stroke()

      if (curPolarGrid) {
        const [ox, oy] = toScreen(0, 0)
        ctx.strokeStyle = theme.gridMinor
        for (let r = 1; r <= 8; r++) {
          ctx.beginPath()
          ctx.arc(ox, oy, r * cam.scale, 0, Math.PI * 2)
          ctx.stroke()
        }
      }

      const [ox, oy] = toScreen(0, 0)
      ctx.strokeStyle = theme.axis
      ctx.lineWidth = 1.25
      ctx.beginPath()
      ctx.moveTo(0, oy)
      ctx.lineTo(width, oy)
      ctx.moveTo(ox, 0)
      ctx.lineTo(ox, height)
      ctx.stroke()

      ctx.fillStyle = theme.muted
      ctx.font = CANVAS_AXIS_FONT
      // Keep pinned axis labels clear of bottom legend/controls bar and top-right HUD
      const xLabelY = Math.max(14, Math.min(height - 44, oy + 12))
      for (
        let x = Math.floor(wxMin / step) * step;
        x <= Math.ceil(wxMax / step) * step;
        x += step
      ) {
        if (Math.abs(x) < 1e-6) continue
        const [sx] = toScreen(x, 0)
        if (sx < 8 || sx > width - 20) continue
        ctx.fillText(Number(x.toFixed(1)).toString(), sx + 3, xLabelY)
      }

      const yLabelX = Math.max(6, Math.min(width - 42, ox + 5))
      for (
        let y = Math.floor(wyMin / step) * step;
        y <= Math.ceil(wyMax / step) * step;
        y += step
      ) {
        if (Math.abs(y) < 1e-6) continue
        const [, sy] = toScreen(0, y)
        if (sy < 12 || sy > height - 42) continue
        ctx.fillText(Number(y.toFixed(1)).toString(), yLabelX, sy - 3)
      }
    }

    const hover = hoverStateRef.current
    ctx.save()
    drawRef.current({
      ctx,
      width,
      height,
      theme,
      cam,
      hoveredTermId: curTermId,
      hoverWorld: hover ? [hover.wx, hover.wy] : null,
      toScreen,
      toWorld,
    })
    ctx.restore()

    // Subtle live hover probe crosshair
    if (curProbe && hover && !dragRef.current.down && !curHoverHandle) {
      ctx.save()
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)'
      ctx.setLineDash([3, 3])
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(hover.sx, 0)
      ctx.lineTo(hover.sx, height)
      ctx.moveTo(0, hover.sy)
      ctx.lineTo(width, hover.sy)
      ctx.stroke()
      ctx.setLineDash([])
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)'
      ctx.beginPath()
      ctx.arc(hover.sx, hover.sy, 2.5, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }

    // Crisp 3B1B draggable handles with simple pill collision avoidance
    const placedPills: Array<{ x: number; y: number; w: number; h: number }> = []
    for (const h of curHandles) {
      if (!Number.isFinite(h.x) || !Number.isFinite(h.y)) continue
      const [hx, hy] = toScreen(h.x, h.y)
      if (hx < -30 || hx > width + 30 || hy < -30 || hy > height + 30) continue
      const hex = handleHex(h.color)
      const isHot = curActiveHandle === h.id || curHoverHandle === h.id
      const r = h.radius ?? (isHot ? 7.5 : 6)

      ctx.save()
      ctx.fillStyle = hex
      ctx.globalAlpha = isHot ? 0.34 : 0.18
      ctx.beginPath()
      ctx.arc(hx, hy, r + (isHot ? 7 : 5), 0, Math.PI * 2)
      ctx.fill()
      ctx.globalAlpha = 1

      ctx.fillStyle = '#000000'
      ctx.strokeStyle = hex
      ctx.lineWidth = isHot ? 2.5 : 2
      ctx.beginPath()
      ctx.arc(hx, hy, r, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()

      ctx.fillStyle = hex
      ctx.beginPath()
      ctx.arc(hx, hy, r * 0.42, 0, Math.PI * 2)
      ctx.fill()

      if (h.label) {
        const tw = measureMathCanvasText(ctx, h.label, 11.5, 400)
        const pillW = tw + 12
        const pillH = 19
        const placement = h.labelPlacement ?? 'right'
        let lx = hx + r + 7
        let py = hy - pillH / 2
        if (placement === 'left') {
          lx = hx - r - pillW - 7
        } else if (placement === 'above') {
          lx = hx - pillW / 2
          py = hy - r - pillH - 6
        } else if (placement === 'below') {
          lx = hx - pillW / 2
          py = hy + r + 6
        } else if (lx + pillW > width - 4) {
          lx = hx - r - pillW - 7
        }
        lx = Math.max(4, Math.min(width - pillW - 4, lx))
        py = Math.max(4, Math.min(height - pillH - 4, py))

        for (const p of placedPills) {
          const overlapX = lx < p.x + p.w + 2 && lx + pillW + 2 > p.x
          const overlapY = py < p.y + p.h + 2 && py + pillH + 2 > p.y
          if (overlapX && overlapY) {
            const candidateBelow = p.y + p.h + 3
            py = candidateBelow + pillH < height - 4 ? candidateBelow : Math.max(4, p.y - pillH - 3)
          }
        }
        placedPills.push({ x: lx, y: py, w: pillW, h: pillH })

        ctx.fillStyle = 'rgba(4, 4, 4, 0.92)'
        ctx.strokeStyle = isHot ? hex : `${hex}77`
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.roundRect(lx, py, pillW, pillH, 4)
        ctx.fill()
        ctx.stroke()
        drawMathCanvasText(ctx, h.label, lx + 6, py + pillH / 2 + 0.5, hex, {
          fontSize: 11.5,
          weight: 400,
          align: 'left',
          baseline: 'middle',
        })
      }
      ctx.restore()
    }

    ctx.restore()
  }, [])

  const syncHoverProbe = useCallback(() => {
    const hover = hoverStateRef.current
    const canvas = canvasRef.current
    if (!hover || !canvas || !propsRef.current.enableHoverProbe) return
    const rect = canvas.getBoundingClientRect()
    const cam = camRef.current
    const wx = (hover.sx - rect.width / 2) / cam.scale + cam.offsetX
    const wy = -(hover.sy - rect.height / 2) / cam.scale + cam.offsetY
    hover.wx = wx
    hover.wy = wy
    const extra = propsRef.current.probeReadout?.(wx, wy) ?? null
    setProbeSnapshot({ wx, wy, lines: extra })
  }, [])

  // Mount-only ResizeObserver, DPR change watcher & non-passive wheel zoom toward cursor
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    renderCanvas()
    const observer = new ResizeObserver(() => renderCanvas())
    observer.observe(canvas)

    let dprQuery: MediaQueryList | null = null
    const bindDpr = () => {
      if (dprQuery) dprQuery.removeEventListener('change', onDprChange)
      dprQuery = window.matchMedia?.(`(resolution: ${window.devicePixelRatio || 1}dppx)`) ?? null
      dprQuery?.addEventListener('change', onDprChange)
    }
    const onDprChange = () => {
      renderCanvas()
      bindDpr()
    }
    bindDpr()

    const onWheel = (e: WheelEvent) => {
      if (!propsRef.current.interactivePanZoom) return
      e.preventDefault()
      const rect = canvas.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) return

      cancelGlide()
      userAdjustedRef.current = true

      const sx = e.clientX - rect.left
      const sy = e.clientY - rect.top
      const cam = camRef.current
      const wxBefore = (sx - rect.width / 2) / cam.scale + cam.offsetX
      const wyBefore = -(sy - rect.height / 2) / cam.scale + cam.offsetY

      const factor = e.deltaY < 0 ? 1.12 : 0.89
      const nextScale = Math.max(10, Math.min(360, cam.scale * factor))
      cam.scale = nextScale
      cam.offsetX = wxBefore - (sx - rect.width / 2) / nextScale
      cam.offsetY = wyBefore + (sy - rect.height / 2) / nextScale
      syncHoverProbe()
      renderCanvas()
    }

    canvas.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      cancelGlide()
      if (probeRafRef.current !== null) cancelAnimationFrame(probeRafRef.current)
      observer.disconnect()
      dprQuery?.removeEventListener('change', onDprChange)
      canvas.removeEventListener('wheel', onWheel)
    }
  }, [renderCanvas, cancelGlide, syncHoverProbe])

  const glideCameraTo = useCallback(
    (targetOffsetX: number, targetOffsetY: number, targetScale: number, durationMs = 280) => {
      cancelGlide()
      const cur = camRef.current
      const dOx = Math.abs(targetOffsetX - cur.offsetX)
      const dOy = Math.abs(targetOffsetY - cur.offsetY)
      const dSc = Math.abs(targetScale - cur.scale)
      const reduceMotion =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

      if (reduceMotion || (dOx < 1e-4 && dOy < 1e-4 && dSc < 1e-4)) {
        camRef.current = {
          offsetX: targetOffsetX,
          offsetY: targetOffsetY,
          scale: targetScale,
        }
        renderCanvas()
        return
      }

      const start = { ...cur }
      const startTime = performance.now()
      const step = (now: number) => {
        const t = Math.min(1, (now - startTime) / durationMs)
        const e = 1 - Math.pow(1 - t, 3)
        camRef.current = {
          offsetX: start.offsetX + (targetOffsetX - start.offsetX) * e,
          offsetY: start.offsetY + (targetOffsetY - start.offsetY) * e,
          scale: start.scale + (targetScale - start.scale) * e,
        }
        renderCanvas()
        if (t < 1) {
          glideRafRef.current = requestAnimationFrame(step)
        } else {
          glideRafRef.current = null
        }
      }
      glideRafRef.current = requestAnimationFrame(step)
    },
    [cancelGlide, renderCanvas],
  )

  const initOx = initialOffset[0]
  const initOy = initialOffset[1]
  useEffect(() => {
    if (!initialMountedRef.current) {
      initialMountedRef.current = true
      prevCameraKeyRef.current = cameraKey
      prevInitRef.current = { scale: initialScale, ox: initOx, oy: initOy }
      return
    }
    const keyChanged = cameraKey !== undefined && cameraKey !== prevCameraKeyRef.current
    const initChanged =
      prevInitRef.current.scale !== initialScale ||
      prevInitRef.current.ox !== initOx ||
      prevInitRef.current.oy !== initOy
    prevCameraKeyRef.current = cameraKey
    prevInitRef.current = { scale: initialScale, ox: initOx, oy: initOy }

    if (keyChanged || initChanged) {
      userAdjustedRef.current = false
    } else if (userAdjustedRef.current) {
      return
    }
    glideCameraTo(initOx, initOy, initialScale, 260)
  }, [cameraKey, initialScale, initOx, initOy, glideCameraTo])

  // Redraw whenever draw callback, handles, hover state, theme, or grid flags update
  useEffect(() => {
    renderCanvas()
  }, [
    draw,
    appTheme,
    showGrid,
    polarGrid,
    hoveredTermId,
    dragHandles,
    activeHandleId,
    hoverHandleId,
    renderCanvas,
  ])

  const resetCamera = () => {
    userAdjustedRef.current = false
    glideCameraTo(initialOffset[0], initialOffset[1], initialScale, 300)
    syncHoverProbe()
  }

  const zoomBy = (factor: number) => {
    cancelGlide()
    userAdjustedRef.current = true
    camRef.current.scale = Math.max(10, Math.min(360, camRef.current.scale * factor))
    syncHoverProbe()
    renderCanvas()
  }

  const legendColor = (style: LegendItem['style']) => {
    if (style === 'sky') return 'var(--hl-sky)'
    if (style === 'amber') return 'var(--hl-amber)'
    if (style === 'rose') return 'var(--hl-rose)'
    if (style === 'emerald') return 'var(--hl-emerald)'
    return 'var(--fg-primary)'
  }

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return null
    const rect = canvas.getBoundingClientRect()
    const sx = e.clientX - rect.left
    const sy = e.clientY - rect.top
    const cam = camRef.current
    const toScreen = (wx: number, wy: number): [number, number] => [
      rect.width / 2 + (wx - cam.offsetX) * cam.scale,
      rect.height / 2 - (wy - cam.offsetY) * cam.scale,
    ]
    const wx = (sx - rect.width / 2) / cam.scale + cam.offsetX
    const wy = -(sy - rect.height / 2) / cam.scale + cam.offsetY
    return { sx, sy, wx, wy, toScreen }
  }

  const endDrag = (e: React.PointerEvent<HTMLCanvasElement>, fireClick: boolean) => {
    activePointersRef.current.delete(e.pointerId)
    if (activePointersRef.current.size < 2) {
      pinchRef.current = null
    }
    if (dragRef.current.pointerId !== null && e.pointerId !== dragRef.current.pointerId) {
      return
    }
    const wasHandle = dragRef.current.handleId !== null
    const moved = dragRef.current.moved
    dragRef.current.down = false
    dragRef.current.pointerId = null
    dragRef.current.handleId = null
    setActiveHandleId(null)
    setIsDragging(false)
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
    if (!wasHandle && fireClick && !moved && onWorldClick) {
      const c = getCoords(e)
      if (c) onWorldClick(c.wx, c.wy)
    }
  }

  const cursorStyle = activeHandleId
    ? 'grabbing'
    : hoverHandleId
      ? 'grab'
      : interactivePanZoom
        ? isDragging
          ? 'grabbing'
          : 'crosshair'
        : 'crosshair'

  return (
    <div className="relative flex-1 w-full h-full overflow-hidden">
      <canvas
        ref={canvasRef}
        className="w-full h-full block"
        style={{
          cursor: cursorStyle,
          touchAction: 'none',
        }}
        onDoubleClick={() => {
          if (interactivePanZoom) resetCamera()
        }}
        onPointerDown={(e) => {
          activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
          if (activePointersRef.current.size === 2 && interactivePanZoom) {
            const pts = [...activePointersRef.current.values()]
            const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y)
            pinchRef.current = {
              dist: Math.max(10, dist),
              scale: camRef.current.scale,
              midX: (pts[0].x + pts[1].x) / 2,
              midY: (pts[0].y + pts[1].y) / 2,
            }
            dragRef.current.handleId = null
            setActiveHandleId(null)
            return
          }
          if (dragRef.current.down && dragRef.current.pointerId !== e.pointerId) return
          const c = getCoords(e)
          if (!c) return
          const hitRadius = e.pointerType === 'touch' ? 28 : 16
          const hit = findHitHandle(propsRef.current.dragHandles, c.sx, c.sy, c.toScreen, hitRadius)
          if (hit) {
            cancelGlide()
            dragRef.current = {
              down: true,
              pointerId: e.pointerId,
              handleId: hit.id,
              downX: e.clientX,
              downY: e.clientY,
              lastX: e.clientX,
              lastY: e.clientY,
              moved: false,
            }
            setActiveHandleId(hit.id)
            setIsDragging(true)
            e.currentTarget.setPointerCapture(e.pointerId)
            return
          }
          dragRef.current = {
            down: true,
            pointerId: e.pointerId,
            handleId: null,
            downX: e.clientX,
            downY: e.clientY,
            lastX: e.clientX,
            lastY: e.clientY,
            moved: false,
          }
          setIsDragging(true)
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          if (activePointersRef.current.has(e.pointerId)) {
            activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
          }
          if (activePointersRef.current.size >= 2 && pinchRef.current && interactivePanZoom) {
            const pts = [...activePointersRef.current.values()]
            const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y)
            const rect = e.currentTarget.getBoundingClientRect()
            const midX = (pts[0].x + pts[1].x) / 2 - rect.left
            const midY = (pts[0].y + pts[1].y) / 2 - rect.top
            const cam = camRef.current
            const wxBefore = (midX - rect.width / 2) / cam.scale + cam.offsetX
            const wyBefore = -(midY - rect.height / 2) / cam.scale + cam.offsetY
            const nextScale = Math.max(10, Math.min(360, pinchRef.current.scale * (dist / pinchRef.current.dist)))
            cancelGlide()
            userAdjustedRef.current = true
            cam.scale = nextScale
            cam.offsetX = wxBefore - (midX - rect.width / 2) / nextScale
            cam.offsetY = wyBefore + (midY - rect.height / 2) / nextScale
            renderCanvas()
            return
          }
          if (dragRef.current.down && dragRef.current.pointerId !== e.pointerId) return

          const c = getCoords(e)
          if (!c) return

          if (dragRef.current.down && dragRef.current.handleId) {
            const h = propsRef.current.dragHandles.find((item) => item.id === dragRef.current.handleId)
            if (h) {
              const nx = h.axisLock === 'y' ? h.x : c.wx
              const ny = h.axisLock === 'x' ? h.y : c.wy
              h.onDrag(nx, ny)
            }
            return
          }

          if (dragRef.current.down) {
            const totalDist = Math.hypot(e.clientX - dragRef.current.downX, e.clientY - dragRef.current.downY)
            const dx = e.clientX - dragRef.current.lastX
            const dy = e.clientY - dragRef.current.lastY
            if (totalDist > 4) dragRef.current.moved = true
            dragRef.current.lastX = e.clientX
            dragRef.current.lastY = e.clientY
            if (interactivePanZoom && dragRef.current.moved) {
              cancelGlide()
              userAdjustedRef.current = true
              camRef.current.offsetX -= dx / camRef.current.scale
              camRef.current.offsetY += dy / camRef.current.scale
              renderCanvas()
            }
            return
          }

          const hitRadius = e.pointerType === 'touch' ? 28 : 16
          const hit = findHitHandle(propsRef.current.dragHandles, c.sx, c.sy, c.toScreen, hitRadius)
          const nextHoverId = hit ? hit.id : null
          if (nextHoverId !== propsRef.current.hoverHandleId) {
            setHoverHandleId(nextHoverId)
          }

          if (propsRef.current.enableHoverProbe) {
            hoverStateRef.current = { sx: c.sx, sy: c.sy, wx: c.wx, wy: c.wy }
            renderCanvas()
            if (probeRafRef.current === null) {
              probeRafRef.current = requestAnimationFrame(() => {
                probeRafRef.current = null
                syncHoverProbe()
              })
            }
          }
        }}
        onPointerLeave={() => {
          if (!dragRef.current.down) {
            hoverStateRef.current = null
            setHoverHandleId(null)
            setProbeSnapshot(null)
            renderCanvas()
          }
        }}
        onPointerUp={(e) => endDrag(e, true)}
        onPointerCancel={(e) => endDrag(e, false)}
      />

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
                    className={`font-semibold ${
                      /^[+\-−]?\d[\d.,/\s%eE°×\-−+]*$/.test(item.value.trim()) ? 'font-mono-num' : ''
                    }`}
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

      <div className="absolute bottom-2 left-2 right-2 flex items-end justify-between gap-1.5 pointer-events-none">
        <div className="flex items-center gap-1.5 min-w-0 max-w-full">
          {legendItems && legendItems.length > 0 && (
            <div
              className="pointer-events-auto glass-panel no-scrollbar min-w-0 max-w-full overflow-x-auto rounded border px-2.5 py-1 flex items-center gap-2.5 sm:gap-3 flex-nowrap text-[11.5px] whitespace-nowrap"
              style={{
                borderColor: 'var(--border-grid)',
                color: 'var(--fg-secondary)',
              }}
            >
              {legendItems.map((item) => (
                <span key={item.label} className="flex items-center gap-1.5">
                  {item.style === 'dashed' ? (
                    <span
                      className="inline-block w-4 border-t-2 border-dashed"
                      style={{ borderColor: 'var(--fg-muted)' }}
                    />
                  ) : item.style === 'fill' ? (
                    <span
                      className="inline-block w-2.5 h-2.5 rounded-sm border"
                      style={{
                        borderColor: 'var(--hl-sky)',
                        backgroundColor: 'var(--hl-sky-soft)',
                      }}
                    />
                  ) : (
                    <span
                      className="inline-block w-4 h-[2.5px] rounded-full"
                      style={{ backgroundColor: legendColor(item.style) }}
                    />
                  )}
                  <span>
                    {item.latex ? (
                      <KaTeXBlock math={item.latex} throttleMs={0} />
                    ) : (
                      <MathText text={item.label} />
                    )}
                  </span>
                </span>
              ))}
            </div>
          )}

          {enableHoverProbe && probeSnapshot && !activeHandleId && (
            <div
              className="glass-panel hidden md:flex items-center gap-2 rounded border px-2.5 py-1 text-[11.5px] whitespace-nowrap shrink-0"
              style={{ borderColor: '#262626', color: '#d4d4d4' }}
            >
              <span className="font-mono-num text-[#808080]">
                ({probeSnapshot.wx.toFixed(2)}, {probeSnapshot.wy.toFixed(2)})
              </span>
              {probeSnapshot.lines?.slice(0, 3).map((line) => (
                <span key={line.label} className="flex items-center gap-1">
                  <span className="text-[#808080]">
                    <MathText text={line.label} />:
                  </span>
                  <span
                    className="font-mono-num font-semibold"
                    style={{
                      color: line.accent ? `var(--hl-${line.accent})` : '#ffffff',
                    }}
                  >
                    {line.value}
                  </span>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="pointer-events-auto shrink-0 flex items-center gap-1.5">
          {animation && (
            <div
              className="glass-panel flex items-center rounded border overflow-hidden"
              style={{ borderColor: 'var(--border-grid)' }}
            >
              <button
                type="button"
                onClick={animation.onToggle}
                title={animation.playing ? 'Pause' : animation.label ?? 'Play'}
                aria-label={animation.playing ? 'Pause animation' : 'Play animation'}
                className="h-7 px-2.5 flex items-center gap-1.5 text-[11.5px] font-medium cursor-pointer transition-colors"
                style={{
                  backgroundColor: animation.playing ? '#ffffff' : 'transparent',
                  color: animation.playing ? '#000000' : '#e5e5e5',
                  borderRight: '1px solid var(--border-grid)',
                }}
              >
                {animation.playing ? (
                  <Pause className="w-3 h-3" />
                ) : (
                  <Play className="w-3 h-3" />
                )}
                {animation.label && (
                  <span className="hidden sm:inline">{animation.label}</span>
                )}
              </button>
              <button
                type="button"
                onClick={animation.onCycleSpeed}
                title="Animation speed"
                className="h-7 px-2 font-mono-num text-[11px] text-[#a3a3a3] hover:text-white hover:bg-[#1a1a1a] cursor-pointer transition-colors"
              >
                {animation.speed}×
              </button>
            </div>
          )}

          {bottomBar}

          {interactivePanZoom && (
            <div
              className="glass-panel flex items-center rounded border overflow-hidden"
              style={{ borderColor: 'var(--border-grid)' }}
            >
              <button
                type="button"
                onClick={() => zoomBy(0.82)}
                title="Zoom out"
                aria-label="Zoom out"
                className="p-1 cursor-pointer hover:bg-[var(--bg-hover)] transition-colors border-r"
                style={{
                  borderColor: 'var(--border-grid)',
                  color: 'var(--fg-secondary)',
                }}
              >
                <Minus className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => zoomBy(1.22)}
                title="Zoom in"
                aria-label="Zoom in"
                className="p-1 cursor-pointer hover:bg-[var(--bg-hover)] transition-colors border-r"
                style={{
                  borderColor: 'var(--border-grid)',
                  color: 'var(--fg-secondary)',
                }}
              >
                <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14" />
                  <path d="M12 5v14" />
                </svg>
              </button>
              <button
                type="button"
                onClick={resetCamera}
                title="Reset View"
                aria-label="Reset View"
                className="p-1 cursor-pointer hover:bg-[var(--bg-hover)] transition-colors"
                style={{
                  color: 'var(--fg-secondary)',
                }}
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
