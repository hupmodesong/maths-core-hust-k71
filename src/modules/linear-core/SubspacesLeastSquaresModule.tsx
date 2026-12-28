import React from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import { solveLeastSquaresLine } from '../../math/hustCalcExtras'

const FIXED_XS = [-1.5, -0.5, 0.5, 1.5]

interface LsqState {
  ys: [number, number, number, number]
  setY: (idx: number, val: number) => void
  reset: () => void
}

export const useLsqStore = create<LsqState>((set) => ({
  ys: [0.2, 0.9, 1.8, 2.2],
  setY: (idx, val) =>
    set((s) => {
      const next: [number, number, number, number] = [...s.ys]
      next[idx] = val
      return { ys: next }
    }),
  reset: () => set({ ys: [0.2, 0.9, 1.8, 2.2] }),
}))

const LsqCanvas: React.FC = () => {
  const { ys } = useLsqStore()
  const points: [number, number][] = FIXED_XS.map((x, i) => [x, ys[i]])
  const fit = solveLeastSquaresLine(points)

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="px-3 py-1.5 border-b text-center" style={{ borderColor: '#1f1f1f' }}>
        <KaTeXBlock
          math={`A^T A \\hat{\\mathbf{x}} = A^T \\mathbf{b} \\implies \\hat{y} = ${fit.c0.toFixed(3)} ${fit.c1 >= 0 ? '+' : '-'} ${Math.abs(fit.c1).toFixed(3)}x`}
          displayMode
          throttleMs={0}
        />
      </div>

      <div className="flex-1 min-h-[290px]">
        <PlotCanvas2D
          key="lsq"
          initialScale={78}
          initialOffset={[0, 1.2]}
          legendItems={[
            { label: 'Best-fit line A x̂', style: 'sky' },
            { label: 'Data points b', style: 'amber' },
            { label: 'Residuals e ∈ N(Aᵀ)', style: 'rose' },
          ]}
          hudItems={[
            { label: 'Intercept c₀', value: fit.c0.toFixed(3), accent: 'sky' },
            { label: 'Slope c₁', value: fit.c1.toFixed(3), accent: 'sky' },
            { label: 'RSS ‖e‖²', value: fit.rss.toFixed(4), accent: 'rose' },
          ]}
          draw={({ ctx, width, toScreen, toWorld }) => {
            const [wxMin] = toWorld(0, 0)
            const [wxMax] = toWorld(width, 0)

            // Best-fit line
            const [lx1, ly1] = toScreen(wxMin, fit.c0 + fit.c1 * wxMin)
            const [lx2, ly2] = toScreen(wxMax, fit.c0 + fit.c1 * wxMax)
            ctx.save()
            ctx.strokeStyle = '#58c4dd'
            ctx.lineWidth = 2.4
            ctx.beginPath()
            ctx.moveTo(lx1, ly1)
            ctx.lineTo(lx2, ly2)
            ctx.stroke()
            ctx.restore()

            // Vertical residuals e_i
            ctx.save()
            ctx.strokeStyle = '#fc6255'
            ctx.lineWidth = 2
            for (const [x, y] of points) {
              const yh = fit.c0 + fit.c1 * x
              const [px, py] = toScreen(x, y)
              const [hx, hy] = toScreen(x, yh)
              ctx.beginPath()
              ctx.moveTo(px, py)
              ctx.lineTo(hx, hy)
              ctx.stroke()
            }
            ctx.restore()

            // Data dots
            for (const [x, y] of points) {
              const [px, py] = toScreen(x, y)
              ctx.beginPath()
              ctx.arc(px, py, 5.5, 0, Math.PI * 2)
              ctx.fillStyle = '#f4d03f'
              ctx.fill()
              ctx.strokeStyle = '#000000'
              ctx.lineWidth = 2
              ctx.stroke()
            }
          }}
        />
      </div>

      {/* Four Fundamental Subspaces + Orthogonality Proof Strip */}
      <div
        className="px-3 py-1.5 border-t grid grid-cols-2 lg:grid-cols-5 gap-2 text-[11px] font-mono-num"
        style={{ borderColor: '#1f1f1f', backgroundColor: '#000000' }}
      >
        <div className="p-2 rounded border" style={{ borderColor: '#1f1f1f' }}>
          <div className="text-[#666666] text-[10px]">dim C(A) = r</div>
          <div className="text-[#58c4dd] font-semibold mt-0.5">2 (column space)</div>
        </div>
        <div className="p-2 rounded border" style={{ borderColor: '#1f1f1f' }}>
          <div className="text-[#666666] text-[10px]">dim N(A) = n−r</div>
          <div className="text-white font-semibold mt-0.5">0 (full col rank)</div>
        </div>
        <div className="p-2 rounded border" style={{ borderColor: '#1f1f1f' }}>
          <div className="text-[#666666] text-[10px]">dim C(Aᵀ) = r</div>
          <div className="text-[#f4d03f] font-semibold mt-0.5">2 (row space)</div>
        </div>
        <div className="p-2 rounded border" style={{ borderColor: '#1f1f1f' }}>
          <div className="text-[#666666] text-[10px]">dim N(Aᵀ) = m−r</div>
          <div className="text-[#fc6255] font-semibold mt-0.5">2 (left nullspace)</div>
        </div>
        <div className="p-2 rounded border col-span-2 lg:col-span-1" style={{ borderColor: '#1f1f1f' }}>
          <div className="text-[#666666] text-[10px]">Aᵀ e ≈ 0</div>
          <div className="text-[#83c167] font-semibold mt-0.5">
            ({fit.orthoDot0.toExponential(0)}, {fit.orthoDot1.toExponential(0)})
          </div>
        </div>
      </div>
    </div>
  )
}

