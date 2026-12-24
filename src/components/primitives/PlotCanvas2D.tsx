import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Minus, Plus, RotateCcw } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'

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

export interface Plot2DRenderContext {
  ctx: CanvasRenderingContext2D
  width: number
  height: number
  theme: Plot2DTheme
  cam: Plot2DCamera
  toScreen: (wx: number, wy: number) => [number, number]
  toWorld: (sx: number, sy: number) => [number, number]
}

export interface LegendItem {
  label: string
  style: 'solid' | 'dashed' | 'fill' | 'sky' | 'amber' | 'rose' | 'emerald'
}

export function computeGridStep(scale: number): number {
  if (scale > 150) return 0.5
  if (scale < 16) return 5
  if (scale < 32) return 2
  return 1
}

interface PlotCanvas2DProps {
  draw: (context: Plot2DRenderContext) => void
  initialScale?: number
  initialOffset?: [number, number]
  showGrid?: boolean
  polarGrid?: boolean
  interactivePanZoom?: boolean
  onWorldClick?: (wx: number, wy: number) => void
  hudItems?: { label: string; value: string; accent?: 'sky' | 'amber' | 'rose' | 'emerald' }[]
  legendItems?: LegendItem[]
  topLeftBanner?: React.ReactNode
  bottomBar?: React.ReactNode
}

