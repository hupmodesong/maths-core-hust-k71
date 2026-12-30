import React, { useEffect, useMemo } from 'react'
import { create } from 'zustand'
import { Line } from '@react-three/drei'
import type { MathModuleContract } from '../../types/curriculum'
import {
  MULTIVAR_LIMIT_PRESETS,
  evalMultivarLimitPreset,
  type MultivarLimitPresetId,
} from '../../math/hustCalcExtras'
import {
  InteractiveSpace3D,
  MonochromeSurfaceMesh,
} from '../../components/primitives/InteractiveSpace3D'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { PresetIcons, VisualPresetButton } from '../../components/primitives/VisualPresetButton'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import { MathText } from '../../components/common/MathText'
import { prefersReducedMotion } from '../../utils/tween'

type PathKind = 'line' | 'parabola' | 'polar'
type AnimMode = 'approach' | 'sweep'

interface MvLimitState {
  presetId: MultivarLimitPresetId
  pathKind: PathKind
  slope: number
  parabK: number
  angleDeg: number
  showCandidatePlane: boolean
  approachT: number
  animMode: AnimMode
  playing: boolean
  speed: number
  setField: (patch: Partial<MvLimitState>) => void
  cycleSpeed: () => void
  togglePlaying: () => void
}

export const useMvLimitStore = create<MvLimitState>((set) => ({
  presetId: 'saddle-ratio',
  pathKind: 'line',
  slope: 1,
  parabK: 1,
  angleDeg: 45,
  showCandidatePlane: false,
  approachT: 1.0,
  animMode: 'approach',
  playing: false,
  speed: 1,
  setField: (patch) => set(patch),
  cycleSpeed: () => set((s) => ({ speed: s.speed === 0.5 ? 1 : s.speed === 1 ? 2 : 0.5 })),
  togglePlaying: () =>
    set((s) => {
      if (!s.playing && prefersReducedMotion()) {
        return {
          playing: false,
          approachT: 0.05,
        }
      }
      return { playing: !s.playing }
    }),
}))

const to3 = (x: number, y: number, z: number): [number, number, number] => [x, z, -y]

