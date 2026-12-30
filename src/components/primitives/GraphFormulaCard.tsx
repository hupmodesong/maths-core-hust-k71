import React, { useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { KaTeXBlock } from '../common/KaTeXBlock'
import { MathText } from '../common/MathText'

interface GraphFormulaCardProps {
  latex: string
  explanation?: string
}

export const GraphFormulaCard: React.FC<GraphFormulaCardProps> = ({
  latex,
  explanation,
}) => {
  const [collapsed, setCollapsed] = useState(true)

  return (
    <div
      className="glass-panel rounded border px-2.5 py-1.5 pointer-events-auto max-w-md"
      style={{
        backgroundColor: 'rgba(0, 0, 0, 0.86)',
        borderColor: '#1f1f1f',
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="overflow-x-auto min-w-0">
          <KaTeXBlock math={latex} />
        </div>
        {explanation && (
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            title={collapsed ? 'Show formula explanation' : 'Hide explanation'}
            className="p-0.5 rounded border shrink-0 cursor-pointer hover:bg-[var(--bg-hover)] transition-colors"
            style={{
              borderColor: '#1f1f1f',
              color: '#a3a3a3',
            }}
          >
            {collapsed ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronUp className="w-3.5 h-3.5" />
            )}
          </button>
        )}
      </div>

      {explanation && !collapsed && (
        <p
          className="mt-1.5 pt-1.5 border-t text-[12.5px] leading-snug"
          style={{
            borderColor: '#1f1f1f',
            color: '#b3b3b3',
          }}
        >
          <MathText text={explanation} />
        </p>
      )}
    </div>
  )
}
