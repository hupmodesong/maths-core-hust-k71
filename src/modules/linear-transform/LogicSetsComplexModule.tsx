import React from 'react'
import { create } from 'zustand'
import type { MathModuleContract, MathPreset } from '../../types/curriculum'
import { fmtNum } from '../../math/constants'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ParameterPanel } from '../../components/primitives/ParameterPanel'
import { GraphFormulaCard } from '../../components/primitives/GraphFormulaCard'
import { drawCanvasTag } from '../../components/primitives/canvasAnnotations'

interface ComplexState {
  mode: 'roots' | 'powers'
  r: number
  thetaDeg: number
  n: number
}

const PRESETS: MathPreset<ComplexState>[] = [
  {
    id: 'lsc-roots-6',
    label: '6th Roots of Unity (Regular Hexagon)',
    tier: 'starter',
    description: 'Solving w⁶ = 1 places 6 equally spaced roots around the unit circle separated by 60°.',
    state: { mode: 'roots', r: 1.0, thetaDeg: 0, n: 6 },
  },
  {
    id: 'lsc-roots-4-rot',
    label: '4th Roots of −8 + 8i√3 (Scaled Square)',
    tier: 'standard',
    description: 'All 4 roots share modulus 16^(1/4) = 2 and rotate from arg/4 = 30° in 90° steps.',
    state: { mode: 'roots', r: 1.6, thetaDeg: 120, n: 4 },
  },
  {
    id: 'lsc-de-moivre',
    label: 'De Moivre Spiral: zᵏ = rᵏ eⁱᵏᶿ',
    tier: 'edge',
    description: 'Multiplying by z repeatedly scales the radius by r and rotates counter-clockwise by θ.',
    state: { mode: 'powers', r: 1.15, thetaDeg: 40, n: 5 },
  },
]

const useComplexStore = create<
  ComplexState & {
    activePresetId: string
    setMode: (m: 'roots' | 'powers') => void
    setVal: (k: 'r' | 'thetaDeg' | 'n', v: number) => void
    applyPreset: (p: MathPreset<ComplexState>) => void
  }
>((set) => ({
  ...PRESETS[0].state,
  activePresetId: PRESETS[0].id,
  setMode: (mode) => set({ mode, activePresetId: '' }),
  setVal: (k, v) => set({ [k]: v, activePresetId: '' } as Partial<ComplexState>),
  applyPreset: (p) => set({ ...p.state, activePresetId: p.id }),
}))

