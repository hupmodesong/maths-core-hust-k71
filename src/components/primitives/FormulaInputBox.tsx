import React, { useMemo, useState } from 'react'
import { Pencil, Check } from 'lucide-react'
import { exprToLatex } from '../../math/calculus'
import { UI_TEXT, pickText } from '../../data/i18n'
import { useAppStore } from '../../store/useAppStore'
import { KaTeXBlock } from '../common/KaTeXBlock'

interface FormulaInputBoxProps {
  label: string
  latexPrefix?: string
  value: string
  onChange: (val: string) => void
  error?: string | null
  hint?: string
}

const MATH_CHIPS = [
  { label: 'sin', insert: 'sin(V)' },
  { label: 'cos', insert: 'cos(V)' },
  { label: 'eˣ', insert: 'exp(V)' },
  { label: 'ln', insert: 'log(V)' },
  { label: '√', insert: 'sqrt(V)' },
  { label: '|x|', insert: 'abs(V)' },
  { label: 'π', insert: 'pi' },
  { label: 'x²', insert: 'V^2' },
]

export const FormulaInputBox: React.FC<FormulaInputBoxProps> = ({
  label,
  latexPrefix,
  value,
  onChange,
  error,
  hint,
}) => {
  const language = useAppStore((s) => s.language)
  const [editing, setEditing] = useState(false)
  const cleanLabel = label.replace(/^Custom\s+/i, '')

  const primaryVar = useMemo(() => {
    const h = (hint ?? '').toLowerCase()
    if (h.startsWith('t') || latexPrefix?.includes('(t)')) return 't'
    if (h.includes('u') && h.includes('v')) return 'u'
    return 'x'
  }, [hint, latexPrefix])

  const previewTex = useMemo(() => {
    const body = exprToLatex(value)
    return latexPrefix ? `${latexPrefix} = ${body}` : body
  }, [value, latexPrefix])

  const handleInsertChip = (template: string) => {
    const token = template.replace(/V/g, primaryVar)
    const next = value.trim() ? `${value.trim()} + ${token}` : token
    onChange(next)
  }

  return (
    <div
      className="py-1.5 border-b space-y-1.5"
      style={{ borderColor: '#1a1a1a' }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] text-[#808080] truncate">{cleanLabel}</span>
        <button
          type="button"
          onClick={() => setEditing((v) => !v)}
          className="h-5 px-1.5 rounded border inline-flex items-center gap-1 text-[10px] cursor-pointer transition-colors hover:bg-[#141414]"
          style={{
            borderColor: editing ? '#58c4dd66' : '#242424',
            color: editing ? '#58c4dd' : '#9a9a9a',
            backgroundColor: editing ? '#58c4dd12' : '#000000',
          }}
        >
          {editing ? <Check className="w-2.5 h-2.5" /> : <Pencil className="w-2.5 h-2.5" />}
          <span>{pickText(editing ? UI_TEXT.doneEditing : UI_TEXT.editFormula, language)}</span>
        </button>
      </div>

      <div className="overflow-x-auto py-0.5 text-[12px]">
        <KaTeXBlock math={previewTex} throttleMs={0} />
      </div>

      {editing && (
        <div className="space-y-1.5 pt-0.5">
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            spellCheck={false}
            placeholder={`e.g. sin(${primaryVar}) + 0.2*${primaryVar}^2`}
            className="w-full px-2 py-1 rounded border bg-[#060606] font-mono-num text-[11px] text-white outline-none focus:border-[#58c4dd]"
            style={{ borderColor: error ? '#fc6255' : '#2a2a2a' }}
          />
          <div className="flex flex-wrap gap-1">
            {MATH_CHIPS.map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => handleInsertChip(chip.insert)}
                className="px-1.5 py-0.5 rounded border border-[#242424] bg-[#090909] font-mono-num text-[9.5px] text-[#c4c4c4] hover:text-white hover:border-[#58c4dd66] cursor-pointer transition-colors"
              >
                {chip.label === '|x|' ? `|${primaryVar}|` : chip.label === 'x²' ? `${primaryVar}²` : chip.label}
              </button>
            ))}
          </div>
          {hint && !error && (
            <div className="text-[10px] font-mono-num text-[#737373]">{hint}</div>
          )}
        </div>
      )}

      {error && (
        <div className="text-[10px] leading-snug text-[#fc6255]">{error}</div>
      )}
    </div>
  )
}
