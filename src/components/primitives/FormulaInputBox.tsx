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
}) => {
  const cleanLabel = label.replace(/^Custom\s+/i, '')
  const previewTex = useMemo(() => {
    const body = exprToLatex(value)
    return latexPrefix ? `${latexPrefix} = ${body}` : body
  }, [value, latexPrefix])

  return (
    <div
      className="py-2 border-b space-y-1"
      style={{ borderColor: '#1a1a1a' }}
    >
      <span className="block text-[11.5px] text-[#737373]">
        {cleanLabel}
      </span>
      <div className="overflow-x-auto py-0.5 text-[13px]">
        <KaTeXBlock math={previewTex} throttleMs={0} />
      </div>
    </div>
  )
}
