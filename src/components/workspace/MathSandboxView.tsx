import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { PlotCanvas2D, type Plot2DRenderContext, type PlotDragHandle, type PlotProbeLine } from '../primitives/PlotCanvas2D'
import { KaTeXBlock } from '../common/KaTeXBlock'
import { ScrubbableNumberInput } from '../primitives/ScrubbableNumberInput'
import { drawArrow2D, drawCanvasTag, drawRightAngleMarker } from '../primitives/canvasAnnotations'
import { exprToLatex } from '../../math/calculus'
import { UI_TEXT } from '../../data/i18n'
import { MathText } from '../common/MathText'
import {
  compileSandboxExpr1D,
  compileSandboxExpr2D,
  evalFieldDiagnostics,
  numericDerivative,
  simpsonIntegral,
} from '../../utils/sandboxMath'

type SandboxMode = 'cartesian' | 'parametric' | 'polar' | 'vector' | 'matrix'

const CURVE_COLORS = ['#58C4DD', '#F4D03F', '#83C167', '#FC6255']
const CHIPS: Array<{ value: string; latex: string }> = [
  { value: 'sin(x)', latex: '\\sin x' },
  { value: 'cos(x)', latex: '\\cos x' },
  { value: 'exp(-x^2)', latex: 'e^{-x^2}' },
  { value: 'log(x)', latex: '\\ln x' },
  { value: 'sqrt(x)', latex: '\\sqrt{x}' },
  { value: 'abs(x)', latex: '|x|' },
  { value: 'pi', latex: '\\pi' },
  { value: '^2', latex: '(\\cdot)^2' },
]

const PRESETS: Record<
  SandboxMode,
  Array<{ label: string; apply: () => Record<string, string> }>
> = {
  cartesian: [
    {
      label: 'Waves',
      apply: () => ({ c0: 'sin(x)', c1: 'cos(x)', c2: '0.2*x', c3: '' }),
    },
    {
      label: 'Gaussian',
      apply: () => ({ c0: 'exp(-0.5*x^2)', c1: '1/(1+x^2)', c2: '', c3: '' }),
    },
    {
      label: 'Cubic',
      apply: () => ({ c0: '0.2*x^3 - x', c1: '', c2: '', c3: '' }),
    },
  ],
  parametric: [
    {
      label: 'Lissajous',
      apply: () => ({ px: '2.5*sin(3*t)', py: '2.2*sin(2*t)' }),
    },
    {
      label: 'Spiral',
      apply: () => ({ px: '0.35*t*cos(t)', py: '0.35*t*sin(t)' }),
    },
    {
      label: 'Cycloid',
      apply: () => ({ px: '0.5*(t - sin(t)) - 1.5', py: '0.5*(1 - cos(t))' }),
    },
  ],
  polar: [
    { label: 'Rose (4)', apply: () => ({ r: '2.6*cos(2*theta)' }) },
    { label: 'Cardioid', apply: () => ({ r: '1.5*(1 + cos(theta))' }) },
    { label: 'Spiral', apply: () => ({ r: '0.22*theta' }) },
  ],
  vector: [
    { label: 'Swirl', apply: () => ({ P: '-y', Q: 'x' }) },
    { label: 'Saddle', apply: () => ({ P: 'x', Q: '-y' }) },
    { label: 'Sink + Curl', apply: () => ({ P: '-0.4*x - y', Q: 'x - 0.4*y' }) },
  ],
  matrix: [
    { label: 'Rotation 45°', apply: () => ({ a: '0.71', b: '-0.71', c: '0.71', d: '0.71' }) },
    { label: 'Shear', apply: () => ({ a: '1', b: '1.1', c: '0', d: '1' }) },
    { label: 'Projection', apply: () => ({ a: '0.5', b: '0.5', c: '0.5', d: '0.5' }) },
    { label: 'Reflection', apply: () => ({ a: '0', b: '1', c: '1', d: '0' }) },
    { label: 'SPD Stretch', apply: () => ({ a: '2', b: '0.6', c: '0.6', d: '1.2' }) },
  ],
}

