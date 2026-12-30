import React, { useMemo } from 'react'
import { create } from 'zustand'
import type { MathModuleContract, MathPreset } from '../../types/curriculum'
import { buildGroup } from '../../math/discreteAlgebra'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ParameterPanel } from '../../components/primitives/ParameterPanel'
import { GraphFormulaCard } from '../../components/primitives/GraphFormulaCard'
import { MathText } from '../../components/common/MathText'
import { drawCanvasTag } from '../../components/primitives/canvasAnnotations'

interface AlgState {
  kind: 'Z' | 'D'
  n: number
  elemA: number
  elemB: number
}

const PRESETS: MathPreset<AlgState>[] = [
  {
    id: 'aa-z4',
    label: 'Cyclic Group Z₄ (Abelian Rotations)',
    tier: 'starter',
    description: '4 rotational symmetries of a square: ab = ba for every pair.',
    state: { kind: 'Z', n: 4, elemA: 1, elemB: 2 },
  },
  {
    id: 'aa-d3',
    label: 'Dihedral Group D₃ (Triangle Symmetries — Non-Abelian!)',
    tier: 'edge',
    description: 'Compare r·s vs s·r on an equilateral triangle: flipping then rotating ≠ rotating then flipping!',
    state: { kind: 'D', n: 3, elemA: 1, elemB: 3 },
  },
]

const useAlgStore = create<
  AlgState & {
    activePresetId: string
    setKind: (k: 'Z' | 'D') => void
    setN: (n: number) => void
    setPair: (a: number, b: number) => void
    applyPreset: (p: MathPreset<AlgState>) => void
  }
>((set) => ({
  ...PRESETS[1].state,
  activePresetId: PRESETS[1].id,
  setKind: (kind) => set({ kind, elemA: 0, elemB: 0, activePresetId: '' }),
  setN: (n) => set({ n, elemA: 0, elemB: 0, activePresetId: '' }),
  setPair: (elemA, elemB) => set({ elemA, elemB }),
  applyPreset: (p) => set({ ...p.state, activePresetId: p.id }),
}))

const AlgCanvas: React.FC = () => {
  const { kind, n, elemA, elemB } = useAlgStore()
  const grp = useMemo(() => buildGroup(kind, n), [kind, n])
  const safeA = Math.min(elemA, grp.elements.length - 1)
  const safeB = Math.min(elemB, grp.elements.length - 1)
  const ab = grp.table[safeA][safeB]
  const ba = grp.table[safeB][safeA]

  return (
    <PlotCanvas2D
      showGrid={false}
      initialScale={75}
      topLeftBanner={
        <GraphFormulaCard
          latex={kind === 'Z' ? `\\mathbb{Z}_{${n}} = \\langle r \\mid r^{${n}} = e \\rangle` : `D_{${n}} = \\langle r, s \\mid r^{${n}}=s^2=e,\\; srs=r^{-1} \\rangle`}
          explanation="Compares polygon symmetry a·b (amber cell) vs b·a (rose cell) in the Cayley table."
        />
      }
      hudItems={[
        { label: 'Group', value: `${kind}_${n} (|G|=${grp.elements.length})`, accent: 'sky' },
        { label: 'Abelian', value: grp.isAbelian ? 'Yes (ab = ba)' : 'No (ab ≠ ba)', accent: grp.isAbelian ? 'emerald' : 'rose' },
        { label: 'a · b', value: grp.elements[ab].label, accent: 'amber' },
        { label: 'b · a', value: grp.elements[ba].label, accent: ab === ba ? 'emerald' : 'rose' },
      ]}
      draw={({ ctx, width, height, theme }) => {
        // Left: Polygon Symmetry Action for a·b vs b·a
        const cx = width * 0.27
        const cy = height * 0.5
        const rad = Math.min(width * 0.16, height * 0.28)

        const drawPoly = (xCenter: number, yCenter: number, elIdx: number, title: string) => {
          const el = grp.elements[elIdx]
          ctx.strokeStyle = theme.fg
          ctx.lineWidth = 2
          ctx.beginPath()
          const pts: [number, number][] = []
          for (let k = 0; k < n; k++) {
            const baseAng = -Math.PI / 2 + (k * 2 * Math.PI) / n
            const ang = (el.flip ? -baseAng : baseAng) + (el.rot * 2 * Math.PI) / n
            const px = xCenter + rad * Math.cos(ang)
            const py = yCenter + rad * Math.sin(ang)
            pts.push([px, py])
            if (k === 0) ctx.moveTo(px, py)
            else ctx.lineTo(px, py)
          }
          ctx.closePath()
          ctx.stroke()

          pts.forEach(([px, py], k) => {
            ctx.fillStyle = k === 0 ? theme.fg : theme.bg
            ctx.strokeStyle = theme.fg
            ctx.beginPath()
            ctx.arc(px, py, 10, 0, Math.PI * 2)
            ctx.fill()
            ctx.stroke()
            ctx.fillStyle = k === 0 ? theme.bg : theme.fg
            ctx.font = 'bold 10px "JetBrains Mono", monospace'
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            ctx.fillText(String(k + 1), px, py)
          })

          ctx.fillStyle = theme.secondary
          ctx.font = '11px "JetBrains Mono", monospace'
          ctx.textAlign = 'center'
          ctx.fillText(title, xCenter, yCenter + rad + 28)
        }

        drawPoly(cx, cy - rad * 0.65, ab, `a · b = ${grp.elements[ab].label}`)
        drawPoly(cx, cy + rad * 0.95, ba, `b · a = ${grp.elements[ba].label}`)
        drawCanvasTag(
          ctx,
          cx - 56,
          cy + 14,
          ab === ba ? 'ab = ba (same symmetry ✓)' : 'ab ≠ ba (order matters!)',
          theme.bg,
          ab === ba ? theme.emerald : theme.rose,
          ab === ba ? theme.emerald : theme.rose,
        )

        // Right: Monochrome Cayley Table
        const m = grp.elements.length
        const cell = Math.min(34, Math.floor((width * 0.48) / (m + 1)))
        const ox = width * 0.48
        const oy = Math.max(48, (height - cell * (m + 1)) / 2)

        ctx.font = '10px "JetBrains Mono", monospace'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'

        for (let r = -1; r < m; r++) {
          for (let c = -1; c < m; c++) {
            const x = ox + (c + 1) * cell
            const y = oy + (r + 1) * cell
            if (r === -1 && c === -1) {
              ctx.fillStyle = theme.muted
              ctx.fillText('·', x + cell / 2, y + cell / 2)
              continue
            }
            if (r === -1) {
              ctx.fillStyle = c === safeB ? theme.fg : theme.secondary
              ctx.fillText(grp.elements[c].label, x + cell / 2, y + cell / 2)
              continue
            }
            if (c === -1) {
              ctx.fillStyle = r === safeA ? theme.fg : theme.secondary
              ctx.fillText(grp.elements[r].label, x + cell / 2, y + cell / 2)
              continue
            }

            const prod = grp.table[r][c]
            const isAB = r === safeA && c === safeB
            const isBA = r === safeB && c === safeA
            ctx.fillStyle = isAB ? theme.amber : isBA ? theme.rose : theme.bg
            ctx.strokeStyle = theme.axis
            ctx.fillRect(x, y, cell, cell)
            ctx.strokeRect(x, y, cell, cell)

            ctx.fillStyle = isAB || isBA ? theme.bg : theme.fg
            ctx.fillText(grp.elements[prod].label, x + cell / 2, y + cell / 2)
          }
        }
      }}
    />
  )
}

