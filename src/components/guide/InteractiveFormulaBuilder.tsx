import React, { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  Award,
  CheckCircle2,
  HelpCircle,
  RotateCcw,
  XCircle,
} from 'lucide-react'
import type { FormulaBuilderSpec, FormulaSlotOption } from '../../types/curriculum'
import { useAppStore } from '../../store/useAppStore'
import { KaTeXBlock } from '../common/KaTeXBlock'
import { ConceptDiagram } from './ConceptDiagram'

interface InteractiveFormulaBuilderProps {
  moduleId: string
  spec: FormulaBuilderSpec
  onExploreControls: () => void
}

function deterministicSortOptions(
  slotId: string,
  options: FormulaSlotOption[],
): FormulaSlotOption[] {
  const score = (id: string) => {
    const key = `${slotId}:${id}`
    let h = 2166136261
    for (let i = 0; i < key.length; i++) {
      h ^= key.charCodeAt(i)
      h = Math.imul(h, 16777619)
    }
    return h >>> 0
  }
  return [...options].sort((a, b) => score(a.id) - score(b.id))
}

export const InteractiveFormulaBuilder: React.FC<
  InteractiveFormulaBuilderProps
> = ({ moduleId, spec, onExploreControls }) => {
  const { theme, masteredFormulaIds, markFormulaMastered } = useAppStore()
  const isMastered = !!masteredFormulaIds[moduleId]

  const [assembledIds, setAssembledIds] = useState<string[]>(() =>
    isMastered
      ? spec.slots.map((s) => s.options.find((o) => o.correct)?.id ?? '')
      : [],
  )
  const [triedWrongIds, setTriedWrongIds] = useState<Record<string, boolean>>({})
  const [feedback, setFeedback] = useState<{
    kind: 'correct' | 'wrong'
    text: string
  } | null>(null)
  const [hintOpen, setHintOpen] = useState(false)

  useEffect(() => {
    const masteredNow = !!useAppStore.getState().masteredFormulaIds[moduleId]
    setAssembledIds(
      masteredNow
        ? spec.slots.map((s) => s.options.find((o) => o.correct)?.id ?? '')
        : [],
    )
    setTriedWrongIds({})
    setFeedback(null)
    setHintOpen(false)
  }, [moduleId, spec])

  const activeIdx = assembledIds.length
  const isComplete = activeIdx >= spec.slots.length
  const activeSlot = !isComplete ? spec.slots[activeIdx] : null

  const sortedOptions = useMemo(() => {
    if (!activeSlot) return []
    return deterministicSortOptions(activeSlot.id, activeSlot.options)
  }, [activeSlot])

  const assembledLatex = useMemo(() => {
    const activeColor = theme === 'light' ? '#0284c7' : '#38bdf8'
    const parts: string[] = []
    if (spec.prefixLatex) parts.push(spec.prefixLatex)

    spec.slots.forEach((slot, idx) => {
      const chosenId = assembledIds[idx]
      const chosenOpt = chosenId
        ? slot.options.find((o) => o.id === chosenId)
        : undefined
      const piece = chosenOpt
        ? chosenOpt.latex
        : idx === activeIdx
          ? `\\color{${activeColor}}{\\boxed{\\text{?}}}`
          : '\\color{#64748b}{\\square}'
      parts.push(`${slot.beforeLatex ?? ''}${piece}${slot.afterLatex ?? ''}`)
    })

    if (spec.suffixLatex) parts.push(spec.suffixLatex)
    return parts.join(' ')
  }, [spec, assembledIds, activeIdx, theme])

  const handlePickOption = (opt: FormulaSlotOption) => {
    if (!activeSlot) return
    if (opt.correct) {
      const nextAssembled = [...assembledIds, opt.id]
      setAssembledIds(nextAssembled)
      setTriedWrongIds({})
      setHintOpen(false)
      setFeedback({ kind: 'correct', text: opt.feedback })
      if (nextAssembled.length >= spec.slots.length) {
        markFormulaMastered(moduleId, true)
      }
    } else {
      setTriedWrongIds((prev) => ({ ...prev, [opt.id]: true }))
      setFeedback({ kind: 'wrong', text: opt.feedback })
    }
  }

  const handleRebuild = () => {
    setAssembledIds([])
    setTriedWrongIds({})
    setFeedback(null)
    setHintOpen(false)
  }

  return (
    <div className="space-y-3">
      {/* Header + Counter */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div
            className="text-[11px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--hl-sky)' }}
          >
            Build the Formula
          </div>
          <div className="text-[13px] font-semibold mt-0.5 leading-snug">
            {spec.title}
          </div>
          <p
            className="text-xs leading-snug mt-0.5"
            style={{ color: 'var(--fg-secondary)' }}
          >
            {spec.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isMastered && (
            <span
              className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full"
              style={{
                backgroundColor: 'var(--hl-emerald-soft)',
                color: 'var(--hl-emerald)',
              }}
            >
              <Award className="w-3 h-3" />
              Mastered
            </span>
          )}
          <span
            className="font-mono-num text-[11px]"
            style={{
              color: isComplete ? 'var(--hl-emerald)' : 'var(--fg-muted)',
            }}
          >
            {Math.min(assembledIds.length, spec.slots.length)}/{spec.slots.length}
          </span>
        </div>
      </div>

      {/* Visual Geometric Schematic synchronized to active step */}
      <div
        className="rounded-lg border overflow-hidden"
        style={{
          backgroundColor: 'var(--bg-canvas)',
          borderColor: 'var(--border-grid)',
        }}
      >
        <ConceptDiagram
          moduleId={moduleId}
          activeStep={activeIdx}
          completed={isComplete}
        />
        <div
          className="px-2.5 py-1 border-t text-[11px] flex items-center justify-between"
          style={{
            borderColor: 'var(--border-grid)',
            color: isComplete ? 'var(--hl-emerald)' : 'var(--fg-muted)',
          }}
        >
          <span>
            {isComplete
              ? 'Complete geometric picture'
              : activeSlot
                ? `Highlighting: ${activeSlot.label}`
                : ''}
          </span>
        </div>
      </div>

      {/* Live Assembled Formula Display */}
      <div
        className="rounded-lg border px-3 py-2.5 overflow-x-auto"
        style={{
          backgroundColor: 'var(--bg-canvas)',
          borderColor: isComplete ? 'var(--hl-emerald)' : 'var(--border-grid)',
        }}
      >
        <KaTeXBlock math={assembledLatex} displayMode />
      </div>

      {/* Slot Progress Stepper */}
      <div className="flex items-center gap-1.5">
        {spec.slots.map((s, idx) => {
          const done = idx < activeIdx
          const current = idx === activeIdx
          return (
            <div
              key={s.id}
              title={s.label}
              className="h-1 flex-1 rounded-full transition-colors"
              style={{
                backgroundColor: done
                  ? 'var(--hl-emerald)'
                  : current
                    ? 'var(--hl-sky)'
                    : 'var(--border-grid)',
              }}
            />
          )
        })}
      </div>

      {/* Active Slot Question + Tiles OR Completed State */}
      {!isComplete && activeSlot ? (
        <div className="space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div
                className="text-xs font-semibold"
                style={{ color: 'var(--hl-amber)' }}
              >
                Step {activeIdx + 1}: {activeSlot.label}
              </div>
              <div className="text-[12.5px] leading-snug mt-0.5">
                {activeSlot.prompt}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setHintOpen((v) => !v)}
              className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded shrink-0 cursor-pointer hover:bg-[var(--bg-hover)] transition-colors"
              style={{ color: 'var(--hl-sky)' }}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>{hintOpen ? 'Hide' : 'Hint'}</span>
            </button>
          </div>

          {hintOpen && (
            <div
              className="rounded-lg px-3 py-2 text-xs leading-relaxed"
              style={{
                backgroundColor: 'var(--hl-sky-soft)',
                color: 'var(--fg-primary)',
              }}
            >
              {activeSlot.hint}
            </div>
          )}

          {/* Option Tiles */}
          <div className="space-y-1.5">
            {sortedOptions.map((opt) => {
              const triedWrong = !!triedWrongIds[opt.id]
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handlePickOption(opt)}
                  className="w-full text-left px-3 py-2 rounded-lg border flex items-center justify-between gap-2 cursor-pointer transition-colors hover:bg-[var(--bg-hover)]"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: triedWrong
                      ? 'var(--hl-rose)'
                      : 'var(--border-grid)',
                    opacity: triedWrong ? 0.65 : 1,
                  }}
                >
                  <div className="overflow-x-auto min-w-0">
                    <KaTeXBlock math={opt.latex} />
                  </div>
                  {triedWrong && (
                    <XCircle
                      className="w-4 h-4 shrink-0"
                      style={{ color: 'var(--hl-rose)' }}
                    />
                  )}
                </button>
              )
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          <div
            className="rounded-lg px-3 py-2 flex items-start gap-2 text-xs leading-relaxed"
            style={{
              backgroundColor: 'var(--hl-emerald-soft)',
              color: 'var(--fg-primary)',
            }}
          >
            <CheckCircle2
              className="w-4 h-4 shrink-0 mt-0.5"
              style={{ color: 'var(--hl-emerald)' }}
            />
            <span>{spec.completedNote}</span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleRebuild}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer hover:bg-[var(--bg-hover)] transition-colors"
              style={{ color: 'var(--fg-secondary)' }}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Rebuild</span>
            </button>

            <button
              type="button"
              onClick={onExploreControls}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--hl-sky)',
                color: 'var(--hl-on-accent)',
              }}
            >
              <span>Explore on Canvas</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Discovery Feedback Banner */}
      {feedback && !isComplete && (
        <div
          className="rounded-lg px-3 py-2 text-xs leading-relaxed"
          style={{
            backgroundColor:
              feedback.kind === 'correct'
                ? 'var(--hl-emerald-soft)'
                : 'rgba(244, 63, 94, 0.10)',
            color:
              feedback.kind === 'correct'
                ? 'var(--hl-emerald)'
                : 'var(--hl-rose)',
          }}
        >
          {feedback.text}
        </div>
      )}
    </div>
  )
}
