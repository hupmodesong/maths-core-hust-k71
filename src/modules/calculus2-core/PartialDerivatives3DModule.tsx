import React, { useEffect, useMemo, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { create } from 'zustand'
import { Line } from '@react-three/drei'
import type { MathModuleContract } from '../../types/curriculum'
import {
  evalSurfacePartial,
  type SurfacePresetId,
} from '../../math/multivarOde'
import {
  InteractiveSpace3D,
  MonochromeSurfaceMesh,
} from '../../components/primitives/InteractiveSpace3D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { PresetIcons, VisualPresetButton } from '../../components/primitives/VisualPresetButton'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import { MathText } from '../../components/common/MathText'

interface PdState {
  preset: SurfacePresetId
  x0: number
  y0: number
  showPlane: boolean
  setField: (patch: Partial<PdState>) => void
}

const usePdStore = create<PdState>((set) => ({
  preset: 'saddle',
  x0: 1.0,
  y0: 0.8,
  showPlane: true,
  setField: (patch) => set(patch),
}))

const PRESET_META: Record<SurfacePresetId, { label: string; latex: string }> = {
  saddle: { label: 'Saddle (0.35(x²−y²))', latex: 'f(x,y) = 0.35(x^2 - y^2)' },
  paraboloid: { label: 'Paraboloid (0.35(x²+y²))', latex: 'f(x,y) = 0.35(x^2 + y^2)' },
  wave: { label: 'Wave (1.2 sin x cos y)', latex: 'f(x,y) = 1.2\\sin x\\cos y' },
  gaussian: { label: 'Gaussian Peak', latex: 'f(x,y) = 2e^{-(x^2+y^2)/2}' },
}

// Convert math (x, y, z) to Three.js (x, z, -y) so z is vertical up
const to3 = (x: number, y: number, z: number): [number, number, number] => [x, z, -y]

const PartialDerivativesCanvas: React.FC = () => {
  const { preset, x0, y0, showPlane } = usePdStore()
  const info = useMemo(() => evalSurfacePartial(preset, x0, y0), [preset, x0, y0])

  const evalHeight = useMemo(
    () => (x: number, y: number) => evalSurfacePartial(preset, x, y).z,
    [preset],
  )

  const sliceX = useMemo(() => {
    const pts: [number, number, number][] = []
    for (let i = 0; i <= 50; i++) {
      const x = -2.8 + (i / 50) * 5.6
      pts.push(to3(x, y0, evalSurfacePartial(preset, x, y0).z + 0.02))
    }
    return pts
  }, [preset, y0])

  const sliceY = useMemo(() => {
    const pts: [number, number, number][] = []
    for (let i = 0; i <= 50; i++) {
      const y = -2.8 + (i / 50) * 5.6
      pts.push(to3(x0, y, evalSurfacePartial(preset, x0, y).z + 0.02))
    }
    return pts
  }, [preset, x0])

  const tanX: [[number, number, number], [number, number, number]] = [
    to3(x0 - 1.4, y0, info.z - 1.4 * info.fx),
    to3(x0 + 1.4, y0, info.z + 1.4 * info.fx),
  ]
  const tanY: [[number, number, number], [number, number, number]] = [
    to3(x0, y0 - 1.4, info.z - 1.4 * info.fy),
    to3(x0, y0 + 1.4, info.z + 1.4 * info.fy),
  ]

  // Tangent plane quad corners in math coordinates
  const d = 1.0
  const planeCorners: [number, number, number][] = [
    to3(x0 - d, y0 - d, info.z - d * info.fx - d * info.fy),
    to3(x0 + d, y0 - d, info.z + d * info.fx - d * info.fy),
    to3(x0 + d, y0 + d, info.z + d * info.fx + d * info.fy),
    to3(x0 - d, y0 + d, info.z - d * info.fx + d * info.fy),
  ]

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div
        className="px-3 py-1.5 border-b flex flex-wrap items-center justify-between gap-2"
        style={{ borderColor: '#1f1f1f', backgroundColor: '#000000' }}
      >
        <div className="text-[0.95em] overflow-x-auto max-w-full">
          <KaTeXBlock
            math={`${PRESET_META[preset].latex}\\quad\\text{at }(${x0.toFixed(1)}, ${y0.toFixed(1)})`}
            throttleMs={0}
          />
        </div>
        <div className="font-mono-num text-[10.5px] text-[#83C167]">
          <MathText text={`Clairaut: f_xy = ${info.fxy.toFixed(2)} = f_yx (${info.fyx.toFixed(2)})`} />
        </div>
      </div>

      <div className="flex-1 min-h-[380px] flex flex-col">
        <InteractiveSpace3D
          cameraPosition={[5.4, 4.1, 5.4]}
          hudItems={[
            { label: '∂f/∂x (blue)', value: info.fx.toFixed(3), accent: 'sky' },
            { label: '∂f/∂y (yellow)', value: info.fy.toFixed(3), accent: 'amber' },
            { label: 'f_xx, f_yy', value: `${info.fxx.toFixed(2)}, ${info.fyy.toFixed(2)}`, accent: 'emerald' },
            { label: 'f_xy = f_yx', value: info.fxy.toFixed(2), accent: 'emerald' },
          ]}
        >
          <MonochromeSurfaceMesh evalHeight={evalHeight} range={2.8} segments={36} showGroundProjection={false} />
          {/* Slices */}
          <Line points={sliceX} color="#58C4DD" lineWidth={2.5} />
          <Line points={sliceY} color="#F4D03F" lineWidth={2.5} />
          {/* Tangent Lines */}
          <Line points={tanX} color="#58C4DD" lineWidth={4} />
          <Line points={tanY} color="#F4D03F" lineWidth={4} />
          {/* Tangent Plane outline */}
          {showPlane && (
            <Line
              points={[...planeCorners, planeCorners[0]]}
              color="#83C167"
              lineWidth={2.2}
            />
          )}
          {/* Contact point */}
          <mesh position={to3(x0, y0, info.z)}>
            <sphereGeometry args={[0.1, 16, 16]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        </InteractiveSpace3D>
      </div>
    </div>
  )
}

const PartialDerivativesControls: React.FC = () => {
  const { preset, x0, y0, showPlane, setField } = usePdStore()
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    if (!playing) return
    let rafId = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = (now - start) / 1000
      usePdStore.getState().setField({
        x0: Number((1.25 * Math.cos(t * 0.7)).toFixed(2)),
        y0: Number((1.25 * Math.sin(t * 0.7)).toFixed(2)),
      })
      rafId = window.requestAnimationFrame(tick)
    }
    rafId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(rafId)
  }, [playing])

  return (
    <div className="space-y-2.5">
      <button
        type="button"
        onClick={() => setPlaying((p) => !p)}
        className="w-full h-7 px-2.5 rounded border inline-flex items-center justify-center gap-1.5 text-[11px] font-medium cursor-pointer transition-colors"
        style={{
          borderColor: playing ? '#58C4DD66' : '#262626',
          backgroundColor: playing ? '#58C4DD14' : '#0a0a0a',
          color: playing ? '#58C4DD' : '#d4d4d4',
        }}
      >
        {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
        <span>{playing ? 'Pause point orbit' : 'Animate point orbit'}</span>
      </button>
      <div className="space-y-1.5">
        <div className="font-mono-num text-[10px] text-[#737373]">Surface f(x, y)</div>
        {(Object.keys(PRESET_META) as SurfacePresetId[]).map((k) => (
          <VisualPresetButton
            key={k}
            active={preset === k}
            onClick={() => setField({ preset: k })}
            latex={PRESET_META[k].latex.replace('f(x,y) = ', '')}
            thumbnail={
              k === 'saddle'
                ? PresetIcons.saddle('#FC6255')
                : k === 'paraboloid'
                  ? PresetIcons.bowl('#83C167')
                  : k === 'wave'
                    ? PresetIcons.wave('#58C4DD')
                    : PresetIcons.cap('#F4D03F')
            }
          />
        ))}
      </div>

      <ScrubbableNumberInput label="Point x₀" value={x0} min={-2.2} max={2.2} step={0.1} onChange={(v) => { setPlaying(false); setField({ x0: v }) }} />
      <ScrubbableNumberInput label="Point y₀" value={y0} min={-2.2} max={2.2} step={0.1} onChange={(v) => { setPlaying(false); setField({ y0: v }) }} />

      <label className="flex items-center gap-2 text-[12px] text-[#a3a3a3] cursor-pointer">
        <input
          type="checkbox"
          checked={showPlane}
          onChange={(e) => setField({ showPlane: e.target.checked })}
          className="accent-white"
        />
        Show tangent plane frame
      </label>
    </div>
  )
}

