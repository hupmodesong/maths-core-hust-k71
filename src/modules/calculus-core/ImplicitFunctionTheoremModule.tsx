import React, { useEffect, useMemo } from 'react'
import { create } from 'zustand'
import { Line } from '@react-three/drei'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D, type PlotDragHandle } from '../../components/primitives/PlotCanvas2D'
import {
  InteractiveSpace3D,
  MonochromeSurfaceMesh,
} from '../../components/primitives/InteractiveSpace3D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { PresetIcons, VisualPresetButton } from '../../components/primitives/VisualPresetButton'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import { MathText } from '../../components/common/MathText'
import { prefersReducedMotion } from '../../utils/tween'
import {
  IMPLICIT_PRESETS,
  evalImplicitPreset,
  extractImplicitContourSegments,
  snapPointToImplicitCurve,
  type ImplicitPresetId,
} from '../../math/hustCalcExtras'

type IftViewMode = '2d-zoom' | '3d-slice'

interface IftState {
  presetId: ImplicitPresetId
  viewMode: IftViewMode
  x0: number
  y0: number
  thetaDeg: number
  sliceZ: number
  playing: boolean
  speed: number
  setPreset: (id: ImplicitPresetId) => void
  setViewMode: (v: IftViewMode) => void
  setThetaDeg: (deg: number) => void
  setSliceZ: (z: number) => void
  snapTo: (wx: number, wy: number) => void
  jumpToFail: () => void
  cycleSpeed: () => void
  togglePlaying: () => void
}

function pointForTheta(presetId: ImplicitPresetId, deg: number): [number, number] {
  const rad = (deg * Math.PI) / 180
  if (presetId === 'circle') {
    return [2 * Math.cos(rad), 2 * Math.sin(rad)]
  }
  if (presetId === 'tilted-ellipse') {
    // Parameterize x^2 + xy + y^2 = 3 using rotated axes
    const u = Math.sqrt(2) * Math.cos(rad)
    const v = Math.sqrt(6) * Math.sin(rad)
    return [(u + v) / Math.sqrt(2), (v - u) / Math.sqrt(2)]
  }
  // Project ray from origin or sample curve parameter
  return snapPointToImplicitCurve(presetId, 1.8 * Math.cos(rad), 1.8 * Math.sin(rad))
}

export const useIftStore = create<IftState>((set, get) => ({
  presetId: 'circle',
  viewMode: '2d-zoom',
  x0: Math.sqrt(2),
  y0: Math.sqrt(2),
  thetaDeg: 45,
  sliceZ: 0,
  playing: false,
  speed: 1,
  setPreset: (presetId) => {
    const meta = IMPLICIT_PRESETS.find((p) => p.id === presetId) ?? IMPLICIT_PRESETS[0]
    set({
      presetId,
      x0: meta.defaultPt[0],
      y0: meta.defaultPt[1],
      thetaDeg: presetId === 'circle' ? 45 : 30,
      sliceZ: 0,
      playing: false,
    })
  },
  setViewMode: (viewMode) => set({ viewMode, playing: false, sliceZ: viewMode === '3d-slice' ? 0 : 0 }),
  setThetaDeg: (deg) => {
    const { presetId } = get()
    const [x0, y0] = pointForTheta(presetId, deg)
    set({ thetaDeg: deg, x0, y0 })
  },
  setSliceZ: (sliceZ) => set({ sliceZ }),
  snapTo: (wx, wy) => {
    const { presetId } = get()
    const [sx, sy] = snapPointToImplicitCurve(presetId, wx, wy)
    set({ x0: sx, y0: sy, playing: false })
  },
  jumpToFail: () => {
    const { presetId } = get()
    const meta = IMPLICIT_PRESETS.find((p) => p.id === presetId) ?? IMPLICIT_PRESETS[0]
    set({
      x0: meta.failPt[0],
      y0: meta.failPt[1],
      thetaDeg: presetId === 'circle' ? 0 : get().thetaDeg,
      playing: false,
    })
  },
  cycleSpeed: () => set((s) => ({ speed: s.speed === 0.5 ? 1 : s.speed === 1 ? 2 : 0.5 })),
  togglePlaying: () =>
    set((s) => {
      if (!s.playing && prefersReducedMotion()) {
        return { playing: false, sliceZ: 0 }
      }
      if (!s.playing && s.viewMode === '3d-slice') {
        return { playing: true, sliceZ: 2.1 }
      }
      return { playing: !s.playing }
    }),
}))