const AlgControls: React.FC = () => {
  const st = useAlgStore()
  const grp = useMemo(() => buildGroup(st.kind, st.n), [st.kind, st.n])

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 border" style={{ borderColor: 'var(--border-grid)' }}>
        {(['Z', 'D'] as const).map((k) => (
          <button
            key={k}
            onClick={() => st.setKind(k)}
            className="py-1 font-mono-num text-[11px] cursor-pointer"
            style={
              st.kind === k
                ? { backgroundColor: 'var(--inv-bg)', color: 'var(--inv-fg)' }
                : { color: 'var(--fg-secondary)' }
            }
          >
            {k === 'Z' ? <MathText text="Cyclic Z_n" /> : <MathText text="Dihedral D_n" />}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <div className="font-mono-num text-[10px]" style={{ color: 'var(--fg-secondary)' }}>
            Element a
          </div>
          <select
            value={Math.min(st.elemA, grp.elements.length - 1)}
            onChange={(e) => st.setPair(Number(e.target.value), st.elemB)}
            className="w-full px-2 py-1 border font-mono-num text-xs"
            style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-grid)', color: 'var(--fg-primary)' }}
          >
            {grp.elements.map((el) => (
              <option key={el.id} value={el.id}>
                {el.label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <div className="font-mono-num text-[10px]" style={{ color: 'var(--fg-secondary)' }}>
            Element b
          </div>
          <select
            value={Math.min(st.elemB, grp.elements.length - 1)}
            onChange={(e) => st.setPair(st.elemA, Number(e.target.value))}
            className="w-full px-2 py-1 border font-mono-num text-xs"
            style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-grid)', color: 'var(--fg-primary)' }}
          >
            {grp.elements.map((el) => (
              <option key={el.id} value={el.id}>
                {el.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <ParameterPanel
        sliders={[
          {
            id: 'aa-n',
            label: 'Polygon Sides n',
            value: st.n,
            min: 3,
            max: 5,
            step: 1,
            precision: 0,
            onChange: st.setN,
          },
        ]}
        presets={PRESETS}
        activePresetId={st.activePresetId}
        onSelectPreset={st.applyPreset}
      />
    </div>
  )
}

export const AbstractAlgebraModule: MathModuleContract = {
  id: 'abstract-groups',
  courseCode: 'MI2150E',
  title: 'Symmetry Groups (Z_n & D_n) and Cayley Tables',
  beginnerSummary:
    'A Group is the mathematics of symmetries — moves like rotating or flipping a polygon that leave its shape unchanged. Watching vertex 1 move shows immediately why rotation+flip does NOT equal flip+rotation in D₃!',
  guidedSteps: [
    {
      id: 'aa-s1',
      prompt: 'In D₃, pick a = r¹ (rotate) and b = s (flip) and compare the top and bottom triangles.',
      hint: 'The Cayley table highlights both (a,b) and (b,a): they land in different cells because D₃ is non-abelian!',
    },
  ],
  glossary: [
    {
      term: 'Cayley Table',
      plainEnglish: 'A multiplication grid showing the result of every pair of group operations.',
    },
    {
      term: 'Abelian Group',
      symbol: 'ab = ba',
      plainEnglish: 'A group where order never matters (like rotations Z_n).',
    },
  ],
  theoryLatex: [
    'D_n = \\langle r, s \\mid r^n = e,\\; s^2 = e,\\; s r s^{-1} = r^{-1} \\rangle',
  ],
  hypotheses: [
    'Every row and column of a valid Cayley table is a permutation of G (Latin Square property), guaranteeing unique inverses.',
  ],
  CanvasComponent: AlgCanvas,
  ControlsComponent: AlgControls,
}
