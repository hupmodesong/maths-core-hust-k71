import React, { useEffect, useMemo, useRef } from 'react'
import { create } from 'zustand'
import { Line } from '@react-three/drei'
import type { MathModuleContract } from '../../types/curriculum'
import { classifyHessian } from '../../math/multivarOde'
import {
  evalGlobalExtremaPreset,
  type GlobalExtremaDomainId,
} from '../../math/hustCalcExtras'
import {
  InteractiveSpace3D,
  MonochromeSurfaceMesh,
} from '../../components/primitives/InteractiveSpace3D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { PresetIcons, VisualPresetButton } from '../../components/primitives/VisualPresetButton'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import { prefersReducedMotion } from '../../utils/tween'

type ExtremaMode = 'local' | 'global'

interface HessianState {
  mode: ExtremaMode
  domainId: GlobalExtremaDomainId
  a: number
  b: number
  c: number
  boundaryPhase: number
  playing: boolean
  speed: number
  setField: (patch: Partial<HessianState>) => void
  cycleSpeed: () => void
  togglePlaying: () => void
}

const useHessianStore = create<HessianState>((set) => ({
  mode: 'local',
  domainId: 'triangle-cubic',
  a: 0.5,
  b: 0.0,
  c: 0.5,
  boundaryPhase: 0,
  playing: false,
  speed: 1,
  setField: (patch) => set(patch),
  cycleSpeed: () => set((s) => ({ speed: s.speed === 0.5 ? 1 : s.speed === 1 ? 2 : 0.5 })),
  togglePlaying: () =>
    set((s) => {
      if (!s.playing && prefersReducedMotion()) return { playing: false }
      return { playing: !s.playing }
    }),
}))

const to3 = (x: number, y: number, z: number): [number, number, number] => [x, z, -y]

function sampleBoundaryLoop(loop: Array<[number, number]>, phase: number): [number, number] {
  if (loop.length === 0) return [0, 0]
  const u = ((phase % 4) + 4) % 4
  const frac = u / 4
  const idxF = frac * (loop.length - 1)
  const i0 = Math.floor(idxF)
  const i1 = Math.min(loop.length - 1, i0 + 1)
  const alpha = idxF - i0
  const [x0, y0] = loop[i0]
  const [x1, y1] = loop[i1]
  return [x0 + (x1 - x0) * alpha, y0 + (y1 - y0) * alpha]
}