export const MathSandboxView: React.FC = () => {
  const [mode, setMode] = useState<SandboxMode>('cartesian')

  // Cartesian
  const [curves, setCurves] = useState<[string, string, string, string]>([
    'sin(x) + 0.15*x',
    'cos(x)',
    '',
    '',
  ])
  const [showDeriv, setShowDeriv] = useState(true)
  const [showIntegral, setShowIntegral] = useState(true)
  const [boundA, setBoundA] = useState(-1)
  const [boundB, setBoundB] = useState(2)
  const [activeCurveIdx, setActiveCurveIdx] = useState(0)
  const [activeField, setActiveField] = useState<'curve' | 'px' | 'py' | 'r' | 'p' | 'q'>('curve')

  // Parametric
  const [pxExpr, setPxExpr] = useState('2.5*sin(3*t)')
  const [pyExpr, setPyExpr] = useState('2.2*sin(2*t)')
  const [tVal, setTVal] = useState(1.2)
  const [playingParam, setPlayingParam] = useState(false)
  const [speed, setSpeed] = useState(1)

  // Polar
  const [rExpr, setRExpr] = useState('2.6*cos(2*theta)')
  const [thetaMax, setThetaMax] = useState(Math.PI * 2)

  // Vector Field
  const [pExpr, setPExpr] = useState('-y')
  const [qExpr, setQExpr] = useState('x')
  const [probePt, setProbePt] = useState<[number, number]>([1.2, 0.8])

  // Matrix & Euclidean Lab
  const [mat, setMat] = useState<[number, number, number, number]>([1.4, 0.5, 0.2, 1.1])
  const [vecU, setVecU] = useState<[number, number]>([2, 0.6])
  const [vecV, setVecV] = useState<[number, number]>([0.8, 1.8])
  const matDet = mat[0] * mat[3] - mat[1] * mat[2]
  const matTr = mat[0] + mat[3]
  const matDisc = matTr * matTr - 4 * matDet
  const matOrtho =
    Math.abs(mat[0] * mat[0] + mat[2] * mat[2] - 1) < 0.03 &&
    Math.abs(mat[1] * mat[1] + mat[3] * mat[3] - 1) < 0.03 &&
    Math.abs(mat[0] * mat[1] + mat[2] * mat[3]) < 0.03
  const matRank =
    Math.abs(matDet) > 1e-3 ? 2 : Math.hypot(mat[0], mat[1], mat[2], mat[3]) > 1e-3 ? 1 : 0

  useEffect(() => {
    if (!playingParam || (mode !== 'parametric' && mode !== 'polar')) return
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      if (mode === 'parametric') {
        setTVal((prev) => {
          const next = prev + dt * 1.1 * speed
          return next > Math.PI * 2 ? 0 : next
        })
      } else {
        setThetaMax((prev) => {
          const next = prev + dt * 1.4 * speed
          return next > Math.PI * 4 ? 0.3 : next
        })
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playingParam, mode, speed])

  const compiledCurves = useMemo(
    () => curves.map((expr) => (expr.trim() ? compileSandboxExpr1D(expr, 'x') : null)),
    [curves],
  )
  const compiledPx = useMemo(() => compileSandboxExpr1D(pxExpr, 't'), [pxExpr])
  const compiledPy = useMemo(() => compileSandboxExpr1D(pyExpr, 't'), [pyExpr])
  const compiledR = useMemo(() => compileSandboxExpr1D(rExpr, 'theta'), [rExpr])
  const compiledP = useMemo(() => compileSandboxExpr2D(pExpr), [pExpr])
  const compiledQ = useMemo(() => compileSandboxExpr2D(qExpr), [qExpr])

  const integralVal = useMemo(() => {
    const f0 = compiledCurves[0]
    if (!showIntegral || !f0 || !f0.ok) return null
    return simpsonIntegral(f0.fn, boundA, boundB, 120)
  }, [compiledCurves, showIntegral, boundA, boundB])

  const fieldDiag = useMemo(() => {
    if (!compiledP.ok || !compiledQ.ok) return null
    return evalFieldDiagnostics(compiledP.fn, compiledQ.fn, probePt[0], probePt[1])
  }, [compiledP, compiledQ, probePt])

  const dragHandles = useMemo<PlotDragHandle[]>(() => {
    if (mode === 'cartesian' && showIntegral) {
      return [
        {
          id: 'bound-a',
          x: boundA,
          y: 0,
          color: 'emerald',
          label: 'a',
          axisLock: 'x',
          onDrag: (wx) => setBoundA(Math.round(wx * 20) / 20),
        },
        {
          id: 'bound-b',
          x: boundB,
          y: 0,
          color: 'amber',
          label: 'b',
          axisLock: 'x',
          onDrag: (wx) => setBoundB(Math.round(wx * 20) / 20),
        },
      ]
    }
    if (mode === 'vector') {
      return [
        {
          id: 'probe',
          x: probePt[0],
          y: probePt[1],
          color: 'amber',
          label: 'P',
          onDrag: (wx, wy) =>
            setProbePt([Math.round(wx * 20) / 20, Math.round(wy * 20) / 20]),
        },
      ]
    }
    if (mode === 'matrix') {
      return [
        {
          id: 'mat-u',
          x: vecU[0],
          y: vecU[1],
          color: 'sky',
          label: 'u',
          onDrag: (wx, wy) => setVecU([Math.round(wx * 20) / 20, Math.round(wy * 20) / 20]),
        },
        {
          id: 'mat-v',
          x: vecV[0],
          y: vecV[1],
          color: 'amber',
          label: 'v',
          onDrag: (wx, wy) => setVecV([Math.round(wx * 20) / 20, Math.round(wy * 20) / 20]),
        },
      ]
    }
    return []
  }, [mode, showIntegral, boundA, boundB, probePt, vecU, vecV])

  const draw = useCallback(
    ({ ctx, width, height, toScreen, toWorld }: Plot2DRenderContext) => {
      if (mode === 'cartesian') {
        const [xMin] = toWorld(0, 0)
        const [xMax] = toWorld(width, 0)
        const steps = 360

        const f0 = compiledCurves[0]
        if (showIntegral && f0 && f0.ok) {
          const lo = Math.min(boundA, boundB)
          const hi = Math.max(boundA, boundB)
          ctx.fillStyle = 'rgba(92, 208, 179, 0.18)'
          let seg: Array<[number, number]> = []
          const flushSeg = () => {
            if (seg.length < 2) {
              seg = []
              return
            }
            ctx.beginPath()
            const [sx0, sy0] = toScreen(seg[0][0], 0)
            ctx.moveTo(sx0, sy0)
            for (const [wx, wy] of seg) {
              const [sx, sy] = toScreen(wx, wy)
              ctx.lineTo(sx, sy)
            }
            const [sx1, sy1] = toScreen(seg[seg.length - 1][0], 0)
            ctx.lineTo(sx1, sy1)
            ctx.closePath()
            ctx.fill()
            seg = []
          }
          for (let i = 0; i <= 160; i++) {
            const x = lo + (i / 160) * (hi - lo)
            const y = f0.fn(x)
            if (Number.isFinite(y)) {
              seg.push([x, y])
            } else {
              flushSeg()
            }
          }
          flushSeg()
        }

        const [, wyTop] = toWorld(0, 0)
        const [, wyBot] = toWorld(0, height)
        const ySpan = Math.max(4, wyTop - wyBot)
        const yClipLo = wyBot - ySpan * 1.5
        const yClipHi = wyTop + ySpan * 1.5

        // Draw curves with viewport-relative clip and vertical-asymptote jump break
        compiledCurves.forEach((c, idx) => {
          if (!c || !c.ok) return
          ctx.beginPath()
          ctx.strokeStyle = CURVE_COLORS[idx]
          ctx.lineWidth = idx === 0 ? 2.4 : 1.7
          let started = false
          let prevSy = 0
          for (let i = 0; i <= steps; i++) {
            const x = xMin + (i / steps) * (xMax - xMin)
            const y = c.fn(x)
            if (!Number.isFinite(y) || y < yClipLo || y > yClipHi) {
              started = false
              continue
            }
            const [sx, sy] = toScreen(x, y)
            if (started && Math.abs(sy - prevSy) > height * 1.2) {
              ctx.moveTo(sx, sy)
            } else if (!started) {
              ctx.moveTo(sx, sy)
              started = true
            } else {
              ctx.lineTo(sx, sy)
            }
            prevSy = sy
          }
          ctx.stroke()
        })

        // Live derivative of f_1
        if (showDeriv && f0 && f0.ok) {
          ctx.save()
          ctx.setLineDash([5, 5])
          ctx.beginPath()
          ctx.strokeStyle = '#9A72AC'
          ctx.lineWidth = 1.6
          let started = false
          let prevSy = 0
          for (let i = 0; i <= steps; i++) {
            const x = xMin + (i / steps) * (xMax - xMin)
            const dy = numericDerivative(f0.fn, x)
            if (!Number.isFinite(dy) || dy < yClipLo || dy > yClipHi) {
              started = false
              continue
            }
            const [sx, sy] = toScreen(x, dy)
            if (started && Math.abs(sy - prevSy) > height * 1.2) {
              ctx.moveTo(sx, sy)
            } else if (!started) {
              ctx.moveTo(sx, sy)
              started = true
            } else {
              ctx.lineTo(sx, sy)
            }
            prevSy = sy
          }
          ctx.stroke()
          ctx.restore()
        }
        return
      }

      if (mode === 'parametric' && compiledPx.ok && compiledPy.ok) {
        const tMax = Math.PI * 2
        ctx.beginPath()
        ctx.strokeStyle = '#58C4DD'
        ctx.lineWidth = 2.2
        let started = false
        for (let i = 0; i <= 500; i++) {
          const t = (i / 500) * tMax
          const x = compiledPx.fn(t)
          const y = compiledPy.fn(t)
          if (!Number.isFinite(x) || !Number.isFinite(y)) {
            started = false
            continue
          }
          const [sx, sy] = toScreen(x, y)
          if (!started) {
            ctx.moveTo(sx, sy)
            started = true
          } else ctx.lineTo(sx, sy)
        }
        ctx.stroke()

        const tx = compiledPx.fn(tVal)
        const ty = compiledPy.fn(tVal)
        const vx = numericDerivative(compiledPx.fn, tVal)
        const vy = numericDerivative(compiledPy.fn, tVal)
        if (Number.isFinite(tx) && Number.isFinite(ty)) {
          const [sx, sy] = toScreen(tx, ty)
          const mag = Math.hypot(vx, vy)
          if (Number.isFinite(mag) && mag > 1e-4) {
            const [ex, ey] = toScreen(tx + (vx / mag) * 0.85, ty + (vy / mag) * 0.85)
            ctx.beginPath()
            ctx.moveTo(sx, sy)
            ctx.lineTo(ex, ey)
            ctx.strokeStyle = '#F4D03F'
            ctx.lineWidth = 2
            ctx.stroke()
          }
          ctx.beginPath()
          ctx.arc(sx, sy, 5.5, 0, Math.PI * 2)
          ctx.fillStyle = '#F4D03F'
          ctx.fill()
        }
        return
      }

      if (mode === 'polar' && compiledR.ok) {
        ctx.beginPath()
        ctx.strokeStyle = '#9A72AC'
        ctx.lineWidth = 2.2
        let started = false
        for (let i = 0; i <= 600; i++) {
          const th = (i / 600) * thetaMax
          const r = compiledR.fn(th)
          if (!Number.isFinite(r)) {
            started = false
            continue
          }
          const [sx, sy] = toScreen(r * Math.cos(th), r * Math.sin(th))
          if (!started) {
            ctx.moveTo(sx, sy)
            started = true
          } else ctx.lineTo(sx, sy)
        }
        ctx.stroke()

        const rEnd = compiledR.fn(thetaMax)
        if (Number.isFinite(rEnd)) {
          const [ox, oy] = toScreen(0, 0)
          const [ex, ey] = toScreen(rEnd * Math.cos(thetaMax), rEnd * Math.sin(thetaMax))
          ctx.beginPath()
          ctx.moveTo(ox, oy)
          ctx.lineTo(ex, ey)
          ctx.strokeStyle = '#F4D03F'
          ctx.lineWidth = 1.4
          ctx.stroke()
          ctx.beginPath()
          ctx.arc(ex, ey, 4.5, 0, Math.PI * 2)
          ctx.fillStyle = '#F4D03F'
          ctx.fill()
        }
        return
      }

      if (mode === 'vector' && compiledP.ok && compiledQ.ok) {
        const [xMin, yMax] = toWorld(0, 0)
        const [xMax, yMin] = toWorld(width, height)
        const step = 0.75
        const startX = Math.floor(xMin / step) * step
        const startY = Math.floor(yMin / step) * step

        for (let wx = startX; wx <= xMax; wx += step) {
          for (let wy = startY; wy <= yMax; wy += step) {
            const vx = compiledP.fn(wx, wy)
            const vy = compiledQ.fn(wx, wy)
            if (!Number.isFinite(vx) || !Number.isFinite(vy)) continue
            const mag = Math.hypot(vx, vy)
            if (mag < 1e-4) continue
            const len = Math.min(0.55, 0.16 + 0.12 * Math.log1p(mag))
            const ux = (vx / mag) * len
            const uy = (vy / mag) * len
            const [x1, y1] = toScreen(wx, wy)
            const [x2, y2] = toScreen(wx + ux, wy + uy)
            const hue = Math.min(1, mag / 3.5)
            const stroke = hue > 0.65 ? '#FC6255' : hue > 0.35 ? '#F4D03F' : '#58C4DD'
            ctx.beginPath()
            ctx.moveTo(x1, y1)
            ctx.lineTo(x2, y2)
            ctx.strokeStyle = stroke
            ctx.globalAlpha = 0.72
            ctx.lineWidth = 1.4
            ctx.stroke()

            const ang = Math.atan2(y2 - y1, x2 - x1)
            ctx.beginPath()
            ctx.moveTo(x2, y2)
            ctx.lineTo(x2 - 5 * Math.cos(ang - 0.5), y2 - 5 * Math.sin(ang - 0.5))
            ctx.moveTo(x2, y2)
            ctx.lineTo(x2 - 5 * Math.cos(ang + 0.5), y2 - 5 * Math.sin(ang + 0.5))
            ctx.stroke()
            ctx.globalAlpha = 1
          }
        }
      } else if (mode === 'matrix') {
        const [a, b, c, d] = mat
        // Unit circle S^1
        ctx.save()
        ctx.setLineDash([4, 4])
        ctx.strokeStyle = '#525252'
        ctx.lineWidth = 1.4
        ctx.beginPath()
        for (let i = 0; i <= 96; i++) {
          const t = (i / 96) * Math.PI * 2
          const [sx, sy] = toScreen(Math.cos(t), Math.sin(t))
          if (i === 0) ctx.moveTo(sx, sy)
          else ctx.lineTo(sx, sy)
        }
        ctx.stroke()
        ctx.restore()

        // Transformed ellipse A(S^1)
        ctx.save()
        ctx.strokeStyle = '#58C4DD'
        ctx.fillStyle = 'rgba(88, 196, 221, 0.09)'
        ctx.lineWidth = 2.2
        ctx.beginPath()
        for (let i = 0; i <= 128; i++) {
          const t = (i / 128) * Math.PI * 2
          const cx = Math.cos(t)
          const cy = Math.sin(t)
          const [sx, sy] = toScreen(a * cx + b * cy, c * cx + d * cy)
          if (i === 0) ctx.moveTo(sx, sy)
          else ctx.lineTo(sx, sy)
        }
        ctx.closePath()
        ctx.fill()
        ctx.stroke()
        ctx.restore()

        // Columns of A as transformed basis vectors
        const [oxS, oyS] = toScreen(0, 0)
        const [c1x, c1y] = toScreen(a, c)
        const [c2x, c2y] = toScreen(b, d)
        drawArrow2D(ctx, oxS, oyS, c1x, c1y, '#58C4DD', 2.4)
        drawArrow2D(ctx, oxS, oyS, c2x, c2y, '#9A72AC', 2.4)

        // Orthogonal projection of v onto u
        const [uxS, uyS] = toScreen(vecU[0], vecU[1])
        const [vxS, vyS] = toScreen(vecV[0], vecV[1])
        const uLenSq = vecU[0] * vecU[0] + vecU[1] * vecU[1]
        if (uLenSq > 1e-4) {
          const coeff = (vecU[0] * vecV[0] + vecU[1] * vecV[1]) / uLenSq
          const px = coeff * vecU[0]
          const py = coeff * vecU[1]
          const ex = vecV[0] - px
          const ey = vecV[1] - py
          const eLen = Math.hypot(ex, ey)
          const [pxS, pyS] = toScreen(px, py)
          if (eLen > 0.1) {
            drawRightAngleMarker(ctx, pxS, pyS, uxS - oxS, uyS - oyS, vxS - pxS, vyS - pyS, '#83C167', 12)
          }
          ctx.save()
          ctx.setLineDash([4, 4])
          ctx.strokeStyle = '#FC6255'
          ctx.lineWidth = 1.6
          ctx.beginPath()
          ctx.moveTo(vxS, vyS)
          ctx.lineTo(pxS, pyS)
          ctx.stroke()
          ctx.restore()
          drawArrow2D(ctx, oxS, oyS, pxS, pyS, '#83C167', 2.2)
          drawCanvasTag(ctx, pxS + 6, pyS + 14, 'proj_u(v)', '#000000', '#83C167', '#83C167')
        }

        drawArrow2D(ctx, oxS, oyS, uxS, uyS, '#58C4DD', 2.6)
        drawArrow2D(ctx, oxS, oyS, vxS, vyS, '#F4D03F', 2.6)
      }
    },
    [
      mode,
      compiledCurves,
      showDeriv,
      showIntegral,
      boundA,
      boundB,
      compiledPx,
      compiledPy,
      tVal,
      compiledR,
      thetaMax,
      compiledP,
      compiledQ,
      mat,
      vecU,
      vecV,
    ],
  )

  const probeReadout = useCallback(
    (wx: number, wy: number): PlotProbeLine[] => {
      if (mode === 'cartesian') {
        const f0 = compiledCurves[0]
        const lines: PlotProbeLine[] = [{ label: 'x', value: wx.toFixed(2) }]
        if (f0 && f0.ok) {
          const y = f0.fn(wx)
          if (Number.isFinite(y)) lines.push({ label: 'f₁(x)', value: y.toFixed(3), accent: 'sky' })
          if (showDeriv) {
            const d = numericDerivative(f0.fn, wx)
            if (Number.isFinite(d)) lines.push({ label: "f₁'(x)", value: d.toFixed(3), accent: 'amber' })
          }
        }
        return lines
      }
      if (mode === 'vector' && compiledP.ok && compiledQ.ok) {
        const d = evalFieldDiagnostics(compiledP.fn, compiledQ.fn, wx, wy)
        return [
          {
            label: 'F',
            value: Number.isFinite(d.p) && Number.isFinite(d.q) ? `(${d.p.toFixed(2)}, ${d.q.toFixed(2)})` : 'undefined',
            accent: 'sky',
          },
          { label: 'div', value: Number.isFinite(d.div) ? d.div.toFixed(2) : 'undef', accent: 'emerald' },
          { label: 'curl', value: Number.isFinite(d.curl) ? d.curl.toFixed(2) : 'undef', accent: 'amber' },
        ]
      }
      return [
        { label: 'x', value: wx.toFixed(2) },
        { label: 'y', value: wy.toFixed(2) },
      ]
    },
    [mode, compiledCurves, showDeriv, compiledP, compiledQ],
  )

  const insertChip = (chip: string) => {
    if (mode === 'cartesian') {
      setCurves((prev) => {
        const next = [...prev] as [string, string, string, string]
        next[activeCurveIdx] = next[activeCurveIdx] + chip
        return next
      })
    } else if (mode === 'parametric') {
      const token = chip.replace(/\bx\b/g, 't')
      if (activeField === 'py') setPyExpr((s) => s + token)
      else setPxExpr((s) => s + token)
    } else if (mode === 'polar') {
      setRExpr((s) => s + chip.replace(/\bx\b/g, 'theta'))
    } else if (mode === 'vector') {
      if (activeField === 'q') setQExpr((s) => s + chip)
      else setPExpr((s) => s + chip)
    }
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden bg-black">
      {/* Main Canvas Stage */}
      <div className="flex-1 min-w-0 min-h-[380px] flex flex-col overflow-hidden">
        {/* Mode Tabs */}
        <div className="px-3 py-2 border-b border-[#1a1a1a] bg-[#050505] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                ['cartesian', UI_TEXT.sandboxCartesian],
                ['parametric', UI_TEXT.sandboxParametric],
                ['polar', UI_TEXT.sandboxPolar],
                ['vector', UI_TEXT.sandboxVectorField],
                ['matrix', '2×2 Linear Lab'],
              ] as const
            ).map(([m, label]) => {
              const active = mode === m
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setPlayingParam(false)
                    setMode(m)
                    setActiveField(
                      m === 'parametric' ? 'px' : m === 'polar' ? 'r' : m === 'vector' ? 'p' : 'curve',
                    )
                  }}
                  className="h-8 px-3 rounded border text-[12.5px] font-medium cursor-pointer transition-colors"
                  style={{
                    borderColor: active ? '#ffffff' : '#222222',
                    backgroundColor: active ? '#ffffff' : '#000000',
                    color: active ? '#000000' : '#8a8a8a',
                  }}
                >
                  {label}
                </button>
              )
            })}
          </div>

          <div className="text-[12px] font-mono-num text-[#a3a3a3]">
            {mode === 'cartesian' && integralVal !== null && Number.isFinite(integralVal) && (
              <KaTeXBlock
                math={`\\int_{${boundA.toFixed(2)}}^{${boundB.toFixed(2)}} f_1(x)\\,dx \\approx ${integralVal.toFixed(3)}`}
              />
            )}
            {mode === 'vector' && fieldDiag && (
              <KaTeXBlock
                math={`\\nabla\\cdot F=${Number.isFinite(fieldDiag.div) ? fieldDiag.div.toFixed(2) : '\\text{undef}'},\\; \\operatorname{curl}F=${Number.isFinite(fieldDiag.curl) ? fieldDiag.curl.toFixed(2) : '\\text{undef}'}`}
              />
            )}
            {mode === 'matrix' && (
              <KaTeXBlock
                math={`\\det A = ${matDet.toFixed(2)},\\; \\operatorname{tr}A = ${matTr.toFixed(2)},\\; \\operatorname{rank} = ${matRank}`}
              />
            )}
          </div>
        </div>

        <div className="flex-1 min-h-0 relative flex flex-col">
          <PlotCanvas2D
            cameraKey={`sandbox-${mode}`}
            draw={draw}
            initialScale={56}
            polarGrid={mode === 'polar'}
            dragHandles={dragHandles}
            enableHoverProbe
            probeReadout={probeReadout}
            animation={
              mode === 'parametric' || mode === 'polar'
                ? {
                    playing: playingParam,
                    onToggle: () => setPlayingParam((p) => !p),
                    speed,
                    onCycleSpeed: () => setSpeed((s) => (s === 0.5 ? 1 : s === 1 ? 2 : 0.5)),
                    label: mode === 'parametric' ? 't' : 'θ',
                  }
                : undefined
            }
          />
        </div>
      </div>

      {/* Right Controls Rail */}
      <aside className="w-full lg:w-[308px] shrink-0 border-t lg:border-t-0 lg:border-l border-[#1a1a1a] bg-[#050505] p-4 lg:overflow-y-auto space-y-4">
        <div className="space-y-1.5">
          <div className="text-[12px] font-medium text-[#8a8a8a]">
            {UI_TEXT.sandboxPresets}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PRESETS[mode].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  const v = p.apply()
                  if (mode === 'cartesian') {
                    setCurves([v.c0 ?? '', v.c1 ?? '', v.c2 ?? '', v.c3 ?? ''])
                  } else if (mode === 'parametric') {
                    setPxExpr(v.px)
                    setPyExpr(v.py)
                  } else if (mode === 'polar') {
                    setRExpr(v.r)
                  } else if (mode === 'vector') {
                    setPExpr(v.P)
                    setQExpr(v.Q)
                  } else {
                    setMat([Number(v.a), Number(v.b), Number(v.c), Number(v.d)])
                  }
                }}
                className="h-7 px-2.5 rounded border border-[#242424] bg-black text-[12px] text-[#d4d4d4] hover:text-white hover:border-[#444444] cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {mode === 'cartesian' && (
          <div className="space-y-2.5">
            {curves.map((val, i) => {
              const comp = compiledCurves[i]
              return (
                <div key={i} className="space-y-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: CURVE_COLORS[i] }}
                      />
                      <span className="text-[11.5px] text-[#d4d4d4]">
                        <KaTeXBlock math={`f_{${i + 1}}(x) =`} throttleMs={0} />
                      </span>
                    </div>
                    {val.trim() && comp?.ok && (
                      <span className="text-[10.5px] no-scrollbar overflow-x-auto overflow-y-visible py-0.5 max-w-[160px]" style={{ color: CURVE_COLORS[i] }}>
                        <KaTeXBlock math={exprToLatex(val)} throttleMs={0} />
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    value={val}
                    onFocus={() => {
                      setActiveField('curve')
                      setActiveCurveIdx(i)
                    }}
                    onChange={(e) => {
                      const v = e.target.value
                      setCurves((prev) => {
                        const next = [...prev] as [string, string, string, string]
                        next[i] = v
                        return next
                      })
                    }}
                    placeholder={i === 0 ? 'sin(x)' : 'optional'}
                    className="w-full h-8 px-2.5 rounded border border-[#242424] bg-black font-mono-num text-[12px] text-white outline-none focus:border-white"
                  />
                  {comp && !comp.ok && (
                    <div className="text-[10px] text-[#FC6255]">{comp.error}</div>
                  )}
                </div>
              )
            })}

            <div className="space-y-1.5 pt-2 border-t border-[#1a1a1a]">
              <label className="flex items-center gap-2 text-[11.5px] text-[#d4d4d4] cursor-pointer">
                <input
                  type="checkbox"
                  checked={showDeriv}
                  onChange={(e) => setShowDeriv(e.target.checked)}
                  className="accent-white"
                />
                {UI_TEXT.sandboxDerivative}
              </label>
              <label className="flex items-center gap-2 text-[12.5px] text-[#d4d4d4] cursor-pointer">
                <input
                  type="checkbox"
                  checked={showIntegral}
                  onChange={(e) => setShowIntegral(e.target.checked)}
                  className="accent-white"
                />
                {UI_TEXT.sandboxIntegral}
              </label>
            </div>
          </div>
        )}

        {mode === 'parametric' && (
          <div className="space-y-2.5">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11.5px] text-[#d4d4d4]">
                <KaTeXBlock math={'x(t) ='} throttleMs={0} />
                {compiledPx.ok && (
                  <span className="text-[10.5px] text-[#8a8a8a] no-scrollbar overflow-x-auto overflow-y-visible py-0.5">
                    <KaTeXBlock math={exprToLatex(pxExpr)} throttleMs={0} />
                  </span>
                )}
              </div>
              <input
                type="text"
                value={pxExpr}
                onFocus={() => setActiveField('px')}
                onChange={(e) => setPxExpr(e.target.value)}
                className="w-full h-8 px-2.5 rounded border border-[#242424] bg-black font-mono-num text-[12px] text-white outline-none focus:border-white"
              />
              {!compiledPx.ok && <div className="text-[10px] text-[#FC6255]">{compiledPx.error}</div>}
            </div>
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11.5px] text-[#d4d4d4]">
                <KaTeXBlock math={'y(t) ='} throttleMs={0} />
                {compiledPy.ok && (
                  <span className="text-[10.5px] text-[#F4D03F] no-scrollbar overflow-x-auto overflow-y-visible py-0.5">
                    <KaTeXBlock math={exprToLatex(pyExpr)} throttleMs={0} />
                  </span>
                )}
              </div>
              <input
                type="text"
                value={pyExpr}
                onFocus={() => setActiveField('py')}
                onChange={(e) => setPyExpr(e.target.value)}
                className="w-full h-8 px-2.5 rounded border border-[#242424] bg-black font-mono-num text-[12px] text-white outline-none focus:border-white"
              />
              {!compiledPy.ok && <div className="text-[10px] text-[#FC6255]">{compiledPy.error}</div>}
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-[11.5px] text-[#a3a3a3]">
                <KaTeXBlock math={'t'} throttleMs={0} />
                <span className="font-mono-num text-white">{tVal.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={Math.PI * 2}
                step={0.05}
                value={tVal}
                onChange={(e) => setTVal(Number(e.target.value))}
                className="w-full"
              />
            </div>
          </div>
        )}

        {mode === 'polar' && (
          <div className="space-y-2.5">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11.5px] text-[#d4d4d4]">
                <KaTeXBlock math={'r(\\theta) ='} throttleMs={0} />
                {compiledR.ok && (
                  <span className="text-[10.5px] text-[#9A72AC] no-scrollbar overflow-x-auto overflow-y-visible py-0.5">
                    <KaTeXBlock math={exprToLatex(rExpr)} throttleMs={0} />
                  </span>
                )}
              </div>
              <input
                type="text"
                value={rExpr}
                onFocus={() => setActiveField('r')}
                onChange={(e) => setRExpr(e.target.value)}
                className="w-full h-8 px-2.5 rounded border border-[#242424] bg-black font-mono-num text-[12px] text-white outline-none focus:border-white"
              />
              {!compiledR.ok && <div className="text-[10px] text-[#FC6255]">{compiledR.error}</div>}
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-[11.5px] text-[#a3a3a3]">
                <KaTeXBlock math={'\\theta_{\\max}'} throttleMs={0} />
                <span className="font-mono-num text-white">{thetaMax.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.3}
                max={Math.PI * 4}
                step={0.1}
                value={thetaMax}
                onChange={(e) => setThetaMax(Number(e.target.value))}
                className="w-full"
              />
            </div>
          </div>
        )}

        {mode === 'vector' && (
          <div className="space-y-2.5">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11.5px] text-[#d4d4d4]">
                <KaTeXBlock math={'P(x, y) ='} throttleMs={0} />
                {compiledP.ok && (
                  <span className="text-[10.5px] text-[#83C167] no-scrollbar overflow-x-auto overflow-y-visible py-0.5">
                    <KaTeXBlock math={exprToLatex(pExpr)} throttleMs={0} />
                  </span>
                )}
              </div>
              <input
                type="text"
                value={pExpr}
                onFocus={() => setActiveField('p')}
                onChange={(e) => setPExpr(e.target.value)}
                className="w-full h-8 px-2.5 rounded border border-[#242424] bg-black font-mono-num text-[12px] text-white outline-none focus:border-white"
              />
              {!compiledP.ok && <div className="text-[10px] text-[#FC6255]">{compiledP.error}</div>}
            </div>
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11.5px] text-[#d4d4d4]">
                <KaTeXBlock math={'Q(x, y) ='} throttleMs={0} />
                {compiledQ.ok && (
                  <span className="text-[10.5px] text-[#83C167] no-scrollbar overflow-x-auto overflow-y-visible py-0.5">
                    <KaTeXBlock math={exprToLatex(qExpr)} throttleMs={0} />
                  </span>
                )}
              </div>
              <input
                type="text"
                value={qExpr}
                onFocus={() => setActiveField('q')}
                onChange={(e) => setQExpr(e.target.value)}
                className="w-full h-8 px-2.5 rounded border border-[#242424] bg-black font-mono-num text-[12px] text-white outline-none focus:border-white"
              />
              {!compiledQ.ok && <div className="text-[10px] text-[#FC6255]">{compiledQ.error}</div>}
            </div>
            {fieldDiag && (
              <div className="p-2.5 rounded border border-[#1a1a1a] bg-black text-[11.5px] space-y-1.5">
                <div className="text-[#a3a3a3] flex items-center justify-between">
                  <span>Probe</span>
                  <span className="font-mono-num text-white">({probePt[0].toFixed(2)}, {probePt[1].toFixed(2)})</span>
                </div>
                <div className="text-[#8a8a8a] overflow-x-auto">
                  <KaTeXBlock
                    math={
                      Number.isFinite(fieldDiag.p) && Number.isFinite(fieldDiag.q)
                        ? `\\mathbf{F} = (${fieldDiag.p.toFixed(2)},\\, ${fieldDiag.q.toFixed(2)})`
                        : '\\mathbf{F} = \\text{undefined}'
                    }
                    throttleMs={0}
                  />
                </div>
                <div className="text-[#83C167] overflow-x-auto">
                  <KaTeXBlock
                    math={`\\nabla\\cdot\\mathbf{F} = ${Number.isFinite(fieldDiag.div) ? fieldDiag.div.toFixed(3) : '\\text{undefined}'}`}
                    throttleMs={0}
                  />
                </div>
                <div className="text-[#F4D03F] overflow-x-auto">
                  <KaTeXBlock
                    math={`\\operatorname{curl}\\mathbf{F} = ${Number.isFinite(fieldDiag.curl) ? fieldDiag.curl.toFixed(3) : '\\text{undefined}'}`}
                    throttleMs={0}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {mode === 'matrix' && (
          <div className="space-y-3">
            <div className="text-[12px] text-[#a3a3a3]">Matrix A entries</div>
            <div className="grid grid-cols-2 gap-2">
              <ScrubbableNumberInput latexLabel={'a_{11}'} value={mat[0]} onChange={(v) => setMat([v, mat[1], mat[2], mat[3]])} step={0.1} min={-3} max={3} precision={2} />
              <ScrubbableNumberInput latexLabel={'a_{12}'} value={mat[1]} onChange={(v) => setMat([mat[0], v, mat[2], mat[3]])} step={0.1} min={-3} max={3} precision={2} />
              <ScrubbableNumberInput latexLabel={'a_{21}'} value={mat[2]} onChange={(v) => setMat([mat[0], mat[1], v, mat[3]])} step={0.1} min={-3} max={3} precision={2} />
              <ScrubbableNumberInput latexLabel={'a_{22}'} value={mat[3]} onChange={(v) => setMat([mat[0], mat[1], mat[2], v])} step={0.1} min={-3} max={3} precision={2} />
            </div>

            <div className="p-3 rounded border border-[#1a1a1a] bg-black space-y-1.5 font-mono-num text-[12px]">
              <div className="flex justify-between">
                <span className="text-[#8a8a8a]"><MathText text="det(A)" /></span>
                <span className="text-white">{matDet.toFixed(3)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8a8a8a]"><MathText text="tr(A)" /></span>
                <span className="text-white">{matTr.toFixed(3)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8a8a8a]">Orthogonal (<KaTeXBlock math={'A^T A = I'} throttleMs={0} />)</span>
                <span className={matOrtho ? 'text-white font-semibold' : 'text-[#8a8a8a]'}>
                  {matOrtho ? 'Yes' : 'No'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8a8a8a]">Eigenvalues</span>
                <span className="text-[#58C4DD]">
                  {matDisc >= 0
                    ? `${(0.5 * (matTr + Math.sqrt(matDisc))).toFixed(2)}, ${(0.5 * (matTr - Math.sqrt(matDisc))).toFixed(2)}`
                    : `${(0.5 * matTr).toFixed(2)} ± ${(0.5 * Math.sqrt(-matDisc)).toFixed(2)}i`}
                </span>
              </div>
              <div className="flex justify-between pt-1 border-t border-[#161616]">
                <span className="text-[#8a8a8a]"><KaTeXBlock math={'\\langle \\mathbf{u}, \\mathbf{v}\\rangle'} throttleMs={0} /></span>
                <span className="text-[#F4D03F]">
                  {(vecU[0] * vecV[0] + vecU[1] * vecV[1]).toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Quick insert math chips */}
        {mode !== 'matrix' && (
          <div className="space-y-1.5 pt-2 border-t border-[#1a1a1a]">
            <div className="flex flex-wrap gap-1.5">
              {CHIPS.map((ch) => (
                <button
                  key={ch.value}
                  type="button"
                  onClick={() => insertChip(ch.value)}
                  className="h-7 px-2.5 rounded border border-[#222222] bg-black text-[12px] text-[#d4d4d4] hover:text-white hover:border-[#444444] cursor-pointer transition-colors"
                >
                  <KaTeXBlock math={ch.latex} throttleMs={0} />
                </button>
              ))}
            </div>
          </div>
        )}
      </aside>
    </div>
  )
}
