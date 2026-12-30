import React, { useMemo } from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import {
  InteractiveSpace3D,
  MonochromeSurfaceMesh,
} from '../../components/primitives/InteractiveSpace3D'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { PresetIcons, VisualPresetButton } from '../../components/primitives/VisualPresetButton'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import { MathText } from '../../components/common/MathText'
import {
  evalHigherPartialPreset,
  type HigherPartialPresetId,
} from '../../math/hustCalcExtras'
import * as THREE from 'three'

const PRESET_OPTIONS: { id: HigherPartialPresetId; label: string; latex: string }[] = [
  { id: 'saddle-cubic', label: 'Cubic Saddle', latex: '0.2x^3-0.6xy^2+0.25r^2' },
  { id: 'trig-wave', label: 'Harmonic Wave', latex: '\\sin x\\cos y' },
  { id: 'gaussian-bump', label: 'Gaussian', latex: '2e^{-(x^2+y^2)/2}' },
  { id: 'peano', label: 'Peano (fxy ≠ fyx)', latex: '\\frac{xy(x^2-y^2)}{x^2+y^2}' },
]

type HopViewMode = 'taylor3d' | 'slice2d'

interface HopState {
  preset: HigherPartialPresetId
  viewMode: HopViewMode
  x0: number
  y0: number
  dx: number
  dy: number
  angleDeg: number
  showT1: boolean
  showT2: boolean
  setPreset: (preset: HigherPartialPresetId) => void
  setField: (patch: Partial<HopState>) => void
}

const useHopStore = create<HopState>((set) => ({
  preset: 'trig-wave',
  viewMode: 'taylor3d',
  x0: 0.4,
  y0: 0.3,
  dx: 0.4,
  dy: 0.2,
  angleDeg: 30,
  showT1: true,
  showT2: true,
  setPreset: (preset) =>
    set({
      preset,
      x0: preset === 'peano' ? 0 : 0.4,
      y0: preset === 'peano' ? 0 : 0.3,
    }),
  setField: (patch) => set(patch),
}))

const ColoredPatchMesh: React.FC<{
  evalHeight: (x: number, y: number) => number
  cx: number
  cy: number
  radius: number
  color: string
  opacity: number
}> = ({ evalHeight, cx, cy, radius, color, opacity }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(radius * 2, radius * 2, 18, 18)
    g.rotateX(-Math.PI / 2)
    const pos = g.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = cx + pos.getX(i)
      const z = -cy + pos.getZ(i)
      const h = evalHeight(x, -z)
      pos.setX(i, x)
      pos.setZ(i, z)
      pos.setY(i, Math.max(-4, Math.min(4, Number.isFinite(h) ? h : 0)))
    }
    g.computeVertexNormals()
    return g
  }, [evalHeight, cx, cy, radius])

  React.useEffect(() => () => geo.dispose(), [geo])

  return (
    <mesh geometry={geo} renderOrder={1}>
      <meshBasicMaterial color={color} transparent opacity={opacity} side={THREE.DoubleSide} wireframe={false} depthWrite={false} />
    </mesh>
  )
}

