/** Shared KaTeX-matching serif/italic text rendering helpers for HTML5 2D canvases. */

export const CANVAS_AXIS_FONT = '11px "KaTeX_Main", "STIX Two Text", Georgia, serif'

export const CANVAS_MATH_ROMAN_FONT = (size: number, weight = 400) =>
  `${weight} ${size}px "KaTeX_Main", "STIX Two Text", Georgia, serif`

export const CANVAS_MATH_ITALIC_FONT = (size: number, weight = 400) =>
  `italic ${weight} ${size}px "KaTeX_Math", "STIX Two Text", Georgia, serif`

const SUB_GLYPHS: Record<string, string> = {
  '₀': '0',
  '₁': '1',
  '₂': '2',
  '₃': '3',
  '₄': '4',
  '₅': '5',
  '₆': '6',
  '₇': '7',
  '₈': '8',
  '₉': '9',
  '₊': '+',
  '₋': '-',
  'ₙ': 'n',
  'ₖ': 'k',
  'ₓ': 'x',
  'ᵧ': 'y',
}

const SUP_GLYPHS: Record<string, string> = {
  '⁰': '0',
  '¹': '1',
  '²': '2',
  '³': '3',
  '⁴': '4',
  '⁵': '5',
  '⁶': '6',
  '⁷': '7',
  '⁸': '8',
  '⁹': '9',
  '⁺': '+',
  '⁻': '-',
  'ⁿ': 'n',
  'ˣ': 'x',
  'ᵀ': 'T',
}

interface MathRun {
  text: string
  italic: boolean
  shift: 'base' | 'sub' | 'sup'
}

const ROMAN_WORDS = new Set([
  'sin',
  'cos',
  'tan',
  'ln',
  'log',
  'exp',
  'lim',
  'det',
  'ker',
  'Im',
  'tr',
  'rank',
  'div',
  'curl',
  'slope',
  'peak',
  'trapped',
  'escapes',
  'Valid',
])

const ITALIC_CHARS = /^[A-Za-zαβγδεϵζηθκλμνξρστυφϕχψω]$/

function splitIntoMathRuns(input: string): MathRun[] {
  const runs: MathRun[] = []
  let i = 0
  while (i < input.length) {
    const ch = input[i]

    if (SUB_GLYPHS[ch]) {
      runs.push({ text: SUB_GLYPHS[ch], italic: false, shift: 'sub' })
      i++
      continue
    }
    if (SUP_GLYPHS[ch]) {
      runs.push({ text: SUP_GLYPHS[ch], italic: false, shift: 'sup' })
      i++
      continue
    }

    // Keep known upright operator/annotation words upright
    if (/[A-Za-z]/.test(ch)) {
      let j = i
      while (j < input.length && /[A-Za-z]/.test(input[j])) j++
      const word = input.slice(i, j)
      if (word.length > 1 && ROMAN_WORDS.has(word)) {
        runs.push({ text: word, italic: false, shift: 'base' })
        i = j
        continue
      }
      // Single letters (or math products like dx, uv, dy) render in italic math serif
      for (const letter of word) {
        runs.push({ text: letter, italic: ITALIC_CHARS.test(letter), shift: 'base' })
      }
      i = j
      continue
    }

    runs.push({
      text: ch,
      italic: ITALIC_CHARS.test(ch),
      shift: 'base',
    })
    i++
  }

  // Merge adjacent runs with the same style
  const merged: MathRun[] = []
  for (const r of runs) {
    const prev = merged[merged.length - 1]
    if (prev && prev.italic === r.italic && prev.shift === r.shift) {
      prev.text += r.text
    } else {
      merged.push({ ...r })
    }
  }
  return merged
}

export function measureMathCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  fontSize = 11.5,
  weight = 400,
): number {
  const runs = splitIntoMathRuns(text)
  let total = 0
  ctx.save()
  for (const r of runs) {
    const sz = r.shift === 'base' ? fontSize : fontSize * 0.72
    ctx.font = r.italic ? CANVAS_MATH_ITALIC_FONT(sz, weight) : CANVAS_MATH_ROMAN_FONT(sz, weight)
    total += ctx.measureText(r.text).width
  }
  ctx.restore()
  return total
}

export function drawMathCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  opts?: {
    fontSize?: number
    weight?: number
    align?: 'left' | 'center' | 'right'
    baseline?: CanvasTextBaseline
  },
): number {
  const fontSize = opts?.fontSize ?? 11.5
  const weight = opts?.weight ?? 400
  const align = opts?.align ?? 'left'
  const baseline = opts?.baseline ?? 'middle'
  const runs = splitIntoMathRuns(text)
  const totalW = measureMathCanvasText(ctx, text, fontSize, weight)

  let cursorX =
    align === 'center' ? x - totalW / 2 : align === 'right' ? x - totalW : x

  ctx.save()
  ctx.fillStyle = color
  ctx.textAlign = 'left'
  ctx.textBaseline = baseline

  for (const r of runs) {
    const sz = r.shift === 'base' ? fontSize : fontSize * 0.72
    const dy = r.shift === 'sub' ? fontSize * 0.24 : r.shift === 'sup' ? -fontSize * 0.34 : 0
    ctx.font = r.italic ? CANVAS_MATH_ITALIC_FONT(sz, weight) : CANVAS_MATH_ROMAN_FONT(sz, weight)
    ctx.fillText(r.text, cursorX, y + dy)
    cursorX += ctx.measureText(r.text).width
  }

  ctx.restore()
  return totalW
}