const LogicSetsComplexCanvas: React.FC = () => {
  const st = useComplexStore()
  const thetaRad = (st.thetaDeg * Math.PI) / 180
  const nInt = Math.max(2, Math.round(st.n))
  const rootR = Math.pow(st.r, 1 / nInt)

  const bannerTex =
    st.mode === 'roots'
      ? `w_k = ${fmtNum(rootR, 2)}\\,\\exp\\!\\left(i\\frac{${fmtNum(st.thetaDeg, 0)}^\\circ + 360^\\circ k}{${nInt}}\\right),\\quad k = 0,\\dots,${nInt - 1}`
      : `z^{${nInt}} = ${fmtNum(st.r, 2)}^{${nInt}}\\bigl(\\cos(${fmtNum(nInt * st.thetaDeg, 0)}^\\circ) + i\\sin(${fmtNum(nInt * st.thetaDeg, 0)}^\\circ)\\bigr)`

  return (
    <PlotCanvas2D
      initialScale={82}
      topLeftBanner={
        <GraphFormulaCard
          latex={bannerTex}
          explanation={
            st.mode === 'roots'
              ? 'Every non-zero complex number has n distinct nth roots forming a regular n-gon on the circle of radius r^(1/n).'
              : 'By De Moivre’s theorem, raising z to power k raises modulus to rᵏ and multiplies argument by k.'
          }
        />
      }
      hudItems={
        st.mode === 'roots'
          ? [
              { label: 'MODULUS r^(1/n)', value: fmtNum(rootR, 3), accent: 'emerald' },
              { label: 'STEP ANGLE', value: `${fmtNum(360 / nInt, 1)}°`, accent: 'sky' },
              { label: 'ROOT COUNT', value: `${nInt}`, accent: 'amber' },
            ]
          : [
              { label: '|z^n|', value: fmtNum(Math.pow(st.r, nInt), 3), accent: 'emerald' },
              { label: 'ARG(z^n)', value: `${fmtNum((nInt * st.thetaDeg) % 360, 1)}°`, accent: 'amber' },
            ]
      }
      legendItems={
        st.mode === 'roots'
          ? [
              { label: 'Target z = r e^(iθ)', style: 'amber' },
              { label: 'nth roots w_k', style: 'emerald' },
              { label: 'Regular n-gon polygon', style: 'sky' },
            ]
          : [
              { label: 'Base z = r e^(iθ)', style: 'sky' },
              { label: 'Powers z¹, z², ..., zⁿ', style: 'emerald' },
            ]
      }
      draw={({ ctx, theme, toScreen }) => {
        const [ox, oy] = toScreen(0, 0)
        // Unit circle reference
        const [ux] = toScreen(1, 0)
        ctx.save()
        ctx.strokeStyle = theme.axis
        ctx.setLineDash([4, 4])
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.arc(ox, oy, Math.abs(ux - ox), 0, Math.PI * 2)
        ctx.stroke()
        ctx.setLineDash([])
        ctx.restore()

        const zx = st.r * Math.cos(thetaRad)
        const zy = st.r * Math.sin(thetaRad)
        const [zsx, zsy] = toScreen(zx, zy)

        if (st.mode === 'roots') {
          const [rx] = toScreen(rootR, 0)
          ctx.save()
          ctx.strokeStyle = theme.emerald
          ctx.globalAlpha = 0.35
          ctx.lineWidth = 1.5
          ctx.beginPath()
          ctx.arc(ox, oy, Math.abs(rx - ox), 0, Math.PI * 2)
          ctx.stroke()
          ctx.restore()

          const pts: [number, number][] = []
          for (let k = 0; k < nInt; k++) {
            const ang = (thetaRad + 2 * Math.PI * k) / nInt
            pts.push([rootR * Math.cos(ang), rootR * Math.sin(ang)])
          }

          // Polygon
          ctx.save()
          ctx.strokeStyle = theme.sky
          ctx.lineWidth = 2
          ctx.fillStyle = theme.sky
          ctx.globalAlpha = 0.1
          ctx.beginPath()
          pts.forEach(([px, py], i) => {
            const [sx, sy] = toScreen(px, py)
            if (i === 0) ctx.moveTo(sx, sy)
            else ctx.lineTo(sx, sy)
          })
          ctx.closePath()
          ctx.fill()
          ctx.globalAlpha = 0.9
          ctx.stroke()
          ctx.restore()

          // Root spokes & dots
          pts.forEach(([px, py], i) => {
            const [sx, sy] = toScreen(px, py)
            ctx.save()
            ctx.strokeStyle = theme.emerald
            ctx.lineWidth = 1.4
            ctx.setLineDash([3, 3])
            ctx.beginPath()
            ctx.moveTo(ox, oy)
            ctx.lineTo(sx, sy)
            ctx.stroke()
            ctx.setLineDash([])
            ctx.fillStyle = theme.emerald
            ctx.beginPath()
            ctx.arc(sx, sy, 5, 0, Math.PI * 2)
            ctx.fill()
            ctx.restore()
            drawCanvasTag(ctx, sx + 8, sy - 8, `w${i}`, theme.bg, theme.emerald, theme.emerald)
          })

          // Target z
          ctx.save()
          ctx.strokeStyle = theme.amber
          ctx.lineWidth = 2.2
          ctx.beginPath()
          ctx.moveTo(ox, oy)
          ctx.lineTo(zsx, zsy)
          ctx.stroke()
          ctx.fillStyle = theme.amber
          ctx.beginPath()
          ctx.arc(zsx, zsy, 5.5, 0, Math.PI * 2)
          ctx.fill()
          ctx.restore()
          drawCanvasTag(ctx, zsx + 8, zsy - 10, 'z', theme.bg, theme.amber, theme.amber)
        } else {
          // De Moivre powers spiral
          const pts: [number, number][] = []
          for (let k = 1; k <= nInt; k++) {
            const rk = Math.pow(st.r, k)
            const ak = k * thetaRad
            pts.push([rk * Math.cos(ak), rk * Math.sin(ak)])
          }

          ctx.save()
          ctx.strokeStyle = theme.emerald
          ctx.lineWidth = 1.8
          ctx.beginPath()
          ctx.moveTo(ox, oy)
          pts.forEach(([px, py]) => {
            const [sx, sy] = toScreen(px, py)
            ctx.lineTo(sx, sy)
          })
          ctx.stroke()
          ctx.restore()

          pts.forEach(([px, py], idx) => {
            const [sx, sy] = toScreen(px, py)
            const color = idx === 0 ? theme.sky : theme.emerald
            ctx.save()
            ctx.fillStyle = color
            ctx.beginPath()
            ctx.arc(sx, sy, idx === 0 ? 5.5 : 4.5, 0, Math.PI * 2)
            ctx.fill()
            ctx.restore()
            drawCanvasTag(ctx, sx + 7, sy - 8, `z^${idx + 1}`, theme.bg, color, color)
          })
        }
      }}
    />
  )
}

