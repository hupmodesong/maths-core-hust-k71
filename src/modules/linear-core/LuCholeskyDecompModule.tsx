import React, { useEffect, useMemo, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'

export type Mat3 = [
  [number, number, number],
  [number, number, number],
  [number, number, number],
]

export interface LuResult {
  ok: boolean
  reason?: string
  L: Mat3
  U: Mat3
  multipliers: { l21: number; l31: number; l32: number }
  reconError: number
}

export interface CholeskyResult {
  ok: boolean
  symmetric: boolean
  minors: [number, number, number]
  isSPD: boolean
  L: Mat3 | null
  reconError: number
}

export function computeLu3x3(A: Mat3): LuResult {
  const U: Mat3 = [
    [A[0][0], A[0][1], A[0][2]],
    [A[1][0], A[1][1], A[1][2]],
    [A[2][0], A[2][1], A[2][2]],
  ]
  const L: Mat3 = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ]

  if (Math.abs(U[0][0]) < 1e-9) {
    return {
      ok: false,
      reason: 'Zero pivot u₁₁ = 0 — row swap (PA = LU) required.',
      L,
      U,
      multipliers: { l21: 0, l31: 0, l32: 0 },
      reconError: 0,
    }
  }
  const l21 = U[1][0] / U[0][0]
  const l31 = U[2][0] / U[0][0]
  L[1][0] = l21
  L[2][0] = l31
  for (let j = 0; j < 3; j++) {
    U[1][j] -= l21 * U[0][j]
    U[2][j] -= l31 * U[0][j]
  }

  if (Math.abs(U[1][1]) < 1e-9) {
    return {
      ok: false,
      reason: 'Zero pivot u₂₂ = 0 — row swap (PA = LU) required.',
      L,
      U,
      multipliers: { l21, l31, l32: 0 },
      reconError: 0,
    }
  }
  const l32 = U[2][1] / U[1][1]
  L[2][1] = l32
  for (let j = 1; j < 3; j++) {
    U[2][j] -= l32 * U[1][j]
  }

  let errSq = 0
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      let sum = 0
      for (let k = 0; k < 3; k++) sum += L[i][k] * U[k][j]
      errSq += (sum - A[i][j]) ** 2
    }
  }
  return {
    ok: true,
    L,
    U,
    multipliers: { l21, l31, l32 },
    reconError: Math.sqrt(errSq),
  }
}

export function computeCholesky3x3(A: Mat3): CholeskyResult {
  const sym =
    Math.abs(A[0][1] - A[1][0]) < 1e-6 &&
    Math.abs(A[0][2] - A[2][0]) < 1e-6 &&
    Math.abs(A[1][2] - A[2][1]) < 1e-6
  const d1 = A[0][0]
  const d2 = A[0][0] * A[1][1] - A[0][1] * A[1][0]
  const d3 =
    A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) -
    A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) +
    A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0])
  const isSPD = sym && d1 > 1e-7 && d2 > 1e-7 && d3 > 1e-7

  if (!isSPD) {
    return { ok: false, symmetric: sym, minors: [d1, d2, d3], isSPD: false, L: null, reconError: 0 }
  }

  const L: Mat3 = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ]
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j <= i; j++) {
      let s = 0
      for (let k = 0; k < j; k++) s += L[i][k] * L[j][k]
      if (i === j) {
        L[i][j] = Math.sqrt(Math.max(0, A[i][i] - s))
      } else {
        L[i][j] = (A[i][j] - s) / L[j][j]
      }
    }
  }

  let errSq = 0
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      let sum = 0
      for (let k = 0; k < 3; k++) sum += L[i][k] * L[j][k]
      errSq += (sum - A[i][j]) ** 2
    }
  }

  return { ok: true, symmetric: true, minors: [d1, d2, d3], isSPD: true, L, reconError: Math.sqrt(errSq) }
}

