import React, { useEffect, useMemo, useRef } from 'react'
import { create } from 'zustand'
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D, type PlotDragHandle } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { drawArrow2D, drawCanvasTag } from '../../components/primitives/canvasAnnotations'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import { MathText } from '../../components/common/MathText'
import { useAppStore } from '../../store/useAppStore'
import { prefersReducedMotion } from '../../utils/tween'

export type LirStage = 0 | 1 | 2 | 3

interface LirState {
  alpha: number
  delta: number
  movingLower: boolean
  stage: LirStage
  animProgress: number
  isPlaying: boolean
  setField: (patch: Partial<LirState>) => void
  startPlayback: () => void
  setStage: (stage: LirStage) => void
}

export const useLirStore = create<LirState>((set) => ({
  alpha: 1.2,
  delta: 0.25,
  movingLower: false,
  stage: 2,
  animProgress: 1,
  isPlaying: false,
  setField: (patch) => set(patch),
  startPlayback: () =>
    set({
      stage: 0,
      animProgress: prefersReducedMotion() ? 1 : 0,
      isPlaying: true,
    }),
  setStage: (stage) =>
    set({
      stage,
      isPlaying: false,
      animProgress: prefersReducedMotion() ? 1 : 0,
    }),
}))

function evalIntegrand(x: number, a: number): number {
  return Math.exp(-a * x)
}

function evalLower(a: number, movingLower: boolean): number {
  return movingLower ? 0.35 * a : 0
}

function evalUpper(a: number): number {
  return a
}

function computeIntegralStats(alpha: number, delta: number, movingLower: boolean) {
  const a0 = evalLower(alpha, movingLower)
  const b0 = evalUpper(alpha)
  const aPrime = movingLower ? 0.35 : 0
  const bPrime = 1

  const integrate = (lo: number, hi: number, fn: (x: number) => number, N = 160) => {
    const h = (hi - lo) / N
    let sum = 0
    for (let i = 0; i <= N; i++) {
      const w = i === 0 || i === N ? 0.5 : 1
      sum += w * fn(lo + i * h) * h
    }
    return sum
  }

  const I0 = integrate(a0, b0, (x) => evalIntegrand(x, alpha))
  const I1 = integrate(evalLower(alpha + delta, movingLower), evalUpper(alpha + delta), (x) =>
    evalIntegrand(x, alpha + delta),
  )
  const upperTerm = evalIntegrand(b0, alpha) * bPrime
  const lowerTerm = -evalIntegrand(a0, alpha) * aPrime
  const interiorTerm = integrate(a0, b0, (x) => -x * evalIntegrand(x, alpha))
  const exactDeriv = upperTerm + lowerTerm + interiorTerm
  const secantDeriv = delta > 1e-6 ? (I1 - I0) / delta : exactDeriv

  return {
    a0,
    b0,
    aPrime,
    bPrime,
    I0,
    I1,
    dI: I1 - I0,
    upperTerm,
    lowerTerm,
    interiorTerm,
    exactDeriv,
    secantDeriv,
  }
}

const STAGE_LABELS = {
  en: ['1. Base area', '2. Nudge α', '3. Split ΔI', '4. Limit Δα → 0'],
  vi: ['1. Diện tích gốc', '2. Tăng α', '3. Tách ΔI', '4. Giới hạn Δα → 0'],
}

