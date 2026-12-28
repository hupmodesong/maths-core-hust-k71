import React from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { PlotCanvas2D } from '../../components/primitives/PlotCanvas2D'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import { evalJordan2x2 } from '../../math/hustCalcExtras'

interface JchState {
  l1: number
  l2: number
  shear: number
  k: number
  setField: (patch: Partial<JchState>) => void
}

export const useJchStore = create<JchState>((set) => ({
  l1: 0.9,
  l2: 0.9,
  shear: 0.6,
  k: 6,
  setField: (patch) => set(patch),
}))

const JchCanvas: React.FC = () => {
  const { l1, l2, shear, k } = useJchStore()
  const res = evalJordan2x2(l1, l2, shear, k)
  const aLatex = `A = \\begin{pmatrix}${l1.toFixed(1)} & ${shear.toFixed(1)}\\\\ 0 & ${l2.toFixed(1)}\\end{pmatrix}`

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="px-3 py-1.5 border-b text-center overflow-x-auto" style={{ borderColor: '#1a1a1a' }}>
        <KaTeXBlock
          math={`${aLatex},\\qquad ${res.jordanLatex},\\qquad ${res.minimalPolyLatex}`}
          displayMode
          throttleMs={0}
        />
      </div>

      <div className="flex-1 min-h-[260px]">
        <PlotCanvas2D
          key="jordan"
          initialScale={56}
          initialOffset={[1.6, 0.7]}
          legendItems={[
            { label: 'Orbit A^j v₀', style: 'sky' },
            { label: 'Current A^k v₀', style: 'amber' },
          ]}
          hudItems={[
            { label: 'Type', value: res.isDefective ? 'Defective Jordan' : 'Diagonalizable', accent: res.isDefective ? 'rose' : 'emerald' },
            { label: '‖p(A)‖_F', value: res.chResidualNorm.toExponential(1), accent: 'emerald' },
            { label: 'A^k[0,1]', value: `(${res.Ak[0][1].toFixed(2)}, ${res.Ak[1][1].toFixed(2)})`, accent: 'amber' },
          ]}
          draw={({ ctx, toScreen }) => {
            ctx.save()
            ctx.strokeStyle = '#58c4dd'
            ctx.lineWidth = 2.2
            ctx.beginPath()
            for (let i = 0; i < res.orbit.length; i++) {
              const [vx, vy] = res.orbit[i]
              const [sx, sy] = toScreen(vx, vy)
              if (i === 0) ctx.moveTo(sx, sy)
              else ctx.lineTo(sx, sy)
            }
            ctx.stroke()
            ctx.restore()

            for (let i = 0; i < res.orbit.length; i++) {
              const [vx, vy] = res.orbit[i]
              const [sx, sy] = toScreen(vx, vy)
              const last = i === res.orbit.length - 1
              ctx.beginPath()
              ctx.arc(sx, sy, last ? 6 : 3.8, 0, Math.PI * 2)
              ctx.fillStyle = last ? '#f4d03f' : '#58c4dd'
              ctx.fill()
              ctx.strokeStyle = '#000000'
              ctx.lineWidth = 1.6
              ctx.stroke()
            }
          }}
        />
      </div>
    </div>
  )
}

const JchControls: React.FC = () => {
  const { l1, l2, shear, k, setField } = useJchStore()
  return (
    <div className="space-y-2.5">
      <div className="space-y-3">
        <ScrubbableNumberInput label="Eigenvalue λ₁" value={l1} onChange={(v) => setField({ l1: v })} step={0.1} min={-1.2} max={1.2} precision={1} />
        <ScrubbableNumberInput label="Eigenvalue λ₂" value={l2} onChange={(v) => setField({ l2: v })} step={0.1} min={-1.2} max={1.2} precision={1} />
        <ScrubbableNumberInput label="Shear s" value={shear} onChange={(v) => setField({ shear: v })} step={0.1} min={-1.5} max={1.5} precision={1} />
        <ScrubbableNumberInput label="Power k" value={k} onChange={(v) => setField({ k: Math.round(v) })} step={1} min={1} max={8} precision={0} />
      </div>
      <div className="flex gap-1.5 pt-2 border-t" style={{ borderColor: '#1a1a1a' }}>
        <button
          type="button"
          onClick={() => setField({ l1: 0.9, l2: 0.9, shear: 0.6, k: 6 })}
          className="flex-1 px-2 py-1.5 rounded border text-[11.5px] text-[#a3a3a3] hover:text-white cursor-pointer"
          style={{ borderColor: '#1f1f1f', backgroundColor: '#000000' }}
        >
          Jordan block
        </button>
        <button
          type="button"
          onClick={() => setField({ l1: 0.9, l2: 0.6, shear: 0.6, k: 6 })}
          className="flex-1 px-2 py-1.5 rounded border text-[11.5px] text-[#a3a3a3] hover:text-white cursor-pointer"
          style={{ borderColor: '#1f1f1f', backgroundColor: '#000000' }}
        >
          Diagonalizable
        </button>
      </div>
    </div>
  )
}