const MultivarLimitsCanvas: React.FC = () => {
  const {
    presetId,
    pathKind,
    slope,
    parabK,
    angleDeg,
    showCandidatePlane,
    approachT,
    animMode,
    playing,
    speed,
    cycleSpeed,
    togglePlaying,
  } = useMvLimitStore()

  useEffect(() => {
    if (!playing || prefersReducedMotion()) return
    let rafId = 0
    let last = performance.now()
    let sweepDir = 1
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const st = useMvLimitStore.getState()
      if (st.animMode === 'approach') {
        let nextT = st.approachT - dt * 0.65 * st.speed
        if (nextT < 0.03) nextT = 1.4
        st.setField({ approachT: Number(nextT.toFixed(3)) })
      } else if (st.pathKind === 'line') {
        let next = st.slope + sweepDir * dt * 1.4 * st.speed
        if (next >= 3.2) { next = 3.2; sweepDir = -1 }
        else if (next <= -3.2) { next = -3.2; sweepDir = 1 }
        st.setField({ slope: Number(next.toFixed(2)) })
      } else if (st.pathKind === 'parabola') {
        let next = st.parabK + sweepDir * dt * 1.4 * st.speed
        if (next >= 3.2) { next = 3.2; sweepDir = -1 }
        else if (next <= -3.2) { next = -3.2; sweepDir = 1 }
        st.setField({ parabK: Number(next.toFixed(2)) })
      } else {
        let next = st.angleDeg + dt * 55 * st.speed
        if (next > 180) next -= 360
        st.setField({ angleDeg: Math.round(next) })
      }
      rafId = window.requestAnimationFrame(tick)
    }
    rafId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(rafId)
  }, [playing])

  const info = useMemo(() => evalMultivarLimitPreset(presetId), [presetId])
  const isDiffMode = presetId === 'partials-not-diff'
  const rad = (angleDeg * Math.PI) / 180

  const pathPoint = (t: number): [number, number] => {
    if (pathKind === 'line') return [t, slope * t]
    if (pathKind === 'parabola') return [t, parabK * t * t]
    return [t * Math.cos(rad), t * Math.sin(rad)]
  }

  const evalPath = (t: number) => {
    const [x, y] = pathPoint(t)
    return info.evalAt(x, y)
  }

  const [beadX, beadY] = pathPoint(approachT)
  const beadRawZ = evalPath(approachT)
  const beadZ = Number.isFinite(beadRawZ) ? Math.max(-1.6, Math.min(1.6, beadRawZ)) : 0
  const beadPos3D = to3(beadX, beadY, beadZ + 0.04)

  const pathCurve3D = useMemo(() => {
    const pts: [number, number, number][] = []
    for (let i = 0; i <= 80; i++) {
      const t = -1.6 + (i / 80) * 3.2
      if (Math.abs(t) < 0.02) continue
      const [x, y] = pathPoint(t)
      if (Math.abs(x) > 2.2 || Math.abs(y) > 2.2) continue
      const z = info.evalAt(x, y)
      pts.push(to3(x, y, Math.max(-1.6, Math.min(1.6, z)) + 0.03))
    }
    return pts
  }, [presetId, pathKind, slope, parabK, angleDeg])

  const axisX3D = useMemo(
    () => [to3(-2.1, 0, info.evalAt(-2.1, 0) + 0.03), to3(2.1, 0, info.evalAt(2.1, 0) + 0.03)],
    [info],
  )
  const axisY3D = useMemo(
    () => [to3(0, -2.1, info.evalAt(0, -2.1) + 0.03), to3(0, 2.1, info.evalAt(0, 2.1) + 0.03)],
    [info],
  )

  const currentLimitVal =
    pathKind === 'line'
      ? info.limitAlongLine(slope)
      : pathKind === 'parabola'
        ? info.limitAlongParabola(parabK)
        : info.limitAlongLine(Math.tan(rad))

  const evalHeight = useMemo(
    () => (x: number, y: number) => Math.max(-1.5, Math.min(1.5, info.evalAt(x, y))),
    [info],
  )

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Live Formula + Verdict Header */}
      <div
        className="px-3 py-1.5 border-b flex flex-wrap items-center justify-between gap-2"
        style={{ borderColor: '#1f1f1f' }}
      >
        <div className="overflow-x-auto text-[0.95em]">
          <KaTeXBlock math={`${info.latex} \\qquad ${info.polarLatex}`} throttleMs={0} />
        </div>
        <span
          className="font-mono-num text-[11px] px-2 py-0.5 rounded border"
          style={{
            borderColor: isDiffMode || !info.limitExists ? '#FC625555' : '#83C16755',
            color: isDiffMode || !info.limitExists ? '#FC6255' : '#83C167',
          }}
        >
          {isDiffMode ? <MathText text="f_x = f_y = 0, not differentiable" /> : info.limitExists ? 'Limit = 0 (exists)' : 'Limit DNE'}
        </span>
      </div>

      {/* Split 3D Surface + 2D Approach Plot */}
      <div className="flex-1 grid grid-cols-1 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] min-h-[260px]">
        <div className="min-h-[280px] flex flex-col border-b xl:border-b-0 xl:border-r" style={{ borderColor: '#1f1f1f' }}>
          <InteractiveSpace3D
            cameraPosition={[4.6, 3.2, 4.6]}
            animation={{
              playing,
              onToggle: togglePlaying,
              speed,
              onCycleSpeed: cycleSpeed,
              label: animMode === 'approach' ? 'Approach t → 0' : 'Sweep path',
            }}
            hudItems={[
              {
                label: pathKind === 'line' ? `y = ${slope.toFixed(1)}x` : pathKind === 'parabola' ? `y = ${parabK.toFixed(1)}x²` : `θ = ${angleDeg}°`,
                value: Number.isFinite(currentLimitVal) ? `→ ${currentLimitVal.toFixed(3)}` : '→ 0',
                accent: isDiffMode || !info.limitExists ? 'rose' : 'emerald',
              },
              {
                label: `t = ${approachT.toFixed(2)}`,
                value: Number.isFinite(beadRawZ) ? `f = ${beadRawZ.toFixed(3)}` : '—',
                accent: 'amber',
              },
            ]}
          >
            <MonochromeSurfaceMesh evalHeight={evalHeight} range={2.1} segments={38} showGroundProjection={false} />
            {pathCurve3D.length > 1 && <Line points={pathCurve3D} color="#F4D03F" lineWidth={3.5} />}
            {/* Synchronized glowing approach bead */}
            {Math.abs(beadX) <= 2.2 && Math.abs(beadY) <= 2.2 && (
              <group position={beadPos3D}>
                <mesh>
                  <sphereGeometry args={[0.095, 16, 16]} />
                  <meshBasicMaterial color="#FFFFFF" />
                </mesh>
                <mesh>
                  <sphereGeometry args={[0.16, 16, 16]} />
                  <meshBasicMaterial color="#F4D03F" transparent opacity={0.35} depthWrite={false} />
                </mesh>
              </group>
            )}
            {(isDiffMode || showCandidatePlane) && (
              <>
                <Line points={axisX3D} color="#58C4DD" lineWidth={2.5} />
                <Line points={axisY3D} color="#83C167" lineWidth={2.5} />
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} renderOrder={1}>
                  <planeGeometry args={[4.2, 4.2]} />
                  <meshBasicMaterial color="#58C4DD" transparent opacity={0.14} side={2} depthWrite={false} />
                </mesh>
              </>
            )}
            <mesh position={[0, 0, 0]}>
              <sphereGeometry args={[0.08, 16, 16]} />
              <meshBasicMaterial color={isDiffMode || !info.limitExists ? '#FC6255' : '#83C167'} />
            </mesh>
          </InteractiveSpace3D>
        </div>

        <div className="min-h-[240px] flex flex-col">
          <PlotCanvas2D
            initialScale={82}
            legendItems={[
              { label: 'f(path(t)) vs t', style: 'amber' },
              { label: 'z = 0', style: 'dashed' },
            ]}
            hudItems={[
              { label: 't → 0', value: Number.isFinite(currentLimitVal) ? currentLimitVal.toFixed(3) : '0.000', accent: 'amber' },
              { label: 'Diff @ (0,0)?', value: info.differentiableAtOrigin ? 'Yes' : 'No', accent: info.differentiableAtOrigin ? 'emerald' : 'rose' },
            ]}
            draw={({ ctx, width, toScreen, toWorld }) => {
              const [tMin] = toWorld(0, 0)
              const [tMax] = toWorld(width, 0)
              ctx.save()
              ctx.strokeStyle = '#F4D03F'
              ctx.lineWidth = 2.4
              ctx.beginPath()
              let on = false
              for (let i = 0; i <= 320; i++) {
                const t = tMin + (i / 320) * (tMax - tMin)
                if (Math.abs(t) < 0.015) {
                  on = false
                  continue
                }
                const y = evalPath(t)
                if (!Number.isFinite(y) || Math.abs(y) > 4) {
                  on = false
                  continue
                }
                const [sx, sy] = toScreen(t, y)
                if (!on) {
                  ctx.moveTo(sx, sy)
                  on = true
                } else ctx.lineTo(sx, sy)
              }
              ctx.stroke()

              // Hollow or filled limit marker at t = 0
              const limY = Number.isFinite(currentLimitVal) ? currentLimitVal : 0
              const [ox, oy] = toScreen(0, limY)
              ctx.beginPath()
              ctx.arc(ox, oy, 5.5, 0, Math.PI * 2)
              ctx.fillStyle = info.limitExists ? '#83C167' : '#000000'
              ctx.fill()
              ctx.strokeStyle = info.limitExists ? '#000000' : '#FC6255'
              ctx.lineWidth = 2
              ctx.stroke()

              // Synchronized approach bead on 2D graph
              if (Number.isFinite(beadRawZ) && Math.abs(beadRawZ) <= 4) {
                const [bx, by] = toScreen(approachT, beadRawZ)
                const [gx, gy] = toScreen(approachT, 0)
                ctx.setLineDash([3, 3])
                ctx.strokeStyle = '#F4D03F66'
                ctx.lineWidth = 1.2
                ctx.beginPath()
                ctx.moveTo(gx, gy)
                ctx.lineTo(bx, by)
                ctx.stroke()
                ctx.setLineDash([])
                ctx.beginPath()
                ctx.arc(bx, by, 9, 0, Math.PI * 2)
                ctx.fillStyle = '#F4D03F33'
                ctx.fill()
                ctx.beginPath()
                ctx.arc(bx, by, 5, 0, Math.PI * 2)
                ctx.fillStyle = '#FFFFFF'
                ctx.fill()
                ctx.strokeStyle = '#F4D03F'
                ctx.lineWidth = 2
                ctx.stroke()
              }
              ctx.restore()
            }}
          />
        </div>
      </div>

      {/* Compact Symbolic Path Comparison Bar */}
      <div
        className="px-3 py-1.5 border-t flex flex-wrap items-center justify-between gap-3 text-[11.5px]"
        style={{ borderColor: '#1f1f1f', backgroundColor: '#000000' }}
      >
        <KaTeXBlock math={info.lineFormulaLatex} throttleMs={0} />
        <KaTeXBlock math={info.parabolaFormulaLatex} throttleMs={0} />
        <span className="font-mono-num text-[11px] text-[#737373]">{info.cue}</span>
      </div>
    </div>
  )
}

