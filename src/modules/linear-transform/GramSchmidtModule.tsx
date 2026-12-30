import React, { useEffect, useMemo, useState } from 'react'
import { Line } from '@react-three/drei'
import { create } from 'zustand'
import type { MathModuleContract, MathPreset } from '../../types/curriculum'
import { gramSchmidt } from '../../math/linearAlgebra'
import { fmtNum } from '../../math/constants'
import { PlotCanvas2D, type PlotDragHandle } from '../../components/primitives/PlotCanvas2D'
import { InteractiveSpace3D } from '../../components/primitives/InteractiveSpace3D'
import { ParameterPanel } from '../../components/primitives/ParameterPanel'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { GraphFormulaCard } from '../../components/primitives/GraphFormulaCard'
import { drawArrow2D, drawCanvasTag, drawRightAngleMarker } from '../../components/primitives/canvasAnnotations'
import { prefersReducedMotion } from '../../utils/tween'

interface GsState {
  dim: 2 | 3
  v1: [number, number, number]
  v2: [number, number, number]
  v3: [number, number, number]
  stepProgress: number // 0: raw, 1: e1, 2: subtract proj, 3: orthonormal
}

const PRESETS: MathPreset<GsState>[] = [
  {
    id: 'gs-skew',
    label: '2D Skewed Basis -> Orthonormal (A = QR)',
    tier: 'starter',
    description: 'Subtract the shadow of v₂ onto e₁ to leave a strictly 90° residual u₂, then normalize.',
    state: { dim: 2, v1: [2.2, 0.6, 0], v2: [1.2, 2.0, 0], v3: [0, 0, 1], stepProgress: 3 },
  },
  {
    id: 'gs-3d-skew',
    label: '3D Skewed Basis -> Orthonormal Cube',
    tier: 'standard',
    description: 'Three non-orthogonal 3D vectors orthogonalized step-by-step onto the unit sphere!',
    state: { dim: 3, v1: [2.0, 0.4, 0.2], v2: [1.0, 1.8, 0.3], v3: [0.6, 0.7, 1.9], stepProgress: 3 },
  },
  {
    id: 'gs-dependent',
    label: 'Collinear Vectors (u₂ = 0 Collapse!)',
    tier: 'edge',
    description: 'If v₂ lies directly along v₁, subtracting its projection leaves zero — cannot build orthonormal basis!',
    state: { dim: 2, v1: [2.0, 1.0, 0], v2: [-1.0, -0.5, 0], v3: [0, 0, 1], stepProgress: 3 },
  },
]

export const useGsStore = create<
  GsState & {
    activePresetId: string
    setDim: (d: 2 | 3) => void
    setVec: (which: 'v1' | 'v2' | 'v3', idx: 0 | 1 | 2, val: number) => void
    setStep: (s: number) => void
    applyPreset: (p: MathPreset<GsState>) => void
  }
>((set) => ({
  ...PRESETS[0].state,
  activePresetId: PRESETS[0].id,
  setDim: (dim) => set({ dim }),
  setVec: (which, idx, val) =>
    set((s) => {
      const next = [...s[which]] as [number, number, number]
      next[idx] = val
      return { [which]: next, activePresetId: '' } as Partial<GsState>
    }),
  setStep: (stepProgress) => set({ stepProgress }),
  applyPreset: (p) =>
    set({
      dim: p.state.dim,
      v1: [...p.state.v1],
      v2: [...p.state.v2],
      v3: [...p.state.v3],
      stepProgress: p.state.stepProgress,
      activePresetId: p.id,
    }),
}))

const to3 = (v: number[]): [number, number, number] => [v[0] ?? 0, v[2] ?? 0, -(v[1] ?? 0)]

