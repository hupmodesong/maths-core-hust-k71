import React, { useEffect, useState } from 'react'
import { KaTeXBlock } from '../common/KaTeXBlock'
import { MathText } from '../common/MathText'

interface ScrubbableNumberInputProps {
  value: number
  onChange: (val: number) => void
  step?: number
  min?: number
  max?: number
  precision?: number
  label?: string
  latexLabel?: string
  className?: string
}

export const ScrubbableNumberInput: React.FC<ScrubbableNumberInputProps> = ({
  value,
  onChange,
  step = 0.1,
  min = -100,
  max = 100,
  precision = 2,
  label,
  latexLabel,
  className = '',
}) => {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value.toFixed(precision))

  useEffect(() => {
    if (!editing) {
      setDraft(value.toFixed(precision))
    }
  }, [value, precision, editing])

  const clamp = (v: number) => Math.max(min, Math.min(max, v))

  const commitDraft = () => {
    setEditing(false)
    const parsed = Number(draft)
    if (Number.isFinite(parsed)) {
      onChange(clamp(parsed))
    } else {
      setDraft(value.toFixed(precision))
    }
  }

  const hasLabel = Boolean(label || latexLabel)

  const numberControl = editing ? (
    <input
      type="text"
      autoFocus
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commitDraft}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          commitDraft()
        }
        if (e.key === 'Escape') {
          setEditing(false)
          setDraft(value.toFixed(precision))
        }
      }}
      className="w-14 shrink-0 px-1 py-0.5 rounded border text-right font-mono-num text-[11px] outline-none bg-black text-white"
      style={{ borderColor: '#404040' }}
    />
  ) : (
    <button
      type="button"
      onClick={() => setEditing(true)}
      className={
        hasLabel
          ? 'shrink-0 font-mono-num text-[11px] text-white hover:text-[#d4d4d4] cursor-text tabular-nums'
          : 'w-full px-1 py-0.5 rounded border text-center font-mono-num text-[11px] bg-black text-white border-[#1f1f1f] hover:border-[#404040] cursor-text transition-colors'
      }
    >
      {value.toFixed(precision)}
    </button>
  )

  // Standalone labeled parameter → clean 3B1B slider + readout
  if (label || latexLabel) {
    return (
      <div className={`space-y-0.5 ${className}`}>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] text-[#a3a3a3] truncate">
            {latexLabel ? (
              <KaTeXBlock math={latexLabel} throttleMs={0} />
            ) : (
              <MathText text={label ?? ''} />
            )}
          </span>
          {numberControl}
        </div>
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={clamp(value)}
          onChange={(e) => onChange(Number(e.target.value))}
          className="w-full"
        />
      </div>
    )
  }

  // Compact unlabeled cell (used inside ParameterPanel / MatrixEditor)
  return <div className={className}>{numberControl}</div>
}