const HessianCanvas: React.FC = () => {
  const {
    mode,
    domainId,
    a,
    b,
    c,
    boundaryPhase,
    playing,
    speed,
    cycleSpeed,
    togglePlaying,
  } = useHessianStore()
  const bPhaseRef = useRef(0)

  useEffect(() => {
    if (!playing || prefersReducedMotion()) return
    let rafId = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const st = useHessianStore.getState()
      if (st.mode === 'local') {
        bPhaseRef.current += dt * 0.9 * st.speed
        const nextB = Math.max(-1, Math.min(1, Number(Math.sin(bPhaseRef.current).toFixed(2))))
        st.setField({ b: nextB })
      } else {
        st.setField({ boundaryPhase: Number(((st.boundaryPhase + dt * 0.65 * st.speed) % 4).toFixed(3)) })
      }
      rafId = window.requestAnimationFrame(tick)
    }
    rafId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(rafId)
  }, [playing])
  const fxx = 2 * a
  const fxy = 2 * b
  const fyy = 2 * c
  const cls = useMemo(() => classifyHessian(fxx, fxy, fyy), [fxx, fxy, fyy])
  const evalLocal = useMemo(
    () => (x: number, y: number) => a * x * x + 2 * b * x * y + c * y * y,
    [a, b, c],
  )
  const globalInfo = useMemo(() => evalGlobalExtremaPreset(domainId), [domainId])
  const evalGlobal = useMemo(
    () => (x: number, y: number) => (globalInfo.insideDomain(x, y) ? globalInfo.evalAt(x, y) : NaN),
    [globalInfo],
  )

  const accent =
    cls.label === 'Local Minimum'
      ? 'emerald'
      : cls.label === 'Local Maximum'
        ? 'sky'
        : cls.label === 'Saddle Point'
          ? 'rose'
          : 'amber'

  if (mode === 'global') {
    const boundaryPts3D = globalInfo.boundaryLoop.map(([x, y]) =>
      to3(x, y, globalInfo.evalAt(x, y) + 0.04),
    )
    const floorPts3D = globalInfo.boundaryLoop.map(([x, y]) => to3(x, y, -0.02))
    const [bx, by] = sampleBoundaryLoop(globalInfo.boundaryLoop, boundaryPhase)
    const bz = globalInfo.evalAt(bx, by)
    const nearMax = Math.hypot(bx - globalInfo.globalMax.x, by - globalInfo.globalMax.y) < 0.16
    const nearMin = Math.hypot(bx - globalInfo.globalMin.x, by - globalInfo.globalMin.y) < 0.16

    return (
      <div className="flex-1 flex flex-col min-h-0">
        <div className="px-3 py-1.5 border-b text-center overflow-x-auto" style={{ borderColor: '#1f1f1f' }}>
          <KaTeXBlock math={`${globalInfo.fnLatex} \\quad\\text{on}\\quad ${globalInfo.domainLatex}`} displayMode throttleMs={0} />
        </div>
        <div className="flex-1 min-h-[300px] flex flex-col">
          <InteractiveSpace3D
            cameraPosition={[4.8, 3.8, 4.8]}
            animation={{ playing, onToggle: togglePlaying, speed, onCycleSpeed: cycleSpeed, label: 'Trace ∂D' }}
            hudItems={[
              {
                label: 'Probe ∂D',
                value: `(${bx.toFixed(2)}, ${by.toFixed(2)}) → ${bz.toFixed(2)}`,
                accent: nearMax ? 'emerald' : nearMin ? 'rose' : 'amber',
              },
              { label: 'Global Max', value: `${globalInfo.globalMax.z.toFixed(2)} (${globalInfo.globalMax.tag})`, accent: 'emerald' },
              { label: 'Global Min', value: `${globalInfo.globalMin.z.toFixed(2)} (${globalInfo.globalMin.tag})`, accent: 'rose' },
            ]}
          >
            <MonochromeSurfaceMesh
              evalHeight={evalGlobal}
              range={2.4}
              segments={40}
              showGroundProjection={false}
            />
            <Line points={boundaryPts3D} color="#F4D03F" lineWidth={3} />
            <Line points={floorPts3D} color="#333333" lineWidth={1.2} />
            {/* Animated boundary probe */}
            <group>
              <mesh position={to3(bx, by, bz + 0.05)}>
                <sphereGeometry args={[nearMax || nearMin ? 0.13 : 0.09, 16, 16]} />
                <meshBasicMaterial color={nearMax ? '#83C167' : nearMin ? '#FC6255' : '#FFFFFF'} />
              </mesh>
              {(nearMax || nearMin) && (
                <mesh position={to3(bx, by, bz + 0.05)}>
                  <sphereGeometry args={[0.21, 16, 16]} />
                  <meshBasicMaterial color={nearMax ? '#83C167' : '#FC6255'} transparent opacity={0.3} depthWrite={false} />
                </mesh>
              )}
              <Line points={[to3(bx, by, 0), to3(bx, by, bz + 0.05)]} color="#FFFFFF" lineWidth={1.4} dashed dashSize={0.07} gapSize={0.05} />
            </group>
            {globalInfo.candidates.map((pt, idx) => {
              const color = pt.isMax
                ? '#83C167'
                : pt.isMin
                  ? '#FC6255'
                  : pt.kind === 'interior'
                    ? '#58C4DD'
                    : '#F4D03F'
              const r = pt.isMax || pt.isMin ? 0.12 : 0.07
              return (
                <group key={idx}>
                  <mesh position={to3(pt.x, pt.y, pt.z + 0.03)}>
                    <sphereGeometry args={[r, 16, 16]} />
                    <meshBasicMaterial color={color} />
                  </mesh>
                  <Line points={[to3(pt.x, pt.y, 0), to3(pt.x, pt.y, pt.z)]} color={color} lineWidth={1.2} dashed dashSize={0.08} gapSize={0.06} />
                </group>
              )
            })}
          </InteractiveSpace3D>
        </div>

        {/* Compact Candidates Table */}
        <div
          className="px-3 py-1.5 border-t overflow-x-auto"
          style={{ borderColor: '#1f1f1f', backgroundColor: '#000000' }}
        >
          <div className="flex flex-wrap gap-2 font-mono-num text-[11px]">
            {globalInfo.candidates.map((cPt, i) => {
              const border = cPt.isMax ? '#83C167' : cPt.isMin ? '#FC6255' : '#1f1f1f'
              const color = cPt.isMax ? '#83C167' : cPt.isMin ? '#FC6255' : cPt.kind === 'interior' ? '#58C4DD' : '#a3a3a3'
              return (
                <div key={i} className="px-2 py-1 rounded border flex items-center gap-1.5" style={{ borderColor: border, color }}>
                  <span>({cPt.x.toFixed(2)},{cPt.y.toFixed(2)})</span>
                  <span className="text-white">={cPt.z.toFixed(2)}</span>
                  {cPt.isMax && <span className="text-[9.5px] font-semibold">MAX</span>}
                  {cPt.isMin && <span className="text-[9.5px] font-semibold">MIN</span>}
                </div>
              )
            })}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="px-3 py-1.5 border-b text-center" style={{ borderColor: '#1f1f1f' }}>
        <KaTeXBlock
          math={`H = \\begin{pmatrix} \\textcolor{#58C4DD}{${fxx.toFixed(1)}} & \\textcolor{#F4D03F}{${fxy.toFixed(1)}} \\\\ \\textcolor{#F4D03F}{${fxy.toFixed(1)}} & \\textcolor{#83C167}{${fyy.toFixed(1)}} \\end{pmatrix},\\quad D = \\det(H) = ${cls.det.toFixed(2)}`}
          displayMode
          throttleMs={0}
        />
      </div>
      <div className="flex-1 min-h-[260px] flex flex-col">
        <InteractiveSpace3D
          cameraPosition={[5.2, 4.0, 5.2]}
          animation={{ playing, onToggle: togglePlaying, speed, onCycleSpeed: cycleSpeed, label: 'Sweep b' }}
          hudItems={[
            { label: Math.abs(cls.det) < 0.12 ? 'D ≈ 0 (bifurcation)' : 'D = det(H)', value: cls.det.toFixed(3), accent: Math.abs(cls.det) < 0.12 ? 'amber' : accent },
            { label: 'f_xx', value: fxx.toFixed(2), accent: 'sky' },
            { label: 'Verdict', value: cls.label, accent },
          ]}
        >
          <MonochromeSurfaceMesh evalHeight={evalLocal} range={2.4} segments={36} showGroundProjection={false} />
        </InteractiveSpace3D>
      </div>
    </div>
  )
}

