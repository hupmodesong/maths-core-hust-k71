import React, { useMemo } from 'react'
import { exprToLatex } from '../../math/calculus'
import { KaTeXBlock } from '../common/KaTeXBlock'

interface FormulaInputBoxProps {
  label: string
  latexPrefix?: string
  value: string
  onChange: (val: string) => void
  error?: string | null
  hint?: string
}

export const FormulaInputBox: React.FC<FormulaInputBoxProps> = ({
  label,
  latexPrefix,
  value,
  onChange,
  error,
  hint,
}) => {
  const previewTex = useMemo(() => {
    const body = exprToLatex(value)
    return latexPrefix ? `${latexPrefix} = ${body}` : body
  }, [value, latexPrefix])

  return (
    <div
      className="rounded-md border p-2.5 space-y-1.5"
      style={{
        backgroundColor: 'var(--bg-canvas)',
        borderColor: 'var(--border-grid)',
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className="font-mono-num text-[10px] uppercase"
          style={{ color: 'var(--hl-sky)' }}
        >
          {label}
        </span>
        {hint && (
          <span
            className="font-mono-num text-[9px]"
            style={{ color: 'var(--fg-muted)' }}
          >
            {hint}
          </span>
        )}
      </div>

      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-2 py-1 rounded border font-mono-num text-xs outline-none transition-colors hover:border-[var(--fg-muted)] focus:border-[var(--hl-sky)]"
        style={{
          backgroundColor: 'var(--bg-panel)',
          borderColor: error ? 'var(--hl-rose)' : 'var(--border-grid)',
          color: 'var(--fg-primary)',
        }}
      />

      <div
        className="px-2 py-1 rounded border overflow-x-auto"
        style={{
          backgroundColor: 'var(--bg-panel)',
          borderColor: 'var(--border-grid)',
        }}
      >
        <KaTeXBlock math={previewTex} />
      </div>

      {error && (
        <div
          className="font-mono-num text-[10px]"
          style={{ color: 'var(--hl-rose)' }}
        >
          Syntax pending (last valid plot active): {error}
        </div>
      )}
    </div>
  )
}
