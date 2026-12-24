import React, { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  Award,
  CheckSquare,
  ChevronDown,
  Square,
  Sliders,
  BookOpen,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react'
import type { MathModuleContract } from '../../types/curriculum'
import { getFormulaBuilderForModule } from '../../data/formulaBuilders'
import { useAppStore, type InspectorTab } from '../../store/useAppStore'
import { KaTeXBlock } from '../common/KaTeXBlock'
import { ModuleErrorBoundary } from '../common/ModuleErrorBoundary'
import { InteractiveFormulaBuilder } from '../guide/InteractiveFormulaBuilder'
import { LiveExpressionLab } from '../guide/LiveExpressionLab'

interface ConceptLayoutProps {
  module: MathModuleContract
}

const TABS: {
  id: InspectorTab
  label: string
  icon: React.FC<{ className?: string }>
}[] = [
  { id: 'learn', label: 'Learn', icon: BookOpen },
  { id: 'explore', label: 'Explore', icon: Sliders },
]

export const ConceptLayout: React.FC<ConceptLayoutProps> = ({ module }) => {
  const {
    inspectorTab,
    inspectorCollapsed,
    completedStepIds,
    masteredFormulaIds,
    setInspectorTab,
    toggleInspectorCollapsed,
    toggleGuidedStep,
  } = useAppStore()
  const [activeHintId, setActiveHintId] = useState<string | null>(null)
  const [theoryOpen, setTheoryOpen] = useState(false)
  const [glossaryOpen, setGlossaryOpen] = useState(false)
  const scrollBodyRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    setActiveHintId(null)
    setTheoryOpen(false)
    setGlossaryOpen(false)
    if (scrollBodyRef.current) {
      scrollBodyRef.current.scrollTop = 0
    }
  }, [module.id])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === '\\') {
        e.preventDefault()
        toggleInspectorCollapsed()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [toggleInspectorCollapsed])

  const totalSteps = module.guidedSteps.length
  const doneSteps = module.guidedSteps.filter((s) => !!completedStepIds[s.id]).length
  const formulaMastered = !!masteredFormulaIds[module.id]
  const builderSpec = getFormulaBuilderForModule(module.id)

  const { CanvasComponent, ControlsComponent } = module

  return (
    <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden relative">
      {/* Calm 2-Mode Left Panel */}
      {!inspectorCollapsed && (
        <aside
          className="w-full lg:w-[375px] xl:w-[395px] border-b lg:border-b-0 lg:border-r flex flex-col shrink-0 max-h-[48vh] lg:max-h-none overflow-hidden"
          style={{
            backgroundColor: 'var(--bg-panel)',
            borderColor: 'var(--border-grid)',
          }}
        >
          {/* Header + 2-Tab Segmented Control */}
          <div
            className="px-4 pt-3.5 pb-3 border-b space-y-3 shrink-0"
            style={{ borderColor: 'var(--border-grid)' }}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <h1 className="text-[15px] font-semibold leading-snug truncate">
                  {module.title}
                </h1>
                <p
                  className="text-xs truncate mt-0.5"
                  style={{ color: 'var(--fg-secondary)' }}
                >
                  {module.subtitleVi}
                </p>
              </div>

              <button
                type="button"
                onClick={toggleInspectorCollapsed}
                title="Collapse panel (⌘\)"
                aria-label="Collapse panel"
                className="p-1.5 rounded-lg shrink-0 cursor-pointer hover:bg-[var(--bg-hover)] transition-colors"
                style={{ color: 'var(--fg-secondary)' }}
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            </div>

            <div
              className="grid grid-cols-2 gap-1 p-1 rounded-lg"
              style={{ backgroundColor: 'var(--bg-canvas)' }}
            >
              {TABS.map((t) => {
                const Icon = t.icon
                const active = inspectorTab === t.id
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setInspectorTab(t.id)}
                    className="py-1.5 rounded-md text-[13px] flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    style={
                      active
                        ? {
                            backgroundColor: 'var(--bg-hover)',
                            color: 'var(--hl-sky)',
                            fontWeight: 600,
                          }
                        : { color: 'var(--fg-secondary)' }
                    }
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{t.label}</span>
                    {t.id === 'learn' && formulaMastered && (
                      <Award
                        className="w-3.5 h-3.5"
                        style={{ color: 'var(--hl-emerald)' }}
                      />
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Active Tab Body */}
          <div ref={scrollBodyRef} className="flex-1 overflow-y-auto p-4">
            {inspectorTab === 'learn' && (
              <div className="space-y-5">
                {/* 1. Intuition */}
                <section className="space-y-1.5">
                  <div
                    className="text-[11px] font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--hl-sky)' }}
                  >
                    Intuition
                  </div>
                  <p
                    className="text-[13px] leading-relaxed"
                    style={{ color: 'var(--fg-primary)' }}
                  >
                    {module.beginnerSummary}
                  </p>
                </section>

                {/* 2. Build the Formula */}
                {builderSpec && (
                  <section
                    className="pt-4 border-t"
                    style={{ borderColor: 'var(--border-grid)' }}
                  >
                    <InteractiveFormulaBuilder
                      moduleId={module.id}
                      spec={builderSpec}
                      onExploreControls={() => setInspectorTab('explore')}
                    />
                  </section>
                )}

                {/* Live Expression Push (Function-Driven Modules) */}
                <LiveExpressionLab moduleId={module.id} />

                {/* 3. Try It (Guided Steps) */}
                {module.guidedSteps.length > 0 && (
                  <section
                    className="pt-4 border-t space-y-2.5"
                    style={{ borderColor: 'var(--border-grid)' }}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className="text-[11px] font-semibold uppercase tracking-wider"
                        style={{ color: 'var(--hl-amber)' }}
                      >
                        Try It
                      </span>
                      <span
                        className="font-mono-num text-[11px]"
                        style={{
                          color:
                            doneSteps === totalSteps
                              ? 'var(--hl-emerald)'
                              : 'var(--fg-muted)',
                        }}
                      >
                        {doneSteps}/{totalSteps}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {module.guidedSteps.map((step) => {
                        const done = !!completedStepIds[step.id]
                        const hintOpen = activeHintId === step.id
                        return (
                          <div key={step.id} className="space-y-1">
                            <div className="flex items-start justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => toggleGuidedStep(step.id)}
                                className="flex items-start gap-2 text-left text-[12.5px] leading-snug cursor-pointer"
                              >
                                {done ? (
                                  <CheckSquare
                                    className="w-4 h-4 shrink-0 mt-0.5"
                                    style={{ color: 'var(--hl-emerald)' }}
                                  />
                                ) : (
                                  <Square
                                    className="w-4 h-4 shrink-0 mt-0.5"
                                    style={{ color: 'var(--fg-muted)' }}
                                  />
                                )}
                                <span
                                  style={{
                                    textDecoration: done ? 'line-through' : 'none',
                                    color: done
                                      ? 'var(--fg-muted)'
                                      : 'var(--fg-primary)',
                                  }}
                                >
                                  {step.prompt}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setActiveHintId(hintOpen ? null : step.id)
                                }
                                className="text-[11px] font-medium shrink-0 cursor-pointer px-1.5 py-0.5 rounded hover:bg-[var(--bg-hover)] transition-colors"
                                style={{ color: 'var(--hl-sky)' }}
                              >
                                {hintOpen ? 'Hide' : 'Why?'}
                              </button>
                            </div>
                            {hintOpen && (
                              <div
                                className="text-xs pl-6 leading-relaxed"
                                style={{ color: 'var(--fg-secondary)' }}
                              >
                                {step.hint}
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => setInspectorTab('explore')}
                      className="inline-flex items-center gap-1 text-xs font-medium cursor-pointer hover:underline pt-0.5"
                      style={{ color: 'var(--hl-sky)' }}
                    >
                      <span>Open Explore Controls</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </section>
                )}

                {/* Collapsible Formal Theory & Edge Cases */}
                <section
                  className="pt-3 border-t"
                  style={{ borderColor: 'var(--border-grid)' }}
                >
                  <button
                    type="button"
                    onClick={() => setTheoryOpen((v) => !v)}
                    aria-expanded={theoryOpen}
                    className="w-full flex items-center justify-between py-1 text-left cursor-pointer group"
                  >
                    <span
                      className="text-xs font-semibold"
                      style={{ color: 'var(--fg-secondary)' }}
                    >
                      Formal Theory & Edge Cases
                    </span>
                    <ChevronDown
                      className="w-4 h-4 transition-transform"
                      style={{
                        color: 'var(--fg-muted)',
                        transform: theoryOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                      }}
                    />
                  </button>

                  {theoryOpen && (
                    <div className="mt-2.5 space-y-3">
                      {module.theoryLatex.map((eq, i) => (
                        <div
                          key={i}
                          className="p-2.5 rounded-lg overflow-x-auto"
                          style={{ backgroundColor: 'var(--bg-canvas)' }}
                        >
                          <KaTeXBlock math={eq} displayMode />
                        </div>
                      ))}

                      {module.hypotheses.length > 0 && (
                        <ul className="space-y-1.5 pl-4 list-disc">
                          {module.hypotheses.map((h, i) => (
                            <li
                              key={i}
                              className="text-xs leading-relaxed"
                              style={{ color: 'var(--fg-secondary)' }}
                            >
                              {h}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </section>

                {/* Collapsible Key Terms */}
                {module.glossary.length > 0 && (
                  <section
                    className="pt-3 border-t"
                    style={{ borderColor: 'var(--border-grid)' }}
                  >
                    <button
                      type="button"
                      onClick={() => setGlossaryOpen((v) => !v)}
                      aria-expanded={glossaryOpen}
                      className="w-full flex items-center justify-between py-1 text-left cursor-pointer"
                    >
                      <span
                        className="text-xs font-semibold"
                        style={{ color: 'var(--fg-secondary)' }}
                      >
                        Key Terms ({module.glossary.length})
                      </span>
                      <ChevronDown
                        className="w-4 h-4 transition-transform"
                        style={{
                          color: 'var(--fg-muted)',
                          transform: glossaryOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                        }}
                      />
                    </button>

                    {glossaryOpen && (
                      <div className="mt-2.5 space-y-2">
                        {module.glossary.map((item) => (
                          <div key={item.term} className="text-xs leading-relaxed">
                            <span
                              className="font-semibold"
                              style={{ color: 'var(--hl-sky)' }}
                            >
                              {item.term}
                            </span>
                            {item.symbol && (
                              <span className="ml-1.5">
                                (<KaTeXBlock math={item.symbol} />)
                              </span>
                            )}
                            <span style={{ color: 'var(--fg-secondary)' }}>
                              {' '}
                              — {item.plainEnglish}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                )}
              </div>
            )}

            {inspectorTab === 'explore' && (
              <ModuleErrorBoundary key={`ctrl-${module.id}`} scopeLabel="Controls">
                <ControlsComponent />
              </ModuleErrorBoundary>
            )}
          </div>
        </aside>
      )}

      {/* Main Canvas Area */}
      <section
        className="flex-1 min-h-[340px] lg:min-h-0 relative flex flex-col overflow-hidden"
        style={{ backgroundColor: 'var(--bg-canvas)' }}
      >
        {inspectorCollapsed && (
          <button
            type="button"
            onClick={toggleInspectorCollapsed}
            title="Show panel (⌘\)"
            aria-label="Show panel"
            className="glass-panel absolute left-0 top-1/2 -translate-y-1/2 z-20 p-2 rounded-r-lg border border-l-0 cursor-pointer hover:bg-[var(--bg-hover)] transition-colors shadow-md"
            style={{
              borderColor: 'var(--border-grid)',
              color: 'var(--hl-sky)',
            }}
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        )}

        <ModuleErrorBoundary key={`canvas-${module.id}`} scopeLabel="Visualization">
          <CanvasComponent />
        </ModuleErrorBoundary>
      </section>
    </div>
  )
}
