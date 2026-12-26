import React, { useMemo } from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { det3x3Cofactors } from '../../math/linearAlgebraCore'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'

const useDetStore = create<{
  m: number[][]
  setCell: (r: number, c: number, v: number) => void
  preset: (m: number[][]) => void
}>((set) => ({
  m: [
    [2, 1, 0],
    [1, 3, -1],
    [0, 2, 1],
  ],
  setCell: (r, c, v) =>
    set((s) => {
      const next = s.m.map((row) => [...row])
      next[r][c] = Number.isFinite(v) ? v : 0
      return { m: next }
    }),
  preset: (m) => set({ m: m.map((r) => [...r]) }),
}))

const DeterminantsCanvas: React.FC = () => {
  const m = useDetStore((s) => s.m)
  const cf = useMemo(() => det3x3Cofactors(m), [m])
  const det2 = m[0][0] * m[1][1] - m[0][1] * m[1][0]

  const expandTex = `\\det(A) = \\textcolor{#58C4DD}{(${m[0][0]})}\\cdot(${cf.cofactors[0]}) + \\textcolor{#F4D03F}{(${m[0][1]})}\\cdot(${cf.cofactors[1]}) + \\textcolor{#83C167}{(${m[0][2]})}\\cdot(${cf.cofactors[2]}) = ${cf.det}`

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="p-4 border-b space-y-3" style={{ borderColor: '#1f1f1f' }}>
        <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#666666] text-center">
          Row-1 Cofactor Expansion (3×3)
        </div>
        <div className="overflow-x-auto text-center">
          <KaTeXBlock math={expandTex} displayMode throttleMs={0} />
        </div>
        <div className="grid grid-cols-3 gap-2 text-center font-mono-num text-[11px]">
          <div className="rounded border py-1.5" style={{ borderColor: '#58C4DD44', color: '#58C4DD' }}>
            C₁₁ = +{cf.minors[0]}
          </div>
          <div className="rounded border py-1.5" style={{ borderColor: '#F4D03F44', color: '#F4D03F' }}>
            C₁₂ = −{cf.minors[1]}
          </div>
          <div className="rounded border py-1.5" style={{ borderColor: '#83C16744', color: '#83C167' }}>
            C₁₃ = +{cf.minors[2]}
          </div>
        </div>
      </div>

      {/* Top-left 2×2 Signed Area Visualization */}
      <div className="flex-1 min-h-[300px]">
        <PlotCanvas2D
          initialScale={56}
          hudItems={[
            { label: '3×3 det(A)', value: cf.det.toFixed(2), accent: Math.abs(cf.det) < 1e-6 ? 'rose' : 'emerald' },
            { label: 'Top-left 2×2 area', value: det2.toFixed(2), accent: det2 >= 0 ? 'sky' : 'rose' },
            { label: 'Invertible?', value: Math.abs(cf.det) > 1e-6 ? 'YES' : 'SINGULAR', accent: Math.abs(cf.det) > 1e-6 ? 'emerald' : 'rose' },
          ]}
          draw={({ ctx, toScreen }) => {
            const c1: [number, number] = [m[0][0], m[1][0]]
            const c2: [number, number] = [m[0][1], m[1][1]]
            const [ox, oy] = toScreen(0, 0)
            const [x1, y1] = toScreen(c1[0], c1[1])
            const [x2, y2] = toScreen(c2[0], c2[1])
            const [x3, y3] = toScreen(c1[0] + c2[0], c1[1] + c2[1])

            ctx.save()
            ctx.fillStyle = det2 >= 0 ? 'rgba(88,196,221,0.18)' : 'rgba(252,98,85,0.2)'
            ctx.strokeStyle = det2 >= 0 ? '#58c4dd' : '#fc6255'
            ctx.lineWidth = 1.6
            ctx.beginPath()
            ctx.moveTo(ox, oy)
            ctx.lineTo(x1, y1)
            ctx.lineTo(x3, y3)
            ctx.lineTo(x2, y2)
            ctx.closePath()
            ctx.fill()
            ctx.stroke()

            // Column vectors
            ctx.strokeStyle = '#58c4dd'
            ctx.lineWidth = 2.6
            ctx.beginPath()
            ctx.moveTo(ox, oy)
            ctx.lineTo(x1, y1)
            ctx.stroke()

            ctx.strokeStyle = '#f4d03f'
            ctx.lineWidth = 2.6
            ctx.beginPath()
            ctx.moveTo(ox, oy)
            ctx.lineTo(x2, y2)
            ctx.stroke()
            ctx.restore()
          }}
        />
      </div>
    </div>
  )
}

