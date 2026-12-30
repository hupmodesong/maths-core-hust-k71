import React, { useMemo } from 'react'
import katex from 'katex'

export interface MathTextToken {
  kind: 'text' | 'inline' | 'display'
  value: string
  raw: string
}

const SUP_MAP: Record<string, string> = {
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
  '⁽': '(',
  '⁾': ')',
  'ⁿ': 'n',
  'ⁱ': 'i',
  'ˣ': 'x',
  'ʸ': 'y',
  'ᵏ': 'k',
  'ᵀ': 'T',
  '′': "'",
}

const SUB_MAP: Record<string, string> = {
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
  'ₓ': 'x',
  'ᵧ': 'y',
  'ₙ': 'n',
  'ₖ': 'k',
  'ₘ': 'm',
}

const GREEK_MAP: Record<string, string> = {
  α: '\\alpha ',
  β: '\\beta ',
  γ: '\\gamma ',
  δ: '\\delta ',
  ε: '\\varepsilon ',
  ϵ: '\\epsilon ',
  ζ: '\\zeta ',
  η: '\\eta ',
  θ: '\\theta ',
  κ: '\\kappa ',
  λ: '\\lambda ',
  μ: '\\mu ',
  ν: '\\nu ',
  ξ: '\\xi ',
  π: '\\pi ',
  ρ: '\\rho ',
  σ: '\\sigma ',
  τ: '\\tau ',
  φ: '\\varphi ',
  ϕ: '\\phi ',
  χ: '\\chi ',
  ψ: '\\psi ',
  ω: '\\omega ',
  Δ: '\\Delta ',
  Λ: '\\Lambda ',
  Σ: '\\Sigma ',
  Ω: '\\Omega ',
  Φ: '\\Phi ',
}

const OP_MAP: Record<string, string> = {
  '−': '-',
  '–': '-',
  '·': '\\cdot ',
  '×': '\\times ',
  '±': '\\pm ',
  '∓': '\\mp ',
  '→': '\\to ',
  '⇒': '\\Rightarrow ',
  '⇔': '\\iff ',
  '↔': '\\leftrightarrow ',
  '≠': '\\neq ',
  '≤': '\\le ',
  '≥': '\\ge ',
  '≈': '\\approx ',
  '∼': '\\sim ',
  '∞': '\\infty ',
  '∂': '\\partial ',
  '∇': '\\nabla ',
  '∫': '\\int ',
  '∑': '\\sum ',
  '∏': '\\prod ',
  '∈': '\\in ',
  '∉': '\\notin ',
  '⊥': '\\perp ',
  '∥': '\\parallel ',
  '∀': '\\forall ',
  '∃': '\\exists ',
  '⊂': '\\subset ',
  '∅': '\\emptyset ',
  '′': "'",
  '″': "''",
  '‖': '\\|',
  'î': '\\hat{\\imath}',
  'ĵ': '\\hat{\\jmath}',
  'x̂': '\\hat{x}',
  'π̂': '\\hat{\\pi}',
}

const SUP_CHARS = Object.keys(SUP_MAP).filter((c) => c !== '′').join('')
const SUB_CHARS = Object.keys(SUB_MAP).join('')
const SUP_RUN_RE = new RegExp(`[${SUP_CHARS}]+`, 'g')
const SUB_RUN_RE = new RegExp(`[${SUB_CHARS}]+`, 'g')

function convertSqrt(input: string): string {
  let out = input
  let idx = out.indexOf('√')
  let guard = 0
  while (idx !== -1 && guard < 12) {
    guard++
    const after = idx + 1
    if (out[after] === '(') {
      let depth = 0
      let end = after
      for (let i = after; i < out.length; i++) {
        if (out[i] === '(') depth++
        else if (out[i] === ')') {
          depth--
          if (depth === 0) {
            end = i
            break
          }
        }
      }
      if (depth === 0) {
        const inner = out.slice(after + 1, end)
        out = `${out.slice(0, idx)}\\sqrt{${inner}}${out.slice(end + 1)}`
      } else {
        out = `${out.slice(0, idx)}\\sqrt{${out.slice(after + 1)}}`
      }
    } else {
      const m = out.slice(after).match(/^([A-Za-z0-9]+)/)
      if (m) {
        out = `${out.slice(0, idx)}\\sqrt{${m[1]}}${out.slice(after + m[1].length)}`
      } else {
        out = `${out.slice(0, idx)}\\sqrt{\\;} ${out.slice(after)}`
      }
    }
    idx = out.indexOf('√', idx + 6)
  }
  return out
}