const LsqControls: React.FC = () => {
  const { ys, setY, reset } = useLsqStore()

  return (
    <div className="space-y-2.5">
      <div className="space-y-2.5">
        <div className="text-[11.5px] text-[#737373]">
          Target vector b = (y₁, y₂, y₃, y₄)
        </div>
        {FIXED_XS.map((x, i) => (
          <ScrubbableNumberInput
            key={x}
            label={`y${i + 1} at x = ${x}`}
            value={ys[i]}
            onChange={(v) => setY(i, v)}
            step={0.1}
            min={-1.5}
            max={3.5}
            precision={2}
          />
        ))}
        <button
          type="button"
          onClick={reset}
          className="w-full px-3 py-1.5 rounded-md border text-[11px] font-medium cursor-pointer text-[#a3a3a3] hover:text-white"
          style={{ borderColor: '#1f1f1f', backgroundColor: '#000000' }}
        >
          Reset Points
        </button>
      </div>
    </div>
  )
}

export const SubspacesLeastSquaresModule: MathModuleContract = {
  id: 'subspaces-least-squares',
  courseCode: 'MI1141E',
  title: 'Four Fundamental Subspaces & Least Squares',
  kind: 'visual',
  beginnerSummary:
    'When an overdetermined system Ax = b has no exact solution, least squares projects b orthogonally onto the column space C(A). The residual error vector e = b − Ax̂ lives inside the left nullspace N(Aᵀ), yielding the normal equations AᵀAx̂ = Aᵀb.',
  formulaAnatomy: {
    title: 'Normal Equations & Orthogonal Residual',
    fullLatex:
      'A^T(\\textcolor{#F4D03F}{\\mathbf{b}} - \\textcolor{#58C4DD}{A\\hat{\\mathbf{x}}}) = \\mathbf{0} \\iff \\textcolor{#58C4DD}{A^T A\\hat{\\mathbf{x}}} = \\textcolor{#F4D03F}{A^T\\mathbf{b}}',
    terms: [
      { id: 'lsq-b', latex: '\\mathbf{b}', color: 'yellow', label: 'Observation Vector', meaning: 'Target y-values lying outside the column space C(A).' },
      { id: 'lsq-ax', latex: 'A\\hat{\\mathbf{x}}', color: 'blue', label: 'Orthogonal Projection', meaning: 'Closest point in C(A) minimizing squared error ‖b − Ax‖².' },
    ],
  },
  workedDerivations: [
    {
      title: 'Rank-Nullity & Four Fundamental Subspaces (m × n matrix of rank r)',
      latex: 'C(A^T) \\perp N(A) \\text{ in } \\mathbb{R}^n, \\qquad C(A) \\perp N(A^T) \\text{ in } \\mathbb{R}^m',
      explanation: 'Dimensions obey r + (n−r) = n and r + (m−r) = m.',
    },
    {
      title: 'Projection Matrix onto C(A)',
      latex: 'P = A(A^T A)^{-1} A^T, \\qquad P^2 = P, \\qquad P^T = P',
      explanation: 'Valid whenever A has full column rank (N(A) = {0}) so AᵀA is invertible.',
    },
  ],
  guidedSteps: [
    { id: 'lsq-1', prompt: 'Adjust y₁..y₄ and verify Aᵀe remains zero regardless of the data.', hint: 'Least squares guarantees the residual vector is strictly orthogonal to both columns of A.' },
    { id: 'lsq-2', prompt: 'Align all four points along a straight line and confirm RSS drops to 0.', hint: 'Then b lies directly inside the 2D column space C(A).' },
  ],
  glossary: [
    { term: 'Left Nullspace', symbol: 'N(A^T)', plainEnglish: 'Set of vectors orthogonal to every column of A; contains the least-squares residual e.' },
    { term: 'Normal Equations', symbol: 'A^T A\\hat{\\mathbf{x}} = A^T\\mathbf{b}', plainEnglish: 'Square system yielding the unique minimizer of ‖Ax − b‖² when A has full column rank.' },
  ],
  theoryLatex: [
    'A^T A \\hat{\\mathbf{x}} = A^T \\mathbf{b}, \\qquad \\mathbf{e} = \\mathbf{b} - A\\hat{\\mathbf{x}} \\in N(A^T)',
    '\\dim C(A) + \\dim N(A) = n, \\qquad \\dim C(A^T) + \\dim N(A^T) = m',
  ],
  hypotheses: [
    'AᵀA is invertible if and only if the columns of A are linearly independent (full column rank r = n).',
  ],
  CanvasComponent: LsqCanvas,
  ControlsComponent: LsqControls,
}
