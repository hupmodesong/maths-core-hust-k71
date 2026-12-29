import React, { useEffect, useMemo, useRef, useState } from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import {
  evalTaylorPoly,
  evalTaylorTarget,
  taylorLagrangeBound,
  type TaylorTargetId,
} from '../../math/calculusTechniques'
import { PlotCanvas2D, type PlotDragHandle } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { PresetIcons, VisualPresetButton } from '../../components/primitives/VisualPresetButton'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import { easeInOutCubic, prefersReducedMotion } from '../../utils/tween'

export const useTaylorStore = create<{
  target: TaylorTargetId
  degree: number
  probeX: number
  setField: (patch: Partial<{ target: TaylorTargetId; degree: number; probeX: number }>) => void
}>((set) => ({
  target: 'sin',
  degree: 5,
  probeX: 2.0,
  setField: (patch) => set(patch),
}))

function buildTaylorTermsLatex(target: TaylorTargetId, degree: number): string {
  const parts: string[] = []
  const maxShow = Math.min(degree, 9)
  const makeTerm = (k: number, coeffTex: string, isNewest: boolean) => {
    const tex = isNewest ? `\\textcolor{#58C4DD}{${coeffTex}}` : coeffTex
    parts.push(k === 0 ? tex : tex)
  }

  for (let k = 0; k <= maxShow; k++) {
    const isNewest = k === maxShow
    if (target === 'sin') {
      if (k % 2 === 0) continue
      const idx = (k - 1) / 2
      const sign = idx % 2 === 0 ? (parts.length === 0 ? '' : '+') : '-'
      const body = k === 1 ? 'x' : `\\frac{x^{${k}}}{${k}!}`
      makeTerm(k, `${sign}${body}`, isNewest)
    } else if (target === 'cos') {
      if (k % 2 === 1) continue
      const idx = k / 2
      const sign = idx % 2 === 0 ? (parts.length === 0 ? '' : '+') : '-'
      const body = k === 0 ? '1' : `\\frac{x^{${k}}}{${k}!}`
      makeTerm(k, `${sign}${body}`, isNewest)
    } else if (target === 'exp') {
      const sign = parts.length === 0 ? '' : '+'
      const body = k === 0 ? '1' : k === 1 ? 'x' : `\\frac{x^{${k}}}{${k}!}`
      makeTerm(k, `${sign}${body}`, isNewest)
    } else {
      if (k === 0) continue
      const sign = (k - 1) % 2 === 0 ? (parts.length === 0 ? '' : '+') : '-'
      const body = k === 1 ? 'x' : `\\frac{x^{${k}}}{${k}}`
      makeTerm(k, `${sign}${body}`, isNewest)
    }
  }
  if (parts.length === 0) return '0'
  if (degree > maxShow) parts.push('+ \\cdots')
  return `T_{${degree}}(x) = ${parts.join(' ')}`
}