const HessianControls: React.FC = () => {
  const { mode, domainId, a, b, c, boundaryPhase, setField } = useHessianStore()

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 gap-1">
        <VisualPresetButton
          compact
          active={mode === 'local'}
          onClick={() => setField({ mode: 'local', playing: false })}
          label="Local (H)"
          thumbnail={PresetIcons.bowl('#58C4DD')}
          accentColor="#58C4DD"
        />
        <VisualPresetButton
          compact
          active={mode === 'global'}
          onClick={() => setField({ mode: 'global', playing: false })}
          label="Global (D)"
          thumbnail={PresetIcons.boundaryTri('#83C167')}
          accentColor="#83C167"
        />
      </div>

      {mode === 'local' ? (
        <>
          <div className="space-y-1.5">
            <div className="font-mono-num text-[10px] text-[#737373]">Quadratic Form</div>
            <VisualPresetButton
              active={a === 0.5 && b === 0 && c === 0.5}
              onClick={() => setField({ playing: false, a: 0.5, b: 0, c: 0.5 })}
              latex={'0.5x^2+0.5y^2'}
              label="Local Min"
              thumbnail={PresetIcons.bowl('#83C167')}
              accentColor="#83C167"
            />
            <VisualPresetButton
              active={a === -0.5 && b === 0 && c === -0.5}
              onClick={() => setField({ playing: false, a: -0.5, b: 0, c: -0.5 })}
              latex={'-0.5x^2-0.5y^2'}
              label="Local Max"
              thumbnail={PresetIcons.cap('#58C4DD')}
              accentColor="#58C4DD"
            />
            <VisualPresetButton
              active={a === 0.3 && b === 0.7 && c === 0.3}
              onClick={() => setField({ playing: false, a: 0.3, b: 0.7, c: 0.3 })}
              latex={'0.3x^2+1.4xy+0.3y^2'}
              label="Saddle"
              thumbnail={PresetIcons.saddle('#FC6255')}
              accentColor="#FC6255"
            />
            <VisualPresetButton
              active={a === 0.5 && b === 0.5 && c === 0.5}
              onClick={() => setField({ playing: false, a: 0.5, b: 0.5, c: 0.5 })}
              latex={'0.5(x+y)^2'}
              label="D = 0"
              thumbnail={PresetIcons.trough('#F4D03F')}
              accentColor="#F4D03F"
            />
          </div>
          <ScrubbableNumberInput label="a (x²)" value={a} min={-1} max={1} step={0.1} onChange={(v) => setField({ playing: false, a: v })} />
          <ScrubbableNumberInput label="b (xy)" value={b} min={-1} max={1} step={0.1} onChange={(v) => setField({ playing: false, b: v })} />
          <ScrubbableNumberInput label="c (y²)" value={c} min={-1} max={1} step={0.1} onChange={(v) => setField({ playing: false, c: v })} />
        </>
      ) : (
        <div className="space-y-2.5">
          <div className="space-y-1.5">
            <div className="font-mono-num text-[10px] text-[#737373]">Closed Domain D</div>
            <VisualPresetButton
              active={domainId === 'triangle-cubic'}
              onClick={() => setField({ domainId: 'triangle-cubic', boundaryPhase: 0 })}
              latex={'x\\ge 0,\\,y\\ge 0,\\,x+y\\le 2'}
              label="Triangle Δ"
              thumbnail={PresetIcons.boundaryTri('#83C167')}
              accentColor="#83C167"
            />
            <VisualPresetButton
              active={domainId === 'square-quad'}
              onClick={() => setField({ domainId: 'square-quad', boundaryPhase: 0 })}
              latex={'[0,2]\\times[0,2]'}
              label="Square"
              thumbnail={PresetIcons.boundarySquare('#83C167')}
              accentColor="#83C167"
            />
            <VisualPresetButton
              active={domainId === 'disk-quad'}
              onClick={() => setField({ domainId: 'disk-quad', boundaryPhase: 0 })}
              latex={'x^2+y^2\\le 2.25'}
              label="Disk"
              thumbnail={PresetIcons.boundaryDisk('#83C167')}
              accentColor="#83C167"
            />
          </div>
          <ScrubbableNumberInput label="Boundary s" value={boundaryPhase} min={0} max={4} step={0.05} precision={2} onChange={(v) => setField({ playing: false, boundaryPhase: v })} />
        </div>
      )}
    </div>
  )
}

