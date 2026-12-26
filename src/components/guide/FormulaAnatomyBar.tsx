import React, { useMemo } from 'react'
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

  const spec = useMemo<FormulaAnatomySpec>(() => {
    return (
      module.formulaAnatomy ??
      getFormulaAnatomyForModule(module.id) ??
      buildFallbackAnatomy(module)
    )
  }, [module])

  return (
    <section
      className="rounded-xl border px-4 sm:px-6 py-5 space-y-4"
      style={{
        backgroundColor: '#000000',
        borderColor: '#1f1f1f',
      }}
      onMouseLeave={() => setHoveredTermId(null)}
    >
      {/* Eyebrow */}
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono-num text-[10px] uppercase tracking-[0.16em] text-[#666666]">
          {spec.title}
        </span>
        {spec.terms.length > 0 && (
          <span className="font-mono-num text-[10px] text-[#555555] hidden sm:inline">
            Click a symbol to spotlight it below
          </span>
        )}
      </div>

      {/* Centered 3Blue1Brown Display Equation */}
      <div className="py-2 text-center overflow-x-auto">
        <div className="inline-block text-[1.18em] sm:text-[1.34em] leading-relaxed">
          <KaTeXBlock math={spec.fullLatex} displayMode throttleMs={0} />
        </div>
      </div>

      {/* Always-Visible Term Identification Legend */}
      {spec.terms.length > 0 && (
        <div
          className={`grid gap-2 pt-1 ${
            spec.terms.length <= 2
              ? 'grid-cols-1 sm:grid-cols-2'
              : spec.terms.length === 4
                ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
                : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
          }`}
        >
          {spec.terms.map((term) => {
            const hex = MANIM_HEX[term.color]
            const isSelected = hoveredTermId === term.id
            const dimmed = hoveredTermId !== null && !isSelected

            return (
              <button
                key={term.id}
                type="button"
                onMouseEnter={() => setHoveredTermId(term.id)}
                onClick={() => setHoveredTermId(isSelected ? null : term.id)}
                className="text-left rounded-lg border px-3 py-2.5 space-y-1 cursor-pointer transition-all duration-150"
                style={{
                  borderColor: isSelected ? hex : '#1f1f1f',
                  backgroundColor: isSelected ? `${hex}14` : '#050505',
                  opacity: dimmed ? 0.42 : 1,
                }}
              >
                <div className="flex items-center gap-2">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: hex }}
                  />
                  <span className="text-[12.5px]" style={{ color: hex }}>
                    <KaTeXBlock
                      math={`\\textcolor{${hex}}{${term.latex}}`}
                      throttleMs={0}
                    />
                  </span>
                  <span className="text-[12px] font-medium text-white truncate">
                    {term.label}
                  </span>
                </div>
                <p className="text-[11.5px] text-[#a3a3a3] leading-snug pl-4">
                  {term.meaning}
                </p>
              </button>
            )
          })}
        </div>
      )}
    </section>
  )
}
