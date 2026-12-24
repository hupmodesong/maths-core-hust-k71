import React, { useEffect, useRef, useState } from 'react'

interface ScrubbableNumberInputProps {
  value: number
  onChange: (val: number) => void
  step?: number
  min?: number
  max?: number
  precision?: number
  label?: string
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
  className = '',
}) => {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value.toFixed(precision))
  const dragRef = useRef<{ startX: number; startVal: number; moved: boolean } | null>(
    null,
  )

  useEffect(() => {
    if (!editing) {
      setDraft(value.toFixed(precision))
    }
  }, [value, precision, editing])

  const clamp = (v: number) => Math.max(min, Math.min(max, v))

  const onPointerDown = (e: React.PointerEvent<HTMLInputElement>) => {
    if (editing) return
    dragRef.current = { startX: e.clientX, startVal: value, moved: false }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const onPointerMove = (e: React.PointerEvent<HTMLInputElement>) => {
    if (!dragRef.current) return
    const dx = e.clientX - dragRef.current.startX
    if (Math.abs(dx) > 3) dragRef.current.moved = true
    if (dragRef.current.moved) {
      const next = clamp(dragRef.current.startVal + dx * step * 0.25)
      onChange(Number(next.toFixed(precision + 1)))
    }
  }

  const finishPointer = (e: React.PointerEvent<HTMLInputElement>, allowFocusEdit: boolean) => {
    if (!dragRef.current) return
    const wasMoved = dragRef.current.moved
    dragRef.current = null
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
    if (allowFocusEdit && !wasMoved) {
      setEditing(true)
      e.currentTarget.select()
    }
  }

  const commitDraft = () => {
    setEditing(false)
    const parsed = Number(draft)
    if (Number.isFinite(parsed)) {
      onChange(clamp(parsed))
    } else {
      setDraft(value.toFixed(precision))
    }
  }

  return (
    <div className={`flex flex-col gap-0.5 ${className}`}>
      {label && (
        <span
          className="font-mono-num text-[10px]"
          style={{ color: 'var(--fg-secondary)' }}
        >
          {label}
        </span>
      )}
      <input
        type="text"
        value={editing ? draft : value.toFixed(precision)}
        onChange={(e) => setDraft(e.target.value)}
        onFocus={(e) => {
          if (!dragRef.current) {
            setEditing(true)
            e.currentTarget.select()
          }
        }}
        onBlur={commitDraft}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            commitDraft()
            e.currentTarget.blur()
          }
          if (e.key === 'Escape') {
            setEditing(false)
            setDraft(value.toFixed(precision))
            e.currentTarget.blur()
          }
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(e) => finishPointer(e, true)}
        onPointerCancel={(e) => finishPointer(e, false)}
        title="Click or Tab to type, or drag horizontally to scrub"
        className="w-full px-1.5 py-1 rounded border text-center font-mono-num text-xs outline-none transition-colors hover:border-[var(--fg-muted)]"
        style={{
          backgroundColor: 'var(--bg-canvas)',
          borderColor: editing ? 'var(--hl-sky)' : 'var(--border-grid)',
          color: 'var(--fg-primary)',
          cursor: editing ? 'text' : 'ew-resize',
        }}
      />
    </div>
  )
}