const HopCanvas: React.FC = () => {
  const { preset, viewMode, x0, y0, dx, dy, angleDeg, showT1, showT2 } = useHopStore()
  const info = evalHigherPartialPreset(preset, x0, y0, dx, dy)
  const rad = (angleDeg * Math.PI) / 180
  const ux = Math.cos(rad)
  const uy = Math.sin(rad)

  const g1 = info.fx * ux + info.fy * uy
  const g2 = info.fxx * ux * ux + (info.fxy + info.fyx) * ux * uy + info.fyy * uy * uy

  const evalHeight = useMemo(() => (x: number, y: number) => info.evalAt(x, y), [preset, x0, y0])

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="px-3 py-1.5 border-b text-center overflow-x-auto" style={{ borderColor: '#1f1f1f' }}>
        <KaTeXBlock
          math={`${info.latex} \\qquad T_2 = f + df + \\tfrac{1}{2}d^2f`}
          displayMode
          throttleMs={0}
        />
      </div>

      <div className="flex-1 min-h-[240px]">
        {viewMode === 'taylor3d' ? (
          <InteractiveSpace3D
            cameraPosition={[4.8, 3.6, 4.8]}
            hudItems={[
              { label: 'T₁ (amber)', value: info.taylor1.toFixed(3), accent: 'amber' },
              { label: 'T₂ (emerald)', value: info.taylor2.toFixed(3), accent: 'emerald' },
              { label: 'Schwarz', value: info.schwarzHolds ? 'f_xy = f_yx' : '−1 ≠ +1', accent: info.schwarzHolds ? 'emerald' : 'rose' },
            ]}
          >
            <MonochromeSurfaceMesh evalHeight={evalHeight} range={2.4} segments={36} showGroundProjection={false} />
            {showT1 && (
              <ColoredPatchMesh evalHeight={info.evalTaylor1} cx={x0} cy={y0} radius={1.1} color="#F4D03F" opacity={0.22} />
            )}
            {showT2 && (
              <ColoredPatchMesh evalHeight={info.evalTaylor2} cx={x0} cy={y0} radius={1.1} color="#83C167" opacity={0.34} />
            )}
            <mesh position={[x0, info.f, -y0]}>
              <sphereGeometry args={[0.09, 16, 16]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
          </InteractiveSpace3D>
        ) : (
          <PlotCanvas2D
            initialScale={74}
            initialOffset={[0, 0]}
            legendItems={[
              { label: 'f(x₀+tu)', style: 'sky' },
              { label: 'T₁ = f + df', style: 'amber' },
              { label: 'T₂ = f + df + ½d²f', style: 'emerald' },
            ]}
            hudItems={[
              { label: 'df', value: info.df.toFixed(4), accent: 'amber' },
              { label: 'd²f', value: info.d2f.toFixed(4), accent: 'emerald' },
              { label: 'Schwarz', value: info.schwarzHolds ? 'f_xy = f_yx' : 'f_xy ≠ f_yx', accent: info.schwarzHolds ? 'emerald' : 'rose' },
            ]}
            draw={({ ctx, width, toScreen, toWorld }) => {
              const [tMin] = toWorld(0, 0)
              const [tMax] = toWorld(width, 0)

              const plot = (fn: (t: number) => number, color: string, lw: number, dashed = false) => {
                ctx.save()
                ctx.strokeStyle = color
                ctx.lineWidth = lw
                if (dashed) ctx.setLineDash([7, 5])
                ctx.beginPath()
                let on = false
                for (let i = 0; i <= 360; i++) {
                  const t = tMin + (i / 360) * (tMax - tMin)
                  const y = fn(t)
                  if (!Number.isFinite(y) || Math.abs(y) > 40) {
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
                ctx.restore()
              }

              plot((t) => info.evalAt(x0 + t * ux, y0 + t * uy), '#58c4dd', 2.4)
              plot((t) => info.f + g1 * t, '#f4d03f', 1.8, true)
              plot((t) => info.f + g1 * t + 0.5 * g2 * t * t, '#83c167', 2.0)

              const [px, py] = toScreen(0, info.f)
              ctx.beginPath()
              ctx.arc(px, py, 5, 0, Math.PI * 2)
              ctx.fillStyle = '#ffffff'
              ctx.fill()
            }}
          />
        )}
      </div>

      {/* Compact Hessian Matrix Strip */}
      <div
        className="px-3 py-1.5 border-t grid grid-cols-2 sm:grid-cols-5 gap-2 font-mono-num text-[11px]"
        style={{ borderColor: '#1f1f1f', backgroundColor: '#000000' }}
      >
        <div className="px-2 py-1 rounded border flex justify-between" style={{ borderColor: '#1f1f1f' }}>
          <span className="text-[#8a8a8a]">f<sub>xx</sub></span>
          <span className="text-[#8a8a8a]">{info.fxx.toFixed(3)}</span>
        </div>
        <div className="px-2 py-1 rounded border flex justify-between" style={{ borderColor: info.schwarzHolds ? '#1f1f1f' : '#fc625588' }}>
          <span className="text-[#8a8a8a]">f<sub>xy</sub></span>
          <span style={{ color: info.schwarzHolds ? '#83c167' : '#fc6255' }}>{info.fxy.toFixed(3)}</span>
        </div>
        <div className="px-2 py-1 rounded border flex justify-between" style={{ borderColor: info.schwarzHolds ? '#1f1f1f' : '#fc625588' }}>
          <span className="text-[#8a8a8a]">f<sub>yx</sub></span>
          <span style={{ color: info.schwarzHolds ? '#83c167' : '#fc6255' }}>{info.fyx.toFixed(3)}</span>
        </div>
        <div className="px-2 py-1 rounded border flex justify-between" style={{ borderColor: '#1f1f1f' }}>
          <span className="text-[#8a8a8a]">f<sub>yy</sub></span>
          <span className="text-[#f4d03f]">{info.fyy.toFixed(3)}</span>
        </div>
        <div className="col-span-2 sm:col-span-1 px-2 py-1 rounded border flex items-center justify-center" style={{ borderColor: info.schwarzHolds ? '#83c16744' : '#fc625588', color: info.schwarzHolds ? '#83c167' : '#fc6255' }}>
          {info.schwarzHolds ? <MathText text="f_xy = f_yx" /> : '−1 ≠ +1'}
        </div>
      </div>
    </div>
  )
}

const HopControls: React.FC = () => {
  const { preset, viewMode, x0, y0, dx, dy, angleDeg, showT1, showT2, setPreset, setField } = useHopStore()

  const iconFor = (id: HigherPartialPresetId) => {
    if (id === 'saddle-cubic') return PresetIcons.saddle('#58C4DD')
    if (id === 'trig-wave') return PresetIcons.wave('#58C4DD')
    if (id === 'gaussian-bump') return PresetIcons.cap('#83C167')
    return PresetIcons.ridge('#FC6255')
  }

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 gap-1">
        <VisualPresetButton
          compact
          active={viewMode === 'taylor3d'}
          onClick={() => setField({ viewMode: 'taylor3d' })}
          label="3D Taylor"
          thumbnail={PresetIcons.surface3D('#83C167')}
          accentColor="#83C167"
        />
        <VisualPresetButton
          compact
          active={viewMode === 'slice2d'}
          onClick={() => setField({ viewMode: 'slice2d' })}
          label="2D Slice"
          thumbnail={PresetIcons.curvePoly2('#58C4DD')}
          accentColor="#58C4DD"
        />
      </div>

      <div className="space-y-1.5">
        <div className="font-mono-num text-[10px] text-[#737373]">Surface f(x, y)</div>
        {PRESET_OPTIONS.map((p) => (
          <VisualPresetButton
            key={p.id}
            active={preset === p.id}
            onClick={() => setPreset(p.id)}
            latex={p.latex}
            label={p.label}
            thumbnail={iconFor(p.id)}
            accentColor={p.id === 'peano' ? '#FC6255' : '#58C4DD'}
          />
        ))}
      </div>

      <div className="space-y-2.5 pt-2 border-t" style={{ borderColor: '#1f1f1f' }}>
        <ScrubbableNumberInput label="x₀" value={x0} onChange={(v) => setField({ x0: v })} step={0.1} min={-1.5} max={1.5} precision={2} />
        <ScrubbableNumberInput label="y₀" value={y0} onChange={(v) => setField({ y0: v })} step={0.1} min={-1.5} max={1.5} precision={2} />
        {viewMode === 'slice2d' && (
          <ScrubbableNumberInput label="Slice θ (deg)" value={angleDeg} onChange={(v) => setField({ angleDeg: v })} step={5} min={-180} max={180} precision={0} />
        )}
      </div>

      {viewMode === 'taylor3d' && (
        <div className="space-y-1.5 pt-1 border-t" style={{ borderColor: '#1f1f1f' }}>
          <label className="flex items-center gap-2 text-[11.5px] text-[#F4D03F] cursor-pointer">
            <input type="checkbox" checked={showT1} onChange={(e) => setField({ showT1: e.target.checked })} className="accent-white" />
            <span>T₁ linear plane (f + df)</span>
          </label>
          <label className="flex items-center gap-2 text-[11.5px] text-[#83C167] cursor-pointer">
            <input type="checkbox" checked={showT2} onChange={(e) => setField({ showT2: e.target.checked })} className="accent-white" />
            <span>T₂ quadratic paraboloid</span>
          </label>
        </div>
      )}

      <div className="space-y-2 pt-2 border-t" style={{ borderColor: '#1f1f1f' }}>
        <ScrubbableNumberInput label="dx" value={dx} onChange={(v) => setField({ dx: v })} step={0.05} min={-1} max={1} precision={2} />
        <ScrubbableNumberInput label="dy" value={dy} onChange={(v) => setField({ dy: v })} step={0.05} min={-1} max={1} precision={2} />
      </div>
    </div>
  )
}

export const HigherOrderPartialsModule: MathModuleContract = {
  id: 'higher-order-partials',
  courseCode: 'MI1111E',
  section: 'Multivariable & Partial Calculus',
  title: 'Higher-Order Partials, Schwarz & 2D Taylor',
  kind: 'visual',
  beginnerSummary:
    'Second-order partial derivatives assemble into the Hessian and quadratic differential d²f, generating the 2D Taylor paraboloid that hugs surface curvature. When mixed partials are discontinuous, Schwarz’s symmetry fails (Peano counterexample).',
  formulaAnatomy: {
    title: '2D Taylor Expansion & Second Differential',
    fullLatex:
      'T_2 = f + \\underbrace{f_x\\,dx + f_y\\,dy}_{\\textcolor{#F4D03F}{df}} + \\frac{1}{2}\\underbrace{\\left(\\textcolor{#58C4DD}{f_{xx}}dx^2 + 2\\textcolor{#83C167}{f_{xy}}dx\\,dy + \\textcolor{#F4D03F}{f_{yy}}dy^2\\right)}_{d^2f}',
    terms: [
      { id: 'hop-fxx', latex: 'f_{xx}', color: 'blue', label: 'Pure x-Curvature', meaning: 'Bending along constant y.' },
      { id: 'hop-fxy', latex: 'f_{xy}', color: 'green', label: 'Mixed Twist', meaning: 'Equals f_yx when continuous (Schwarz).' },
      { id: 'hop-fyy', latex: 'f_{yy}', color: 'yellow', label: 'Pure y-Curvature', meaning: 'Bending along constant x.' },
    ],
  },
  workedDerivations: [
    {
      title: '2nd-Order Differential',
      latex: 'd^2 f = f_{xx}\\,dx^2 + 2f_{xy}\\,dx\\,dy + f_{yy}\\,dy^2',
      explanation: 'Valid when x, y are independent variables.',
    },
    {
      title: 'Composite Non-Invariance',
      latex: 'd^2 f = \\bigl(f_{xx}dx^2 + 2f_{xy}dx\\,dy + f_{yy}dy^2\\bigr) + f_x d^2x + f_y d^2y',
      explanation: 'Extra terms appear when x(u,v), y(u,v) are nonlinear.',
    },
    {
      title: 'Peano Counterexample',
      latex: 'f(x,y) = \\frac{xy(x^2-y^2)}{x^2+y^2} \\implies f_{xy}(0,0) = -1 \\neq +1 = f_{yx}(0,0)',
      explanation: 'Discontinuous mixed partials break Schwarz symmetry.',
    },
  ],
  guidedSteps: [
    { id: 'hop-1', prompt: 'Toggle T₁ vs T₂ on Gaussian Peak near (0.4, 0.3).', hint: 'The green paraboloid hugs curvature where the flat plane pulls away.' },
    { id: 'hop-2', prompt: 'Select Peano at (0,0) to inspect f_xy ≠ f_yx.', hint: 'Watch the red −1 ≠ +1 indicator.' },
  ],
  glossary: [
    { term: '2D Taylor T₂', symbol: 'f + df + \\frac{1}{2}d^2f', plainEnglish: 'Best local quadratic paraboloid approximation.' },
    { term: "Schwarz's Theorem", symbol: 'f_{xy} = f_{yx}', plainEnglish: 'Mixed partials commute if continuous.' },
  ],
  theoryLatex: [
    'd^2 f = f_{xx}\\,dx^2 + 2f_{xy}\\,dx\\,dy + f_{yy}\\,dy^2',
    'd^n f = \\left(\\frac{\\partial}{\\partial x}dx + \\frac{\\partial}{\\partial y}dy\\right)^{(n)} f',
  ],
  hypotheses: [
    'Binomial dⁿf holds only for independent variables (d²x = d²y = 0).',
    'f_xy = f_yx requires continuity near (x₀, y₀).',
  ],
  CanvasComponent: HopCanvas,
  ControlsComponent: HopControls,
}