const LogicSetsComplexControls: React.FC = () => {
  const st = useComplexStore()
  return (
    <div className="space-y-2.5">
      <div
        className="grid grid-cols-2 gap-1 p-0.5 rounded border"
        style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-grid)' }}
      >
        {(
          [
            ['roots', 'nth Roots (wⁿ = z)'],
            ['powers', 'De Moivre (zᵏ)'],
          ] as const
        ).map(([m, lbl]) => (
          <button
            key={m}
            type="button"
            onClick={() => st.setMode(m)}
            className="py-1 rounded font-mono-num text-[10px] cursor-pointer"
            style={
              st.mode === m
                ? { backgroundColor: 'var(--hl-sky)', color: 'var(--hl-on-accent)', fontWeight: 600 }
                : { color: 'var(--fg-secondary)' }
            }
          >
            {lbl}
          </button>
        ))}
      </div>

      <ParameterPanel
        sliders={[
          { id: 'lsc-r', label: 'Modulus r = |z|', value: st.r, min: 0.4, max: 2.5, step: 0.05, accent: 'amber', onChange: (v) => st.setVal('r', v) },
          { id: 'lsc-theta', label: 'Argument θ (deg)', value: st.thetaDeg, min: -180, max: 180, step: 5, accent: 'sky', onChange: (v) => st.setVal('thetaDeg', v) },
          { id: 'lsc-n', label: st.mode === 'roots' ? 'Root Order n' : 'Exponent n', value: st.n, min: 2, max: 8, step: 1, accent: 'emerald', onChange: (v) => st.setVal('n', v) },
        ]}
        presets={PRESETS}
        activePresetId={st.activePresetId}
        onSelectPreset={st.applyPreset}
      />
    </div>
  )
}

export const LogicSetsComplexModule: MathModuleContract = {
  id: 'logic-sets-complex',
  courseCode: 'MI1141E',
  title: 'Logic, Mappings & Complex Numbers',
  subtitleVi: 'Logic, Tập hợp, Ánh xạ & Số phức',
  beginnerSummary:
    'Chapter 1 of MI1141 builds the foundation: logical equivalence, bijective mappings, algebraic fields, and complex numbers on the Argand plane — where multiplication scales and rotates, and nth roots form symmetric regular polygons.',
  guidedSteps: [
    {
      id: 'lsc-s1',
      prompt: 'Load "6th Roots of Unity" and verify that all six roots sit evenly on the unit circle.',
      hint: 'Each root rotates by 360° / n = 60° from the previous one, and their sum is always 0 by Vieta.',
    },
    {
      id: 'lsc-s2',
      prompt: 'Switch to "De Moivre Spiral" and adjust modulus r below 1 vs. above 1.',
      hint: 'When r > 1 the powers zᵏ spiral outward exponentially; when r < 1 they spiral inward toward 0.',
    },
  ],
  glossary: [
    { term: 'De Moivre Theorem', symbol: '(r e^{i\\theta})^n = r^n e^{in\\theta}', plainEnglish: 'Powers raise the modulus to n and multiply the angle by n.' },
    { term: 'Bijection', symbol: 'f : X \\to Y', plainEnglish: 'Both injective and surjective, guaranteeing a unique inverse mapping f⁻¹.' },
  ],
  theoryLatex: [
    'z = r(\\cos\\theta + i\\sin\\theta) \\implies z^n = r^n(\\cos n\\theta + i\\sin n\\theta)',
    'w_k = r^{1/n}\\!\\left(\\cos\\frac{\\theta + 2k\\pi}{n} + i\\sin\\frac{\\theta + 2k\\pi}{n}\\right), \\quad k = 0, \\dots, n - 1',
    '\\neg(P \\leftrightarrow Q) \\equiv (P \\wedge \\neg Q) \\vee (\\neg P \\wedge Q)',
  ],
  hypotheses: [
    'Every nonzero complex number z admits exactly n distinct complex nth roots lying on a circle of radius |z|^(1/n).',
    'A mapping f is bijective iff it has a two-sided inverse; for compositions, g∘f injective implies f injective.',
  ],
  CanvasComponent: LogicSetsComplexCanvas,
  ControlsComponent: LogicSetsComplexControls,
}