const TaylorMaclaurinCanvas: React.FC = () => {
  const { target, degree, probeX, setField } = useTaylorStore()
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)

  // Smooth curve morphing between previous degree and current degree
  const prevDegRef = useRef(degree)
  const [morph, setMorph] = useState({ from: degree, to: degree, t: 1 })
  useEffect(() => {
    const from = prevDegRef.current
    if (from === degree) return
    prevDegRef.current = degree
    if (prefersReducedMotion()) {
      setMorph({ from: degree, to: degree, t: 1 })
      return
    }
    const start = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const raw = Math.min(1, (now - start) / 320)
      setMorph({ from, to: degree, t: easeInOutCubic(raw) })
      if (raw < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [degree])

  const exact = evalTaylorTarget(target, probeX)
  const approx = evalTaylorPoly(target, probeX, degree)
  const err = Math.abs(exact - approx)
  const bound = taylorLagrangeBound(target, probeX, degree)

  const formulaLatex = useMemo(
    () => buildTaylorTermsLatex(target, degree),
    [target, degree],
  )

  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(() => {
      const cur = useTaylorStore.getState().degree
      useTaylorStore.getState().setField({ degree: cur >= 11 ? 1 : cur + 1 })
    }, Math.round(920 / speed))
    return () => window.clearInterval(timer)
  }, [playing, speed])

  const dragHandles = useMemo<PlotDragHandle[]>(
    () => [
      {
        id: 'taylor-x',
        x: probeX,
        y: Number.isFinite(exact) ? Math.max(-6, Math.min(6, exact)) : 0,
        color: 'amber',
        label: `x=${probeX.toFixed(2)}`,
        axisLock: 'x',
        onDrag: (wx) =>
          setField({ probeX: Number(Math.max(-4.5, Math.min(4.5, wx)).toFixed(2)) }),
      },
    ],
    [probeX, exact, setField],
  )

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Live Assembling Taylor Polynomial Strip */}
      <div className="px-3.5 py-2 border-b border-[#1a1a1a] bg-gradient-to-b from-[#070707] to-black text-center overflow-x-auto no-scrollbar shrink-0">
        <div key={`tp-${target}-${degree}`} className="anim-term-pop">
          <KaTeXBlock math={formulaLatex} displayMode throttleMs={0} />
        </div>
      </div>

      <div className="flex-1 min-h-[340px]">
        <PlotCanvas2D
          initialScale={52}
          initialOffset={[0, 0]}
          dragHandles={dragHandles}
          animation={{
            playing,
            onToggle: () => setPlaying((p) => !p),
            speed,
            onCycleSpeed: () => setSpeed((s) => (s === 0.5 ? 1 : s === 1 ? 2 : 0.5)),
            label: 'Step N',
          }}
          probeReadout={(wx) => {
            const yE = evalTaylorTarget(target, wx)
            const yA = evalTaylorPoly(target, wx, degree)
            if (!Number.isFinite(yE) || !Number.isFinite(yA)) return null
            return [
              { label: 'f(x)', value: yE.toFixed(2), accent: 'emerald' },
              { label: `T_${degree}`, value: yA.toFixed(2), accent: 'sky' },
              { label: 'err', value: Math.abs(yE - yA).toExponential(1), accent: 'amber' },
            ]
          }}
          legendItems={[
            { label: 'Exact f(x)', latex: 'f(x)', style: 'solid' },
            { label: `Taylor`, latex: `T_{${degree}}(x)`, style: 'sky' },
            { label: 'Lagrange band', latex: '\\pm R_N(x)', style: 'fill' },
          ]}
          hudItems={[
            { label: `f(${probeX.toFixed(1)})`, value: Number.isFinite(exact) ? exact.toFixed(4) : 'undef', accent: 'emerald' },
            { label: 'Taylor', latex: `T_{${degree}}(${probeX.toFixed(1)})`, value: approx.toFixed(4), accent: 'sky' },
            { label: 'Actual err', latex: '|R_N|', value: Number.isFinite(err) ? err.toExponential(2) : '—', accent: 'amber' },
            { label: 'Lagrange bound', value: Number.isFinite(bound) ? bound.toExponential(2) : '∞', accent: 'rose' },
          ]}
          draw={({ ctx, width, toScreen, toWorld }) => {
            const [wxMin] = toWorld(0, 0)
            const [wxMax] = toWorld(width, 0)

            // Subtle shaded Lagrange error band around f(x)
            ctx.save()
            ctx.fillStyle = 'rgba(88, 196, 221, 0.10)'
            ctx.beginPath()
            const bandSamples = 180
            const upperPts: Array<[number, number]> = []
            const lowerPts: Array<[number, number]> = []
            for (let i = 0; i <= bandSamples; i++) {
              const x = wxMin + (i / bandSamples) * (wxMax - wxMin)
              const y = evalTaylorTarget(target, x)
              const b = taylorLagrangeBound(target, x, degree)
              if (!Number.isFinite(y) || Math.abs(y) > 20 || !Number.isFinite(b)) continue
              const capped = Math.min(3.5, b)
              upperPts.push(toScreen(x, y + capped))
              lowerPts.push(toScreen(x, y - capped))
            }
            if (upperPts.length > 2) {
              ctx.moveTo(upperPts[0][0], upperPts[0][1])
              for (let i = 1; i < upperPts.length; i++) ctx.lineTo(upperPts[i][0], upperPts[i][1])
              for (let i = lowerPts.length - 1; i >= 0; i--) ctx.lineTo(lowerPts[i][0], lowerPts[i][1])
              ctx.closePath()
              ctx.fill()
            }
            ctx.restore()

            // Exact curve
            ctx.save()
            ctx.strokeStyle = '#ffffff'
            ctx.lineWidth = 2.0
            ctx.globalAlpha = 0.72
            ctx.beginPath()
            let on = false
            for (let i = 0; i <= 360; i++) {
              const x = wxMin + (i / 360) * (wxMax - wxMin)
              const y = evalTaylorTarget(target, x)
              if (!Number.isFinite(y) || Math.abs(y) > 20) {
                on = false
                continue
              }
              const [sx, sy] = toScreen(x, y)
              if (!on) {
                ctx.moveTo(sx, sy)
                on = true
              } else ctx.lineTo(sx, sy)
            }
            ctx.stroke()
            ctx.restore()

            // Smoothly morphed Taylor Polynomial
            const blendY = (x: number) => {
              const yTo = evalTaylorPoly(target, x, morph.to)
              if (morph.t >= 0.999 || morph.from === morph.to) return yTo
              const yFrom = evalTaylorPoly(target, x, morph.from)
              return yFrom + (yTo - yFrom) * morph.t
            }
            ctx.save()
            ctx.strokeStyle = '#58c4dd'
            ctx.lineWidth = 2.6
            ctx.beginPath()
            on = false
            for (let i = 0; i <= 360; i++) {
              const x = wxMin + (i / 360) * (wxMax - wxMin)
              const y = blendY(x)
              if (!Number.isFinite(y) || Math.abs(y) > 20) {
                on = false
                continue
              }
              const [sx, sy] = toScreen(x, y)
              if (!on) {
                ctx.moveTo(sx, sy)
                on = true
              } else ctx.lineTo(sx, sy)
            }
            ctx.stroke()
            ctx.restore()

            // Probe point & error bar
            if (Number.isFinite(exact) && Math.abs(exact) < 20) {
              const [px, pyE] = toScreen(probeX, exact)
              const [, pyA] = toScreen(probeX, Math.max(-20, Math.min(20, blendY(probeX))))
              ctx.save()
              ctx.strokeStyle = '#f4d03f'
              ctx.lineWidth = 2
              ctx.beginPath()
              ctx.moveTo(px, pyE)
              ctx.lineTo(px, pyA)
              ctx.stroke()
              ctx.fillStyle = '#83c167'
              ctx.beginPath()
              ctx.arc(px, pyE, 4.5, 0, Math.PI * 2)
              ctx.fill()
              ctx.fillStyle = '#58c4dd'
              ctx.beginPath()
              ctx.arc(px, pyA, 4.5, 0, Math.PI * 2)
              ctx.fill()
              ctx.restore()
            }
          }}
        />
      </div>
    </div>
  )
}

