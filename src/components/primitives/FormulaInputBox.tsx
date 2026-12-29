import React, { useMemo, useState } from 'react'
import { Pencil, Check } from 'lucide-react'
import { exprToLatex } from '../../math/calculus'
import { UI_TEXT, pickText } from '../../data/i18n'
import { useAppStore } from '../../store/useAppStore'
import { KaTeXBlock } from '../common/KaTeXBlock'
import { MathText } from '../common/MathText'

interface FormulaInputBoxProps {
  label: string
  latexPrefix?: string
  value: string
  onChange: (val: string) => void
  error?: string | null
  hint?: string
}

const MATH_CHIPS = [
  { id: 'sin', latex: '\\sin', insert: 'sin(V)' },
  { id: 'cos', latex: '\\cos', insert: 'cos(V)' },
  { id: 'exp', latex: 'e^{V}', insert: 'exp(V)' },
  { id: 'ln', latex: '\\ln', insert: 'log(V)' },
  { id: 'sqrt', latex: '\\sqrt{\\;\\;}', insert: 'sqrt(V)' },
  { id: 'abs', latex: '|V|', insert: 'abs(V)' },
  { id: 'pi', latex: '\\pi', insert: 'pi' },
  { id: 'sq', latex: 'V^2', insert: 'V^2' },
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
        <span className="text-[11px] text-[#808080] truncate">
          <MathText text={cleanLabel} />
        </span>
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
                key={chip.id}
                type="button"
                onClick={() => handleInsertChip(chip.insert)}
                className="px-1.5 py-0.5 rounded border border-[#242424] bg-[#090909] text-[10.5px] text-[#e5e5e5] hover:text-white hover:border-[#58c4dd66] cursor-pointer transition-colors"
              >
                <KaTeXBlock math={chip.latex.replace(/V/g, primaryVar)} throttleMs={0} />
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