const PRESETS: Record<string, { label: string; tag: string; matrix: Mat3 }> = {
  spd: {
    label: 'SPD Tridiagonal (Cholesky)',
    tag: 'A = LLᵀ',
    matrix: [
      [4, 2, 0],
      [2, 5, 1],
      [0, 1, 3],
    ],
  },
  standard: {
    label: 'Standard 3×3 LU',
    tag: 'A = LU',
    matrix: [
      [2, 1, 1],
      [4, 3, 3],
      [8, 7, 9],
    ],
  },
  zeroPivot: {
    label: 'Zero Pivot (needs PA = LU)',
    tag: 'u₁₁ = 0',
    matrix: [
      [0, 2, 1],
      [2, 1, 3],
      [4, -1, 2],
    ],
  },
  hilbert: {
    label: 'Ill-Conditioned Hilbert H₃',
    tag: 'SPD',
    matrix: [
      [1, 0.5, 0.333],
      [0.5, 0.333, 0.25],
      [0.333, 0.25, 0.2],
    ],
  },
}

interface LuState {
  presetId: string
  matrix: Mat3
  setEntry: (r: number, c: number, val: number) => void
  applyPreset: (id: string) => void
}

export const useLuStore = create<LuState>((set) => ({
  presetId: 'spd',
  matrix: PRESETS.spd.matrix.map((row) => [...row]) as Mat3,
  setEntry: (r, c, val) =>
    set((s) => {
      const next = s.matrix.map((row) => [...row]) as Mat3
      next[r][c] = Number(val.toFixed(3))
      return { matrix: next, presetId: 'custom' }
    }),
  applyPreset: (id) => {
    const p = PRESETS[id]
    if (!p) return
    set({
      presetId: id,
      matrix: p.matrix.map((row) => [...row]) as Mat3,
    })
  },
}))

const fmtMat = (M: Mat3) =>
  `\\begin{pmatrix}${M.map((row) => row.map((v) => (Math.abs(v) < 1e-4 ? '0' : Number(v.toFixed(3)))).join(' & ')).join('\\\\')}\\end{pmatrix}`

const fmtTrans = (M: Mat3) =>
  `\\begin{pmatrix}${[0, 1, 2].map((r) => [0, 1, 2].map((c) => (Math.abs(M[c][r]) < 1e-4 ? '0' : Number(M[c][r].toFixed(3)))).join(' & ')).join('\\\\')}\\end{pmatrix}`