const GsCanvas: React.FC = () => {
  const st = useGsStore()
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)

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
      const cur = useGsStore.getState().stepProgress
      const next = cur + dt * 0.78 * speed
      if (next >= 3.0) {
        useGsStore.getState().setStep(3)
        setPlaying(false)
        return
      }
      useGsStore.getState().setStep(Number(next.toFixed(3)))
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, speed])

  const inputVecs = useMemo(
    () =>
      st.dim === 2
        ? [
            [st.v1[0], st.v1[1]],
            [st.v2[0], st.v2[1]],
          ]
        : [st.v1, st.v2, st.v3],
    [st.dim, st.v1, st.v2, st.v3],
  )

  const gs = useMemo(() => gramSchmidt(inputVecs), [inputVecs])
  const p = Math.max(0, Math.min(3, st.stepProgress))
  const t1 = Math.max(0, Math.min(1, p))
  const t2 = Math.max(0, Math.min(1, p - 1))
  const t3 = Math.max(0, Math.min(1, p - 2))
  const lerpV = (a: number[], b: number[], t: number): number[] => a.map((x, i) => x + ((b[i] ?? 0) - x) * t)

  const togglePlay = () => {
    if (!playing && useGsStore.getState().stepProgress >= 2.95) {
      useGsStore.getState().setStep(0)
    }
    setPlaying((v) => !v)
  }

  const dragHandles2D = useMemo<PlotDragHandle[]>(
    () =>
      st.dim === 2
        ? [
            {
              id: 'gs-v1',
              x: st.v1[0],
              y: st.v1[1],
              color: 'sky',
              label: 'v₁',
              onDrag: (wx, wy) => {
                setPlaying(false)
                st.setVec('v1', 0, Number(wx.toFixed(2)))
                st.setVec('v1', 1, Number(wy.toFixed(2)))
              },
            },
            {
              id: 'gs-v2',
              x: st.v2[0],
              y: st.v2[1],
              color: 'sky',
              label: 'v₂',
              onDrag: (wx, wy) => {
                setPlaying(false)
                st.setVec('v2', 0, Number(wx.toFixed(2)))
                st.setVec('v2', 1, Number(wy.toFixed(2)))
              },
            },
          ]
        : [],
    [st.dim, st.v1, st.v2],
  )

  if (st.dim === 3) {
    const e1 = gs.orthonormal[0]
    const e2 = gs.orthonormal[1]
    const e3 = gs.orthonormal[2]
    const u2 = gs.orthogonal[1]
    const u3 = gs.orthogonal[2]
    const animE1 = lerpV(st.v1, e1, t1)
    const animU2 = lerpV(st.v2, u2, t2)
    const animE2 = gs.linearlyIndependent ? lerpV(u2, e2, t3) : u2
    const animE3 = gs.linearlyIndependent ? lerpV(u3, e3, t3) : u3

    return (
      <InteractiveSpace3D
        cameraPosition={[5.2, 4.2, 5.2]}
        animation={{
          playing,
          onToggle: togglePlay,
          speed,
          onCycleSpeed: () => setSpeed((v) => (v === 0.5 ? 1 : v === 1 ? 2 : 0.5)),
          label: 'Orthogonalize',
        }}
        topLeftBanner={
          <GraphFormulaCard
            latex={`\\mathbf{u}_k = \\mathbf{v}_k - \\sum_{j<k}\\langle\\mathbf{v}_k,\\mathbf{e}_j\\rangle\\mathbf{e}_j,\\; Q^TQ = I_3`}
            explanation="Peels off projections onto earlier unit axes so emerald e₁, e₂, e₃ sit at exact 90° on the unit sphere."
          />
        }
        hudItems={[
          { label: 'Progress', value: `${st.stepProgress.toFixed(2)} / 3`, accent: 'sky' },
          { label: '‖u₂‖, ‖u₃‖', value: `${fmtNum(gs.R[1][1], 2)}, ${fmtNum(gs.R[2][2], 2)}`, accent: gs.linearlyIndependent ? 'emerald' : 'rose' },
        ]}
      >
        <mesh>
          <sphereGeometry args={[1, 20, 14]} />
          <meshBasicMaterial color="#333333" wireframe transparent opacity={0.35} />
        </mesh>

        <Line points={[[0, 0, 0], to3(st.v1)]} color="#58c4dd" lineWidth={2.5} />
        <Line points={[[0, 0, 0], to3(st.v2)]} color="#58c4dd" lineWidth={2.5} />
        <Line points={[[0, 0, 0], to3(st.v3)]} color="#58c4dd" lineWidth={2.5} />

        {t1 > 0.02 && <Line points={[[0, 0, 0], to3(animE1)]} color="#83c167" lineWidth={3.8} />}
        {t2 > 0.02 && (
          <>
            <Line points={[[0, 0, 0], to3(animU2)]} color="#f4d03f" dashed dashSize={0.14} gapSize={0.08} lineWidth={2.4} />
            <Line points={[[0, 0, 0], to3(lerpV(st.v3, u3, t2))]} color="#f4d03f" dashed dashSize={0.14} gapSize={0.08} lineWidth={2.4} />
          </>
        )}
        {t3 > 0.02 && gs.linearlyIndependent && (
          <>
            <Line points={[[0, 0, 0], to3(animE2)]} color="#83c167" lineWidth={3.8} />
            <Line points={[[0, 0, 0], to3(animE3)]} color="#83c167" lineWidth={3.8} />
          </>
        )}
      </InteractiveSpace3D>
    )
  }

  const e1 = gs.orthonormal[0]
  const u2 = gs.orthogonal[1]
  const e2 = gs.orthonormal[1]
  const proj = gs.projections[1]
  const qrTex = `Q=\\begin{bmatrix}${fmtNum(e1[0], 2)} & ${fmtNum(e2[0], 2)}\\\\${fmtNum(e1[1], 2)} & ${fmtNum(e2[1], 2)}\\end{bmatrix},\\; R=\\begin{bmatrix}${fmtNum(gs.R[0][0], 2)} & ${fmtNum(gs.R[0][1], 2)}\\\\0 & ${fmtNum(gs.R[1][1], 2)}\\end{bmatrix}`

  return (
    <PlotCanvas2D
      initialScale={78}
      dragHandles={dragHandles2D}
      animation={{
        playing,
        onToggle: togglePlay,
        speed,
        onCycleSpeed: () => setSpeed((v) => (v === 0.5 ? 1 : v === 1 ? 2 : 0.5)),
        label: 'Orthogonalize',
      }}
      topLeftBanner={
        <GraphFormulaCard
          latex={qrTex}
          explanation="Press Orthogonalize to watch v₁ scale to e₁, then peel off proj(v₂) to leave perpendicular u₂, then normalize onto the unit circle."
        />
      }
      hudItems={[
        { label: 'Progress', value: `${st.stepProgress.toFixed(2)} / 3`, accent: 'sky' },
        { label: '‖u₂‖', value: fmtNum(gs.R[1][1], 3), accent: gs.linearlyIndependent ? 'emerald' : 'rose' },
        { label: 'Independent?', value: gs.linearlyIndependent ? 'Yes' : 'No (zero residual)', accent: gs.linearlyIndependent ? 'emerald' : 'rose' },
      ]}
      legendItems={[
        { label: 'Raw v₁, v₂', style: 'sky' },
        { label: 'Projection Subtracted', style: 'rose' },
        { label: 'Orthogonal Residual u₂', style: 'amber' },
        { label: 'Orthonormal e₁, e₂', style: 'emerald' },
      ]}
      draw={({ ctx, theme, toScreen }) => {
        const [ox, oy] = toScreen(0, 0)
        const [rx] = toScreen(1, 0)
        ctx.save()
        ctx.strokeStyle = t1 > 0.05 && t1 < 0.99 ? '#83C167' : theme.axis
        ctx.lineWidth = t1 > 0.05 && t1 < 0.99 ? 1.8 : 1.2
        ctx.setLineDash([4, 4])
        ctx.beginPath()
        ctx.arc(ox, oy, Math.abs(rx - ox), 0, Math.PI * 2)
        ctx.stroke()
        ctx.restore()

        const drawVec = (x1: number, y1: number, x2: number, y2: number, color: string, label: string, dashed = false) => {
          const [sx1, sy1] = toScreen(x1, y1)
          const [sx2, sy2] = toScreen(x2, y2)
          drawArrow2D(ctx, sx1, sy1, sx2, sy2, color, 2.5, dashed)
          if (label) drawCanvasTag(ctx, sx2 + 6, sy2 - 6, label, theme.bg, color, color)
        }

        drawVec(0, 0, st.v1[0], st.v1[1], theme.sky, 'v₁')
        drawVec(0, 0, st.v2[0], st.v2[1], theme.sky, 'v₂')

        // Stage 0 -> 1: smoothly scale v1 -> e1
        if (t1 > 0.02) {
          const curE1 = lerpV([st.v1[0], st.v1[1]], e1, t1)
          drawVec(0, 0, curE1[0], curE1[1], theme.emerald, t1 > 0.85 ? 'e₁' : 'v₁/‖v₁‖')
        }
        // Stage 1 -> 2: peel projection off v2 -> u2
        if (t2 > 0.02) {
          const curProj = lerpV([0, 0], proj, t2)
          const curU2 = lerpV([st.v2[0], st.v2[1]], u2, t2)
          drawVec(0, 0, curProj[0], curProj[1], theme.rose, t2 > 0.65 ? 'proj' : '', true)
          drawVec(curProj[0], curProj[1], st.v2[0], st.v2[1], theme.amber, t2 > 0.8 ? 'u₂ = v₂ − proj' : '', true)
          drawVec(0, 0, curU2[0], curU2[1], theme.amber, 'u₂')
          if (t2 > 0.88 && gs.linearlyIndependent) {
            const [e1x, e1y] = toScreen(e1[0], e1[1])
            const [u2x, u2y] = toScreen(u2[0], u2[1])
            drawRightAngleMarker(ctx, ox, oy, e1x - ox, e1y - oy, u2x - ox, u2y - oy, theme.emerald, 14)
          }
        }
        // Stage 2 -> 3: normalize u2 -> e2 onto unit circle
        if (t3 > 0.02 && gs.linearlyIndependent) {
          const curE2 = lerpV(u2, e2, t3)
          drawVec(0, 0, curE2[0], curE2[1], theme.emerald, t3 > 0.85 ? 'e₂' : 'u₂/‖u₂‖')
        }
      }}
    />
  )
}