const DeterminantsControls: React.FC = () => {
  const { m, setCell, preset } = useDetStore()
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#666666]">
          Edit 3×3 Matrix A
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {m.map((row, r) =>
            row.map((val, c) => (
              <input
                key={`${r}-${c}`}
                type="number"
                value={val}
                onChange={(e) => setCell(r, c, parseFloat(e.target.value))}
                className="h-9 rounded border border-[#262626] bg-black text-white text-center font-mono-num text-xs outline-none focus:border-white"
              />
            )),
          )}
        </div>
      </div>

      <div className="space-y-1">
        <button
          type="button"
          onClick={() => preset([[1, 0, 0], [0, 2, 0], [0, 0, 3]])}
          className="w-full px-2.5 py-1.5 rounded border border-[#1f1f1f] text-left font-mono-num text-[11px] text-[#a3a3a3] hover:text-white hover:bg-[#141414] cursor-pointer"
        >
          Diagonal (det = 6)
        </button>
        <button
          type="button"
          onClick={() => preset([[1, 2, 3], [4, 5, 6], [7, 8, 9]])}
          className="w-full px-2.5 py-1.5 rounded border border-[#1f1f1f] text-left font-mono-num text-[11px] text-[#a3a3a3] hover:text-white hover:bg-[#141414] cursor-pointer"
        >
          Singular (det = 0)
        </button>
        <button
          type="button"
          onClick={() => preset([[0, 1, 0], [1, 0, 0], [0, 0, 1]])}
          className="w-full px-2.5 py-1.5 rounded border border-[#1f1f1f] text-left font-mono-num text-[11px] text-[#a3a3a3] hover:text-white hover:bg-[#141414] cursor-pointer"
        >
          Reflection (det = −1)
        </button>
      </div>
    </div>
  )
}

export const DeterminantsCramerModule: MathModuleContract = {
  id: 'determinants-cramer',
  courseCode: 'MI1141E',
  title: "Determinants, Cofactors & Cramer's Rule",
  kind: 'algebraic-lab',
  beginnerSummary:
    'The determinant measures the signed volume scaling factor of a matrix. Zero determinant means space collapses into a lower dimension and the matrix cannot be inverted.',
  formulaAnatomy: {
    title: 'Laplace Cofactor Expansion & Cramer’s Rule',
    fullLatex:
      '\\det(A) = \\sum_{j=1}^n \\textcolor{#58C4DD}{a_{1j}}\\,\\textcolor{#F4D03F}{(-1)^{1+j}M_{1j}},\\qquad x_i = \\frac{\\textcolor{#83C167}{\\det(A_i)}}{\\det(A)}',
    terms: [
      { id: 'dc-a', latex: 'a_{1j}', color: 'blue', label: 'Row Entry', meaning: 'Weight scaling the corresponding sub-determinant minor.' },
      { id: 'dc-c', latex: '(-1)^{1+j}M_{1j}', color: 'yellow', label: 'Cofactor C₁ⱼ', meaning: 'Checkerboard-signed determinant of the (n−1)×(n−1) submatrix.' },
      { id: 'dc-cr', latex: '\\det(A_i)', color: 'green', label: "Cramer Numerator", meaning: 'Replace column i of A with b and take its determinant.' },
    ],
  },
  guidedSteps: [
    { id: 'dc-1', prompt: 'Load the Singular preset [[1,2,3],[4,5,6],[7,8,9]] and verify det(A) = 0.', hint: 'Row 2 is the average of Row 1 and Row 3, so the rows are linearly dependent.' },
    { id: 'dc-2', prompt: 'Load the Reflection preset and note the color flip on the 2×2 parallelogram.', hint: 'A negative determinant reverses orientation (left-handed ↔ right-handed).' },
  ],
  glossary: [
    { term: 'Minor Mᵢⱼ', plainEnglish: 'Determinant remaining after deleting row i and column j.' },
    { term: 'Cofactor Cᵢⱼ', symbol: '(-1)^{i+j}M_{ij}', plainEnglish: 'Signed minor using the alternating +/− checkerboard.' },
    { term: "Cramer's Rule", plainEnglish: 'Closed-form solution xᵢ = det(Aᵢ)/det(A) for small invertible systems.' },
  ],
  theoryLatex: [
    '\\det(AB) = \\det(A)\\det(B),\\qquad \\det(A^{-1}) = \\frac{1}{\\det(A)}',
    'A^{-1} = \\frac{1}{\\det(A)}\\operatorname{adj}(A)',
  ],
  hypotheses: [
    'Determinants are defined only for square n×n matrices.',
    'Swapping two rows flips the sign of det(A); scaling one row by k scales det(A) by k.',
  ],
  CanvasComponent: DeterminantsCanvas,
  ControlsComponent: DeterminantsControls,
}