const MultivarLimitsControls: React.FC = () => {
  const { presetId, pathKind, slope, parabK, angleDeg, approachT, animMode, showCandidatePlane, setField } = useMvLimitStore()

  const iconFor = (id: MultivarLimitPresetId) => {
    if (id === 'saddle-ratio') return PresetIcons.ridge('#FC6255')
    if (id === 'parabola-trap') return PresetIcons.curvePoly2('#F4D03F')
    if (id === 'squeeze-cont') return PresetIcons.bowl('#83C167')
    return PresetIcons.saddle('#58C4DD')
  }

  return (
    <div className="space-y-2.5">
      <div className="space-y-1.5">
        <div className="font-mono-num text-[10px] text-[#737373]">Surface</div>
        {MULTIVAR_LIMIT_PRESETS.map((p) => (
          <VisualPresetButton
            key={p.id}
            active={presetId === p.id}
            onClick={() =>
              setField({
                presetId: p.id,
                showCandidatePlane: p.id === 'partials-not-diff',
              })
            }
            latex={p.latex}
            label={p.label}
            thumbnail={iconFor(p.id)}
            accentColor={p.id === 'squeeze-cont' ? '#83C167' : '#58C4DD'}
          />
        ))}
      </div>

      <div className="space-y-1.5 pt-2 border-t" style={{ borderColor: '#1f1f1f' }}>
        <div className="font-mono-num text-[10px] text-[#737373]">Approach path</div>
        <div className="grid grid-cols-3 gap-1">
          <VisualPresetButton
            compact
            active={pathKind === 'line'}
            onClick={() => setField({ pathKind: 'line' })}
            latex={'y=mx'}
            accentColor="#F4D03F"
          />
          <VisualPresetButton
            compact
            active={pathKind === 'parabola'}
            onClick={() => setField({ pathKind: 'parabola' })}
            latex={'y=kx^2'}
            accentColor="#F4D03F"
          />
          <VisualPresetButton
            compact
            active={pathKind === 'polar'}
            onClick={() => setField({ pathKind: 'polar' })}
            latex={'r,\\theta'}
            accentColor="#5CD0B3"
          />
        </div>
      </div>

      <div className="space-y-2.5 pt-1">
        {pathKind === 'line' && (
          <ScrubbableNumberInput label="m" value={slope} min={-4} max={4} step={0.1} precision={1} onChange={(v) => setField({ playing: false, slope: v })} />
        )}
        {pathKind === 'parabola' && (
          <ScrubbableNumberInput label="k" value={parabK} min={-4} max={4} step={0.1} precision={1} onChange={(v) => setField({ playing: false, parabK: v })} />
        )}
        {pathKind === 'polar' && (
          <ScrubbableNumberInput label="θ (deg)" value={angleDeg} min={-180} max={180} step={5} precision={0} onChange={(v) => setField({ playing: false, angleDeg: v })} />
        )}
        <ScrubbableNumberInput label="Approach t" value={approachT} min={0.03} max={1.4} step={0.02} precision={2} onChange={(v) => setField({ playing: false, approachT: v })} />
      </div>

      <div className="space-y-1.5 pt-2 border-t" style={{ borderColor: '#1f1f1f' }}>
        <div className="font-mono-num text-[10px] text-[#737373]">Animation mode</div>
        <div className="grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={() => setField({ animMode: 'approach' })}
            className="h-7 rounded border text-[11px] font-medium cursor-pointer transition-colors"
            style={{
              borderColor: animMode === 'approach' ? '#ffffff' : '#262626',
              backgroundColor: animMode === 'approach' ? '#ffffff' : '#0a0a0a',
              color: animMode === 'approach' ? '#000000' : '#a3a3a3',
            }}
          >
            Approach t → 0
          </button>
          <button
            type="button"
            onClick={() => setField({ animMode: 'sweep' })}
            className="h-7 rounded border text-[11px] font-medium cursor-pointer transition-colors"
            style={{
              borderColor: animMode === 'sweep' ? '#ffffff' : '#262626',
              backgroundColor: animMode === 'sweep' ? '#ffffff' : '#0a0a0a',
              color: animMode === 'sweep' ? '#000000' : '#a3a3a3',
            }}
          >
            Path sweep
          </button>
        </div>
      </div>

      <label className="flex items-center gap-2 text-[11.5px] text-[#a3a3a3] cursor-pointer pt-1">
        <input
          type="checkbox"
          checked={showCandidatePlane}
          onChange={(e) => setField({ showCandidatePlane: e.target.checked })}
          className="accent-white"
        />
        <span>Overlay z = 0 plane &amp; axes</span>
      </label>
    </div>
  )
}