const LuCanvas: React.FC = () => {
  const matrix = useLuStore((s) => s.matrix)
  const [step, setStep] = useState<0 | 1 | 2 | 3>(3)
  const [playing, setPlaying] = useState(false)
  const lu = useMemo(() => computeLu3x3(matrix), [matrix])
  const chol = useMemo(() => computeCholesky3x3(matrix), [matrix])

  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(() => {
      setStep((cur) => {
        if (cur >= 3) {
          setPlaying(false)
          return 3
        }
        return (cur + 1) as 0 | 1 | 2 | 3
      })
    }, 1150)
    return () => window.clearInterval(timer)
  }, [playing])

  // Build progressive intermediate L and U matrices at elimination stage 0..3
  const { stageL, stageU } = useMemo(() => {
    const id: Mat3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
    const copyA = matrix.map((r) => [...r]) as Mat3
    if (!lu.ok || step === 0) return { stageL: id, stageU: copyA }
    const l: Mat3 = [[1, 0, 0], [lu.multipliers.l21, 1, 0], [lu.multipliers.l31, step >= 2 ? lu.multipliers.l32 : 0, 1]]
    if (step === 1) {
      const u1 = copyA.map((r) => [...r]) as Mat3
      for (let j = 0; j < 3; j++) {
        u1[1][j] -= lu.multipliers.l21 * u1[0][j]
        u1[2][j] -= lu.multipliers.l31 * u1[0][j]
      }
      return { stageL: l, stageU: u1 }
    }
    return { stageL: lu.L, stageU: lu.U }
  }, [matrix, lu, step])

  const stepLabels = [
    '0: Original matrix A',
    '1: Eliminate col 1 (ℓ₂₁, ℓ₃₁)',
    '2: Eliminate col 2 (ℓ₃₂)',
    '3: Final A = LU / LLᵀ',
  ]

  return (
    <div className="flex-1 overflow-y-auto bg-black p-4 sm:p-6 space-y-6">
      <div className="max-w-[980px] mx-auto space-y-6">
        {/* Elimination stepper bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#1f1f1f] bg-[#050505] p-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {([0, 1, 2, 3] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setPlaying(false)
                  setStep(s)
                }}
                className="px-2.5 py-1 rounded border font-mono-num text-[11.5px] cursor-pointer transition-colors"
                style={{
                  borderColor: step === s ? '#58C4DD' : '#222222',
                  backgroundColor: step === s ? '#58C4DD18' : '#080808',
                  color: step === s ? '#ffffff' : '#8a8a8a',
                }}
              >
                {stepLabels[s]}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              if (!playing && step >= 3) setStep(0)
              setPlaying((p) => !p)
            }}
            className="h-7 px-2.5 rounded border inline-flex items-center gap-1.5 text-[11.5px] font-medium cursor-pointer"
            style={{
              borderColor: playing ? '#58C4DD66' : '#2e2e2e',
              backgroundColor: playing ? '#58C4DD14' : '#0a0a0a',
              color: playing ? '#58C4DD' : '#e5e5e5',
            }}
          >
            {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span>{playing ? 'Pause' : 'Play Elimination'}</span>
          </button>
        </div>

        {/* Status strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 font-mono-num">
          <div className="rounded-lg border border-[#1f1f1f] bg-[#060606] p-3">
            <div className="text-[11.5px] text-[#8a8a8a]">Δ₁ = a₁₁</div>
            <div className={`text-[16px] font-semibold mt-0.5 ${chol.minors[0] > 0 ? 'text-[#83C167]' : 'text-[#FC6255]'}`}>
              {chol.minors[0].toFixed(3)}
            </div>
          </div>
          <div className="rounded-lg border border-[#1f1f1f] bg-[#060606] p-3">
            <div className="text-[11.5px] text-[#8a8a8a]">Δ₂ (2×2 minor)</div>
            <div className={`text-[16px] font-semibold mt-0.5 ${chol.minors[1] > 0 ? 'text-[#83C167]' : 'text-[#FC6255]'}`}>
              {chol.minors[1].toFixed(3)}
            </div>
          </div>
          <div className="rounded-lg border border-[#1f1f1f] bg-[#060606] p-3">
            <div className="text-[11.5px] text-[#8a8a8a]">Δ₃ = det(A)</div>
            <div className={`text-[16px] font-semibold mt-0.5 ${chol.minors[2] > 0 ? 'text-[#83C167]' : 'text-[#FC6255]'}`}>
              {chol.minors[2].toFixed(3)}
            </div>
          </div>
          <div className="rounded-lg border border-[#1f1f1f] bg-[#060606] p-3">
            <div className="text-[11.5px] text-[#8a8a8a]">Sylvester SPD</div>
            <div className={`text-[15px] font-semibold mt-0.5 ${chol.isSPD ? 'text-[#83C167]' : 'text-[#F4D03F]'}`}>
              {chol.isSPD ? 'Pass (Cholesky)' : !chol.symmetric ? 'Not symmetric' : 'Not positive def.'}
            </div>
          </div>
        </div>

        {/* LU Factorization */}
        <div className="rounded-lg border border-[#222222] bg-[#050505] p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[15px] font-semibold text-white">Gaussian Elimination: <KaTeXBlock math="A = LU" throttleMs={0} /></h3>
            {lu.ok ? (
              <span className="font-mono-num text-[12px] text-[#83C167]">
                <KaTeXBlock math={`\\|A - LU\\|_F = ${lu.reconError.toExponential(1)}`} throttleMs={0} />
              </span>
            ) : (
              <span className="font-mono-num text-[12px] text-[#FC6255]">
                Pivoting required
              </span>
            )}
          </div>

          {lu.ok ? (
            <>
              <div key={`lu-step-${step}`} className="anim-term-pop overflow-x-auto py-2">
                <KaTeXBlock
                  math={`\\underbrace{${fmtMat(matrix)}}_{A} = \\underbrace{${fmtMat(stageL)}}_{L_{${step}}} \\underbrace{${fmtMat(stageU)}}_{U_{${step}}}`}
                  displayMode
                  throttleMs={0}
                />
              </div>
              <div className="flex flex-wrap gap-3 text-[12.5px] font-mono-num text-[#a3a3a3] pt-2 border-t border-[#1a1a1a]">
                <span className={step >= 1 ? 'text-[#58C4DD]' : 'text-[#8a8a8a]'}>ℓ₂₁ = <strong>{step >= 1 ? lu.multipliers.l21.toFixed(3) : '—'}</strong></span>
                <span className={step >= 1 ? 'text-[#58C4DD]' : 'text-[#8a8a8a]'}>ℓ₃₁ = <strong>{step >= 1 ? lu.multipliers.l31.toFixed(3) : '—'}</strong></span>
                <span className={step >= 2 ? 'text-[#83C167]' : 'text-[#8a8a8a]'}>ℓ₃₂ = <strong>{step >= 2 ? lu.multipliers.l32.toFixed(3) : '—'}</strong></span>
              </div>
            </>
          ) : (
            <div className="rounded border border-[#FC625555] bg-[#FC625512] p-3.5 text-[13.5px] text-[#FC6255]">
              {lu.reason} Swap rows via permutation matrix P before continuing elimination.
            </div>
          )}
        </div>

        {/* Cholesky Factorization */}
        <div className="rounded-lg border border-[#222222] bg-[#050505] p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[15px] font-semibold text-white">Cholesky Factorization: <KaTeXBlock math="A = L L^T" throttleMs={0} /></h3>
            {chol.ok ? (
              <span className="font-mono-num text-[12px] text-[#83C167]">
                <KaTeXBlock math={`\\|A - LL^T\\|_F = ${chol.reconError.toExponential(1)}`} throttleMs={0} />
              </span>
            ) : (
              <span className="font-mono-num text-[12px] text-[#8a8a8a]">
                Requires <KaTeXBlock math="A = A^T \succ 0" throttleMs={0} />
              </span>
            )}
          </div>

          {chol.ok && chol.L ? (
            <div className="overflow-x-auto py-2">
              <KaTeXBlock
                math={`\\underbrace{${fmtMat(matrix)}}_{A} = \\underbrace{${fmtMat(chol.L)}}_{L} \\underbrace{${fmtTrans(chol.L)}}_{L^T}`}
                displayMode
                throttleMs={0}
              />
            </div>
          ) : (
            <p className="text-[13.5px] text-[#a3a3a3] leading-relaxed">
              Cholesky only exists when A is symmetric AND all leading principal minors Δ₁, Δ₂, Δ₃ are strictly positive.
              It runs in half the flops of LU and never needs row pivoting!
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

const LuControls: React.FC = () => {
  const { presetId, matrix, setEntry, applyPreset } = useLuStore()

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <div className="text-[12px] font-medium text-[#a3a3a3]">Matrix presets</div>
        <div className="space-y-1">
          {Object.entries(PRESETS).map(([id, p]) => {
            const active = presetId === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => applyPreset(id)}
                className="w-full px-2.5 py-2 rounded border text-left flex items-center justify-between gap-2 text-[12.5px] cursor-pointer transition-colors"
                style={{
                  borderColor: active ? '#58C4DD66' : '#222222',
                  backgroundColor: active ? '#58C4DD14' : '#080808',
                  color: active ? '#ffffff' : '#b3b3b3',
                }}
              >
                <span className="truncate font-medium">{p.label}</span>
                <span className="font-mono-num text-[11px] text-[#8a8a8a] shrink-0">{p.tag}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="space-y-2 pt-2 border-t border-[#1a1a1a]">
        <div className="text-[12px] font-medium text-[#a3a3a3]">Edit entries aᵢⱼ</div>
        <div className="grid grid-cols-3 gap-1.5">
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) => (
              <ScrubbableNumberInput
                key={`${r}-${c}`}
                latexLabel={`a_{${r + 1}${c + 1}}`}
                value={matrix[r][c]}
                onChange={(v) => setEntry(r, c, v)}
                step={0.25}
                min={-12}
                max={12}
                precision={2}
              />
            )),
          )}
        </div>
      </div>
    </div>
  )
}