export const JordanCayleyHamiltonModule: MathModuleContract = {
  id: 'jordan-cayley-hamilton',
  courseCode: 'MI1141E',
  title: 'Cayley–Hamilton theorem & Jordan normal form',
  kind: 'visual',
  beginnerSummary:
    'Every square matrix satisfies its own characteristic polynomial p(A) = 0 (Cayley–Hamilton). When repeated eigenvalues lack enough independent eigenvectors, A cannot be diagonalized—it reduces to a Jordan block whose powers mix λ^k with polynomial shear k λ^{k−1}.',
  formulaAnatomy: {
    title: 'Jordan block powers',
    fullLatex:
      '\\begin{pmatrix}\\textcolor{#58C4DD}{\\lambda} & \\textcolor{#F4D03F}{1}\\\\ 0 & \\textcolor{#58C4DD}{\\lambda}\\end{pmatrix}^{k} = \\begin{pmatrix}\\textcolor{#58C4DD}{\\lambda^k} & \\textcolor{#83C167}{k\\lambda^{k-1}}\\\\ 0 & \\textcolor{#58C4DD}{\\lambda^k}\\end{pmatrix}',
    terms: [
      { id: 'jch-l', latex: '\\lambda^k', color: 'blue', label: 'Diagonal scaling', meaning: 'Standard exponential eigenvalue scaling.' },
      { id: 'jch-1', latex: '1', color: 'yellow', label: 'Nilpotent coupling', meaning: 'Off-diagonal coupling from the generalized eigenvector.' },
      { id: 'jch-k', latex: 'k\\lambda^{k-1}', color: 'green', label: 'Polynomial shear', meaning: 'Causes transient growth even when |λ| < 1.' },
    ],
  },
  workedDerivations: [
    {
      title: '2×2 Cayley–Hamilton identity',
      latex: 'p(\\lambda) = \\lambda^2 - \\operatorname{tr}(A)\\lambda + \\det(A) \\implies A^2 - \\operatorname{tr}(A)A + \\det(A)I = 0',
      explanation: 'Reduces any high matrix power A^k or matrix inverse A⁻¹ to a linear combination of I and A.',
    },
    {
      title: 'Diagonalizability via minimal polynomial',
      latex: 'A \\text{ is diagonalizable over } \\mathbb{C} \\iff m_A(\\lambda) \\text{ splits into distinct linear factors}',
      explanation: 'A defective Jordan block has repeated roots inside m_A(λ).',
    },
  ],
  guidedSteps: [
    { id: 'jch-1', prompt: 'Compare the Jordan block orbit (λ₁ = λ₂ = 0.9, s = 0.6) as k increases from 1 to 8.', hint: 'The x-component stretches outward before decaying because of k · 0.9^{k−1}.' },
    { id: 'jch-2', prompt: 'Set shear s = 0 and verify the matrix becomes diagonalizable with m_A(λ) = λ − 0.9.', hint: 'Geometric multiplicity now equals algebraic multiplicity.' },
  ],
  glossary: [
    { term: 'Cayley–Hamilton theorem', plainEnglish: 'Every square matrix is a root of its own characteristic polynomial.' },
    { term: 'Minimal polynomial', symbol: 'm_A(\\lambda)', plainEnglish: 'Monic polynomial of smallest degree annihilating A; governs diagonalizability.' },
  ],
  theoryLatex: [
    'p_A(A) = 0, \\qquad m_A(\\lambda) \\mid p_A(\\lambda)',
    'A = PJP^{-1},\\qquad J = \\operatorname{diag}(J_{m_1}(\\lambda_1), \\dots, J_{m_r}(\\lambda_r))',
  ],
  hypotheses: [
    'Jordan normal form exists over any algebraically closed field (such as ℂ), uniquely up to block ordering.',
  ],
  CanvasComponent: JchCanvas,
  ControlsComponent: JchControls,
}