const to3 = (x: number, y: number, z: number): [number, number, number] => [x, z, -y]

const LocalZoomBox: React.FC<{
  presetId: ImplicitPresetId
  x0: number
  y0: number
  isFail: boolean
  dydx: number
}> = ({ presetId, x0, y0, isFail, dydx }) => {
  const half = 0.45
  const segs = useMemo(
    () =>
      extractImplicitContourSegments(
        (x, y) => evalImplicitPreset(presetId, x, y).F,
        x0 - half,
        x0 + half,
        y0 - half,
        y0 + half,
        36,
        36,
      ),
    [presetId, x0, y0],
  )

  const S = 180
  const mapX = (x: number) => ((x - (x0 - half)) / (2 * half)) * S
  const mapY = (y: number) => S - ((y - (y0 - half)) / (2 * half)) * S

  // Count vertical-line hits along x = x0 + dx
  const testOffsets = [-0.22, -0.06, 0.06, 0.22]

  return (
    <div
      className="flex flex-col items-center justify-center p-3 border-t md:border-t-0 md:border-l gap-2"
      style={{ borderColor: '#1f1f1f', backgroundColor: '#050505' }}
    >
      <div className="font-mono-num text-[10px] text-[#737373] text-center">
        Local Zoom Box · Vertical-line test
      </div>
      <div
        className="relative rounded-lg border overflow-hidden"
        style={{
          width: S,
          height: S,
          borderColor: isFail ? '#FC625588' : '#83C16766',
          backgroundColor: '#000000',
        }}
      >
        <svg viewBox={`0 0 ${S} ${S}`} className="w-full h-full">
          {/* Vertical-line test bars */}
          {testOffsets.map((off) => {
            const x = x0 + off
            const sx = mapX(x)
            return (
              <line
                key={off}
                x1={sx}
                y1={0}
                x2={sx}
                y2={S}
                stroke={isFail ? '#FC625555' : '#83C16744'}
                strokeDasharray="3 3"
                strokeWidth="1"
              />
            )
          })}
          {/* Local tangent line */}
          {!isFail && Number.isFinite(dydx) && (
            <line
              x1={mapX(x0 - half)}
              y1={mapY(y0 - half * dydx)}
              x2={mapX(x0 + half)}
              y2={mapY(y0 + half * dydx)}
              stroke="#83C167"
              strokeWidth="1.4"
              strokeOpacity="0.65"
            />
          )}
          {isFail && (
            <line
              x1={mapX(x0)}
              y1={0}
              x2={mapX(x0)}
              y2={S}
              stroke="#FC6255"
              strokeWidth="1.6"
              strokeDasharray="4 3"
            />
          )}
          {/* Implicit curve inside zoom window */}
          {segs.map(([x1, y1, x2, y2], idx) => (
            <line
              key={idx}
              x1={mapX(x1)}
              y1={mapY(y1)}
              x2={mapX(x2)}
              y2={mapY(y2)}
              stroke="#58C4DD"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          ))}
          <circle cx={mapX(x0)} cy={mapY(y0)} r="4.5" fill="#F4D03F" stroke="#000000" strokeWidth="1.5" />
        </svg>
      </div>
      <div
        className="font-mono-num text-[10.5px] px-2 py-0.5 rounded border text-center"
        style={{
          borderColor: isFail ? '#FC625566' : '#83C16755',
          color: isFail ? '#FC6255' : '#83C167',
        }}
      >
        {isFail ? 'Fails: folds / vertical' : 'Pass: y = y(x) locally'}
      </div>
    </div>
  )
}