const LirCanvas: React.FC = () => {
  const language = useAppStore((s) => s.language)
  const { alpha, delta, movingLower, stage, animProgress, isPlaying, setField } = useLirStore()

  // Smooth rAF progression per stage
  const startRef = useRef(0)
  useEffect(() => {
    if (prefersReducedMotion()) {
      if (animProgress !== 1) setField({ animProgress: 1 })
      if (!isPlaying) return
    }
    const dur = stage === 0 ? 900 : stage === 1 ? 1050 : stage === 2 ? 1200 : 1400
    startRef.current = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const p = Math.min(1, (now - startRef.current) / dur)
      setField({ animProgress: p })
      if (p < 1) {
        raf = requestAnimationFrame(tick)
      } else {
        const st = useLirStore.getState()
        if (st.isPlaying) {
          if (st.stage < 3) {
            window.setTimeout(() => {
              const s2 = useLirStore.getState()
              if (s2.isPlaying) {
                setField({ stage: (s2.stage + 1) as LirStage, animProgress: 0 })
              }
            }, 520)
          } else {
            setField({ isPlaying: false })
          }
        }
      }
    }
    if (animProgress < 1) {
      raf = requestAnimationFrame(tick)
    } else if (isPlaying && stage < 3) {
      const t = window.setTimeout(() => {
        const s2 = useLirStore.getState()
        if (s2.isPlaying) setField({ stage: (s2.stage + 1) as LirStage, animProgress: 0 })
      }, 900)
      return () => window.clearTimeout(t)
    }
    return () => cancelAnimationFrame(raf)
  }, [stage, isPlaying])

  // Effective animated Δα based on stage & progress
  const effDelta = useMemo(() => {
    if (stage === 0) return 0
    if (stage === 1) return delta * animProgress
    if (stage === 2) return delta
    // Stage 3: smoothly shrink toward 0.02 while keeping ratio convergence legible
    return Math.max(0.015, delta * (1 - 0.92 * animProgress))
  }, [stage, delta, animProgress])

  const stats = useMemo(
    () => computeIntegralStats(alpha, Math.max(0.015, effDelta), movingLower),
    [alpha, effDelta, movingLower],
  )
  const a0 = evalLower(alpha, movingLower)
  const b0 = evalUpper(alpha)
  const a1 = evalLower(alpha + effDelta, movingLower)
  const b1 = evalUpper(alpha + effDelta)

  const formulaLatex = useMemo(() => {
    const loTex = movingLower ? '\\textcolor{#F4D03F}{0.35\\alpha}' : '0'
    const lowerPiece = movingLower
      ? ' - \\textcolor{#F4D03F}{f(a,\\alpha)a\'(\\alpha)}'
      : ''
    const lowerDelta = movingLower
      ? ' - \\textcolor{#F4D03F}{f(a,\\alpha)\\,\\Delta a}'
      : ''
    if (stage === 0) {
      return `I(\\alpha) = \\int_{${loTex}}^{\\textcolor{#83C167}{\\alpha}} \\textcolor{#58C4DD}{e^{-\\alpha x}}\\,dx`
    }
    if (stage === 1) {
      return `\\Delta I = I(\\alpha + \\Delta\\alpha) - I(\\alpha) \\quad\\text{as } \\alpha \\to ${((alpha + effDelta)).toFixed(2)}`
    }
    if (stage === 2) {
      return `\\Delta I \\approx \\textcolor{#83C167}{f(b,\\alpha)\\,\\Delta b}${lowerDelta} + \\textcolor{#FC6255}{\\int_{a}^{b} \\frac{\\partial f}{\\partial\\alpha}\\,\\Delta\\alpha\\,dx}`
    }
    return `I'(\\alpha) = \\lim_{\\Delta\\alpha\\to 0}\\frac{\\Delta I}{\\Delta\\alpha} = \\textcolor{#83C167}{e^{-\\alpha^2}}${lowerPiece} + \\textcolor{#FC6255}{\\int_{${loTex}}^{\\alpha} (-x e^{-\\alpha x})\\,dx}`
  }, [stage, movingLower, alpha, effDelta])

  const caption = useMemo(() => {
    if (stage === 0) {
      return language === 'vi'
        ? 'Bắt đầu với diện tích I(α) nằm dưới đường xanh f(x, α).'
        : 'Start with the shaded area I(α) beneath the blue curve f(x, α).'
    }
    if (stage === 1) {
      return language === 'vi'
        ? 'Khi tăng α → α + Δα, đường cong hạ thấp xuống đồng thời biên phải dịch sang phải.'
        : 'Nudging α → α + Δα pulls the curve downward while sliding the right boundary outward.'
    }
    if (stage === 2) {
      return language === 'vi'
        ? 'ΔI tách thành 2 (hoặc 3) mảnh: dải xanh cộng thêm ở biên phải, dải vàng mất đi ở biên trái, và phần đỏ bị hạ xuống bên trong.'
        : 'ΔI splits cleanly into the green sliver gained at b(α), optional amber sliver lost at a(α), and the red interior height drop.'
    }
    return language === 'vi'
      ? `Chia cho Δα và cho Δα → 0: tỉ số ΔI/Δα hội tụ về đúng đạo hàm I′(α) = ${stats.exactDeriv.toFixed(4)}.`
      : `Divide by Δα and shrink Δα → 0: the ratio ΔI/Δα locks onto exact I′(α) = ${stats.exactDeriv.toFixed(4)}.`
  }, [stage, stats.exactDeriv, language])

  const dragHandles = useMemo<PlotDragHandle[]>(
    () => [
      {
        id: 'lir-alpha',
        x: b0,
        y: 0,
        color: 'sky',
        label: `α=${alpha.toFixed(2)}`,
        labelPlacement: 'below',
        axisLock: 'x',
        onDrag: (wx) =>
          setField({ alpha: Number(Math.max(0.35, Math.min(2.7, wx)).toFixed(2)) }),
      },
      {
        id: 'lir-delta',
        x: b0 + delta,
        y: evalIntegrand(b0 + delta, alpha + delta) + 0.08,
        color: 'emerald',
        label: `Δα=${delta.toFixed(2)}`,
        labelPlacement: 'above',
        axisLock: 'x',
        onDrag: (wx) =>
          setField({ delta: Number(Math.max(0.04, Math.min(0.55, wx - alpha)).toFixed(2)) }),
      },
    ],
    [alpha, b0, delta, setField],
  )

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-black">
      {/* Top Animated Formula Construction Header */}
      <div className="px-3.5 py-2.5 border-b border-[#1a1a1a] bg-gradient-to-b from-[#070707] to-black space-y-2 shrink-0">
        <div key={`lir-eq-${stage}-${movingLower ? 1 : 0}`} className="text-center overflow-x-auto no-scrollbar anim-term-pop">
          <KaTeXBlock math={formulaLatex} displayMode throttleMs={0} />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11.5px] text-[#a3a3a3] leading-snug max-w-[66ch]">
            <MathText text={caption} />
          </p>

          <div className="flex flex-wrap items-center gap-1 shrink-0">
            {([0, 1, 2, 3] as LirStage[]).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => useLirStore.getState().setStage(s)}
                className="h-6 px-2 rounded border text-[10.5px] font-medium cursor-pointer transition-colors"
                style={{
                  borderColor: stage === s ? '#58C4DD88' : '#242424',
                  backgroundColor: stage === s ? '#58C4DD18' : '#080808',
                  color: stage === s ? '#ffffff' : '#808080',
                }}
              >
                {STAGE_LABELS[language][s]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive Plot Stage */}
      <div className="flex-1 min-h-[280px]">
        <PlotCanvas2D
          key="lir-v2"
          initialScale={145}
          initialOffset={[1.05, 0.45]}
          dragHandles={dragHandles}
          legendItems={[
            { label: 'f(x, α)', latex: 'f(x,\\alpha)', style: 'sky' },
            ...(stage >= 1
              ? [{ label: 'f(x, α+Δα)', latex: 'f(x,\\alpha+\\Delta\\alpha)', style: 'amber' as const }]
              : []),
            ...(stage >= 2
              ? [
                  { label: 'Upper sliver', latex: '+f(b)\\,b\'', style: 'emerald' as const },
                  ...(movingLower
                    ? [{ label: 'Lower sliver', latex: '-f(a)\\,a\'', style: 'amber' as const }]
                    : []),
                  { label: 'Interior shift', latex: '\\int f_\\alpha', style: 'rose' as const },
                ]
              : []),
          ]}
          hudItems={[
            { label: 'I(α)', latex: 'I(\\alpha)', value: stats.I0.toFixed(4), accent: 'sky' },
            { label: 'Upper', latex: '+f(b)\\,b\'', value: `+${stats.upperTerm.toFixed(4)}`, accent: 'emerald' },
            ...(movingLower
              ? [{ label: 'Lower', latex: '-f(a)\\,a\'', value: stats.lowerTerm.toFixed(4), accent: 'amber' as const }]
              : []),
            { label: 'Interior', latex: '\\int f_\\alpha', value: stats.interiorTerm.toFixed(4), accent: 'rose' },
            {
              label: stage === 3 ? 'ΔI / Δα' : "Exact I'(α)",
              latex: stage === 3 ? '\\Delta I / \\Delta\\alpha' : "I'(\\alpha)",
              value: (stage === 3 ? stats.secantDeriv : stats.exactDeriv).toFixed(4),
              accent: 'amber',
            },
          ]}
          draw={({ ctx, toScreen }) => {
            const a2 = alpha + effDelta

            // Stage 0+: soft base area I(α)
            ctx.save()
            ctx.fillStyle = 'rgba(88, 196, 221, 0.14)'
            ctx.beginPath()
            const [s0x, s0y] = toScreen(a0, 0)
            ctx.moveTo(s0x, s0y)
            for (let i = 0; i <= 120; i++) {
              const x = a0 + (i / 120) * (b0 - a0)
              const [sx, sy] = toScreen(x, evalIntegrand(x, alpha))
              ctx.lineTo(sx, sy)
            }
            const [s1x, s1y] = toScreen(b0, 0)
            ctx.lineTo(s1x, s1y)
            ctx.closePath()
            ctx.fill()
            ctx.restore()

            if (stage >= 2) {
              // Red interior shift between f(x, α) and f(x, α + Δα) on [max(a0,a1), b0]
              const lo = Math.max(a0, a1)
              ctx.save()
              ctx.fillStyle = 'rgba(252, 98, 85, 0.28)'
              ctx.beginPath()
              for (let i = 0; i <= 100; i++) {
                const x = lo + (i / 100) * (b0 - lo)
                const [sx, sy] = toScreen(x, evalIntegrand(x, alpha))
                if (i === 0) ctx.moveTo(sx, sy)
                else ctx.lineTo(sx, sy)
              }
              for (let i = 100; i >= 0; i--) {
                const x = lo + (i / 100) * (b0 - lo)
                const [sx, sy] = toScreen(x, evalIntegrand(x, a2))
                ctx.lineTo(sx, sy)
              }
              ctx.closePath()
              ctx.fill()
              ctx.restore()

              // Downward arrows showing negative ∂f/∂α
              for (let k = 1; k <= 3; k++) {
                const x = lo + (k / 4) * (b0 - lo)
                const [sx, syTop] = toScreen(x, evalIntegrand(x, alpha))
                const [, syBot] = toScreen(x, evalIntegrand(x, a2))
                if (syBot - syTop > 10) {
                  drawArrow2D(ctx, sx, syTop + 2, sx, syBot - 1, '#fc6255', 1.6, false, 5)
                }
              }

              // Emerald upper boundary sliver gained on [b0, b1]
              ctx.save()
              ctx.fillStyle = 'rgba(131, 193, 103, 0.34)'
              ctx.beginPath()
              const [bx0, by0] = toScreen(b0, 0)
              ctx.moveTo(bx0, by0)
              for (let i = 0; i <= 32; i++) {
                const x = b0 + (i / 32) * (b1 - b0)
                const [sx, sy] = toScreen(x, evalIntegrand(x, a2))
                ctx.lineTo(sx, sy)
              }
              const [bx1, by1] = toScreen(b1, 0)
              ctx.lineTo(bx1, by1)
              ctx.closePath()
              ctx.fill()
              ctx.strokeStyle = '#83c167'
              ctx.lineWidth = 1.4
              ctx.stroke()
              ctx.restore()

              // Optional amber lower boundary sliver lost on [a0, a1]
              if (movingLower && a1 > a0) {
                ctx.save()
                ctx.fillStyle = 'rgba(244, 208, 63, 0.32)'
                ctx.beginPath()
                const [ax0, ay0] = toScreen(a0, 0)
                ctx.moveTo(ax0, ay0)
                for (let i = 0; i <= 24; i++) {
                  const x = a0 + (i / 24) * (a1 - a0)
                  const [sx, sy] = toScreen(x, evalIntegrand(x, alpha))
                  ctx.lineTo(sx, sy)
                }
                const [ax1, ay1] = toScreen(a1, 0)
                ctx.lineTo(ax1, ay1)
                ctx.closePath()
                ctx.fill()
                ctx.strokeStyle = '#f4d03f'
                ctx.lineWidth = 1.4
                ctx.stroke()
                ctx.restore()
              }

              // Crisp KaTeX-matching canvas tags (well-separated from drag handles)
              const midIntX = (lo + b0) * 0.48
              const [, midIntY] = toScreen(midIntX, evalIntegrand(midIntX, alpha))
              const [tagIntX] = toScreen(midIntX, 0)
              drawCanvasTag(ctx, tagIntX - 10, midIntY - 24, '∫ fα Δα dx', '#000000', '#fc6255', '#fc6255')

              const [tagBX, tagBY] = toScreen(b1, 0)
              drawCanvasTag(ctx, tagBX + 6, tagBY + 22, '+f(b)·Δb', '#000000', '#83c167', '#83c167')

              if (movingLower && a1 > a0) {
                const [tagAX, tagAY] = toScreen(a0, evalIntegrand(a0, alpha) * 0.55)
                drawCanvasTag(ctx, Math.max(8, tagAX - 72), tagAY, '−f(a)·Δa', '#000000', '#f4d03f', '#f4d03f')
              }
            }

            // Original curve f(x, α)
            ctx.save()
            ctx.strokeStyle = '#58c4dd'
            ctx.lineWidth = 2.5
            ctx.beginPath()
            for (let i = 0; i <= 180; i++) {
              const x = (i / 180) * (Math.max(b0, b1) + 0.7)
              const [sx, sy] = toScreen(x, evalIntegrand(x, alpha))
              if (i === 0) ctx.moveTo(sx, sy)
              else ctx.lineTo(sx, sy)
            }
            ctx.stroke()
            ctx.restore()

            // Nudged curve f(x, α + Δα)
            if (stage >= 1) {
              ctx.save()
              ctx.strokeStyle = '#f4d03f'
              ctx.lineWidth = 2.1
              ctx.setLineDash([6, 4])
              ctx.beginPath()
              for (let i = 0; i <= 180; i++) {
                const x = (i / 180) * (Math.max(b0, b1) + 0.7)
                const [sx, sy] = toScreen(x, evalIntegrand(x, a2))
                if (i === 0) ctx.moveTo(sx, sy)
                else ctx.lineTo(sx, sy)
              }
              ctx.stroke()
              ctx.restore()
            }

            // Boundary vertical walls
            const walls: Array<[number, string, string]> = [
              [b0, '#58c4dd', 'b(α)'],
              ...(movingLower ? [[a0, '#f4d03f', 'a(α)'] as [number, string, string]] : []),
              ...(stage >= 1 ? [[b1, '#83c167', 'b+Δb'] as [number, string, string]] : []),
            ]
            for (const [xv, col] of walls) {
              const [px, py0] = toScreen(xv, 0)
              const [, py1] = toScreen(xv, evalIntegrand(xv, alpha))
              ctx.save()
              ctx.strokeStyle = col
              ctx.lineWidth = 1.6
              ctx.setLineDash([4, 3])
              ctx.beginPath()
              ctx.moveTo(px, py0)
              ctx.lineTo(px, py1)
              ctx.stroke()
              ctx.restore()
            }
          }}
        />
      </div>
    </div>
  )
}