export const PartialDerivatives3DModule: MathModuleContract = {
  id: 'partial-derivatives-3d',
  courseCode: 'MI1111E',
  section: 'Multivariable & Partial Calculus',
  title: 'Partial Derivatives, 3D Slices & Tangent Planes',
  kind: 'visual',
  beginnerSummary:
    'A partial derivative freezes all variables except one and slices the 3D surface vertically. The two slice slopes (blue for ∂f/∂x, yellow for ∂f/∂y) span the flat green tangent plane touching the surface at (x₀, y₀).',
  formulaAnatomy: {
    title: 'Partial Derivatives & Total Differential',
    fullLatex:
      'dz = \\textcolor{#58C4DD}{\\frac{\\partial f}{\\partial x}}\\,dx + \\textcolor{#F4D03F}{\\frac{\\partial f}{\\partial y}}\\,dy,\\qquad \\textcolor{#83C167}{\\frac{\\partial^2 f}{\\partial x\\partial y} = \\frac{\\partial^2 f}{\\partial y\\partial x}}',
    terms: [
      { id: 'pd-fx', latex: '\\partial f/\\partial x', color: 'blue', label: 'x-Partial Slope', meaning: 'Instantaneous slope along the constant-y slice curve.', visualHint: 'Blue slice curve and tangent bar on the 3D surface.' },
      { id: 'pd-fy', latex: '\\partial f/\\partial y', color: 'yellow', label: 'y-Partial Slope', meaning: 'Instantaneous slope along the constant-x slice curve.', visualHint: 'Yellow slice curve and tangent bar on the 3D surface.' },
      { id: 'pd-mix', latex: 'f_{xy}=f_{yx}', color: 'green', label: "Clairaut's Symmetry", meaning: 'Order of mixed partial differentiation does not matter for C² functions.' },
    ],
  },
  workedDerivations: [
    {
      title: 'Hold the Other Variable Constant',
      latex: '\\frac{\\partial}{\\partial x}\\!\\left(x^2 y + 3y^2\\right) = 2xy,\\qquad \\frac{\\partial}{\\partial y}\\!\\left(x^2 y + 3y^2\\right) = x^2 + 6y',
      explanation: 'Treat y as a frozen constant when computing ∂f/∂x, and treat x as a frozen constant when computing ∂f/∂y.',
    },
    {
      title: 'Build the Tangent Plane Equation',
      latex: 'z - f(x_0, y_0) = f_x(x_0, y_0)(x - x_0) + f_y(x_0, y_0)(y - y_0)',
      explanation: 'The tangent plane matches the exact height and both slice slopes at the contact point (x₀, y₀, z₀).',
    },
    {
      title: "Verify Clairaut's Mixed Partial Equality",
      latex: 'f_{xy} = \\frac{\\partial}{\\partial y}(2xy) = 2x,\\qquad f_{yx} = \\frac{\\partial}{\\partial x}(x^2 + 6y) = 2x',
      explanation: 'Whenever second partial derivatives are continuous, differentiating x-then-y equals y-then-x.',
    },
  ],
  guidedSteps: [
    { id: 'pd3-1', prompt: 'On the Saddle surface, move (x₀, y₀) to (0, 0) and confirm both ∂f/∂x and ∂f/∂y equal 0.', hint: 'The tangent plane turns completely horizontal at the origin, even though the surface curves up along x and down along y.' },
    { id: 'pd3-2', prompt: 'Switch to Wave (1.2 sin x cos y) and confirm f_xy and f_yx match identically as you move (x₀, y₀).', hint: 'Smooth trig functions satisfy Clairaut’s theorem everywhere.' },
  ],
  glossary: [
    { term: 'Partial Derivative', symbol: 'f_x = \\partial f/\\partial x', plainEnglish: 'Rate of change holding all other input variables fixed.' },
    { term: 'Total Differential', symbol: 'dz = f_x dx + f_y dy', plainEnglish: 'First-order linear change in height along the tangent plane.' },
    { term: "Clairaut's Theorem", symbol: 'f_{xy} = f_{yx}', plainEnglish: 'Guarantees mixed partial derivatives are equal if continuous.' },
  ],
  theoryLatex: [
    '\\frac{\\partial f}{\\partial x}(x_0, y_0) = \\lim_{h\\to 0}\\frac{f(x_0+h, y_0) - f(x_0, y_0)}{h}',
    'z = f(x_0, y_0) + f_x(x_0, y_0)(x-x_0) + f_y(x_0, y_0)(y-y_0)',
  ],
  hypotheses: [
    'Existence of f_x and f_y alone does NOT guarantee differentiability; continuous partial derivatives (C¹) suffice.',
    "Clairaut's theorem requires f_xy and f_yx to be continuous on an open disk around (x₀, y₀).",
  ],
  CanvasComponent: PartialDerivativesCanvas,
  ControlsComponent: PartialDerivativesControls,
}
