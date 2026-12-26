import React, { useMemo, useState } from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { computeRrefSteps } from '../../math/linearAlgebraCore'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'

const PRESETS: { label: string; m: number[][] }[] = [
  {
    label: 'Unique Solution (Rank 3)',
    m: [
      [2, 1, -1, 8],
      [-3, -1, 2, -11],
      [-2, 1, 2, -3],
    ],
  },
  {
    label: 'Free Variable (Rank 2, Nullity 1)',
    m: [
      [1, 2, 1, 4],
      [2, 4, 3, 9],
      [3, 6, 4, 13],
    ],
  },
  {
    label: 'Inconsistent System',
    m: [
      [1, 1, 1, 2],
      [0, 1, 2, 3],
      [1, 2, 3, 7],
    ],
  },
]

const useRrefStore = create<{
  matrix: number[][]
  setCell: (r: number, c: number, val: number) => void
  loadPreset: (m: number[][]) => void
}>((set) => ({
  matrix: PRESETS[0].m.map((r) => [...r]),
  setCell: (r, c, val) =>
    set((s) => {
      const next = s.matrix.map((row) => [...row])
      next[r][c] = Number.isFinite(val) ? val : 0
      return { matrix: next }
    }),
  loadPreset: (m) => set({ matrix: m.map((r) => [...r]) }),
}))

