import React, { useEffect, useMemo, useRef } from 'react'
import { CheckCircle2, X } from 'lucide-react'
import {
  MANIM_HEX,
  type FormulaAnatomySpec,
  type MathModuleContract,
} from '../../types/curriculum'
import { getFormulaAnatomyForModule } from '../../data/formulaAnatomies'
import { UI_TEXT } from '../../data/i18n'
import { useAppStore } from '../../store/useAppStore'
import { KaTeXBlock } from '../common/KaTeXBlock'
import { MathText } from '../common/MathText'

interface FormulaAnatomyBarProps {
  module: MathModuleContract
}

function escapeLatexText(text: string): string {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\\/g, '')
    .replace(/([{}%$&#_])/g, '\\$1')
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
      latex: g.symbol ?? `\\text{${escapeLatexText(g.term.split(' ')[0])}}`,
      color: palette[idx % palette.length],
      label: g.term,
      meaning: g.plainEnglish,
    })),
  }
}

export const FormulaAnatomyBar: React.FC<FormulaAnatomyBarProps> = ({ module }) => {
  const hoveredTermId = useAppStore((s) => s.hoveredTermId)
  const setHoveredTermId = useAppStore((s) => s.setHoveredTermId)
  const masteredFormulaIds = useAppStore((s) => s.masteredFormulaIds)
  const markFormulaMastered = useAppStore((s) => s.markFormulaMastered)
  const isMastered = Boolean(masteredFormulaIds[module.id])
  const barRef = useRef<HTMLElement | null>(null)

  const spec = useMemo<FormulaAnatomySpec>(() => {
    return (
      module.formulaAnatomy ??
      getFormulaAnatomyForModule(module.id) ??
      buildFallbackAnatomy(module)
    )
  }, [module])

  const activeTerm = spec.terms.find((t) => t.id === hoveredTermId) ?? null

  useEffect(() => {
    if (!hoveredTermId) return
    const onPointerDown = (e: PointerEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setHoveredTermId(null)
      }
    }
    window.addEventListener('pointerdown', onPointerDown)
    return () => window.removeEventListener('pointerdown', onPointerDown)
  }, [hoveredTermId, setHoveredTermId])

  return (
    <section
      ref={barRef}
      className="relative px-3 sm:px-4 py-1.5 border-b shrink-0 bg-[#050505]"
      style={{ borderColor: '#1a1a1a' }}
      onMouseLeave={() => setHoveredTermId(null)}
    >
      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
        {/* Compact display equation with subtle right-edge fade cue */}
        <div className="relative max-w-full min-w-0">
          <div className="no-scrollbar overflow-x-auto max-w-full text-[0.98em] sm:text-[1.06em] leading-normal py-0.5 pr-4">
            <KaTeXBlock math={spec.fullLatex} displayMode throttleMs={0} />
          </div>
          <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-5 bg-gradient-to-l from-[#050505] to-transparent sm:hidden" />
        </div>

        {/* Pure-symbol inline color-coded pills (intentional Formula Anatomy links) */}
        {spec.terms.length > 0 && (
          <div
            className="flex flex-wrap items-center justify-center gap-1"
            title={UI_TEXT.hoverToHighlight}
          >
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
                  className="anatomy-pill inline-flex items-center gap-1.5 px-2 py-0.5 leading-snug rounded-full border text-[11.5px] cursor-pointer transition-all duration-150"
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

        {/* Monochrome formula mastery toggle */}
        <button
          type="button"
          onClick={() => markFormulaMastered(module.id, !isMastered)}
          title={isMastered ? UI_TEXT.masteredLabel : UI_TEXT.markMastered}
          className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11.5px] cursor-pointer transition-colors shrink-0"
          style={{
            borderColor: isMastered ? '#ffffff' : '#242424',
            backgroundColor: isMastered ? '#ffffff' : '#050505',
            color: isMastered ? '#000000' : '#8a8a8a',
          }}
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span className="hidden md:inline font-medium">
            {isMastered ? UI_TEXT.masteredLabel : UI_TEXT.markMastered}
          </span>
        </button>
      </div>

      {/* Zero-shift floating meaning tooltip (tap-outside or X dismisses on touch) */}
      {activeTerm && (
        <div className="pointer-events-auto absolute left-1/2 -translate-x-1/2 top-full mt-1.5 z-40 w-[min(calc(100%-24px),38rem)] flex justify-center">
          <div
            className="rounded-md border px-3.5 py-2 pr-8 text-[13px] leading-snug text-[#e5e5e5] shadow-xl text-center backdrop-blur-md anim-panel-reveal relative"
            style={{
              backgroundColor: 'rgba(6, 6, 6, 0.96)',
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
              <MathText text={activeTerm.meaning} />
            </span>
            {activeTerm.visualHint && (
              <span className="text-[#a3a3a3] ml-1.5">
                — <MathText text={activeTerm.visualHint} />
              </span>
            )}
            <button
              type="button"
              onClick={() => setHoveredTermId(null)}
              aria-label="Close definition"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 h-6 w-6 rounded flex items-center justify-center text-[#8a8a8a] hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