export const LuCholeskyDecompModule: MathModuleContract = {
  id: 'lu-cholesky-decomp',
  courseCode: 'MI3041E',
  title: 'LU & Cholesky Matrix Factorizations (A = LU, LLᵀ)',
  kind: 'algebraic-lab',
  beginnerSummary:
    'LU records every Gaussian elimination multiplier inside L while leaving the upper echelon matrix in U — solving Ax = b for new right-hand sides in O(n²). When A is symmetric positive definite, Cholesky compresses that into A = LLᵀ in half the work.',
  formulaAnatomy: {
    title: 'Triangular Factorization',
    fullLatex: 'A = L U, \\qquad A = A^T \\succ 0 \\implies A = L L^T',
    terms: [
      { id: 'lu-l', latex: 'L', color: 'blue', label: 'Lower triangular', meaning: 'Stores elimination multipliers ℓᵢⱼ below the diagonal.' },
      { id: 'lu-u', latex: 'U', color: 'green', label: 'Upper triangular', meaning: 'Row-echelon pivots produced by Gaussian elimination.' },
      { id: 'lu-d', latex: '\\Delta_k > 0', color: 'yellow', label: 'Leading principal minors', meaning: 'Sylvester criterion guaranteeing SPD and Cholesky existence.' },
    ],
  },
  workedDerivations: [
    {
      title: 'Forward & backward substitution',
      latex: 'A\\mathbf{x} = \\mathbf{b} \\iff L\\mathbf{y} = \\mathbf{b},\\quad U\\mathbf{x} = \\mathbf{y}',
      explanation: 'Once A = LU is computed, each new right-hand side b takes only O(n²) operations.',
    },
    {
      title: 'Cholesky diagonal entries',
      latex: 'L_{ii} = \\sqrt{A_{ii} - \\sum_{k<i} L_{ik}^2}',
      explanation: 'Positive definiteness ensures every term inside the square root is strictly positive.',
    },
  ],
  guidedSteps: [
    { id: 'lu-g1', prompt: 'Inspect SPD Tridiagonal and compare U with Lᵀ.', hint: 'Cholesky simply scales each row of U by 1/√dᵢ.' },
    { id: 'lu-g2', prompt: 'Select Zero Pivot to trigger the PA = LU guard.', hint: 'When u₁₁ = 0, elimination must swap rows first.' },
    { id: 'lu-g3', prompt: 'Select Ill-Conditioned Hilbert H₃.', hint: 'Notice Δ₃ shrinks dramatically even though H₃ is SPD!' },
  ],
  glossary: [
    { term: 'LU factorization', symbol: 'A = LU', plainEnglish: 'Unit lower triangular times upper triangular matrix.' },
    { term: 'Cholesky factorization', symbol: 'A = LL^T', plainEnglish: 'Symmetric positive-definite square-root factorization.' },
    { term: 'Leading principal minor', symbol: '\\Delta_k', plainEnglish: 'Determinant of the top-left k×k submatrix.' },
  ],
  theoryLatex: [
    'A = LU \\text{ exists (no row swaps)} \\iff \\Delta_1, \\Delta_2, \\dots, \\Delta_{n-1} \\ne 0',
    'A = A^T \\succ 0 \\iff \\Delta_k > 0 \\;\\forall k = 1,\\dots,n \\iff \\exists!\\, L \\text{ with } L_{ii}>0:\\; A = LL^T',
  ],
  hypotheses: [
    'Zero pivots require partial pivoting PA = LU for numerical existence and stability.',
    'Cholesky requires symmetry AND strict positive definiteness (all eigenvalues > 0).',
  ],
  CanvasComponent: LuCanvas,
  ControlsComponent: LuControls,
}
