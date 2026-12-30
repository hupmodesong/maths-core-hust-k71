import React, { useEffect, useMemo, useRef, useState } from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D, type PlotDragHandle } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { GraphFormulaCard } from '../../components/primitives/GraphFormulaCard'
import { drawArrow2D, drawCanvasTag } from '../../components/primitives/canvasAnnotations'
import { prefersReducedMotion, tweenStoreFields } from '../../utils/tween'

export type EucMode = 'metric' | 'l2'
type FuncId = '1' | 'x' | 'x2' | 'p0' | 'p1' | 'p2'

interface EucState {
  mode: EucMode
  g11: number
  g12: number
  g22: number
  ux: number
  uy: number
  vx: number
  vy: number
  fId: FuncId
  gId: FuncId
  setField: (patch: Partial<EucState>) => void
}

export const useEucStore = create<EucState>((set) => ({
  mode: 'metric',
  g11: 1,
  g12: 0,
  g22: 1,
  ux: 1.4,
  uy: 0.4,
  vx: 0.3,
  vy: 1.3,
  fId: 'p1',
  gId: 'p2',
  setField: (patch) => set(patch),
}))

const FUNCS: Record<FuncId, { label: string; latex: string; fn: (x: number) => number }> = {
  '1': { label: '1', latex: '1', fn: () => 1 },
  x: { label: 'x', latex: 'x', fn: (x) => x },
  x2: { label: 'x²', latex: 'x^2', fn: (x) => x * x },
  p0: { label: 'P₀(x)', latex: 'P_0(x)=1', fn: () => 1 },
  p1: { label: 'P₁(x)', latex: 'P_1(x)=x', fn: (x) => x },
  p2: { label: 'P₂(x)', latex: 'P_2(x)=\\tfrac{3x^2-1}{2}', fn: (x) => 0.5 * (3 * x * x - 1) },
}

function innerG(a: [number, number], b: [number, number], g11: number, g12: number, g22: number): number {
  return g11 * a[0] * b[0] + g12 * (a[0] * b[1] + a[1] * b[0]) + g22 * a[1] * b[1]
}

function simpsonL2(f: (x: number) => number, g: (x: number) => number, n = 160): number {
  const a = -1
  const b = 1
  const h = (b - a) / n
  let s = f(a) * g(a) + f(b) * g(b)
  for (let i = 1; i < n; i++) {
    const x = a + i * h
    s += (i % 2 === 0 ? 2 : 4) * f(x) * g(x)
  }
  return (h / 3) * s
}

export function computeEucMetrics(st: EucState) {
  const detG = st.g11 * st.g22 - st.g12 * st.g12
  const isSPD = st.g11 > 0 && detG > 0.01
  const ip = innerG([st.ux, st.uy], [st.vx, st.vy], st.g11, st.g12, st.g22)
  const nu2 = innerG([st.ux, st.uy], [st.ux, st.uy], st.g11, st.g12, st.g22)
  const nv2 = innerG([st.vx, st.vy], [st.vx, st.vy], st.g11, st.g12, st.g22)
  const nu = nu2 > 0 ? Math.sqrt(nu2) : 0
  const nv = nv2 > 0 ? Math.sqrt(nv2) : 0
  const cosTheta = nu > 1e-6 && nv > 1e-6 ? Math.max(-1, Math.min(1, ip / (nu * nv))) : 0
  const angleDeg = (Math.acos(cosTheta) * 180) / Math.PI
  const csRatio = nu * nv > 1e-6 ? Math.abs(ip) / (nu * nv) : 0
  const sumNorm = Math.sqrt(Math.max(0, innerG([st.ux + st.vx, st.uy + st.vy], [st.ux + st.vx, st.uy + st.vy], st.g11, st.g12, st.g22)))
  const diffNorm = Math.sqrt(Math.max(0, innerG([st.ux - st.vx, st.uy - st.vy], [st.ux - st.vx, st.uy - st.vy], st.g11, st.g12, st.g22)))
  const lhsParallelogram = sumNorm * sumNorm + diffNorm * diffNorm
  const rhsParallelogram = 2 * (nu * nu + nv * nv)
  return { detG, isSPD, ip, nu, nv, cosTheta, angleDeg, csRatio, sumNorm, lhsParallelogram, rhsParallelogram }
}

