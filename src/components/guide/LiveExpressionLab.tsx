import React, { useEffect, useMemo, useState } from 'react'
import { Check, Play } from 'lucide-react'
import { exprToLatex } from '../../math/calculus'
import { getLiveExpressionConfig } from '../../modules/liveExpressionBridge'
import { KaTeXBlock } from '../common/KaTeXBlock'

interface LiveExpressionLabProps {
  moduleId: string
}

export const LiveExpressionLab: React.FC<LiveExpressionLabProps> = ({
  moduleId,
}) => {
  const config = getLiveExpressionConfig(moduleId)
  const [draft, setDraft] = useState(() => config?.getCurrentExpr() ?? '')
  const [status, setStatus] = useState<{
    kind: 'ok' | 'err'
    message: string
  } | null>(null)

  useEffect(() => {
    const cfg = getLiveExpressionConfig(moduleId)
    setDraft(cfg?.getCurrentExpr() ?? '')
    setStatus(null)
  }, [moduleId])

  const previewTex = useMemo(() => {
    if (!config) return ''
    return `${config.latexPrefix} = ${exprToLatex(draft)}`
  }, [config, draft])

  if (!config) return null

  const apply = (expr: string) => {
    const res = config.applyExpr(expr)
    if (res.ok) {
      setDraft(expr)
      setStatus({ kind: 'ok', message: 'Plotted on canvas!' })
    } else {
      setStatus({
        kind: 'err',
        message: res.error ?? 'Check syntax and try again.',
      })
    }
  }

  return (
    <section
      className="pt-4 border-t space-y-2.5"
      style={{ borderColor: 'var(--border-grid)' }}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className="text-xs font-semibold"
          style={{ color: 'var(--hl-amber)' }}
        >
          Try Your Own Formula
        </span>
        <span className="text-[11px]" style={{ color: 'var(--fg-muted)' }}>
          {config.varHint}
        </span>
      </div>

      <div className="flex items-center gap-1.5">
        <input
          type="text"
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value)
            if (status) setStatus(null)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') apply(draft)
          }}
          placeholder="Type math expression..."
          className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border font-mono-num text-xs outline-none transition-colors hover:border-[var(--fg-muted)] focus:border-[var(--hl-sky)]"
          style={{
            backgroundColor: 'var(--bg-canvas)',
            borderColor:
              status?.kind === 'err' ? 'var(--hl-rose)' : 'var(--border-grid)',
            color: 'var(--fg-primary)',
          }}
        />
        <button
          type="button"
          onClick={() => apply(draft)}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 cursor-pointer"
          style={{
            backgroundColor: 'var(--hl-amber)',
            color: 'var(--hl-on-accent)',
          }}
        >
          <Play className="w-3 h-3" />
          <span>Plot</span>
        </button>
      </div>

      <div
        className="px-2.5 py-1.5 rounded-lg overflow-x-auto"
        style={{ backgroundColor: 'var(--bg-canvas)' }}
      >
        <KaTeXBlock math={previewTex} />
      </div>

      <div className="flex flex-wrap gap-1.5">
        {config.suggestions.map((sug) => (
          <button
            key={sug.expr}
            type="button"
            onClick={() => apply(sug.expr)}
            className="font-mono-num text-[11px] px-2 py-0.5 rounded-md cursor-pointer hover:bg-[var(--bg-hover)] transition-colors"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              color: 'var(--fg-secondary)',
            }}
          >
            {sug.label}
          </button>
        ))}
      </div>

      {status && (
        <div
          className="flex items-center gap-1.5 text-xs"
          style={{
            color: status.kind === 'ok' ? 'var(--hl-emerald)' : 'var(--hl-rose)',
          }}
        >
          {status.kind === 'ok' && <Check className="w-3.5 h-3.5 shrink-0" />}
          <span>{status.message}</span>
        </div>
      )}
    </section>
  )
}
