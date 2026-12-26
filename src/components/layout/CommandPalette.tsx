import React, { useEffect, useMemo, useRef, useState } from 'react'
import { CheckCircle2, Search, X } from 'lucide-react'
import { HUST_K71_COURSES } from '../../data/syllabus'
import { ALL_MODULES } from '../../modules/registry'
import { useAppStore } from '../../store/useAppStore'

export const CommandPalette: React.FC = () => {
  const {
    commandPaletteOpen,
    completedStepIds,
    setCommandPaletteOpen,
    selectCourse,
  } = useAppStore()
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCommandPaletteOpen(!commandPaletteOpen)
      } else if (e.key === 'Escape' && commandPaletteOpen) {
        setCommandPaletteOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [commandPaletteOpen, setCommandPaletteOpen])

  useEffect(() => {
    if (commandPaletteOpen) {
      setQuery('')
      setSelectedIndex(0)
    }
  }, [commandPaletteOpen])

  const results = useMemo(() => {
    const tokens = query.trim().replace(/-/g, ' ').toLowerCase().split(/\s+/).filter(Boolean)
    return ALL_MODULES.filter((mod) => {
      if (tokens.length === 0) return true
      const course = HUST_K71_COURSES.find((c) => c.code === mod.courseCode)
      const haystack = [
        mod.courseCode,
        mod.title,
        mod.beginnerSummary,
        course?.name ?? '',
        ...mod.glossary.map((g) => g.term),
        ...mod.theoryLatex,
      ]
        .join(' ')
        .replace(/-/g, ' ')
        .toLowerCase()
      return tokens.every((t) => haystack.includes(t))
    })
  }, [query])

  useEffect(() => {
    setSelectedIndex(0)
  }, [query])

  useEffect(() => {
    const el = itemRefs.current[selectedIndex]
    if (el) el.scrollIntoView({ block: 'nearest' })
  }, [selectedIndex])

  if (!commandPaletteOpen) return null

  const openModule = (idx: number) => {
    const mod = results[idx]
    if (!mod) return
    selectCourse(mod.courseCode, mod.id)
    setCommandPaletteOpen(false)
  }

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-20 px-4 backdrop-blur-sm"
      style={{ backgroundColor: 'var(--bg-overlay)' }}
      onClick={() => setCommandPaletteOpen(false)}
    >
      <div
        role="dialog"
        aria-label="Search HUST K71 modules"
        className="w-full max-w-xl rounded-xl border shadow-2xl overflow-hidden"
        style={{
          backgroundColor: 'var(--bg-panel)',
          borderColor: 'var(--border-strong)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center gap-2.5 px-3.5 py-3 border-b"
          style={{ borderColor: 'var(--border-grid)' }}
        >
          <Search
            className="w-4 h-4 shrink-0"
            style={{ color: 'var(--fg-secondary)' }}
          />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault()
                if (results.length > 0) {
                  setSelectedIndex((i) => (i + 1) % results.length)
                }
              } else if (e.key === 'ArrowUp') {
                e.preventDefault()
                if (results.length > 0) {
                  setSelectedIndex((i) => (i - 1 + results.length) % results.length)
                }
              } else if (e.key === 'Enter') {
                e.preventDefault()
                openModule(selectedIndex)
              }
            }}
            placeholder="Search course code, topic, theorem, or term..."
            className="w-full bg-transparent outline-none text-xs font-mono-num"
            style={{ color: 'var(--fg-primary)' }}
          />
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(false)}
            aria-label="Close search"
            className="p-1 rounded hover:bg-[var(--bg-hover)] cursor-pointer transition-colors"
            style={{ color: 'var(--fg-muted)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div
          className="max-h-80 overflow-y-auto divide-y"
          style={{ borderColor: 'var(--border-grid)' }}
        >
          {results.length === 0 ? (
            <div
              className="p-5 text-center text-xs font-mono-num"
              style={{ color: 'var(--fg-muted)' }}
            >
              No matching syllabus module found.
            </div>
          ) : (
            results.map((mod, idx) => {
              const isSelected = idx === selectedIndex
              const totalSteps = mod.guidedSteps.length
              const doneSteps = mod.guidedSteps.filter((s) => !!completedStepIds[s.id]).length
              const allDone = totalSteps > 0 && doneSteps === totalSteps
              return (
                <button
                  key={mod.id}
                  ref={(el) => {
                    itemRefs.current[idx] = el
                  }}
                  type="button"
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => openModule(idx)}
                  className="w-full text-left px-3.5 py-2.5 cursor-pointer flex items-center justify-between gap-3 border-l-2 transition-colors"
                  style={{
                    borderBottomColor: 'var(--border-grid)',
                    borderLeftColor: isSelected ? 'var(--hl-sky)' : 'transparent',
                    backgroundColor: isSelected
                      ? 'var(--bg-elevated)'
                      : 'var(--bg-panel)',
                  }}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        className="font-mono-num text-[10px] px-1.5 py-0.5 rounded border shrink-0"
                        style={{
                          borderColor: isSelected
                            ? 'var(--hl-sky)'
                            : 'var(--border-grid)',
                          color: isSelected
                            ? 'var(--hl-sky)'
                            : 'var(--fg-muted)',
                        }}
                      >
                        {mod.courseCode}
                      </span>
                      <span
                        className="text-[12.5px] font-medium truncate"
                        style={{ color: 'var(--fg-primary)' }}
                      >
                        {mod.title}
                      </span>
                    </div>
                    <p
                      className="text-[11px] truncate mt-0.5"
                      style={{ color: 'var(--fg-secondary)' }}
                    >
                      {mod.beginnerSummary}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 font-mono-num text-[10px]">
                    {allDone && (
                      <CheckCircle2
                        className="w-3.5 h-3.5"
                        style={{ color: 'var(--hl-emerald)' }}
                      />
                    )}
                    <span style={{ color: 'var(--fg-muted)' }}>
                      {doneSteps}/{totalSteps}
                    </span>
                  </div>
                </button>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