function wrapCommandArgs(s: string): string {
  // Handle simple fractions inside prose like 1/2, π/2, dy/dx, ∂f/∂α, f'(x)/g'(x)
  let out = s
  // Normalize superscripts/subscripts encoded with ^(...) or _(...) -> ^{...} / _{...}
  out = out.replace(/\^\(([^()]+)\)/g, '^{$1}')
  out = out.replace(/_\(([^()]+)\)/g, '_{$1}')
  // Normalize simple unbraced single-char or multi-char exponents like x^∞ or a^-1
  out = out.replace(/\^(\\infty|-?[A-Za-z0-9]+)/g, (m, g1) =>
    g1.startsWith('{') ? m : `^{${g1}}`,
  )
  // Protect multi-char subscripts like x_max -> x_{\text{max}}, x_12 -> x_{12}
  out = out.replace(/_([A-Za-z0-9]{2,})/g, (_m, g1) => {
    if (g1 === 'max' || g1 === 'min' || g1 === 'avg' || g1 === 'sym') return `_{\\text{${g1}}}`
    return `_{${g1}}`
  })
  return out
}

function replaceKnownFunctions(s: string): string {
  const fnNames = [
    'arctan',
    'arcsin',
    'arccos',
    'cosh',
    'sinh',
    'tanh',
    'sin',
    'cos',
    'tan',
    'cot',
    'sec',
    'csc',
    'ln',
    'log',
    'exp',
    'lim',
    'det',
    'ker',
    'rank',
    'nullity',
    'curl',
    'div',
    'sgn',
    'tr',
  ]
  let out = s
  for (const fn of fnNames) {
    const re = new RegExp(`(?<!\\\\)\\b${fn}\\b`, 'g')
    if (fn === 'rank' || fn === 'nullity' || fn === 'curl' || fn === 'div' || fn === 'sgn' || fn === 'tr') {
      out = out.replace(re, `\\operatorname{${fn}}`)
    } else {
      out = out.replace(re, `\\${fn}`)
    }
  }
  out = out.replace(/(?<!\\)\bIm(?=\s*\()/g, '\\operatorname{Im}')
  return out
}

export function plainMathToLatex(raw: string): string {
  let s = raw.trim()
  if (!s) return ''

  // Handle combined hat glyphs before generic replacement
  s = s.replace(/x̂/g, '\\hat{x}')
  s = s.replace(/π̂/g, '\\hat{\\pi}')
  s = s.replace(/î/g, '\\hat{\\imath}')
  s = s.replace(/ĵ/g, '\\hat{\\jmath}')
  s = s.replace(/\|\|([^|]+)\|\|/g, '\\|$1\\|')

  // Convert Unicode superscript runs to ^{...}
  s = s.replace(SUP_RUN_RE, (run) => {
    const mapped = Array.from(run)
      .map((ch) => SUP_MAP[ch] ?? ch)
      .join('')
    return `^{${mapped}}`
  })

  // Convert Unicode subscript runs to _{...}
  s = s.replace(SUB_RUN_RE, (run) => {
    const mapped = Array.from(run)
      .map((ch) => SUB_MAP[ch] ?? ch)
      .join('')
    return `_{${mapped}}`
  })

  // Convert square roots before operator replacement
  s = convertSqrt(s)

  // Replace Greek letters
  s = s.replace(/[αβγδεϵζηθκλμνξπρστυφϕχψωΔΛΣΩΦ]/g, (ch) => GREEK_MAP[ch] ?? ch)

  // Replace operators and symbols
  for (const [k, v] of Object.entries(OP_MAP)) {
    if (k.length === 1 && s.includes(k)) {
      s = s.split(k).join(v)
    }
  }

  // Handle degree symbol
  s = s.replace(/(\d+(?:\.\d+)?)°/g, '$1^\\circ')

  // Normalize ^(...) and _(...) and subscripts
  s = wrapCommandArgs(s)

  // Convert plain `lim_` -> `\lim_` and known functions
  s = replaceKnownFunctions(s)

  // Clean accidental double spaces before braces or commands
  s = s.replace(/\s+\^/g, '^').replace(/\s+_/g, '_')
  s = s.replace(/\\(alpha|beta|gamma|delta|varepsilon|epsilon|zeta|eta|theta|kappa|lambda|mu|nu|xi|pi|rho|sigma|tau|varphi|phi|chi|psi|omega|Delta|Lambda|Sigma|Omega|Phi)\s+([_^{}'(),])/g, '\\$1$2')
  s = s.replace(/\s{2,}/g, ' ').trim()
  return s
}

function isValidKatex(latex: string, displayMode = false): boolean {
  if (!latex.trim()) return false
  try {
    katex.renderToString(latex, {
      displayMode,
      throwOnError: true,
      strict: false,
    })
    return true
  } catch {
    return false
  }
}

// Strict character sets so Latin-extended diacritics (e.g. L'Hôpital) stay plain prose,
// while completely excluding Greek (U+0370..U+03FF) and superscript/subscript blocks.
const LATIN_EXT_CHARS = '\\u00C0-\\u024F\\u1E00-\\u1EFF'
const LATIN_EXT_NON_HAT_RE = /(?![îĵ])[\u00C0-\u024F\u1E00-\u1EFF]/
const LATIN_WORD_CHAR_RE = /[A-Za-z\u00C0-\u024F\u1E00-\u1EFF]/
const MATH_VAR_SYMS = 'αβγδεϵζηθκλμνξπρστυφϕχψωΔΛΣΩΦ∂∇∫∑∏∞îĵ'
const MATH_SUP_SUB = `${SUP_CHARS}${SUB_CHARS}`
const MATH_REL_OPS = '=≠≤≥≈∼→⇒⇔↔∈∉⊥∥±∓·×−'

const PROTECTED_TOKEN_RE =
  /\b(?:MI\d{4}[A-Z]?|3B1B|e\.g\.|i\.e\.|vs\.|etc\.|Q\d+|A\d+|B\d+|C\d+|D\d+|F\d+|S\d+|L\d+|P\d+|K\d+|T\d+|2D|3D|1D|0D|1st|2nd|3rd|4th|5th|RREF|LIATE|FTC|MVT|SVD|ODE|PDE|CLT|ACF|BFS|DFS|MST|TSP|LQR|MLE|JSON|HTML|SVG|CSS|PDF|URL|API|UI|UX|EN|HUST|K71)\b/g

/**
 * Targeted inline math matcher.
 * Matches only unambiguous mathematical expressions:
 *  - Norm bars with optional trailing subscript/superscript: ‖∇f‖, ‖x‖_G, ‖A − LU‖_F, ‖p‖²
 *  - Functions / operators: f(x), f'(x₀), det(A), ker(A), Im(A), sin(x)/x, ln(1+x), √(...)
 *  - Unicode math tokens: ε, δ, λ, α, θ = 45°, πR², ω₀², λᵏ⁻¹, uₖᵀ, ∂f/∂α, ∫₀^π, ±ε, î, ĵ
 *  - Leading numeric coefficients & dot products: 3x², 0.35x³, p·x²
 */
const MATH_EXPR_SOURCE = [
  // Norm bars like ‖∇f‖, ‖x‖_G, ‖p‖², ‖A − LU‖_F or ||Ax||
  `‖[^‖]{1,20}‖(?:_[A-Za-z0-9∞]+|[${MATH_SUP_SUB}]+)?`,
  `\\|\\|[^|]{1,20}\\|\\|(?:_[A-Za-z0-9∞]+|[${MATH_SUP_SUB}]+)?`,
  // Absolute value expressions like |f(x) - L| < ε or |x - c|
  `\\|[A-Za-z0-9'()\\s${MATH_VAR_SYMS}${MATH_SUP_SUB}+\\-−·*\\/^_]{1,22}\\|(?:_[A-Za-z0-9∞]+|[${MATH_SUP_SUB}]+)?(?:\\s*[<>=≠≤≥]\\s*[A-Za-z0-9().${MATH_VAR_SYMS}${MATH_SUP_SUB}+\\-−^_°]+)?`,
  // Integral / limit expressions with bounds or trailing variable
  `∫(?:[${MATH_SUP_SUB}\\d\\w^_+\\-−]+)?(?:\\s*[∂A-Za-z0-9().${MATH_VAR_SYMS}${MATH_SUP_SUB}+\\-−·*\\/^_]+)?(?:\\s*d[xyztα])?`,
  `\\blim_\\{[^}]+\\}(?:\\s+[A-Za-z0-9().'${MATH_VAR_SYMS}${MATH_SUP_SUB}+\\-−\\/^_]+)?`,
  // Square root expressions √(...)
  `√\\([^()]{1,24}\\)`,
  `√[A-Za-z0-9${MATH_VAR_SYMS}${MATH_SUP_SUB}]+`,
  // Explicit equations/relations containing a short LHS and RHS without prose words
  `\\b(?:det|ker|Im|rank|tr|div|curl|sin|cos|tan|ln|log|exp)\\([^()]{1,18}\\)(?:\\s*[=≠≤≥≈→±]\\s*[A-Za-z0-9().${MATH_VAR_SYMS}${MATH_SUP_SUB}+\\-−·*\\/^_°]+)?`,
  // Call-form math functions: f(x), f'(x₀), A'(x), F(x, y), T_5(x), R_N(x), I(α), u(x), v(x)
  `[A-Za-z][A-Za-z0-9']*(?:_[A-Za-z0-9]+|[${SUB_CHARS}]+|\\^\\([^)]+\\)|[${SUP_CHARS}]+)?\\([A-Za-z0-9\\s.,+\\-−·*/^_${MATH_VAR_SYMS}${MATH_SUP_SUB}]{1,18}\\)(?:\\s*[=≠≤≥≈→<>/]\\s*(?:-?\\d+(?:\\.\\d+)?|[A-Za-z0-9().'${MATH_VAR_SYMS}${MATH_SUP_SUB}^_°]+))?`,
  // Parenthesized algebraic powers/ratios like (uv)^(n), (x² - 1)/(x - 1), (c - δ, c + δ), (-1)ⁿ / n, (dx)²
  `\\([^()${LATIN_EXT_CHARS}]{1,22}\\)(?:\\^\\([^)]{1,6}\\)|[${SUP_CHARS}]+|\\s*\\/\\s*(?:\\([^()${LATIN_EXT_CHARS}]{1,18}\\)|[A-Za-z0-9${MATH_VAR_SYMS}${MATH_SUP_SUB}^_]+))`,
  // Standalone derivative / partial / ratio terms: dy/dx, Δf/dx, ∂f/∂α, ∂F/∂y, 0/0, ∞/∞, 2/π, π/2, 1/x
  `(?:[∂Δd][A-Za-z${MATH_VAR_SYMS}_]*\\s*\\/\\s*[∂Δd][A-Za-z${MATH_VAR_SYMS}_]*)(?:\\s*[=≠≤≥≈→]\\s*[-−]?[A-Za-z0-9().'${MATH_VAR_SYMS}${MATH_SUP_SUB}_/]+)?`,
  `(?:[0∞π]\\/[0∞π]|\\d+\\/\\d+(?=[\\s.,;:!?)]|$))`,
  // Gradient / partial / nabla tokens: ∇f, ∇g, ∂f
  `[∇∂][A-Za-z${MATH_VAR_SYMS}_]+`,
  // Greek / hat / Delta tokens with chained sub/sup/trailing letter (πR², ω₀², λᵏ⁻¹, θ = 45°, φ_max = 180°)
  `(?:[${MATH_VAR_SYMS}](?:[${MATH_SUP_SUB}]|_[A-Za-z0-9]+|\\^[A-Za-z0-9∞{}-]+|[A-Za-z])*(?:°)?)(?:\\s*[${MATH_REL_OPS}<>]\\s*[-−]?[A-Za-z0-9().'${MATH_VAR_SYMS}${MATH_SUP_SUB}+\\-−/*^_]+°?)?`,
  // Product dot terms with optional superscripts like u·dv, p·x², q·y², 2x·dx
  `\\b\\d*[A-Za-z][A-Za-z0-9${MATH_SUP_SUB}]*·[A-Za-z][A-Za-z0-9${MATH_SUP_SUB}]*\\b`,
  // Single Latin letter (with optional numeric coefficient like 3x², 0.35x³, 2c = 4) and sub/sup/relation
  `(?<![A-Za-z${LATIN_EXT_CHARS}])(?:(?:\\d+(?:\\.\\d+)?)?[A-Za-z](?:_[A-Za-z0-9]+|[${SUB_CHARS}]+|\\^\\([^)]+\\)|\\^-?[A-Za-z0-9∞+-]+|[${SUP_CHARS}]+|'+)+(?:\\s*[${MATH_REL_OPS}<>]\\s*[-−]?[A-Za-z0-9().'${MATH_VAR_SYMS}${MATH_SUP_SUB}+\\-−/*^_]+°?)?)`,
  `(?<![A-Za-z${LATIN_EXT_CHARS}])(?:\\d+(?:\\.\\d+)?)?[A-Za-z](?:\\s*(?:[=≠≤≥≈∼→±∓]|<|>)\\s*[-−]?[A-Za-z0-9().'${MATH_VAR_SYMS}${MATH_SUP_SUB}+\\-−·/*^_]+°?)`,
  // Standalone x̂ / π̂ / î / ĵ / combinations like P⁻¹AP or xᵀAx
  `(?:x̂|π̂|î|ĵ|[A-Za-z]\\^[-−]?[0-9n]|[A-Za-z][${SUP_CHARS}]+[A-Za-z0-9]+)`,
  // Simple standalone ±ε, −1
  `[±∓][A-Za-z0-9${MATH_VAR_SYMS}${MATH_SUP_SUB}]+`,
  // Standalone variable/constant with exponent like 1^∞, e^x, a^2, a^-1
  `\\b[A-Za-z0-9]+\\^(?:\\{[^}]+\\}|\\([^)]+\\)|-?[A-Za-z0-9∞+-]+)`,
].join('|')

const MATH_EXPR_RE = new RegExp(MATH_EXPR_SOURCE, 'g')

function shouldSkipMatch(match: string, full: string, offset: number): boolean {
  // Never match if it contains Vietnamese/Latin-extended diacritics (excluding vector hats î, ĵ)
  if (LATIN_EXT_NON_HAT_RE.test(match)) return true
  const trimmed = match.trim()
  if (!trimmed) return true

  // Guard against bare single ASCII letter with no math operator/sub/sup
  if (/^[A-Za-z]$/.test(trimmed)) return true

  // Guard against English contractions / possessives like don't, I'm, it's, L'Hôpital, Feynman's
  const prevChar = offset > 0 ? full[offset - 1] : ''
  const nextChar = offset + match.length < full.length ? full[offset + match.length] : ''
  if (LATIN_WORD_CHAR_RE.test(prevChar) && !/^[²³ⁿⁱˣʸᵏᵀ₀₁₂₃₄₅₆₇₈₉]/.test(trimmed)) return true
  if (trimmed.includes("'") && /^[A-Za-z]'[A-Za-z]/.test(trimmed)) return true
  if (trimmed.endsWith("'") && LATIN_WORD_CHAR_RE.test(nextChar)) return true

  // Guard against course codes or UI tokens like MI1111E
  if (/^MI\d{4}[A-Z]?$/.test(trimmed)) return true
  // Guard against matching part of a hyphenated English word or URL path
  if (prevChar === '/' || nextChar === '/') {
    if (!trimmed.includes('/') && !/[α-ωΑ-Ω∂∇∫∑∞²³ⁿ₀-₉]/.test(trimmed)) return true
  }
  // Guard against date-like 12/29/2026 or 1/2 inside prose like "2-col"
  if (/^\d+\/\d+$/.test(trimmed) && (prevChar === '/' || nextChar === '/')) return true

  return false
}

const tokenCache = new Map<string, MathTextToken[]>()

function autoTokenizePlainSegment(segment: string): MathTextToken[] {
  if (!segment) return []

  // Identify protected ranges (course codes, acronyms, etc.)
  const protectedRanges: Array<[number, number]> = []
  for (const m of segment.matchAll(PROTECTED_TOKEN_RE)) {
    const start = m.index ?? 0
    protectedRanges.push([start, start + m[0].length])
  }
  const inProtected = (start: number, end: number) =>
    protectedRanges.some(([ps, pe]) => start < pe && end > ps)

  const out: MathTextToken[] = []
  let cursor = 0

  MATH_EXPR_RE.lastIndex = 0
  let match: RegExpExecArray | null
  while ((match = MATH_EXPR_RE.exec(segment)) !== null) {
    let raw = match[0]
    const start = match.index

    // Strip trailing sentence-ending periods and unbalanced closing parentheses
    let trimmedRaw = raw
    while (trimmedRaw.endsWith('.') && !trimmedRaw.endsWith('...')) {
      trimmedRaw = trimmedRaw.slice(0, -1)
    }
    while (trimmedRaw.endsWith(')')) {
      let depth = 0
      for (const ch of trimmedRaw) {
        if (ch === '(') depth++
        else if (ch === ')') depth--
      }
      if (depth < 0) {
        trimmedRaw = trimmedRaw.slice(0, -1)
      } else {
        break
      }
    }
    while (trimmedRaw.endsWith('.') && !trimmedRaw.endsWith('...')) {
      trimmedRaw = trimmedRaw.slice(0, -1)
    }
    raw = trimmedRaw
    const end = start + raw.length
    if (!raw || end <= start) continue

    if (inProtected(start, end) || shouldSkipMatch(raw, segment, start)) {
      continue
    }

    // Also skip matches that look like plain call-words e.g. "Note(s)" or "Step(1)"
    if (/^(?:Note|Step|Check|See|Use|Mode|Row|Part|Case|Level|Pool|Page|Tab|Key|Box)\(/.test(raw)) {
      continue
    }

    // Guard against matching single Greek/word followed immediately by apostrophe word
    if (shouldSkipMatch(raw, segment, start)) continue

    const latex = plainMathToLatex(raw)
    if (!isValidKatex(latex, false)) {
      continue
    }

    if (start > cursor) {
      out.push({ kind: 'text', value: segment.slice(cursor, start), raw: segment.slice(cursor, start) })
    }
    out.push({ kind: 'inline', value: latex, raw })
    cursor = end
  }

  if (cursor < segment.length) {
    const tail = segment.slice(cursor)
    out.push({ kind: 'text', value: tail, raw: tail })
  }

  return out
}

export function tokenizeMathText(text: string, autoMath = true): MathTextToken[] {
  if (!text) return []
  const cacheKey = `${autoMath ? '1' : '0'}:${text}`
  const cached = tokenCache.get(cacheKey)
  if (cached) return cached

  const tokens: MathTextToken[] = []
  const blocks = text.split(/(\$\$[\s\S]+?\$\$)/g)

  for (const blk of blocks) {
    if (!blk) continue
    if (blk.startsWith('$$') && blk.endsWith('$$') && blk.length > 4) {
      const inner = blk.slice(2, -2).trim()
      if (isValidKatex(inner, true)) {
        tokens.push({ kind: 'display', value: inner, raw: blk })
      } else {
        tokens.push({ kind: 'text', value: blk, raw: blk })
      }
      continue
    }

    const inlines = blk.split(/(\$[^$\n]+?\$)/g)
    for (const part of inlines) {
      if (!part) continue
      if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
        const inner = part.slice(1, -1).trim()
        if (isValidKatex(inner, false)) {
          tokens.push({ kind: 'inline', value: inner, raw: part })
        } else {
          tokens.push({ kind: 'text', value: part, raw: part })
        }
      } else if (autoMath) {
        tokens.push(...autoTokenizePlainSegment(part))
      } else {
        tokens.push({ kind: 'text', value: part, raw: part })
      }
    }
  }

  if (tokenCache.size > 600) {
    tokenCache.clear()
  }
  tokenCache.set(cacheKey, tokens)
  return tokens
}

interface MathTextProps {
  text: string
  className?: string
  autoMath?: boolean
}

export const MathText: React.FC<MathTextProps> = React.memo(
  ({ text, className = '', autoMath = true }) => {
    const htmlParts = useMemo(() => {
      const tokens = tokenizeMathText(text, autoMath)
      return tokens.map((tok) => {
        if (tok.kind === 'text') return { kind: 'text' as const, content: tok.value }
        try {
          return {
            kind: tok.kind,
            content: katex.renderToString(tok.value, {
              displayMode: tok.kind === 'display',
              throwOnError: true,
              strict: false,
            }),
          }
        } catch {
          return { kind: 'text' as const, content: tok.raw }
        }
      })
    }, [text, autoMath])

    return (
      <span className={className}>
        {htmlParts.map((part, idx) =>
          part.kind === 'text' ? (
            <React.Fragment key={idx}>{part.content}</React.Fragment>
          ) : (
            <span
              key={idx}
              className={part.kind === 'display' ? 'block my-1 overflow-x-auto' : 'inline'}
              dangerouslySetInnerHTML={{ __html: part.content }}
            />
          ),
        )}
      </span>
    )
  },
)

MathText.displayName = 'MathText'
