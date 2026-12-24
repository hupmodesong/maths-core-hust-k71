import React, { useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { KaTeXBlock } from '../common/KaTeXBlock'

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
      className="glass-panel rounded-lg border px-3 py-2 pointer-events-auto max-w-md shadow-sm"
      style={{
        borderColor: 'var(--border-grid)',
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
              borderColor: 'var(--border-grid)',
              color: 'var(--fg-secondary)',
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
          className="mt-1 pt-1 border-t text-[11px] leading-snug"
          style={{
            borderColor: 'var(--border-grid)',
            color: 'var(--fg-secondary)',
          }}
        >
          {explanation}
        </p>
      )}
    </div>
  )
}
