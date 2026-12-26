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
    title: module.title,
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

  const activeTerm = spec.terms.find((t) => t.id === hoveredTermId) ?? null

  return (
    <section
      className="pb-5 border-b space-y-3"
      style={{ borderColor: '#1a1a1a' }}
      onMouseLeave={() => setHoveredTermId(null)}
    >
      <div className="text-[12px] text-[#737373]">
        {spec.title}
      </div>

      {/* Centered 3Blue1Brown display equation */}
      <div className="py-1 text-center overflow-x-auto">
        <div className="inline-block text-[1.18em] sm:text-[1.34em] leading-relaxed">
          <KaTeXBlock math={spec.fullLatex} displayMode throttleMs={0} />
        </div>
      </div>

      {/* Compact inline term pills */}
      {spec.terms.length > 0 && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-center gap-2">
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
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 leading-normal rounded-full border text-[12px] cursor-pointer transition-all duration-150"
                  style={{
                    borderColor: isSelected ? hex : '#1f1f1f',
                    backgroundColor: isSelected ? `${hex}14` : '#000000',
                    opacity: dimmed ? 0.42 : 1,
                  }}
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: hex }}
                  />
                  <span style={{ color: hex }}>
                    <KaTeXBlock
                      math={`\\textcolor{${hex}}{${term.latex}}`}
                      throttleMs={0}
                    />
                  </span>
                  <span className="text-[#d4d4d4]">{term.label}</span>
                </button>
              )
            })}
          </div>

          {activeTerm && (
            <p className="text-center text-[12.5px] text-[#a3a3a3] max-w-2xl mx-auto">
              {activeTerm.meaning}
            </p>
          )}
        </div>
      )}
    </section>
  )
}
