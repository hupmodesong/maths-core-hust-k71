import React, { useMemo } from 'react'
import { CheckCircle2 } from 'lucide-react'
import {
  MANIM_HEX,
  type FormulaAnatomySpec,
  type MathModuleContract,
} from '../../types/curriculum'
import { getFormulaAnatomyForModule } from '../../data/formulaAnatomies'
import { UI_TEXT, pickText } from '../../data/i18n'
import { getGlossaryMeaning } from '../../data/viTranslations'
import { useAppStore } from '../../store/useAppStore'
import { KaTeXBlock } from '../common/KaTeXBlock'
import { MathText } from '../common/MathText'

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
  const language = useAppStore((s) => s.language)
  const masteredFormulaIds = useAppStore((s) => s.masteredFormulaIds)
  const markFormulaMastered = useAppStore((s) => s.markFormulaMastered)
  const isMastered = Boolean(masteredFormulaIds[module.id])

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
      className="relative px-3 sm:px-4 py-2 border-b shrink-0 bg-gradient-to-b from-[#070707] to-black"
      style={{ borderColor: '#1a1a1a' }}
      onMouseLeave={() => setHoveredTermId(null)}
    >
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
        {/* Compact display equation */}
        <div className="no-scrollbar overflow-x-auto max-w-full text-[1.0em] sm:text-[1.08em] leading-normal py-0.5">
          <KaTeXBlock math={spec.fullLatex} displayMode throttleMs={0} />
        </div>

        {/* Pure-symbol inline color-coded pills */}
        {spec.terms.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-1" title={pickText(UI_TEXT.hoverToHighlight, language)}>
            {spec.terms.map((term) => {
              const hex = MANIM_HEX[term.color]
              const isSelected = hoveredTermId === term.id
              const dimmed = hoveredTermId !== null && !isSelected

              return (
                <button
                  key={term.id}
                  type="button"
                  title={term.label}
                  aria-label={term.label}
                  onMouseEnter={() => setHoveredTermId(term.id)}
                  onClick={() => setHoveredTermId(isSelected ? null : term.id)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 leading-snug rounded-full border text-[11px] cursor-pointer transition-all duration-150"
                  style={{
                    borderColor: isSelected ? hex : '#242424',
                    backgroundColor: isSelected ? `${hex}1a` : '#050505',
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
                </button>
              )
            })}
          </div>
        )}

        {/* Formula mastery toggle */}
        <button
          type="button"
          onClick={() => markFormulaMastered(module.id, !isMastered)}
          title={pickText(isMastered ? UI_TEXT.masteredLabel : UI_TEXT.markMastered, language)}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10.5px] cursor-pointer transition-colors shrink-0"
          style={{
            borderColor: isMastered ? '#83C16766' : '#242424',
            backgroundColor: isMastered ? '#83C16718' : '#050505',
            color: isMastered ? '#83C167' : '#808080',
          }}
        >
          <CheckCircle2 className="w-3 h-3" />
          <span className="hidden md:inline">
            {pickText(isMastered ? UI_TEXT.masteredLabel : UI_TEXT.markMastered, language)}
          </span>
        </button>
      </div>

      {/* Zero-shift floating meaning tooltip */}
      {activeTerm && (
        <div className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-full mt-1.5 z-30 w-[min(calc(100%-24px),36rem)] flex justify-center">
          <div
            className="rounded-md border px-3 py-1.5 text-[11.5px] leading-snug text-[#d4d4d4] shadow-xl text-center backdrop-blur-md anim-panel-reveal"
            style={{
              backgroundColor: 'rgba(6, 6, 6, 0.94)',
              borderColor: `${MANIM_HEX[activeTerm.color]}66`,
            }}
          >
            <strong
              className="mr-1.5"
              style={{ color: MANIM_HEX[activeTerm.color] }}
            >
              <MathText text={activeTerm.label} />:
            </strong>
            <span>
              <MathText text={getGlossaryMeaning(activeTerm.label, activeTerm.meaning, language)} />
            </span>
            {activeTerm.visualHint && (
              <span className="text-[#a3a3a3] ml-1.5">
                — <MathText text={activeTerm.visualHint} />
              </span>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