const LirControls: React.FC = () => {
  const language = useAppStore((s) => s.language)
  const { alpha, delta, movingLower, stage, isPlaying, setField, startPlayback, setStage } =
    useLirStore()

  return (
    <div className="space-y-3">
      {/* Construction Playback */}
      <div className="space-y-1.5 pb-2.5 border-b border-[#1a1a1a]">
        <button
          type="button"
          onClick={() => {
            if (isPlaying) setField({ isPlaying: false })
            else startPlayback()
          }}
          className="w-full h-8.5 px-3 rounded-md bg-white text-black text-[12px] font-semibold flex items-center justify-center gap-1.5 hover:opacity-90 cursor-pointer"
        >
          {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          <span>
            {isPlaying
              ? language === 'vi' ? 'Tạm dừng' : 'Pause'
              : language === 'vi' ? 'Phát dựng công thức' : 'Play Construction'}
          </span>
        </button>

        <div className="grid grid-cols-[1fr_1fr_auto] gap-1.5">
          <button
            type="button"
            disabled={stage <= 0}
            onClick={() => setStage(Math.max(0, stage - 1) as LirStage)}
            className="h-7.5 px-2 rounded border border-[#262626] bg-[#080808] text-[11px] text-[#d4d4d4] hover:text-white disabled:opacity-35 flex items-center justify-center gap-1 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>{language === 'vi' ? 'Lùi' : 'Back'}</span>
          </button>
          <button
            type="button"
            disabled={stage >= 3}
            onClick={() => setStage(Math.min(3, stage + 1) as LirStage)}
            className="h-7.5 px-2 rounded border border-[#262626] bg-[#080808] text-[11px] text-[#d4d4d4] hover:text-white disabled:opacity-35 flex items-center justify-center gap-1 cursor-pointer"
          >
            <span>{language === 'vi' ? 'Tiếp' : 'Next'}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setStage(0)}
            title={language === 'vi' ? 'Đặt lại' : 'Reset'}
            className="h-7.5 w-8 rounded border border-[#262626] bg-[#080808] text-[#a3a3a3] hover:text-white flex items-center justify-center cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        </div>
      </div>

      <div className="space-y-2.5">
        <ScrubbableNumberInput
          latexLabel={'\\text{Parameter } \\alpha'}
          value={alpha}
          onChange={(v) => setField({ alpha: Math.max(0.35, Math.min(2.7, v)) })}
          step={0.05}
          min={0.35}
          max={2.7}
          precision={2}
        />
        <ScrubbableNumberInput
          latexLabel={'\\text{Step } \\Delta\\alpha'}
          value={delta}
          onChange={(v) => setField({ delta: Math.max(0.04, Math.min(0.55, v)) })}
          step={0.02}
          min={0.04}
          max={0.55}
          precision={2}
        />
      </div>

      <label className="flex items-center gap-2 text-[11.5px] text-[#d4d4d4] cursor-pointer pt-1">
        <input
          type="checkbox"
          checked={movingLower}
          onChange={(e) => setField({ movingLower: e.target.checked })}
          className="accent-[#f4d03f]"
        />
        <span>
          {language === 'vi' ? 'Cận dưới động ' : 'Moving lower bound '}
          <KaTeXBlock math={'a(\\alpha) = 0.35\\alpha'} throttleMs={0} />
        </span>
      </label>

      <div className="p-3 rounded-md border space-y-2 text-[11.5px] leading-relaxed text-[#a3a3a3]" style={{ borderColor: '#1f1f1f' }}>
        <div className="text-[11px] font-medium text-[#d4d4d4]">
          Feynman&apos;s trick
        </div>
        <div className="overflow-x-auto">
          <KaTeXBlock math={'I(a) = \\int_0^{\\infty} e^{-ax}\\frac{\\sin x}{x}\\,dx'} throttleMs={0} />
        </div>
        <p>
          <MathText text="Differentiate with respect to $a$ to cancel $1/x$:" />
        </p>
        <div className="overflow-x-auto">
          <KaTeXBlock math={"I'(a) = -\\int_0^{\\infty} e^{-ax}\\sin x\\,dx = -\\frac{1}{a^2+1}"} throttleMs={0} />
        </div>
        <p>
          <MathText text={'Integrate back with $I(\\infty) = 0$ to obtain $I(0) = \\pi/2$.'} />
        </p>
      </div>
    </div>
  )
}