const EucCanvas: React.FC = () => {
  const st = useEucStore()
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [scanX, setScanX] = useState(1)
  const orbitRef = useRef(0.8)
  const metrics = useMemo(() => computeEucMetrics(st), [st.g11, st.g12, st.g22, st.ux, st.uy, st.vx, st.vy])

  // Continuous orbit in Metric mode & running integral cursor in L2 mode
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
      const cur = useEucStore.getState()
      if (cur.mode === 'metric') {
        const det = cur.g11 * cur.g22 - cur.g12 * cur.g12
        if (cur.g11 > 0 && det > 0.01) {
          orbitRef.current = (orbitRef.current + dt * 0.9 * speed) % (Math.PI * 2)
          const dx = Math.cos(orbitRef.current)
          const dy = Math.sin(orbitRef.current)
          const q = cur.g11 * dx * dx + 2 * cur.g12 * dx * dy + cur.g22 * dy * dy
          const r = q > 1e-6 ? 1.0 / Math.sqrt(q) : 1
          cur.setField({
            vx: Number((r * dx).toFixed(3)),
            vy: Number((r * dy).toFixed(3)),
          })
        }
      } else {
        setScanX((prev) => {
          const next = prev + dt * 0.72 * speed
          return next > 1.05 ? -1 : next
        })
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, speed])

  const dragHandles = useMemo<PlotDragHandle[]>(
    () =>
      st.mode === 'metric'
        ? [
            {
              id: 'euc-u',
              x: st.ux,
              y: st.uy,
              color: 'sky',
              label: 'u',
              onDrag: (wx, wy) => {
                setPlaying(false)
                st.setField({ ux: Number(wx.toFixed(2)), uy: Number(wy.toFixed(2)) })
              },
            },
            {
              id: 'euc-v',
              x: st.vx,
              y: st.vy,
              color: 'amber',
              label: 'v',
              onDrag: (wx, wy) => {
                setPlaying(false)
                st.setField({ vx: Number(wx.toFixed(2)), vy: Number(wy.toFixed(2)) })
              },
            },
          ]
        : [],
    [st.mode, st.ux, st.uy, st.vx, st.vy],
  )

  if (st.mode === 'l2') {
    const f = FUNCS[st.fId]
    const g = FUNCS[st.gId]
    const clampedScan = Math.max(-1, Math.min(1, playing ? scanX : 1))
    const ip = simpsonL2(f.fn, g.fn)
    const partialIp = (() => {
      if (clampedScan <= -0.999) return 0
      const n = 80
      const h = (clampedScan + 1) / n
      let s = 0
      for (let i = 0; i <= n; i++) {
        const w = i === 0 || i === n ? 0.5 : 1
        const x = -1 + i * h
        s += w * f.fn(x) * g.fn(x) * h
      }
      return s
    })()
    const nf = Math.sqrt(Math.max(0, simpsonL2(f.fn, f.fn)))
    const ng = Math.sqrt(Math.max(0, simpsonL2(g.fn, g.fn)))
    const orthogonal = Math.abs(ip) < 1e-2

    return (
      <div className="flex-1 min-h-[340px] flex flex-col">
        <PlotCanvas2D
          initialScale={125}
          initialOffset={[0, 0]}
          animation={{
            playing,
            onToggle: () => {
              if (!playing && scanX > 0.98) setScanX(-1)
              setPlaying((p) => !p)
            },
            speed,
            onCycleSpeed: () => setSpeed((v) => (v === 0.5 ? 1 : v === 1 ? 2 : 0.5)),
            label: 'Scan ∫',
          }}
          topLeftBanner={
            <GraphFormulaCard
              latex={`\\langle f, g \\rangle_{L^2} = \\int_{-1}^{${clampedScan.toFixed(2)}} f(x)g(x)\\,dx = ${Math.abs(partialIp) < 1e-4 ? '0' : partialIp.toFixed(4)}`}
              explanation={
                orthogonal
                  ? 'Positive and negative shaded lobes cancel exactly to zero — f and g are orthogonal in L²[−1,1]!'
                  : 'Net signed area of the product f(x)g(x) (emerald +, rose −) measures how aligned the functions are.'
              }
            />
          }
          hudItems={[
            { label: 'Full ⟨f, g⟩', value: Math.abs(ip) < 1e-4 ? '0.0000' : ip.toFixed(4), accent: orthogonal ? 'emerald' : 'amber' },
            { label: 'Partial ∫', value: partialIp.toFixed(4), accent: Math.abs(partialIp) < 1e-2 ? 'emerald' : 'sky' },
            { label: '‖f‖, ‖g‖', value: `${nf.toFixed(2)}, ${ng.toFixed(2)}`, accent: 'sky' },
          ]}
          legendItems={[
            { label: `f(x) = ${f.label}`, style: 'sky' },
            { label: `g(x) = ${g.label}`, style: 'amber' },
            { label: 'f·g > 0 area', style: 'emerald' },
            { label: 'f·g < 0 area', style: 'rose' },
          ]}
          draw={({ ctx, toScreen }) => {
            const steps = 160
            // Shade f(x)*g(x) from -1 up to clampedScan
            for (let i = 0; i < steps; i++) {
              const x0 = -1 + (2 * i) / steps
              const x1 = -1 + (2 * (i + 1)) / steps
              if (x0 > clampedScan) break
              const hi = Math.min(x1, clampedScan)
              const xm = 0.5 * (x0 + hi)
              const p0 = f.fn(x0) * g.fn(x0)
              const p1 = f.fn(hi) * g.fn(hi)
              const pos = f.fn(xm) * g.fn(xm) >= 0
              const [sx0, syBase] = toScreen(x0, 0)
              const [sx1] = toScreen(hi, 0)
              const [, sy0] = toScreen(x0, p0)
              const [, sy1] = toScreen(hi, p1)
              ctx.fillStyle = pos ? 'rgba(131, 193, 103, 0.34)' : 'rgba(252, 98, 85, 0.34)'
              ctx.beginPath()
              ctx.moveTo(sx0, syBase)
              ctx.lineTo(sx0, sy0)
              ctx.lineTo(sx1, sy1)
              ctx.lineTo(sx1, syBase)
              ctx.closePath()
              ctx.fill()
            }

            // Plot f(x), g(x), and boundary ticks x = ±1
            const plotFn = (fn: (x: number) => number, color: string, width: number) => {
              ctx.save()
              ctx.strokeStyle = color
              ctx.lineWidth = width
              ctx.beginPath()
              for (let i = 0; i <= steps; i++) {
                const x = -1 + (2 * i) / steps
                const [sx, sy] = toScreen(x, fn(x))
                if (i === 0) ctx.moveTo(sx, sy)
                else ctx.lineTo(sx, sy)
              }
              ctx.stroke()
              ctx.restore()
            }
            plotFn(f.fn, '#58C4DD', 2.4)
            plotFn(g.fn, '#F4D03F', 2.4)

            if (playing) {
              const [cx, cy1] = toScreen(clampedScan, -1.45)
              const [, cy2] = toScreen(clampedScan, 1.45)
              ctx.save()
              ctx.strokeStyle = '#ffffff'
              ctx.lineWidth = 1.6
              ctx.beginPath()
              ctx.moveTo(cx, cy1)
              ctx.lineTo(cx, cy2)
              ctx.stroke()
              ctx.restore()
              drawCanvasTag(ctx, cx + 6, cy2 + 12, `∫=${partialIp.toFixed(2)}`, '#000000', Math.abs(partialIp) < 0.02 ? '#83C167' : '#58C4DD', '#333333')
            }

            ctx.save()
            ctx.setLineDash([4, 4])
            ctx.strokeStyle = '#525252'
            for (const bx of [-1, 1]) {
              const [sx, sy1] = toScreen(bx, -1.5)
              const [, sy2] = toScreen(bx, 1.5)
              ctx.beginPath()
              ctx.moveTo(sx, sy1)
              ctx.lineTo(sx, sy2)
              ctx.stroke()
            }
            ctx.restore()
          }}
        />
      </div>
    )
  }

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="flex-1 min-h-[320px]">
        <PlotCanvas2D
          initialScale={92}
          dragHandles={dragHandles}
          animation={{
            playing,
            onToggle: () => setPlaying((p) => !p),
            speed,
            onCycleSpeed: () => setSpeed((v) => (v === 0.5 ? 1 : v === 1 ? 2 : 0.5)),
            label: 'Orbit v',
          }}
          topLeftBanner={
            <GraphFormulaCard
              latex={`G = \\begin{pmatrix}${st.g11.toFixed(1)} & ${st.g12.toFixed(1)}\\\\${st.g12.toFixed(1)} & ${st.g22.toFixed(1)}\\end{pmatrix},\\; \\langle \\mathbf{u},\\mathbf{v}\\rangle_G = \\mathbf{u}^T G \\mathbf{v} = ${metrics.ip.toFixed(2)}`}
              explanation={
                metrics.isSPD
                  ? 'Ellipse marks the G-unit circle ‖x‖_G = 1; green dashed line is the exact G-orthogonal complement of u.'
                  : 'Gram matrix G is NOT positive definite (Sylvester check failed: need g₁₁ > 0 and det G > 0)!'
              }
            />
          }
          hudItems={[
            { label: 'det(G)', value: metrics.detG.toFixed(2), accent: metrics.isSPD ? 'emerald' : 'rose' },
            { label: 'θ_G', value: metrics.isSPD ? `${metrics.angleDeg.toFixed(1)}°` : 'invalid', accent: Math.abs(metrics.ip) < 0.08 && metrics.isSPD ? 'emerald' : 'amber' },
            { label: '|⟨u,v⟩|/(‖u‖‖v‖)', value: metrics.isSPD ? metrics.csRatio.toFixed(3) : '—', accent: 'sky' },
            { label: '‖u+v‖ ≤ ‖u‖+‖v‖', value: metrics.isSPD ? `${metrics.sumNorm.toFixed(2)} ≤ ${(metrics.nu + metrics.nv).toFixed(2)}` : '—', accent: 'emerald' },
          ]}
          legendItems={[
            { label: 'G-unit ball ‖x‖_G = 1', style: 'solid' },
            { label: 'G-orthogonal line u⊥_G', style: 'emerald' },
            { label: 'Vector u', style: 'sky' },
            { label: 'Vector v', style: 'amber' },
          ]}
          draw={({ ctx, toScreen }) => {
            // Draw unit ball x^T G x = 1 when SPD
            if (metrics.isSPD) {
              ctx.save()
              ctx.strokeStyle = '#a3a3a3'
              ctx.lineWidth = 1.8
              ctx.fillStyle = 'rgba(255, 255, 255, 0.04)'
              ctx.beginPath()
              const segs = 128
              for (let i = 0; i <= segs; i++) {
                const th = (i / segs) * Math.PI * 2
                const dx = Math.cos(th)
                const dy = Math.sin(th)
                const q = st.g11 * dx * dx + 2 * st.g12 * dx * dy + st.g22 * dy * dy
                const r = q > 1e-6 ? 1 / Math.sqrt(q) : 0
                const [sx, sy] = toScreen(r * dx, r * dy)
                if (i === 0) ctx.moveTo(sx, sy)
                else ctx.lineTo(sx, sy)
              }
              ctx.closePath()
              ctx.fill()
              ctx.stroke()
              ctx.restore()

              // Draw G-orthogonal complement of u: (Gu)^T x = 0
              const gux = st.g11 * st.ux + st.g12 * st.uy
              const guy = st.g12 * st.ux + st.g22 * st.uy
              const gLen = Math.hypot(gux, guy)
              if (gLen > 1e-5) {
                const tx = -guy / gLen
                const ty = gux / gLen
                const [x1, y1] = toScreen(-tx * 4, -ty * 4)
                const [x2, y2] = toScreen(tx * 4, ty * 4)
                ctx.save()
                ctx.setLineDash([6, 5])
                ctx.strokeStyle = '#83C167'
                ctx.lineWidth = 1.8
                ctx.beginPath()
                ctx.moveTo(x1, y1)
                ctx.lineTo(x2, y2)
                ctx.stroke()
                ctx.restore()
                drawCanvasTag(ctx, x2 - 64, y2 + 12, 'u⊥ (G)', '#000000', '#83C167', '#83C167')
              }
            }

            // Parallelogram diagonals (u + v, u - v) subtly drawn
            const [oxS, oyS] = toScreen(0, 0)
            const [uxS, uyS] = toScreen(st.ux, st.uy)
            const [vxS, vyS] = toScreen(st.vx, st.vy)
            const [sumX, sumY] = toScreen(st.ux + st.vx, st.uy + st.vy)
            ctx.save()
            ctx.setLineDash([3, 4])
            ctx.strokeStyle = 'rgba(255,255,255,0.22)'
            ctx.lineWidth = 1.2
            ctx.beginPath()
            ctx.moveTo(uxS, uyS)
            ctx.lineTo(sumX, sumY)
            ctx.lineTo(vxS, vyS)
            ctx.moveTo(oxS, oyS)
            ctx.lineTo(sumX, sumY)
            ctx.moveTo(uxS, uyS)
            ctx.lineTo(vxS, vyS)
            ctx.stroke()
            ctx.restore()

            // Emerald 90°_G flash halo when orthogonal!
            if (metrics.isSPD && Math.abs(metrics.ip) < 0.08) {
              ctx.save()
              ctx.strokeStyle = '#83C167'
              ctx.lineWidth = 2.6
              ctx.beginPath()
              ctx.arc(vxS, vyS, 14, 0, Math.PI * 2)
              ctx.stroke()
              ctx.restore()
              drawCanvasTag(ctx, vxS + 14, vyS - 12, '90°_G!', '#000000', '#83C167', '#83C167')
            }

            drawArrow2D(ctx, oxS, oyS, uxS, uyS, '#58C4DD', 2.8)
            drawArrow2D(ctx, oxS, oyS, vxS, vyS, '#F4D03F', 2.8)
          }}
        />
      </div>

      <div className="px-4 py-2 border-t border-[#1a1a1a] bg-[#050505] flex flex-wrap items-center justify-between gap-2 text-[12px] font-mono-num">
        <span className="text-[#a3a3a3]">
          Parallelogram Law: ‖u+v‖² + ‖u−v‖² ={' '}
          <strong className="text-white">{metrics.isSPD ? metrics.lhsParallelogram.toFixed(2) : '—'}</strong>{' '}
          = 2(‖u‖² + ‖v‖²) ={' '}
          <strong className="text-[#83C167]">{metrics.isSPD ? metrics.rhsParallelogram.toFixed(2) : '—'}</strong>
        </span>
        <span className={metrics.isSPD ? 'text-[#83C167]' : 'text-[#FC6255]'}>
          {metrics.isSPD ? 'Sylvester SPD: pass' : 'Not positive definite'}
        </span>
      </div>
    </div>
  )
}

