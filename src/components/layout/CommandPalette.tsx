import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Search, X } from 'lucide-react'
import { HUST_K71_COURSES } from '../../data/syllabus'
import { ALL_MODULES } from '../../modules/registry'
import { useAppStore } from '../../store/useAppStore'

export const CommandPalette: React.FC = () => {
  const {
    language,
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

  const results = useMemo(() => {
    const tokens = query.trim().replace(/-/g, ' ').toLowerCase().split(/\s+/).filter(Boolean)
    return ALL_MODULES.filter((mod) => {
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
    })
  }, [query, courseNameByCode])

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
          className="flex items-center gap-2 px-3 py-2 border-b"
          style={{ borderColor: '#1a1a1a' }}
        >
          <Search className="w-3.5 h-3.5 shrink-0 text-[#808080]" />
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
            placeholder="Jump to course, topic, theorem..."
            className="w-full bg-transparent outline-none text-[12px] text-white placeholder:text-[#737373]"
          />
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(false)}
            aria-label="Close search"
            className="p-0.5 rounded hover:bg-[#141414] cursor-pointer text-[#808080] hover:text-white transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="max-h-72 overflow-y-auto divide-y divide-[#161616]">
          {query.trim() === '' && (
            <div className="px-3 py-2 flex flex-wrap gap-1.5 bg-[#050505]">
              {(
                [
                  ['overview', language === 'vi' ? 'Trang chủ' : 'Studio Home', '#ffffff'],
                  ['graph', language === 'vi' ? 'Bản đồ kiến thức' : 'Knowledge Graph', '#58C4DD'],
                  ['exam', language === 'vi' ? 'Thi thử HUST' : 'Exam Simulator', '#83C167'],
                  ['sandbox', language === 'vi' ? 'Phòng thí nghiệm' : 'Math Sandbox', '#9A72AC'],
                ] as const
              ).map(([mode, label, color]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setViewMode(mode)
                    setCommandPaletteOpen(false)
                  }}
                  className="h-6 px-2 rounded border border-[#242424] bg-black text-[10.5px] font-medium hover:border-[#444444] cursor-pointer inline-flex items-center gap-1.5"
                  style={{ color }}
                >
                  <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: color }} />
                  {label}
                </button>
              ))}
            </div>
          )}
          {results.length === 0 ? (
            <div className="p-4 text-center text-[11.5px] text-[#808080]">
              No matching module found.
            </div>
          ) : (
            results.map((mod, idx) => {
              const isSelected = idx === selectedIndex
              return (
                <button
                  key={mod.id}
                  ref={(el) => {
                    itemRefs.current[idx] = el
                  }}
                  type="button"
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => openModule(idx)}
                  className="w-full text-left px-3 py-1.5 cursor-pointer flex items-center justify-between gap-2 transition-colors"
                  style={{
                    backgroundColor: isSelected ? '#161616' : '#000000',
                  }}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="font-mono-num text-[9.5px] px-1.5 py-0.5 rounded border shrink-0"
                      style={{
                        borderColor: isSelected ? '#555555' : '#1f1f1f',
                        color: isSelected ? '#ffffff' : '#808080',
                      }}
                    >
                      {mod.courseCode}
                    </span>
                    <span className="text-[12px] font-medium truncate text-white">
                      {mod.title}
                    </span>
                  </div>
                  <span className="text-[10.5px] text-[#737373] truncate hidden sm:inline shrink-0 max-w-[140px]">
                    {courseNameByCode[mod.courseCode] ?? ''}
                  </span>
                </button>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