export const HessianExtremaModule: MathModuleContract = {
  id: 'hessian-local-extrema',
  courseCode: 'MI1111E',
  section: 'Multivariable & Partial Calculus',
  title: 'Local & Global Extrema (Hessian & Closed Domains)',
  kind: 'visual',
  beginnerSummary:
    'Classify interior critical points via the Hessian determinant D = f_xx f_yy − f_xy², and find global extrema on closed bounded domains by comparing interior points, boundary extrema, and corners.',
  formulaAnatomy: {
    title: 'Hessian Determinant Test',
    fullLatex:
      'D = \\det(H) = \\textcolor{#58C4DD}{f_{xx}}\\,\\textcolor{#83C167}{f_{yy}} - \\textcolor{#F4D03F}{f_{xy}^2}',
    terms: [
      { id: 'hs-xx', latex: 'f_{xx}', color: 'blue', label: 'x-Curvature', meaning: 'D > 0 & f_xx > 0 → Min; D > 0 & f_xx < 0 → Max.' },
      { id: 'hs-yy', latex: 'f_{yy}', color: 'green', label: 'y-Curvature', meaning: 'Curvature along y.' },
      { id: 'hs-xy', latex: 'f_{xy}^2', color: 'yellow', label: 'Twist', meaning: 'Strong twist drives D < 0 (saddle).' },
    ],
  },
  guidedSteps: [
    { id: 'hs-1', prompt: 'Increase b from 0 to 0.7 in Local mode.', hint: 'Strong xy twist forces D < 0 even with f_xx, f_yy > 0.' },
    { id: 'hs-2', prompt: 'Switch to Global (D) and compare interior vs boundary candidates.', hint: 'Weierstrass guarantees global max & min exist on compact D.' },
  ],
  glossary: [
    { term: 'Critical Point', symbol: 'f_x = 0,\\; f_y = 0', plainEnglish: 'Horizontal tangent plane candidate.' },
    { term: 'Compact Domain', plainEnglish: 'Closed and bounded region guaranteeing global extrema.' },
  ],
  theoryLatex: [
    'D > 0, f_{xx} > 0 \\Rightarrow \\text{Local Min};\\quad D > 0, f_{xx} < 0 \\Rightarrow \\text{Local Max}',
    'D < 0 \\Rightarrow \\text{Saddle};\\quad D = 0 \\Rightarrow \\text{Inconclusive}',
    '\\max_{D} f = \\max\\bigl\\{f(\\text{interior } f_x=f_y=0),\\; f(\\partial D),\\; f(\\text{corners})\\bigr\\}',
  ],
  hypotheses: [
    'Hessian test applies only at interior critical points where f_x = f_y = 0 and f ∈ C².',
    'Global extrema on compact D require checking both interior and boundary ∂D.',
  ],
  CanvasComponent: HessianCanvas,
  ControlsComponent: HessianControls,
}