export const MultivariableLimitsModule: MathModuleContract = {
  id: 'multivariable-limits-diff',
  courseCode: 'MI1111E',
  section: 'Multivariable & Partial Calculus',
  title: 'Multivariable Limits, Continuity & Differentiability',
  kind: 'visual',
  beginnerSummary:
    'A 2D limit exists only when every path into (0,0) converges to the same value—straight lines alone can miss parabolic traps. Even when continuous with f_x = f_y = 0, a surface can fail differentiability if no tangent plane hugs diagonal directions.',
  formulaAnatomy: {
    title: 'Multivariable Limit & Polar Squeeze',
    fullLatex:
      '\\lim_{\\textcolor{#F4D03F}{(x,y)\\to(0,0)}} f(x,y) = L \\Longleftarrow |f(r\\cos\\theta, r\\sin\\theta) - L| \\le \\textcolor{#5CD0B3}{g(r)} \\xrightarrow{r\\to 0} 0',
    terms: [
      { id: 'mvl-path', latex: '(x,y)\\to(0,0)', color: 'yellow', label: 'All Paths', meaning: 'Every line, parabola, and curve approaching (0,0) must agree.' },
      { id: 'mvl-r', latex: 'g(r)', color: 'teal', label: 'Radial Bound', meaning: 'An upper bound depending only on distance r (independent of θ) that squeezes to 0 as r → 0.' },
    ],
  },
  workedDerivations: [
    {
      title: 'Path Disproof',
      latex: 'y = mx \\implies \\frac{mx^2}{x^2+m^2x^2} = \\frac{m}{1+m^2}',
      explanation: 'Depends on m → limit DNE.',
    },
    {
      title: 'Uniform Squeeze',
      latex: '\\left|\\frac{r^3\\cos^2\\theta\\sin\\theta}{r^2}\\right| \\le r \\xrightarrow{r\\to 0} 0',
      explanation: 'Independent of θ → limit = 0.',
    },
    {
      title: 'Differentiability Test',
      latex: '\\lim_{(h,k)\\to(0,0)} \\frac{f(h,k) - f(0,0) - f_x h - f_y k}{\\sqrt{h^2+k^2}} = 0',
      explanation: 'Required for tangent plane existence.',
    },
  ],
  guidedSteps: [
    { id: 'mvl-1', prompt: 'Try y = mx on Parabola Trap, then switch to y = kx².', hint: 'Lines always return 0; y = x² hits height 1/2.' },
    { id: 'mvl-2', prompt: 'Load Partials ≠ Diff with z = 0 plane overlaid.', hint: 'Both axes lie flat on z = 0, yet the diagonal y = x bends away.' },
  ],
  glossary: [
    { term: 'Path Test', plainEnglish: 'Two paths giving different limits disprove existence.' },
    { term: 'Differentiability', symbol: '\\Delta f = f_x\\,\\Delta x + f_y\\,\\Delta y + o(\\sqrt{\\Delta x^2 + \\Delta y^2})', plainEnglish: 'Stronger than having partial derivatives.' },
  ],
  theoryLatex: [
    'f \\text{ differentiable} \\implies f \\text{ continuous and } f_x, f_y \\text{ exist}',
    'f_x, f_y \\text{ continuous near } (x_0,y_0) \\implies f \\text{ differentiable}',
  ],
  hypotheses: [
    'Matching straight-line limits NEVER prove a 2D limit exists.',
    'Existence of f_x and f_y alone does NOT imply differentiability.',
  ],
  CanvasComponent: MultivarLimitsCanvas,
  ControlsComponent: MultivarLimitsControls,
}