const IftCanvas: React.FC = () => {
  const { presetId, viewMode, x0, y0, sliceZ, playing, speed, snapTo, cycleSpeed, togglePlaying } = useIftStore()

  useEffect(() => {
    if (!playing || prefersReducedMotion()) return
    let rafId = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const st = useIftStore.getState()
      if (st.viewMode === '2d-zoom') {
        st.setThetaDeg((st.thetaDeg + dt * 34 * st.speed) % 360)
      } else {
        const nextZ = st.sliceZ - dt * 0.9 * st.speed
        if (nextZ <= 0) {
          st.setSliceZ(2.1)
        } else {
          st.setSliceZ(Number(nextZ.toFixed(3)))
        }
      }
      rafId = window.requestAnimationFrame(tick)
    }
    rafId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(rafId)
  }, [playing])

  const meta = IMPLICIT_PRESETS.find((p) => p.id === presetId) ?? IMPLICIT_PRESETS[0]
  const ev = evalImplicitPreset(presetId, x0, y0)
  const isNearFail = Math.abs(ev.Fy) < 0.08

  const dragHandles = useMemo<PlotDragHandle[]>(
    () => [
      {
        id: 'ift-pt',
        x: x0,
        y: y0,
        color: isNearFail ? 'rose' : 'amber',
        label: `(${x0.toFixed(1)}, ${y0.toFixed(1)})`,
        onDrag: (wx, wy) => snapTo(wx, wy),
      },
    ],
    [x0, y0, isNearFail, snapTo],
  )

  const segments = useMemo(() => {
    const [xMin, xMax, yMin, yMax] = meta.domain
    return extractImplicitContourSegments(
      (x, y) => evalImplicitPreset(presetId, x, y).F,
      xMin,
      xMax,
      yMin,
      yMax,
      64,
      48,
    )
  }, [presetId, meta.domain])

  const sliceSegments = useMemo(() => {
    if (viewMode !== '3d-slice' || Math.abs(sliceZ) < 0.02) return segments
    const [xMin, xMax, yMin, yMax] = meta.domain
    return extractImplicitContourSegments(
      (x, y) => evalImplicitPreset(presetId, x, y).F * 0.45 - sliceZ,
      xMin,
      xMax,
      yMin,
      yMax,
      48,
      36,
    )
  }, [viewMode, sliceZ, segments, presetId, meta.domain])

  const evalHeight = useMemo(
    () => (x: number, y: number) => Math.max(-2.4, Math.min(2.4, evalImplicitPreset(presetId, x, y).F * 0.45)),
    [presetId],
  )

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="px-3 py-1.5 border-b text-center overflow-x-auto" style={{ borderColor: '#1f1f1f' }}>
        <KaTeXBlock math={`${meta.latex} \\qquad ${meta.fxLatex},\\quad ${meta.fyLatex}`} throttleMs={0} />
      </div>

      {viewMode === '2d-zoom' ? (
        <div className="flex-1 grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_220px] min-h-[300px]">
          <PlotCanvas2D
            initialScale={68}
            initialOffset={[0, 0]}
            dragHandles={dragHandles}
            animation={{ playing, onToggle: togglePlaying, speed, onCycleSpeed: cycleSpeed, label: 'Glide curve' }}
            onWorldClick={(wx, wy) => snapTo(wx, wy)}
            legendItems={[
              { label: 'F(x,y) = 0', style: 'sky' },
              { label: 'Tangent', style: 'emerald' },
              { label: 'Δx, Δy differential', style: 'dashed' },
            ]}
            hudItems={[
              { label: 'Point', value: `(${x0.toFixed(2)}, ${y0.toFixed(2)})`, accent: 'amber' },
              { label: 'F_y', value: ev.Fy.toFixed(3), accent: isNearFail ? 'rose' : 'emerald' },
              {
                label: "y' = −F_x/F_y",
                value: ev.isNonDegenerate ? ev.dydx.toFixed(3) : '∞',
                accent: isNearFail ? 'rose' : 'emerald',
              },
            ]}
            draw={({ ctx, width, height, toScreen, toWorld }) => {
              // Implicit curve
              ctx.save()
              ctx.strokeStyle = '#58c4dd'
              ctx.lineWidth = 2.4
              ctx.beginPath()
              for (const [x1, y1, x2, y2] of segments) {
                const [sx1, sy1] = toScreen(x1, y1)
                const [sx2, sy2] = toScreen(x2, y2)
                ctx.moveTo(sx1, sy1)
                ctx.lineTo(sx2, sy2)
              }
              ctx.stroke()

              // Highlight zoom box footprint
              const half = 0.45
              const [bx1, by1] = toScreen(x0 - half, y0 + half)
              const [bx2, by2] = toScreen(x0 + half, y0 - half)
              ctx.strokeStyle = isNearFail ? '#FC625599' : '#83C16788'
              ctx.setLineDash([3, 3])
              ctx.lineWidth = 1.2
              ctx.strokeRect(bx1, by1, bx2 - bx1, by2 - by1)
              ctx.setLineDash([])

              // Tangent line
              if (!isNearFail && ev.isNonDegenerate) {
                const [wxMin] = toWorld(0, 0)
                const [wxMax] = toWorld(width, 0)
                const [sx1, sy1] = toScreen(wxMin, y0 + ev.dydx * (wxMin - x0))
                const [sx2, sy2] = toScreen(wxMax, y0 + ev.dydx * (wxMax - x0))
                ctx.strokeStyle = '#83c167'
                ctx.lineWidth = 1.8
                ctx.beginPath()
                ctx.moveTo(sx1, sy1)
                ctx.lineTo(sx2, sy2)
                ctx.stroke()
              } else {
                const [vx] = toScreen(x0, 0)
                ctx.strokeStyle = '#FC6255'
                ctx.setLineDash([5, 4])
                ctx.lineWidth = 1.8
                ctx.beginPath()
                ctx.moveTo(vx, 0)
                ctx.lineTo(vx, height)
                ctx.stroke()
                ctx.setLineDash([])
              }

              // Rise/run differential triangle illustrating F_x Δx + F_y Δy = 0
              const norm = Math.hypot(ev.Fx, ev.Fy)
              if (norm > 1e-4) {
                const dxDir = -ev.Fy / norm
                const dyDir = ev.Fx / norm
                const step = 0.72
                const [px, py] = toScreen(x0, y0)
                const [rx, ry] = toScreen(x0 + dxDir * step, y0)
                const [ex, ey] = toScreen(x0 + dxDir * step, y0 + dyDir * step)
                ctx.setLineDash([4, 3])
                ctx.strokeStyle = '#58c4dd'
                ctx.lineWidth = 1.6
                ctx.beginPath()
                ctx.moveTo(px, py)
                ctx.lineTo(rx, ry)
                ctx.stroke()
                ctx.strokeStyle = '#f4d03f'
                ctx.beginPath()
                ctx.moveTo(rx, ry)
                ctx.lineTo(ex, ey)
                ctx.stroke()
                ctx.setLineDash([])
              }

              // Snapped point
              const [px, py] = toScreen(x0, y0)
              ctx.beginPath()
              ctx.arc(px, py, 6, 0, Math.PI * 2)
              ctx.fillStyle = '#f4d03f'
              ctx.fill()
              ctx.strokeStyle = '#000000'
              ctx.lineWidth = 2
              ctx.stroke()
              ctx.restore()
            }}
          />
          <LocalZoomBox presetId={presetId} x0={x0} y0={y0} isFail={isNearFail} dydx={ev.dydx} />
        </div>
      ) : (
        <div className="flex-1 min-h-[260px] flex flex-col">
          <InteractiveSpace3D
            cameraPosition={[4.8, 3.6, 4.8]}
            animation={{ playing, onToggle: togglePlaying, speed, onCycleSpeed: cycleSpeed, label: 'Slice z → 0' }}
            hudItems={[
              { label: 'Slice', value: `z = ${(sliceZ / 0.45).toFixed(2)}`, accent: Math.abs(sliceZ) < 0.08 ? 'emerald' : 'sky' },
              { label: 'F_y', value: ev.Fy.toFixed(3), accent: isNearFail ? 'rose' : 'emerald' },
            ]}
          >
            <MonochromeSurfaceMesh evalHeight={evalHeight} range={2.6} segments={36} showGroundProjection={false} />
            {/* Animated horizontal slicing plane descending toward z = 0 */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, sliceZ, 0]} renderOrder={1}>
              <planeGeometry args={[5.4, 5.4]} />
              <meshBasicMaterial
                color={Math.abs(sliceZ) < 0.08 ? '#83C167' : '#5CD0B3'}
                transparent
                opacity={Math.abs(sliceZ) < 0.08 ? 0.22 : 0.14}
                side={2}
                depthWrite={false}
              />
            </mesh>
            {/* Active intersection contour on z = sliceZ */}
            {sliceSegments.map(([x1, y1, x2, y2], idx) => (
              <Line
                key={idx}
                points={[to3(x1, y1, sliceZ + 0.02), to3(x2, y2, sliceZ + 0.02)]}
                color={Math.abs(sliceZ) < 0.08 ? '#83C167' : '#58C4DD'}
                lineWidth={2.5}
              />
            ))}
            <mesh position={to3(x0, y0, 0.04)}>
              <sphereGeometry args={[0.1, 16, 16]} />
              <meshBasicMaterial color="#F4D03F" />
            </mesh>
          </InteractiveSpace3D>
        </div>
      )}

      {/* Single compact visual status strip */}
      <div
        className="px-4 py-2 border-t flex flex-wrap items-center justify-between gap-3 font-mono-num text-[11px]"
        style={{ borderColor: '#1f1f1f', backgroundColor: '#000000' }}
      >
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: Math.abs(ev.F) < 0.05 ? '#83C167' : '#FC6255' }} />
          F = {ev.F.toFixed(4)}
        </span>
        <span style={{ color: isNearFail ? '#FC6255' : '#83C167' }}>
          <MathText text={`F_y = ${ev.Fy.toFixed(3)} ${isNearFail ? '≈ 0 (fail)' : '≠ 0'}`} />
        </span>
        <span className="text-[#8a8a8a]">
          <MathText text="dF = F_x dx + F_y dy = 0" />
        </span>
        <span style={{ color: isNearFail ? '#FC6255' : '#83C167' }}>
          y′ = {ev.isNonDegenerate && !isNearFail ? ev.dydx.toFixed(3) : 'vertical'}
        </span>
      </div>
    </div>
  )
}