const TaylorMaclaurinControls: React.FC = () => {
  const { target, degree, probeX, setField } = useTaylorStore()
  const targets: { id: TaylorTargetId; latex: string; icon: React.ReactNode }[] = [
    { id: 'sin', latex: '\\sin x', icon: PresetIcons.curveSin('#58C4DD') },
    { id: 'cos', latex: '\\cos x', icon: PresetIcons.curveCos('#58C4DD') },
    { id: 'exp', latex: 'e^x', icon: PresetIcons.curveExp('#F4D03F') },
    { id: 'ln1px', latex: '\\ln(1+x)', icon: PresetIcons.curveLog('#83C167') },
  ]
  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 gap-1.5">
        {targets.map((t) => (
          <VisualPresetButton
            key={t.id}
            compact
            active={target === t.id}
            onClick={() => setField({ target: t.id, probeX: t.id === 'ln1px' ? 0.8 : 2.0 })}
            latex={t.latex}
            thumbnail={t.icon}
          />
        ))}
      </div>
      <ScrubbableNumberInput label="Degree N" value={degree} min={0} max={15} step={1} onChange={(v) => setField({ degree: Math.round(v) })} />
      <ScrubbableNumberInput label="Probe x" value={probeX} min={target === 'ln1px' ? -0.8 : -4} max={4} step={0.1} onChange={(v) => setField({ probeX: v })} />
    </div>
  )
}

