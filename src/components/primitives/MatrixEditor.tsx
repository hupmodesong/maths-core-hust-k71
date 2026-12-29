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
import { KaTeXBlock } from '../common/KaTeXBlock'
import { MathText } from '../common/MathText'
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
      className="rounded border p-2 space-y-1.5"
      style={{
        backgroundColor: 'var(--bg-canvas)',
        borderColor: 'var(--border-grid)',
      }}
    >
      <div className="flex items-center justify-between">
        <span
          className="text-[11px]"
          style={{ color: 'var(--fg-secondary)' }}
        >
          <MathText text={title} />
        </span>
        <span
          className="text-[10.5px]"
          style={{ color: 'var(--fg-muted)' }}
        >
          <KaTeXBlock math={`${n}\\times ${n}`} throttleMs={0} />
        </span>
      </div>

      <div
        className="grid gap-1"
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
        className="grid grid-cols-2 gap-x-2 gap-y-1 pt-1.5 border-t text-[10.5px]"
        style={{ borderColor: 'var(--border-grid)' }}
      >
        <div className="flex items-center justify-between gap-1">
          <span style={{ color: 'var(--fg-muted)' }}>
            <KaTeXBlock math={'\\det'} throttleMs={0} />
          </span>
          <span className="font-mono-num">{fmtNum(stats.det, 2)}</span>
        </div>
        <div className="flex items-center justify-between gap-1">
          <span style={{ color: 'var(--fg-muted)' }}>
            <KaTeXBlock math={'\\operatorname{tr}'} throttleMs={0} />
          </span>
          <span className="font-mono-num">{fmtNum(stats.tr, 2)}</span>
        </div>
        <div className="flex items-center justify-between gap-1">
          <span style={{ color: 'var(--fg-muted)' }}>
            <KaTeXBlock math={'\\operatorname{rank}'} throttleMs={0} />
          </span>
          <span className="font-mono-num">{stats.r.rank}</span>
        </div>
        <div className="flex items-center justify-between gap-1">
          <span style={{ color: 'var(--fg-muted)' }}>
            <KaTeXBlock math={'\\operatorname{null}'} throttleMs={0} />
          </span>
          <span className="font-mono-num">{stats.r.nullity}</span>
        </div>
      </div>

      {showEigen && stats.eig2 && (
        <div
          className="pt-1.5 border-t text-[10.5px] space-y-0.5"
          style={{ borderColor: 'var(--border-grid)' }}
        >
          <div style={{ color: 'var(--fg-secondary)' }}>
            <MathText text={stats.eig2.summary} />
          </div>
          <div className="overflow-x-auto">
            <KaTeXBlock
              math={`\\lambda = ${stats.eig2.eigenvalues
                .map((ev) =>
                  Math.abs(ev.im) < 1e-6
                    ? fmtNum(ev.re, 2)
                    : `${fmtNum(ev.re, 2)}${ev.im >= 0 ? '+' : ''}${fmtNum(ev.im, 2)}i`,
                )
                .join(',\\; ')}`}
              throttleMs={0}
            />
          </div>
        </div>
      )}

      {showEigen && stats.eig3 && (
        <div
          className="pt-1.5 border-t text-[10.5px] space-y-0.5"
          style={{ borderColor: 'var(--border-grid)' }}
        >
          <div style={{ color: 'var(--fg-secondary)' }}>
            {stats.eig3.kind === 'all-real'
              ? 'All 3 real eigenvalues'
              : '1 real + complex conjugate pair'}
          </div>
          <div className="overflow-x-auto">
            <KaTeXBlock
              math={`\\lambda = ${stats.eig3.eigenvalues
                .map((ev) =>
                  Math.abs(ev.im) < 1e-5
                    ? fmtNum(ev.re, 2)
                    : `${fmtNum(ev.re, 2)}${ev.im >= 0 ? '+' : ''}${fmtNum(ev.im, 2)}i`,
                )
                .join(',\\; ')}`}
              throttleMs={0}
            />
          </div>
        </div>
      )}
    </div>
  )
}