const IftControls: React.FC = () => {
  const { presetId, viewMode, thetaDeg, setPreset, setViewMode, setThetaDeg, jumpToFail } = useIftStore()

  const iconFor = (id: ImplicitPresetId) => {
    if (id === 'circle') return PresetIcons.circle('#58C4DD')
    if (id === 'tilted-ellipse') return PresetIcons.ellipse('#58C4DD')
    if (id === 'folium') return PresetIcons.folium('#58C4DD')
    return PresetIcons.implicitCurve('#58C4DD')
  }

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 gap-1">
        <VisualPresetButton
          compact
          active={viewMode === '2d-zoom'}
          onClick={() => setViewMode('2d-zoom')}
          label="2D + Zoom"
          thumbnail={PresetIcons.zoomBox('#83C167')}
          accentColor="#83C167"
        />
        <VisualPresetButton
          compact
          active={viewMode === '3d-slice'}
          onClick={() => setViewMode('3d-slice')}
          label="3D Slice"
          thumbnail={PresetIcons.slice3D('#5CD0B3')}
          accentColor="#5CD0B3"
        />
      </div>

      <div className="space-y-1.5">
        <div className="font-mono-num text-[10px] text-[#737373]">F(x, y) = 0</div>
        {IMPLICIT_PRESETS.map((p) => (
          <VisualPresetButton
            key={p.id}
            active={presetId === p.id}
            onClick={() => setPreset(p.id)}
            latex={p.latex}
            thumbnail={iconFor(p.id)}
          />
        ))}
      </div>

      <div className="space-y-2.5 pt-2 border-t" style={{ borderColor: '#1f1f1f' }}>
        <ScrubbableNumberInput
          label="Glide θ (deg)"
          value={thetaDeg}
          onChange={(v) => {
            useIftStore.setState({ playing: false })
            setThetaDeg(v)
          }}
          step={2}
          min={0}
          max={360}
          precision={0}
        />
        {presetId !== 'hust-arctan' && (
          <button
            type="button"
            onClick={jumpToFail}
            className="w-full px-3 py-1.5 rounded-md border text-[11.5px] font-mono-num cursor-pointer hover:bg-[#FC625518] transition-colors"
            style={{ borderColor: '#FC625566', color: '#FC6255', backgroundColor: '#000000' }}
          >
            <MathText text="Jump to F_y = 0" />
          </button>
        )}
      </div>
    </div>
  )
}

