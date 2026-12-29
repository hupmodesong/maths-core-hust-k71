import { drawMathCanvasText, measureMathCanvasText } from './canvasMathFont'

/** Shared monochrome/semantic 2D canvas annotation helpers. */

export function drawArrow2D(
  ctx: CanvasRenderingContext2D,
  sx1: number,
  sy1: number,
  sx2: number,
  sy2: number,
  color: string,
  lineWidth = 2.2,
  dashed = false,
  headSize = 8,
): void {
  const len = Math.hypot(sx2 - sx1, sy2 - sy1)
  if (len < 2) return
  ctx.save()
  ctx.strokeStyle = color
  ctx.fillStyle = color
  ctx.lineWidth = lineWidth
  if (dashed) ctx.setLineDash([5, 4])
  ctx.beginPath()
  ctx.moveTo(sx1, sy1)
  ctx.lineTo(sx2, sy2)
  ctx.stroke()
  ctx.setLineDash([])
  const ang = Math.atan2(sy2 - sy1, sx2 - sx1)
  ctx.beginPath()
  ctx.moveTo(sx2, sy2)
  ctx.lineTo(sx2 - headSize * Math.cos(ang - 0.42), sy2 - headSize * Math.sin(ang - 0.42))
  ctx.lineTo(sx2 - headSize * Math.cos(ang + 0.42), sy2 - headSize * Math.sin(ang + 0.42))
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

export function drawRightAngleMarker(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  ux: number,
  uy: number,
  vx: number,
  vy: number,
  color: string,
  sizePx = 12,
): void {
  const un = Math.hypot(ux, uy)
  const vn = Math.hypot(vx, vy)
  if (un < 1e-4 || vn < 1e-4) return
  const ax = (ux / un) * sizePx
  const ay = (uy / un) * sizePx
  const bx = (vx / vn) * sizePx
  const by = (vy / vn) * sizePx
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.moveTo(ox + ax, oy + ay)
  ctx.lineTo(ox + ax + bx, oy + ay + by)
  ctx.lineTo(ox + bx, oy + by)
  ctx.stroke()
  ctx.restore()
}

export function drawCanvasTag(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  text: string,
  bgColor: string,
  textColor: string,
  borderColor?: string,
): void {
  ctx.save()
  const w = measureMathCanvasText(ctx, text, 11.5, 400) + 12
  const h = 19
  ctx.fillStyle = bgColor === '#000000' ? 'rgba(6, 6, 6, 0.9)' : bgColor
  ctx.beginPath()
  ctx.roundRect(sx, sy - h / 2, w, h, 4)
  ctx.fill()
  if (borderColor) {
    ctx.strokeStyle = `${borderColor}aa`
    ctx.lineWidth = 1
    ctx.stroke()
  }
  drawMathCanvasText(ctx, text, sx + 6, sy + 0.5, textColor, {
    fontSize: 11.5,
    weight: 400,
    align: 'left',
    baseline: 'middle',
  })
  ctx.restore()
}
