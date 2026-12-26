import React, { useMemo, useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import {
  MANIM_HEX,
  type FormulaAnatomySpec,
  type MathModuleContract,
} from '../../types/curriculum'
import { getFormulaAnatomyForModule } from '../../data/formulaAnatomies'
import { useAppStore } from '../../store/useAppStore'
import { KaTeXBlock } from '../common/KaTeXBlock'

interface FormulaAnatomyBarProps {
  module: MathModuleContract
}

function buildFallbackAnatomy(module: MathModuleContract): FormulaAnatomySpec {
  const palette: Array<'blue' | 'yellow' | 'green' | 'red' | 'purple' | 'teal'> = [
    'blue',
    'yellow',
    'green',
    'red',
    'purple',
    'teal',
  ]
  return {
    title: `${module.title} — Key Equation`,
    fullLatex: module.theoryLatex[0] ?? '',
    terms: module.glossary.slice(0, 5).map((g, idx) => ({
      id: `${module.id}-term-${idx}`,
      latex: g.symbol ?? g.term.split(' ')[0],
      color: palette[idx % palette.length],
      label: g.term,
      meaning: g.plainEnglish,
    })),
  }
}

export const FormulaAnatomyBar: React.FC<FormulaAnatomyBarProps> = ({ module }) => {
  const hoveredTermId = useAppStore((s) => s.hoveredTermId)
  const setHoveredTermId = useAppStore((s) => s.setHoveredTermId)
  const theme = useAppStore((s) => s.theme)
  const [expanded, setExpanded] = useState(true)

  const spec = useMemo<FormulaAnatomySpec>(() => {
    return (
      module.formulaAnatomy ??
      getFormulaAnatomyForModule(module.id) ??
      buildFallbackAnatomy(module)
    )
  }, [module])

  const activeTerm = useMemo(
    () => spec.terms.find((t) => t.id === hoveredTermId) ?? null,
    [spec.terms, hoveredTermId],
  )

  // Map Manim colors to slightly deeper readable equivalents in light mode
  const termHex = (color: keyof typeof MANIM_HEX) => {
    if (theme === 'dark') return MANIM_HEX[color]
    const map: Record<keyof typeof MANIM_HEX, string> = {
      blue: '#0284c7',
      yellow: '#b45309',
      green: '#15803d',
      red: '#dc2626',
      purple: '#7e22ce',
      teal: '#0f766e',
    }
    return map[color]
  }

  return (
    <section
      className="rounded-xl border transition-colors"
      style={{
        backgroundColor: 'var(--bg-panel)',
        borderColor: 'var(--border-grid)',
      }}
      onMouseLeave={() => setHoveredTermId(null)}
    >
      {/* Compact Header Strip */}
      <div className="flex items-center justify-between gap-3 px-3.5 py-2">
        <div className="flex items-center gap-3 min-w-0 flex-1 overflow-x-auto">
          <span
            className="font-mono-num text-[10px] uppercase tracking-[0.14em] shrink-0"
            style={{ color: 'var(--fg-muted)' }}
          >
            {spec.title}
          </span>
          {!expanded && (
            <div className="truncate text-[0.95em] max-w-[60vw]">
              <KaTeXBlock math={spec.fullLatex} throttleMs={0} />
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {expanded && (
            <span
              className="font-mono-num text-[10px] hidden md:inline"
              style={{ color: 'var(--fg-muted)' }}
            >
              Hover or click a term
            </span>
          )}
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md border font-mono-num text-[10px] cursor-pointer transition-colors hover:bg-[var(--bg-hover)]"
            style={{
              borderColor: 'var(--border-grid)',
              color: 'var(--fg-secondary)',
            }}
            aria-label={expanded ? 'Collapse formula anatomy' : 'Expand formula anatomy'}
          >
            <span>{expanded ? 'Compact' : 'Anatomy'}</span>
            {expanded ? (
              <ChevronUp className="w-3 h-3" />
            ) : (
              <ChevronDown className="w-3 h-3" />
            )}
          </button>
        </div>
      </div>

      {expanded && (
        <div
          className="px-3.5 pb-3 pt-1 border-t space-y-2.5"
          style={{ borderColor: 'var(--border-grid)' }}
        >
          {/* Main Formula + Compact Pills Row */}
          <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2.5">
            <div
              className="overflow-x-auto py-0.5 text-[1.02em] sm:text-[1.12em]"
              style={{
                backgroundColor: theme === 'light' ? 'transparent' : undefined,
              }}
            >
              <KaTeXBlock math={spec.fullLatex} displayMode={false} throttleMs={0} />
            </div>

            {spec.terms.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {spec.terms.map((term) => {
                  const hex = termHex(term.color)
                  const isSelected = hoveredTermId === term.id
                  const dimmed = hoveredTermId !== null && !isSelected

                  return (
                    <button
                      key={term.id}
                      type="button"
                      onMouseEnter={() => setHoveredTermId(term.id)}
                      onClick={() => setHoveredTermId(isSelected ? null : term.id)}
                      className="px-2 py-0.5 rounded-md border flex items-center gap-1.5 cursor-pointer transition-all duration-150"
                      style={{
                        borderColor: isSelected ? hex : 'var(--border-grid)',
                        backgroundColor: isSelected ? `${hex}1c` : 'var(--bg-elevated)',
                        opacity: dimmed ? 0.48 : 1,
                      }}
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: hex }}
                      />
                      <span className="text-[11px]" style={{ color: hex }}>
                        <KaTeXBlock
                          math={`\\textcolor{${hex}}{${term.latex}}`}
                          throttleMs={0}
                        />
                      </span>
                      <span
                        className="text-[10.5px] font-medium whitespace-nowrap"
                        style={{ color: 'var(--fg-secondary)' }}
                      >
                        {term.label}
                      </span>
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* Active Term Meaning Banner */}
          {activeTerm && (
            <div
              className="px-3 py-1.5 rounded-lg border text-[12px] leading-snug"
              style={{
                borderColor: `${termHex(activeTerm.color)}66`,
                backgroundColor: `${termHex(activeTerm.color)}14`,
                color: 'var(--fg-primary)',
              }}
            >
              <strong
                className="font-semibold mr-1.5"
                style={{ color: termHex(activeTerm.color) }}
              >
                {activeTerm.label}:
              </strong>
              <span>{activeTerm.meaning}</span>
              {activeTerm.visualHint && (
                <span className="ml-1.5" style={{ color: 'var(--fg-secondary)' }}>
                  — {activeTerm.visualHint}
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  )
}
