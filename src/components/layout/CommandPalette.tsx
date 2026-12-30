import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Search, X } from 'lucide-react'
import { HUST_K71_COURSES } from '../../data/syllabus'
import { ALL_MODULES } from '../../modules/registry'
import { useAppStore, type AppViewMode } from '../../store/useAppStore'
import { MathText } from '../common/MathText'

type PaletteEntry =
  | { kind: 'view'; id: AppViewMode; title: string; badge: string; keywords: string }
  | { kind: 'module'; id: string; courseCode: string; title: string; courseName: string }

const WORKSPACE_VIEWS: Array<{ id: AppViewMode; title: string; badge: string; keywords: string }> = [
  { id: 'overview', title: 'Studio Home', badge: 'VIEW', keywords: 'home dashboard overview roadmap' },
  { id: 'graph', title: 'Knowledge Graph', badge: 'VIEW', keywords: 'prerequisites map dependencies dag' },
  { id: 'exam', title: 'Exam Simulator (Unfinished)', badge: 'UNFINISHED', keywords: 'mock test quiz simulator unfinished pending' },
  { id: 'sandbox', title: 'Math Sandbox', badge: 'VIEW', keywords: 'plot graph calculator parametric polar vector matrix' },
]

export const CommandPalette: React.FC = () => {
  const {
    commandPaletteOpen,
    setCommandPaletteOpen,
    setViewMode,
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

  const courseNameByCode = useMemo(() => {
    const map: Record<string, string> = {}
    for (const c of HUST_K71_COURSES) map[c.code] = c.name
    return map
  }, [])

  const results = useMemo<PaletteEntry[]>(() => {
    const tokens = query.trim().replace(/-/g, ' ').toLowerCase().split(/\s+/).filter(Boolean)
    const viewHits: PaletteEntry[] =
      tokens.length === 0
        ? []
        : WORKSPACE_VIEWS.filter((v) => {
            const hay = `${v.title} ${v.keywords}`.toLowerCase()
            return tokens.every((t) => hay.includes(t))
          }).map((v) => ({ kind: 'view', ...v }))

    const modHits: PaletteEntry[] = ALL_MODULES.filter((mod) => {
      if (tokens.length === 0) return true
      const haystack = [
        mod.courseCode,
        mod.title,
        mod.beginnerSummary,
        courseNameByCode[mod.courseCode] ?? '',
        ...mod.glossary.map((g) => g.term),
        ...mod.theoryLatex,
      ]
        .join(' ')
        .replace(/-/g, ' ')
        .toLowerCase()
      return tokens.every((t) => haystack.includes(t))
    }).map((mod) => ({
      kind: 'module',
      id: mod.id,
      courseCode: mod.courseCode,
      title: mod.title,
      courseName: courseNameByCode[mod.courseCode] ?? '',
    }))

    return [...viewHits, ...modHits]
  }, [query, courseNameByCode])

  useEffect(() => {
    setSelectedIndex(0)
  }, [query])

  useEffect(() => {
    const el = itemRefs.current[selectedIndex]
    if (el) el.scrollIntoView({ block: 'nearest' })
  }, [selectedIndex])

  if (!commandPaletteOpen) return null

  const openEntry = (idx: number) => {
    const entry = results[idx]
    if (!entry) return
    if (entry.kind === 'view') {
      setViewMode(entry.id)
    } else {
      selectCourse(entry.courseCode, entry.id)
    }
    setCommandPaletteOpen(false)
  }

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-start justify-center pt-12 sm:pt-16 px-4 backdrop-blur-sm anim-backdrop-enter"
      style={{ backgroundColor: 'var(--bg-overlay)' }}
      onClick={() => setCommandPaletteOpen(false)}
    >
      <div
        role="dialog"
        aria-label="Search math modules"
        className="w-full max-w-lg rounded-lg border shadow-2xl overflow-hidden anim-modal-enter"
        style={{
          backgroundColor: '#000000',
          borderColor: '#2a2a2a',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center gap-2.5 px-4 py-3 border-b"
          style={{ borderColor: '#1a1a1a' }}
        >
          <Search className="w-4 h-4 shrink-0 text-[#8a8a8a]" />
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
                openEntry(selectedIndex)
              }
            }}
            placeholder="Jump to course, topic, theorem, or view..."
            className="w-full bg-transparent outline-none text-[14px] text-white placeholder:text-[#737373]"
          />
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(false)}
            aria-label="Close search"
            className="p-1 rounded hover:bg-[#141414] cursor-pointer text-[#8a8a8a] hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto divide-y divide-[#161616]">
          {query.trim() === '' && (
            <div className="px-4 py-2.5 flex flex-wrap gap-2 bg-[#050505]">
              {WORKSPACE_VIEWS.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    setViewMode(v.id)
                    setCommandPaletteOpen(false)
                  }}
                  className="h-7 px-2.5 rounded border border-[#2a2a2a] bg-black text-[12px] font-medium text-[#e5e5e5] hover:text-white hover:border-[#525252] cursor-pointer inline-flex items-center gap-1.5"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#a3a3a3]" />
                  {v.title}
                </button>
              ))}
            </div>
          )}
          {results.length === 0 ? (
            <div className="p-5 text-center text-[13px] text-[#8a8a8a]">
              No matching module or view found.
            </div>
          ) : (
            results.map((entry, idx) => {
              const isSelected = idx === selectedIndex
              return (
                <button
                  key={entry.kind === 'view' ? `view-${entry.id}` : entry.id}
                  ref={(el) => {
                    itemRefs.current[idx] = el
                  }}
                  type="button"
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => openEntry(idx)}
                  className="w-full text-left px-4 py-2 cursor-pointer flex items-center justify-between gap-2 transition-colors"
                  style={{
                    backgroundColor: isSelected ? '#161616' : '#000000',
                  }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="font-mono-num text-[11px] px-1.5 py-0.5 rounded border shrink-0"
                      style={{
                        borderColor: isSelected ? '#555555' : '#1f1f1f',
                        color: isSelected ? '#ffffff' : '#8a8a8a',
                      }}
                    >
                      {entry.kind === 'view' ? entry.badge : entry.courseCode}
                    </span>
                    <span className="text-[13.5px] font-medium truncate text-white">
                      <MathText text={entry.title} />
                    </span>
                  </div>
                  {entry.kind === 'module' && (
                    <span className="text-[12px] text-[#8a8a8a] truncate hidden sm:inline shrink-0 max-w-[160px]">
                      {entry.courseName}
                    </span>
                  )}
                </button>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