const GsControls: React.FC = () => {
  const st = useGsStore()
  const vecKeys = st.dim === 2 ? (['v1', 'v2'] as const) : (['v1', 'v2', 'v3'] as const)

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 rounded border p-0.5" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-grid)' }}>
        {([2, 3] as const).map((d) => (
          <button
            key={d}
            onClick={() => st.setDim(d)}
            className="py-1 rounded font-mono-num text-[11px] cursor-pointer"
            style={
              st.dim === d
                ? { backgroundColor: 'var(--hl-sky)', color: 'var(--hl-on-accent)', fontWeight: 600 }
                : { color: 'var(--fg-secondary)' }
            }
          >
            {d}D Gram-Schmidt
          </button>
        ))}
      </div>

      <ParameterPanel
        sliders={[
          { id: 'gs-step', label: 'Gram-Schmidt Progress (0→3)', value: st.stepProgress, min: 0, max: 3, step: 0.05, precision: 2, accent: 'emerald', onChange: st.setStep },
        ]}
        presets={PRESETS}
        activePresetId={st.activePresetId}
        onSelectPreset={st.applyPreset}
      />

      <div className="rounded border p-2 space-y-2" style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-grid)' }}>
        <div className="text-[11.5px] text-[#737373]">
          Input vectors
        </div>
        {vecKeys.map((vk) => (
          <div key={vk} className="grid grid-cols-4 items-center gap-1.5">
            <span className="font-mono-num text-[11px]">{vk}</span>
            {([0, 1, ...(st.dim === 3 ? [2] : [])] as const).map((idx) => (
              <ScrubbableNumberInput
                key={idx}
                value={st[vk][idx]}
                step={0.1}
                min={-3}
                max={3}
                onChange={(val) => st.setVec(vk, idx as 0 | 1 | 2, val)}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

export const GramSchmidtModule: MathModuleContract = {
  id: 'gram-schmidt',
  courseCode: 'MI1141E',
  title: 'Euclidean Space & Gram-Schmidt (A = QR)',
  beginnerSummary:
    'Gram-Schmidt turns any skewed set of 2D or 3D vectors into a clean 90° unit grid (Q): normalize v₁ into e₁, then peel off projections onto previous unit vectors so only the perpendicular piece remains!',
  guidedSteps: [
    {
      id: 'gs-s1',
      prompt: 'Scrub Gram-Schmidt Step from 0 to 3, then switch to 3D Gram-Schmidt and edit v₁, v₂, v₃.',
      hint: 'Each emerald unit vector lands right on the unit circle/sphere at exact 90° angles to every previous vector!',
    },
  ],
  glossary: [
    { term: 'Orthonormal Basis', symbol: '\\langle e_i, e_j\\rangle = \\delta_{ij}', plainEnglish: 'Perpendicular unit-length axes.' },
    { term: 'QR Factorization', symbol: 'A = QR', plainEnglish: 'Decomposing a matrix into orthonormal columns Q and upper-triangular R.' },
  ],
  theoryLatex: [
    '\\mathbf{u}_k = \\mathbf{v}_k - \\sum_{j=1}^{k-1} \\langle \\mathbf{v}_k, \\mathbf{e}_j\\rangle \\mathbf{e}_j, \\qquad \\mathbf{e}_k = \\frac{\\mathbf{u}_k}{\\|\\mathbf{u}_k\\|}',
  ],
  hypotheses: [
    'Gram-Schmidt requires linearly independent vectors; if v_k lies in span(v₁,...,v_{k-1}), ||u_k|| = 0 and division fails.',
  ],
  CanvasComponent: GsCanvas,
  ControlsComponent: GsControls,
}