export const PlotCanvas2D: React.FC<PlotCanvas2DProps> = ({
  draw,
  initialScale = 64,
  initialOffset = [0, 0],
  showGrid = true,
  polarGrid = false,
  interactivePanZoom = true,
  onWorldClick,
  hudItems,
  legendItems,
  topLeftBanner,
  bottomBar,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const appTheme = useAppStore((s) => s.theme)
  const [isDragging, setIsDragging] = useState(false)

  const camRef = useRef<Plot2DCamera>({
    offsetX: initialOffset[0],
    offsetY: initialOffset[1],
    scale: initialScale,
  })
  const dragRef = useRef<{
    down: boolean
    lastX: number
    lastY: number
    moved: boolean
  }>({ down: false, lastX: 0, lastY: 0, moved: false })

  const drawRef = useRef(draw)
  drawRef.current = draw
  const propsRef = useRef({ appTheme, showGrid, polarGrid, interactivePanZoom })
  propsRef.current = { appTheme, showGrid, polarGrid, interactivePanZoom }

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
    ctx.save()
    ctx.scale(dpr, dpr)

    const { appTheme: curTheme, showGrid: curShowGrid, polarGrid: curPolarGrid } = propsRef.current
    const isLight = curTheme === 'light'
    const theme: Plot2DTheme = isLight
      ? {
          bg: '#ffffff',
          gridMinor: '#f1f5f9',
          axis: '#94a3b8',
          fg: '#0f172a',
          secondary: '#475569',
          muted: '#64748b',
          sky: '#0284c7',
          amber: '#d97706',
          rose: '#e11d48',
          emerald: '#059669',
        }
      : {
          bg: '#070a10',
          gridMinor: '#111827',
          axis: '#334155',
          fg: '#f8fafc',
          secondary: '#94a3b8',
          muted: '#64748b',
          sky: '#38bdf8',
          amber: '#f59e0b',
          rose: '#f43f5e',
          emerald: '#10b981',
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
      ctx.font = '10px "JetBrains Mono", monospace'
      const xLabelY = Math.max(14, Math.min(height - 16, oy + 12))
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

      const yLabelX = Math.max(6, Math.min(width - 32, ox + 5))
      for (
        let y = Math.floor(wyMin / step) * step;
        y <= Math.ceil(wyMax / step) * step;
        y += step
      ) {
        if (Math.abs(y) < 1e-6) continue
        const [, sy] = toScreen(0, y)
        if (sy < 12 || sy > height - 10) continue
        ctx.fillText(Number(y.toFixed(1)).toString(), yLabelX, sy - 3)
      }
    }

    drawRef.current({ ctx, width, height, theme, cam, toScreen, toWorld })
    ctx.restore()
  }, [])

  // Mount-only ResizeObserver & non-passive wheel zoom toward cursor
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    renderCanvas()
    const observer = new ResizeObserver(() => renderCanvas())
    observer.observe(canvas)

    const onWheel = (e: WheelEvent) => {
      if (!propsRef.current.interactivePanZoom) return
      e.preventDefault()
      const rect = canvas.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) return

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
      renderCanvas()
    }

    canvas.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      observer.disconnect()
      canvas.removeEventListener('wheel', onWheel)
    }
  }, [renderCanvas])

  // Redraw whenever draw callback, theme, or grid flags update
  useEffect(() => {
    renderCanvas()
  }, [draw, appTheme, showGrid, polarGrid, renderCanvas])

  const resetCamera = () => {
    camRef.current = {
      offsetX: initialOffset[0],
      offsetY: initialOffset[1],
      scale: initialScale,
    }
    renderCanvas()
  }

  const zoomBy = (factor: number) => {
    camRef.current.scale = Math.max(10, Math.min(360, camRef.current.scale * factor))
    renderCanvas()
  }

  const legendColor = (style: LegendItem['style']) => {
    if (style === 'sky') return 'var(--hl-sky)'
    if (style === 'amber') return 'var(--hl-amber)'
    if (style === 'rose') return 'var(--hl-rose)'
    if (style === 'emerald') return 'var(--hl-emerald)'
    return 'var(--fg-primary)'
  }

  const endDrag = (e: React.PointerEvent<HTMLCanvasElement>, fireClick: boolean) => {
    const moved = dragRef.current.moved
    dragRef.current.down = false
    setIsDragging(false)
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
    if (fireClick && !moved && onWorldClick && canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect()
      const sx = e.clientX - rect.left
      const sy = e.clientY - rect.top
      const cam = camRef.current
      const wx = (sx - rect.width / 2) / cam.scale + cam.offsetX
      const wy = -(sy - rect.height / 2) / cam.scale + cam.offsetY
      onWorldClick(wx, wy)
    }
  }

  return (
    <div className="relative flex-1 w-full h-full overflow-hidden">
      <canvas
        ref={canvasRef}
        className="w-full h-full block"
        style={{
          cursor: interactivePanZoom ? (isDragging ? 'grabbing' : 'grab') : 'crosshair',
          touchAction: 'none',
        }}
        onPointerDown={(e) => {
          dragRef.current = {
            down: true,
            lastX: e.clientX,
            lastY: e.clientY,
            moved: false,
          }
          setIsDragging(true)
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          if (!dragRef.current.down) return
          const dx = e.clientX - dragRef.current.lastX
          const dy = e.clientY - dragRef.current.lastY
          if (Math.hypot(dx, dy) > 3) dragRef.current.moved = true
          dragRef.current.lastX = e.clientX
          dragRef.current.lastY = e.clientY
          if (interactivePanZoom && dragRef.current.moved) {
            camRef.current.offsetX -= dx / camRef.current.scale
            camRef.current.offsetY += dy / camRef.current.scale
            renderCanvas()
          }
        }}
        onPointerUp={(e) => endDrag(e, true)}
        onPointerCancel={(e) => endDrag(e, false)}
      />

      {topLeftBanner && (
        <div className="absolute top-3 left-3 pointer-events-none max-w-[62%]">
          {topLeftBanner}
        </div>
      )}

      {hudItems && hudItems.length > 0 && (
        <div
          className="glass-panel absolute top-3 right-3 rounded-lg border px-2.5 py-1.5 space-y-0.5 pointer-events-none shadow-sm"
          style={{
            borderColor: 'var(--border-grid)',
          }}
        >
          {hudItems.map((item) => (
            <div
              key={item.label}
              className="flex items-center justify-between gap-3 font-mono-num text-[11px]"
            >
              <span style={{ color: 'var(--fg-secondary)' }}>{item.label}</span>
              <span
                className="font-semibold"
                style={{
                  color: item.accent
                    ? `var(--hl-${item.accent})`
                    : 'var(--fg-primary)',
                }}
              >
                {item.value}
              </span>
            </div>
          ))}
        </div>
      )}

      <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        {legendItems && legendItems.length > 0 ? (
          <div
            className="glass-panel rounded-lg border px-2.5 py-1 flex flex-wrap items-center gap-3 font-mono-num text-[10px] shadow-sm"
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
                <span>{item.label}</span>
              </span>
            ))}
          </div>
        ) : (
          <div />
        )}

        <div className="pointer-events-auto flex items-center gap-1.5">
          {bottomBar}
          {interactivePanZoom && (
            <div
              className="glass-panel flex items-center rounded-lg border overflow-hidden shadow-sm"
              style={{ borderColor: 'var(--border-grid)' }}
            >
              <button
                type="button"
                onClick={() => zoomBy(0.82)}
                title="Zoom out"
                aria-label="Zoom out"
                className="p-1.5 cursor-pointer hover:bg-[var(--bg-hover)] transition-colors border-r"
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
                className="p-1.5 cursor-pointer hover:bg-[var(--bg-hover)] transition-colors border-r"
                style={{
                  borderColor: 'var(--border-grid)',
                  color: 'var(--fg-secondary)',
                }}
              >
                <Plus className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={resetCamera}
                title="Reset View"
                aria-label="Reset View"
                className="p-1.5 cursor-pointer hover:bg-[var(--bg-hover)] transition-colors"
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
