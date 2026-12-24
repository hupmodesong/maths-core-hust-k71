import React, { useMemo } from 'react'
import {
  determinant,
  eigen2x2,
  eigen3x3,
  rref,
  trace,
  type Matrix,
} from '../../math/linearAlgebra'
import { fmtNum } from '../../math/constants'
import { ScrubbableNumberInput } from './ScrubbableNumberInput'

interface MatrixEditorProps {
  matrix: Matrix
  onChange: (next: Matrix) => void
  title?: string
  showEigen?: boolean
}

export const MatrixEditor: React.FC<MatrixEditorProps> = ({
  matrix,
  onChange,
  title = 'Matrix A (drag cells or type)',
  showEigen = true,
}) => {
  const n = matrix.length

  const stats = useMemo(() => {
    const det = determinant(matrix)
    const tr = trace(matrix)
    const r = rref(matrix)
    const eig2 = n === 2 ? eigen2x2(matrix) : null
    const eig3 = n === 3 ? eigen3x3(matrix) : null
    return { det, tr, r, eig2, eig3 }
  }, [matrix, n])

  const updateCell = (row: number, col: number, val: number) => {
    const next = matrix.map((r, ri) =>
      r.map((c, ci) => (ri === row && ci === col ? val : c)),
    )
    onChange(next)
  }

  return (
    <div
      className="rounded-md border p-2.5 space-y-2"
      style={{
        backgroundColor: 'var(--bg-canvas)',
        borderColor: 'var(--border-grid)',
      }}
    >
      <div className="flex items-center justify-between">
        <span
          className="font-mono-num text-[10px] uppercase tracking-wider"
          style={{ color: 'var(--fg-secondary)' }}
        >
          {title}
        </span>
        <span
          className="font-mono-num text-[10px]"
          style={{ color: 'var(--fg-muted)' }}
        >
          {n}×{n}
        </span>
      </div>

      <div
        className="grid gap-1.5"
        style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}
      >
        {matrix.map((row, ri) =>
          row.map((cell, ci) => (
            <ScrubbableNumberInput
              key={`${ri}-${ci}`}
              value={cell}
              step={0.1}
              min={-10}
              max={10}
              precision={2}
              onChange={(v) => updateCell(ri, ci, v)}
            />
          )),
        )}
      </div>

      {/* Live Invariants Readout */}
      <div
        className="grid grid-cols-4 gap-1 pt-1.5 border-t font-mono-num text-[10px]"
        style={{ borderColor: 'var(--border-grid)' }}
      >
        <div>
          <span style={{ color: 'var(--fg-muted)' }}>det </span>
          <span>{fmtNum(stats.det, 2)}</span>
        </div>
        <div>
          <span style={{ color: 'var(--fg-muted)' }}>tr </span>
          <span>{fmtNum(stats.tr, 2)}</span>
        </div>
        <div>
          <span style={{ color: 'var(--fg-muted)' }}>rank </span>
          <span>{stats.r.rank}</span>
        </div>
        <div>
          <span style={{ color: 'var(--fg-muted)' }}>null </span>
          <span>{stats.r.nullity}</span>
        </div>
      </div>

      {showEigen && stats.eig2 && (
        <div
          className="pt-1.5 border-t text-[10px] font-mono-num space-y-0.5"
          style={{ borderColor: 'var(--border-grid)' }}
        >
          <div style={{ color: 'var(--fg-secondary)' }}>
            {stats.eig2.summary}
          </div>
          <div>
            λ ={' '}
            {stats.eig2.eigenvalues
              .map((ev) =>
                Math.abs(ev.im) < 1e-6
                  ? fmtNum(ev.re, 2)
                  : `${fmtNum(ev.re, 2)}${ev.im >= 0 ? '+' : ''}${fmtNum(ev.im, 2)}i`,
              )
              .join(', ')}
          </div>
        </div>
      )}

      {showEigen && stats.eig3 && (
        <div
          className="pt-1.5 border-t text-[10px] font-mono-num space-y-0.5"
          style={{ borderColor: 'var(--border-grid)' }}
        >
          <div style={{ color: 'var(--fg-secondary)' }}>
            {stats.eig3.kind === 'all-real'
              ? 'All 3 real eigenvalues'
              : '1 real + complex conjugate pair'}
          </div>
          <div>
            λ ={' '}
            {stats.eig3.eigenvalues
              .map((ev) =>
                Math.abs(ev.im) < 1e-5
                  ? fmtNum(ev.re, 2)
                  : `${fmtNum(ev.re, 2)}${ev.im >= 0 ? '+' : ''}${fmtNum(ev.im, 2)}i`,
              )
              .join(', ')}
          </div>
        </div>
      )}
    </div>
  )
}