const EucControls: React.FC = () => {
  const st = useEucStore()

  return (
    <div className="space-y-3.5">
      <div className="grid grid-cols-2 gap-1 p-0.5 rounded border border-[#222222] bg-[#060606]">
        {(
          [
            ['metric', 'Metric (ℝ², G)'],
            ['l2', 'L²[−1, 1]'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => st.setField({ mode: id })}
            className="h-8 rounded-sm text-[12px] font-medium cursor-pointer transition-colors"
            style={{
              backgroundColor: st.mode === id ? '#1f1f1f' : 'transparent',
              color: st.mode === id ? '#ffffff' : '#8a8a8a',
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {st.mode === 'metric' ? (
        <div className="space-y-2.5">
          <div className="text-[12px] font-medium text-[#a3a3a3]">Gram matrix presets</div>
          <div className="grid grid-cols-2 gap-1.5">
            {[
              { label: 'Standard I', g11: 1, g12: 0, g22: 1 },
              { label: 'Weighted', g11: 2.5, g12: 0, g22: 0.6 },
              { label: 'Tilted SPD', g11: 2, g12: 1, g22: 2 },
              { label: 'Invalid', g11: 1, g12: 1.5, g22: 1 },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => st.setField({ g11: p.g11, g12: p.g12, g22: p.g22 })}
                className="h-8 px-2 rounded border border-[#242424] bg-[#080808] hover:border-[#444444] text-[12px] text-[#e5e5e5] cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              useEucStore.getState().setField({ g11: 1, g12: 0, g22: 1 })
              tweenStoreFields(useEucStore, { g11: 2, g12: 1, g22: 2 }, { durationMs: 650, key: 'euc-morph' })
            }}
            className="w-full h-8 rounded border border-[#58C4DD66] bg-[#58C4DD14] hover:bg-[#58C4DD24] text-[12px] text-[#58C4DD] font-medium cursor-pointer transition-colors"
          >
            Morph I → tilted SPD matrix G
          </button>

          <ScrubbableNumberInput latexLabel={'g_{11}'} value={st.g11} onChange={(v) => st.setField({ g11: Math.max(-2, Math.min(5, v)) })} step={0.1} min={-2} max={5} precision={1} />
          <ScrubbableNumberInput latexLabel={'g_{12}=g_{21}'} value={st.g12} onChange={(v) => st.setField({ g12: Math.max(-3, Math.min(3, v)) })} step={0.1} min={-3} max={3} precision={1} />
          <ScrubbableNumberInput latexLabel={'g_{22}'} value={st.g22} onChange={(v) => st.setField({ g22: Math.max(-2, Math.min(5, v)) })} step={0.1} min={-2} max={5} precision={1} />
        </div>
      ) : (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <div className="text-[12px] text-[#58C4DD] font-medium">Function f(x)</div>
            <div className="grid grid-cols-3 gap-1.5">
              {(Object.keys(FUNCS) as FuncId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => st.setField({ fId: id })}
                  className="h-8 rounded border text-[12px] cursor-pointer"
                  style={{
                    borderColor: st.fId === id ? '#58C4DD' : '#242424',
                    backgroundColor: st.fId === id ? '#58C4DD18' : '#080808',
                    color: st.fId === id ? '#ffffff' : '#a3a3a3',
                  }}
                >
                  {FUNCS[id].label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-[12px] text-[#F4D03F] font-medium">Function g(x)</div>
            <div className="grid grid-cols-3 gap-1.5">
              {(Object.keys(FUNCS) as FuncId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => st.setField({ gId: id })}
                  className="h-8 rounded border text-[12px] cursor-pointer"
                  style={{
                    borderColor: st.gId === id ? '#F4D03F' : '#242424',
                    backgroundColor: st.gId === id ? '#F4D03F18' : '#080808',
                    color: st.gId === id ? '#ffffff' : '#a3a3a3',
                  }}
                >
                  {FUNCS[id].label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-3 rounded border border-[#1f1f1f] bg-[#060606] text-[12px] text-[#a3a3a3] space-y-1.5">
            <div className="text-white font-medium">Why Legendre beats monomials</div>
            <p className="leading-snug">
              Monomials 1 and x² are NOT orthogonal on [−1, 1] (⟨1, x²⟩ = 2/3). Legendre P₂(x) subtracts that overlap so ⟨P₀, P₂⟩ = 0.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

export const EuclideanInnerProductModule: MathModuleContract = {
  id: 'euclidean-inner-product',
  courseCode: 'MI1141E',
  title: 'Euclidean Spaces, Gram Matrices & L² Inner Products',
  kind: 'visual',
  beginnerSummary:
    'An inner product turns any vector space into a Euclidean space with lengths, angles, and orthogonality. Deform the Gram matrix G in ℝ² to warp circles into ellipses, or integrate Legendre polynomials on [−1, 1] to watch orthogonal functions cancel to zero.',
  formulaAnatomy: {
    title: 'General Inner Product & Cauchy–Schwarz',
    fullLatex: '|\\langle \\mathbf{u}, \\mathbf{v} \\rangle| \\le \\|\\mathbf{u}\\|\\,\\|\\mathbf{v}\\|, \\quad \\langle \\mathbf{u}, \\mathbf{v} \\rangle_G = \\mathbf{u}^T G \\mathbf{v}',
    terms: [
      { id: 'euc-g', latex: 'G', color: 'blue', label: 'Gram matrix', meaning: 'Symmetric positive-definite matrix defining lengths and angles.' },
      { id: 'euc-ip', latex: '\\langle u, v \\rangle', color: 'yellow', label: 'Inner product', meaning: 'Bilinear, symmetric, positive-definite pairing.' },
      { id: 'euc-norm', latex: '\\|u\\|', color: 'green', label: 'Induced norm', meaning: '√⟨u, u⟩; unit sphere is an ellipse under G.' },
    ],
  },
  workedDerivations: [
    {
      title: 'Sylvester criterion for a valid Gram matrix in ℝ²',
      latex: 'G = \\begin{pmatrix}g_{11}&g_{12}\\\\g_{12}&g_{22}\\end{pmatrix} \\succ 0 \\iff g_{11} > 0 \\;\\text{and}\\; g_{11}g_{22} - g_{12}^2 > 0',
      explanation: 'Guarantees ⟨x, x⟩_G > 0 for every nonzero vector x.',
    },
    {
      title: 'Orthogonality of Legendre P₀ and P₂ on [−1, 1]',
      latex: '\\int_{-1}^{1} 1 \\cdot \\tfrac{1}{2}(3x^2 - 1)\\,dx = \\tfrac{1}{2}\\left[x^3 - x\\right]_{-1}^{1} = 0',
      explanation: 'Exact cancellation between the positive wing lobes and negative central dip.',
    },
  ],
  guidedSteps: [
    { id: 'euc-g1', prompt: 'Pick Tilted SPD and drag v onto the green dashed line.', hint: 'Watch θ_G hit 90° even though v does not look visually perpendicular!' },
    { id: 'euc-g2', prompt: 'Switch to Invalid Gram matrix.', hint: 'det(G) turns negative, breaking positive definiteness.' },
    { id: 'euc-g3', prompt: 'Switch to L²[−1,1] and compare (1, x²) vs (P₀, P₂).', hint: 'Only P₀ and P₂ cancel to ⟨f,g⟩ = 0.' },
  ],
  glossary: [
    { term: 'Euclidean space', symbol: '(V, \\langle\\cdot,\\cdot\\rangle)', plainEnglish: 'A real vector space equipped with a positive-definite inner product.' },
    { term: 'Gram matrix', symbol: 'G_{ij}=\\langle e_i,e_j\\rangle', plainEnglish: 'Matrix storing all pairwise inner products of a basis.' },
    { term: 'Cauchy–Schwarz', symbol: '|\\langle u,v\\rangle|\\le\\|u\\|\\|v\\|', plainEnglish: 'Ensures cos θ lies in [−1, 1] for every inner product.' },
    { term: 'Parallelogram law', symbol: '\\|u+v\\|^2+\\|u-v\\|^2=2(\\|u\\|^2+\\|v\\|^2)', plainEnglish: 'Characterizes norms that arise from an inner product.' },
  ],
  theoryLatex: [
    '\\langle \\mathbf{u}, \\mathbf{v} \\rangle_G = \\mathbf{u}^T G \\mathbf{v}, \\qquad G = G^T \\succ 0',
    '\\cos\\theta_G = \\frac{\\langle \\mathbf{u}, \\mathbf{v} \\rangle_G}{\\|\\mathbf{u}\\|_G\\,\\|\\mathbf{v}\\|_G} \\in [-1, 1]',
    '\\langle f, g \\rangle_{L^2[-1,1]} = \\int_{-1}^{1} f(x)g(x)\\,dx',
  ],
  hypotheses: [
    'Four inner-product axioms: symmetry, linearity, additivity, and positive definiteness (⟨x,x⟩ ≥ 0, = 0 iff x = 0).',
    'Angle orthogonality depends on the chosen inner product G, not raw Euclidean pixels.',
    'Every finite-dimensional Euclidean space admits an orthonormal basis via Gram–Schmidt.',
  ],
  CanvasComponent: EucCanvas,
  ControlsComponent: EucControls,
}