const GaussianRrefCanvas: React.FC = () => {
  const matrix = useRrefStore((s) => s.matrix)
  const setCell = useRrefStore((s) => s.setCell)
  const [stepIdx, setStepIdx] = useState(0)

  const res = useMemo(() => computeRrefSteps(matrix, 3), [matrix])
  const clampedIdx = Math.min(stepIdx, res.steps.length - 1)
  const cur = res.steps[clampedIdx]

  return (
    <div className="flex-1 flex flex-col justify-between p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-mono-num text-[11px] text-[#a3a3a3]">
          Step {clampedIdx + 1} / {res.steps.length}:{' '}
          <span className="text-white font-semibold">{cur.description}</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setStepIdx(0)}
            className="px-2 py-1 rounded border font-mono-num text-[10px] text-[#a3a3a3] hover:text-white cursor-pointer"
            style={{ borderColor: '#1f1f1f' }}
          >
            Start
          </button>
          <button
            type="button"
            onClick={() => setStepIdx(Math.max(0, clampedIdx - 1))}
            className="px-2.5 py-1 rounded border font-mono-num text-[10px] text-white hover:bg-[#141414] cursor-pointer"
            style={{ borderColor: '#2e2e2e' }}
          >
            Prev
          </button>
          <button
            type="button"
            onClick={() => setStepIdx(Math.min(res.steps.length - 1, clampedIdx + 1))}
            className="px-2.5 py-1 rounded border font-mono-num text-[10px] text-white hover:bg-[#141414] cursor-pointer"
            style={{ borderColor: '#2e2e2e' }}
          >
            Next Op
          </button>
          <button
            type="button"
            onClick={() => setStepIdx(res.steps.length - 1)}
            className="px-2 py-1 rounded border font-mono-num text-[10px] text-[#58C4DD] hover:bg-[#58C4DD]/10 cursor-pointer"
            style={{ borderColor: '#58C4DD55' }}
          >
            Final RREF
          </button>
        </div>
      </div>

      {/* Live Matrix Brackets Display */}
      <div className="flex flex-col md:flex-row items-center justify-center gap-8 py-4">
        <div className="space-y-2">
          <div className="font-mono-num text-[10px] uppercase tracking-wider text-center text-[#666666]">
            Editable Input [A | b]
          </div>
          <div className="flex items-center gap-1 border-x-2 border-[#404040] rounded-sm px-3 py-2">
            <div className="grid grid-cols-4 gap-1.5">
              {matrix.map((row, r) =>
                row.map((val, c) => (
                  <input
                    key={`${r}-${c}`}
                    type="number"
                    value={val}
                    onChange={(e) => {
                      setCell(r, c, parseFloat(e.target.value))
                      setStepIdx(0)
                    }}
                    className={`w-12 h-9 rounded border text-center font-mono-num text-xs bg-black text-white outline-none focus:border-white ${
                      c === 3 ? 'ml-2 border-[#58C4DD]/40' : 'border-[#262626]'
                    }`}
                  />
                )),
              )}
            </div>
          </div>
        </div>

        <span className="font-mono-num text-xl text-[#555555]">→</span>

        <div className="space-y-2">
          <div className="font-mono-num text-[10px] uppercase tracking-wider text-center text-[#666666]">
            Current Step Matrix
          </div>
          <div className="flex items-center gap-1 border-x-2 border-[#737373] rounded-sm px-3 py-2">
            <div className="grid grid-cols-4 gap-1.5">
              {cur.matrix.map((row, r) =>
                row.map((val, c) => {
                  const isPivot = r === cur.pivotRow && c === cur.pivotCol
                  const isFinalPivot =
                    clampedIdx === res.steps.length - 1 &&
                    res.pivotCols[r] === c
                  const color = isPivot || isFinalPivot ? '#58C4DD' : c === 3 ? '#F4D03F' : '#e5e5e5'
                  return (
                    <div
                      key={`${r}-${c}`}
                      className={`w-12 h-9 rounded border flex items-center justify-center font-mono-num text-xs ${
                        c === 3 ? 'ml-2' : ''
                      }`}
                      style={{
                        borderColor: isPivot || isFinalPivot ? '#58C4DD' : '#1f1f1f',
                        backgroundColor: isPivot || isFinalPivot ? '#58C4DD1a' : '#050505',
                        color,
                      }}
                    >
                      {Math.abs(val) < 1e-9 ? '0' : Number(val.toFixed(2))}
                    </div>
                  )
                }),
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Rank-Nullity Summary Strip */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-lg border p-3 text-center" style={{ borderColor: '#1f1f1f' }}>
          <div className="font-mono-num text-[10px] text-[#666666] uppercase">Rank (Pivots)</div>
          <div className="text-xl font-semibold text-[#58C4DD] font-mono-num">{res.rank}</div>
        </div>
        <div className="rounded-lg border p-3 text-center" style={{ borderColor: '#1f1f1f' }}>
          <div className="font-mono-num text-[10px] text-[#666666] uppercase">Nullity (Free Vars)</div>
          <div className="text-xl font-semibold text-[#F4D03F] font-mono-num">{res.nullity}</div>
        </div>
        <div className="rounded-lg border p-3 text-center" style={{ borderColor: '#1f1f1f' }}>
          <div className="font-mono-num text-[10px] text-[#666666] uppercase">Rank + Nullity = n</div>
          <div className="text-xl font-semibold text-[#83C167] font-mono-num">
            {res.rank} + {res.nullity} = 3
          </div>
        </div>
      </div>

      <div className="text-center overflow-x-auto">
        <KaTeXBlock
          math={`\\textcolor{#58C4DD}{\\operatorname{rank}(A)} + \\textcolor{#F4D03F}{\\operatorname{nullity}(A)} = \\textcolor{#83C167}{n} \\iff ${res.rank} + ${res.nullity} = 3`}
          displayMode
          throttleMs={0}
        />
      </div>
    </div>
  )
}

const GaussianRrefControls: React.FC = () => {
  const loadPreset = useRrefStore((s) => s.loadPreset)
  return (
    <div className="space-y-3">
      <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#666666]">
        System Presets
      </div>
      {PRESETS.map((p) => (
        <button
          key={p.label}
          type="button"
          onClick={() => loadPreset(p.m)}
          className="w-full px-3 py-2 rounded-md border text-left text-[12px] text-[#a3a3a3] hover:text-white hover:bg-[#141414] cursor-pointer transition-colors"
          style={{ borderColor: '#1f1f1f' }}
        >
          {p.label}
        </button>
      ))}
      <p className="text-[11.5px] text-[#737373] leading-relaxed pt-2 border-t border-[#1f1f1f]">
        Edit any number in the left augmented matrix and click <strong>Next Op</strong> to trace every elementary row operation into RREF.
      </p>
    </div>
  )
}

export const GaussianRrefModule: MathModuleContract = {
  id: 'gaussian-rref',
  courseCode: 'MI1141E',
  title: 'Gaussian Elimination, RREF & Rank-Nullity',
  kind: 'algebraic-lab',
  beginnerSummary:
    'Step through every elementary row operation to transform [A | b] into Reduced Row Echelon Form (RREF). Blue cells highlight pivots (rank); yellow columns track the right-hand side and solution.',
  formulaAnatomy: {
    title: 'Rank-Nullity Theorem',
    fullLatex:
      '\\textcolor{#58C4DD}{\\operatorname{rank}(A)} + \\textcolor{#F4D03F}{\\operatorname{nullity}(A)} = \\textcolor{#83C167}{n}',
    terms: [
      { id: 'rn-rank', latex: '\\operatorname{rank}(A)', color: 'blue', label: 'Rank', meaning: 'Number of pivot columns = dimension of the column space (image).' },
      { id: 'rn-null', latex: '\\operatorname{nullity}(A)', color: 'yellow', label: 'Nullity', meaning: 'Number of free columns = dimension of the nullspace (kernel).' },
      { id: 'rn-n', latex: 'n', color: 'green', label: 'Input Dimension', meaning: 'Total number of columns (variables) of matrix A.' },
    ],
  },
  guidedSteps: [
    { id: 'rref-1', prompt: 'Load the Free Variable preset and step to Final RREF. Identify which column has no pivot.', hint: 'Column 2 is a multiple of column 1, so x₂ is a free variable and nullity = 1.' },
    { id: 'rref-2', prompt: 'Load the Inconsistent System preset and look at the bottom row.', hint: 'A row reading [0 0 0 | c] with c ≠ 0 means 0 = c, so no solution exists.' },
  ],
  glossary: [
    { term: 'Pivot', plainEnglish: 'First nonzero entry in a row of echelon form, normalized to 1 in RREF.' },
    { term: 'RREF', plainEnglish: 'Unique reduced form where each pivot is 1 and the only nonzero entry in its column.' },
    { term: 'Free Variable', plainEnglish: 'Variable corresponding to a non-pivot column; parameterizes the solution family.' },
  ],
  theoryLatex: [
    '\\operatorname{rank}(A) + \\operatorname{nullity}(A) = n',
    'A\\mathbf{x} = \\mathbf{b} \\text{ consistent} \\iff \\operatorname{rank}(A) = \\operatorname{rank}([A\\mid\\mathbf{b}])',
  ],
  hypotheses: [
    'Elementary row operations preserve the solution set of Ax = b and the row space, but NOT the column space directly.',
  ],
  CanvasComponent: GaussianRrefCanvas,
  ControlsComponent: GaussianRrefControls,
}
