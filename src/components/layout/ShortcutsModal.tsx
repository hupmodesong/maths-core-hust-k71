import React, { useEffect } from 'react'
import { Keyboard, X } from 'lucide-react'
import { UI_TEXT } from '../../data/i18n'
import { useAppStore } from '../../store/useAppStore'

export const ShortcutsModal: React.FC = () => {
  const { shortcutsModalOpen, setShortcutsModalOpen } = useAppStore()

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName
      const isInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT'
      if (e.key === 'Escape' && shortcutsModalOpen) {
        setShortcutsModalOpen(false)
        return
      }
      if (!isInput && !e.metaKey && !e.ctrlKey && e.key === '?') {
        e.preventDefault()
        setShortcutsModalOpen(!shortcutsModalOpen)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [shortcutsModalOpen, setShortcutsModalOpen])

  if (!shortcutsModalOpen) return null

  const keys = [
    { combo: '⌘K / Ctrl+K', desc: 'Quick search modules & workspace views' },
    { combo: '⌘\\ / Ctrl+\\', desc: 'Toggle curriculum sidebar' },
    { combo: 'Alt + ← / →', desc: 'Previous / next lesson (inside a module)' },
    { combo: '?', desc: 'Show or hide this shortcuts guide' },
    { combo: 'Esc', desc: 'Close open modal or search palette' },
  ]

  const tips = [
    'Drag colored dots directly on plots to manipulate parameters live.',
    'Scroll to zoom, drag empty space to pan, double-click to reset view.',
    'Hover colored formula pills to highlight matching geometry.',
  ]

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm anim-backdrop-enter"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.78)' }}
      onClick={() => setShortcutsModalOpen(false)}
    >
      <div
        role="dialog"
        aria-label={UI_TEXT.shortcutsTitle}
        className="w-full max-w-lg rounded-lg border border-[#2a2a2a] bg-[#050505] shadow-2xl overflow-hidden anim-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-[#1a1a1a] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Keyboard className="w-4.5 h-4.5 text-[#8a8a8a]" />
            <h2 className="text-[15.5px] font-semibold text-white">
              {UI_TEXT.shortcutsTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setShortcutsModalOpen(false)}
            aria-label={UI_TEXT.closeLabel}
            className="h-7 w-7 rounded flex items-center justify-center text-[#8a8a8a] hover:text-white hover:bg-[#141414] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="space-y-2">
            {keys.map((k) => (
              <div
                key={k.combo}
                className="flex items-center justify-between gap-3 py-2 border-b border-[#141414] last:border-b-0"
              >
                <span className="text-[13.5px] text-[#e5e5e5]">{k.desc}</span>
                <kbd className="font-mono-num text-[12px] px-2 py-0.5 rounded border border-[#2a2a2a] bg-black text-white shrink-0">
                  {k.combo}
                </kbd>
              </div>
            ))}
          </div>

          <div className="space-y-2 pt-2 border-t border-[#1a1a1a]">
            <div className="text-[12.5px] font-medium text-[#8a8a8a]">
              {UI_TEXT.canvasTipsTitle}
            </div>
            <ul className="space-y-1.5 text-[13px] text-[#a3a3a3] list-disc pl-4">
              {tips.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