export const ImplicitFunctionTheoremModule: MathModuleContract = {
  id: 'implicit-function-theorem',
  courseCode: 'MI1111E',
  title: 'Implicit Function Theorem & Level Curves',
  kind: 'visual',
  beginnerSummary:
    'F(x, y) = 0 is the z = 0 slice of a 3D surface. Whenever F_y ≠ 0, zooming in reveals a smooth explicit graph y = y(x) passing the vertical-line test, with slope y′ = −F_x / F_y from the total differential dF = F_x dx + F_y dy = 0.',
  formulaAnatomy: {
    title: 'Implicit Function Theorem',
    fullLatex:
      "y'(x_0) = -\\frac{\\textcolor{#58C4DD}{F_x(x_0, y_0)}}{\\textcolor{#83C167}{F_y(x_0, y_0)}}, \\quad \\textcolor{#83C167}{F_y(x_0, y_0)} \\neq 0",
    terms: [
      { id: 'ift-fx', latex: 'F_x', color: 'blue', label: 'Horizontal Partial', meaning: 'Partial derivative ∂F/∂x holding y fixed.' },
      { id: 'ift-fy', latex: 'F_y', color: 'green', label: 'Vertical Non-Degeneracy', meaning: 'Must be nonzero so the curve passes the vertical-line test.' },
    ],
  },
  workedDerivations: [
    {
      title: 'Total Differential Along F = 0',
      latex: 'F(x,y(x)) = 0 \\implies dF = F_x\\,dx + F_y\\,dy = 0',
      explanation: 'Every tiny move (dx, dy) along the level curve keeps F unchanged.',
    },
    {
      title: 'Solve for Slope',
      latex: "y'(x_0) = -\\frac{F_x(x_0,y_0)}{F_y(x_0,y_0)} \\quad (F_y \\neq 0)",
      explanation: 'Fails at vertical tangents or self-intersections where F_y = 0.',
    },
  ],
  guidedSteps: [
    { id: 'ift-1', prompt: 'Glide θ on the circle to 0° and watch the Zoom Box.', hint: 'At (2, 0), F_y = 0 and the curve folds vertically.' },
    { id: 'ift-2', prompt: 'Switch to 3D Slice to see why F(x,y) = 0 lies on z = 0.', hint: 'Intersecting z = F(x, y) with the flat plane z = 0 traces the curve F(x, y) = 0.' },
  ],
  glossary: [
    { term: 'Implicit Function Theorem', plainEnglish: 'F_y ≠ 0 guarantees a local smooth graph y = y(x).' },
    { term: 'Total Differential', symbol: 'dF = F_x\\,dx + F_y\\,dy = 0', plainEnglish: 'Linear balance relating Δx and Δy along F(x, y) = 0.' },
  ],
  theoryLatex: [
    'F(x_0, y_0) = 0,\\; F \\in C^1,\\; F_y(x_0, y_0) \\neq 0 \\implies \\exists!\\, y = y(x)',
    "y'(x_0) = -\\frac{F_x(x_0, y_0)}{F_y(x_0, y_0)}",
  ],
  hypotheses: [
    'Requires F(x₀, y₀) = 0, F ∈ C¹, and F_y(x₀, y₀) ≠ 0.',
  ],
  CanvasComponent: IftCanvas,
  ControlsComponent: IftControls,
}