export const LeibnizIntegralRuleModule: MathModuleContract = {
  id: 'leibniz-integral-rule',
  courseCode: 'MI1121E',
  title: 'Leibniz Integral Rule & Feynman Trick',
  kind: 'visual',
  beginnerSummary:
    'Watch Leibniz’s integral rule assemble step by step: nudge parameter α to slide the integration walls and shift the curve height, split ΔI into boundary slivers plus interior shift, and divide by Δα as Δα → 0.',
  formulaAnatomy: {
    title: 'Leibniz Integral Rule (General Form)',
    fullLatex:
      '\\frac{d}{d\\alpha}\\int_{\\textcolor{#F4D03F}{a(\\alpha)}}^{\\textcolor{#83C167}{b(\\alpha)}} f(x,\\alpha)\\,dx = \\textcolor{#83C167}{f(b,\\alpha)b\'(\\alpha)} - \\textcolor{#F4D03F}{f(a,\\alpha)a\'(\\alpha)} + \\textcolor{#FC6255}{\\int_{a}^{b} \\frac{\\partial f}{\\partial\\alpha}\\,dx}',
    terms: [
      { id: 'lir-b', latex: 'f(b,\\alpha)b\'(\\alpha)', color: 'green', label: 'Upper Boundary Sliver', meaning: 'Area gained as the right endpoint moves outward.' },
      { id: 'lir-a', latex: '-f(a,\\alpha)a\'(\\alpha)', color: 'yellow', label: 'Lower Boundary Sliver', meaning: 'Area lost as the left endpoint moves rightward.' },
      { id: 'lir-i', latex: '\\int_a^b f_\\alpha\\,dx', color: 'red', label: 'Interior Height Shift', meaning: 'Accumulated vertical shift of the curve over [a, b].' },
    ],
  },
  workedDerivations: [
    {
      title: 'Dirichlet Integral via Feynman Trick',
      latex: 'I(a) = \\int_0^{\\infty} e^{-ax}\\frac{\\sin x}{x}\\,dx,\\quad a > 0',
      explanation: 'Insert a damping parameter a so differentiating removes the troublesome 1/x denominator.',
    },
    {
      title: 'Differentiate under the integral sign',
      latex: "I'(a) = -\\int_0^{\\infty} e^{-ax}\\sin x\\,dx = -\\frac{1}{a^2+1}",
      explanation: 'Standard Laplace transform of sin(x) yields −1/(a²+1).',
    },
    {
      title: 'Recover I(0)',
      latex: 'I(a) = -\\arctan(a) + \\frac{\\pi}{2} \\implies I(0) = \\int_0^{\\infty}\\frac{\\sin x}{x}\\,dx = \\frac{\\pi}{2}',
      explanation: 'Use lim_{a→∞} I(a) = 0 to fix the constant of integration as π/2.',
    },
  ],
  guidedSteps: [
    { id: 'lir-1', prompt: 'Press Play Construction to see I(α) morph, split into green/red pieces, and converge as Δα → 0.', hint: 'Toggle Moving lower bound to watch the amber −f(a)a′(α) sliver appear on the left wall too!' },
    { id: 'lir-2', prompt: 'Drag the α handle past 2.0 and compare the boundary sliver vs the interior drop.', hint: 'At large α, e^(−α²) becomes tiny while the negative red interior term dominates I′(α).' },
  ],
  glossary: [
    { term: 'Leibniz Integral Rule', plainEnglish: 'Exact formula for differentiating an integral whose limits and integrand depend on a parameter α.' },
    { term: "Feynman's Trick", plainEnglish: 'Strategy of introducing a parameter α into a hard integral, differentiating to simplify, then integrating back.' },
  ],
  theoryLatex: [
    "\\frac{d}{d\\alpha}\\int_{a(\\alpha)}^{b(\\alpha)} f(x,\\alpha)\\,dx = f(b,\\alpha)b'(\\alpha) - f(a,\\alpha)a'(\\alpha) + \\int_{a(\\alpha)}^{b(\\alpha)} f_\\alpha(x,\\alpha)\\,dx",
    '\\int_0^{\\infty} \\frac{\\sin x}{x}\\,dx = \\frac{\\pi}{2}',
  ],
  hypotheses: [
    'Both f(x, α) and ∂f/∂α must be continuous on the integration rectangle (or uniformly dominated for improper integrals).',
    'Always verify boundary limits I(∞) rigorously when solving for the integration constant C.',
  ],
  CanvasComponent: LirCanvas,
  ControlsComponent: LirControls,
}