export const TaylorMaclaurinModule: MathModuleContract = {
  id: 'taylor-maclaurin',
  courseCode: 'MI1111E',
  title: 'Taylor & Maclaurin Polynomials',
  kind: 'visual',
  beginnerSummary:
    'Match the function value, slope, curvature, and higher derivatives at x = 0 to build a polynomial twin. Watch the radius of convergence barrier appear instantly on ln(1 + x).',
  formulaAnatomy: {
    title: 'Taylor Expansion with Lagrange Remainder',
    fullLatex:
      'f(x) = \\sum_{k=0}^{N} \\frac{\\textcolor{#58C4DD}{f^{(k)}(a)}}{k!}\\textcolor{#F4D03F}{(x-a)^k} + \\textcolor{#FC6255}{R_N(x)}',
    terms: [
      { id: 'tm-der', latex: 'f^{(k)}(a)', color: 'blue', label: 'k-th Derivative', meaning: 'Matches the local shape of f at center a to order k.' },
      { id: 'tm-pow', latex: '(x-a)^k', color: 'yellow', label: 'Displacement Power', meaning: 'Dominates error far from the expansion center a.' },
      { id: 'tm-rem', latex: 'R_N(x)', color: 'red', label: 'Lagrange Remainder', meaning: 'Exact upper bound on truncation error: M|x−a|^{N+1}/(N+1)!.' },
    ],
  },
  guidedSteps: [
    { id: 'tm-1', prompt: 'Increase degree N on sin(x) from 1 to 11 and watch the blue curve hug more full periods.', hint: 'sin(x) has infinite radius of convergence, so T_N(x) → sin(x) everywhere.' },
    { id: 'tm-2', prompt: 'Switch to ln(1 + x) and move probe x past 1.0.', hint: 'The radius of convergence is R = 1, so higher degrees actually diverge outside (−1, 1]!' },
  ],
  glossary: [
    { term: 'Maclaurin Series', symbol: 'a = 0', plainEnglish: 'Taylor series centered at the origin x = 0.' },
    { term: 'Radius of Convergence', symbol: 'R', plainEnglish: 'Half-width around center a inside which the power series converges.' },
    { term: 'Lagrange Error Bound', symbol: '|R_N| \\le \\frac{M|x-a|^{N+1}}{(N+1)!}', plainEnglish: 'Worst-case error guarantee using the maximum of |f^(N+1)|.' },
  ],
  theoryLatex: [
    'e^x = \\sum_{k=0}^\\infty \\frac{x^k}{k!},\\qquad \\sin x = \\sum_{k=0}^\\infty \\frac{(-1)^k x^{2k+1}}{(2k+1)!}',
    '\\ln(1+x) = \\sum_{k=1}^\\infty \\frac{(-1)^{k-1} x^k}{k} \\quad (-1 < x \\le 1)',
  ],
  hypotheses: [
    'Being infinitely differentiable (smooth) does not alone guarantee a Taylor series equals f(x); R_N(x) must go to 0.',
  ],
  CanvasComponent: TaylorMaclaurinCanvas,
  ControlsComponent: TaylorMaclaurinControls,
}
