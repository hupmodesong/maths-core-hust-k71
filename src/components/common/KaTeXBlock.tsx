import React, { useEffect, useMemo, useRef, useState } from 'react'
import katex from 'katex'

interface KaTeXBlockProps {
  math: string
  displayMode?: boolean
  className?: string
  /** Optional throttle in ms for equations driven by live scrubbing (~33ms = 30fps). */
  throttleMs?: number
}

export const KaTeXBlock: React.FC<KaTeXBlockProps> = React.memo(
  ({ math, displayMode = false, className = '', throttleMs = 33 }) => {
    const [throttledMath, setThrottledMath] = useState(math)
    const lastUpdateRef = useRef<number>(0)
    const timerRef = useRef<number | null>(null)

    useEffect(() => {
      const now = performance.now()
      const elapsed = now - lastUpdateRef.current
      if (elapsed >= throttleMs || throttleMs <= 0) {
        lastUpdateRef.current = now
        setThrottledMath(math)
        return
      }
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current)
      }
      timerRef.current = window.setTimeout(() => {
        lastUpdateRef.current = performance.now()
        setThrottledMath(math)
      }, throttleMs - elapsed)
      return () => {
        if (timerRef.current !== null) {
          window.clearTimeout(timerRef.current)
        }
      }
    }, [math, throttleMs])

    const rendered = useMemo(() => {
      try {
        return {
          html: katex.renderToString(throttledMath, {
            displayMode,
            throwOnError: true,
            strict: false,
          }),
          error: false,
        }
      } catch {
        return { html: '', error: true }
      }
    }, [throttledMath, displayMode])

    if (rendered.error) {
      return (
        <code
          title="Unparsed LaTeX"
          className={`font-mono-num text-xs opacity-75 ${className}`}
        >
          {throttledMath}
        </code>
      )
    }

    return (
      <span
        className={`${displayMode ? 'block max-w-full overflow-x-auto ' : ''}${className}`}
        dangerouslySetInnerHTML={{ __html: rendered.html }}
      />
    )
  },
)

KaTeXBlock.displayName = 'KaTeXBlock'
