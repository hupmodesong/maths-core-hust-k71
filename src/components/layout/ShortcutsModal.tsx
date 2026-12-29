import React, { useEffect } from 'react'
import { Keyboard, X } from 'lucide-react'
import { UI_TEXT, pickText } from '../../data/i18n'
import { useAppStore } from '../../store/useAppStore'

export const ShortcutsModal: React.FC = () => {
  const { language, shortcutsModalOpen, setShortcutsModalOpen } = useAppStore()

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
    { combo: '⌘K / Ctrl+K', desc: { en: 'Quick search modules & workspace views', vi: 'Tìm nhanh bài học & chế độ làm việc' } },
    { combo: '⌘\\ / Ctrl+\\', desc: { en: 'Toggle curriculum sidebar', vi: 'Ẩn / hiện thanh danh mục' } },
    { combo: 'Alt + ← / →', desc: { en: 'Previous / next lesson', vi: 'Chuyển bài học trước / sau' } },
    { combo: '?', desc: { en: 'Show or hide this shortcuts guide', vi: 'Mở / đóng bảng phím tắt này' } },
    { combo: 'Esc', desc: { en: 'Close open modal or search palette', vi: 'Đóng hộp thoại hoặc tìm kiếm' } },
  ]

  const tips = [
    { en: 'Drag colored dots directly on plots to manipulate parameters live.', vi: 'Kéo các điểm màu trực tiếp trên đồ thị để điều chỉnh tham số.' },
    { en: 'Scroll to zoom, drag empty space to pan, double-click to reset view.', vi: 'Cuộn để phóng to, kéo vùng trống để di chuyển, nhấp đúp để đặt lại.' },
    { en: 'Hover colored formula pills to highlight matching geometry.', vi: 'Rê chuột vào ký hiệu màu trong công thức để tô sáng hình tương ứng.' },
  ]

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm anim-backdrop-enter"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.78)' }}
      onClick={() => setShortcutsModalOpen(false)}
    >
      <div
        role="dialog"
        aria-label={pickText(UI_TEXT.shortcutsTitle, language)}
        className="w-full max-w-md rounded-lg border border-[#2a2a2a] bg-[#050505] shadow-2xl overflow-hidden anim-modal-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-b border-[#1a1a1a] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-[#58C4DD]" />
            <h2 className="text-[13.5px] font-semibold text-white">
              {pickText(UI_TEXT.shortcutsTitle, language)}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setShortcutsModalOpen(false)}
            aria-label={pickText(UI_TEXT.closeLabel, language)}
            className="h-6 w-6 rounded flex items-center justify-center text-[#808080] hover:text-white hover:bg-[#141414] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div className="space-y-2">
            {keys.map((k) => (
              <div
                key={k.combo}
                className="flex items-center justify-between gap-3 py-1.5 border-b border-[#141414] last:border-b-0"
              >
                <span className="text-[12px] text-[#d4d4d4]">
                  {pickText(k.desc, language)}
                </span>
                <kbd className="font-mono-num text-[10.5px] px-2 py-0.5 rounded border border-[#2a2a2a] bg-black text-white shrink-0">
                  {k.combo}
                </kbd>
              </div>
            ))}
          </div>

          <div className="space-y-1.5 pt-2 border-t border-[#1a1a1a]">
            <div className="text-[11px] font-medium text-[#808080]">
              {pickText(UI_TEXT.canvasTipsTitle, language)}
            </div>
            <ul className="space-y-1 text-[11.5px] text-[#a3a3a3] list-disc pl-4">
              {tips.map((t, i) => (
                <li key={i}>{pickText(t, language)}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
