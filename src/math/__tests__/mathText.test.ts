import { describe, expect, it } from 'vitest'
import katex from 'katex'
import { plainMathToLatex, tokenizeMathText } from '../../components/common/MathText'

describe('MathText smart inline LaTeX tokenizer', () => {
  const samples = [
    'For f(x) = 3x - 2 approaching L = 4 at x₀ = 2, what is the largest δ guaranteeing |f(x) - 4| < 0.06?',
    'Shrink δ until the whole curve inside (c-δ, c+δ) stays inside the emerald L ± ε band.',
    'Differentiating u·v sends one blue arrow left (u′v) and one gold arrow right (uv′).',
    'Notice ∂F/∂y ≠ 0 guarantees F(x, y) = 0 is smooth near x₀.',
    'Evaluates ∫₀^π sin(x) dx and √(a² − x²) using x = a sin θ.',
    'With det(A) ≠ 0, Ax = b has a unique solution and P⁻¹AP stays similar.',
    'Vietnamese: δ = 0.22 hợp lệ: toàn bộ điểm trong (c − δ, c + δ) đều nằm gọn trong dải L ± ε.',
    'Vietnamese: Đạo hàm cấp n của tích u·v với u(x) = x² và v(x) = sin x, cắt bỏ khi k > deg(u).',
    'Protected codes: MI1111E, MI1141E, 3B1B, HK 1–2, RREF, LIATE, 2D and 3D.',
    'Explicit math: $I(0) = \\pi/2$ and $$\\int_0^\\infty e^{-x^2}\\,dx = \\frac{\\sqrt{\\pi}}{2}$$.',
    'Short labels: f(x), f\'(x₀), T_5(x), |R_n|, Δf/dx, (dx)², 0/0, ∞/∞, 1^∞, ‖∇f‖.',
  ]

  it('emits only valid KaTeX expressions across English, Vietnamese, and edge cases', () => {
    for (const sample of samples) {
      const tokens = tokenizeMathText(sample)
      expect(tokens.length).toBeGreaterThan(0)
      for (const tok of tokens) {
        if (tok.kind === 'inline' || tok.kind === 'display') {
          expect(() =>
            katex.renderToString(tok.value, {
              displayMode: tok.kind === 'display',
              throwOnError: true,
              strict: false,
            }),
          ).not.toThrow()
        }
      }
    }
  })

  it('converts common unicode math tokens into clean LaTeX', () => {
    expect(plainMathToLatex('√(a² − x²)')).toContain('\\sqrt{')
    expect(plainMathToLatex('∂F/∂y ≠ 0')).toContain('\\partial')
    expect(plainMathToLatex('∂F/∂y ≠ 0')).toContain('\\neq')
    expect(plainMathToLatex('L ± ε')).toContain('\\pm')
    expect(plainMathToLatex('L ± ε')).toContain('\\varepsilon')
    expect(plainMathToLatex('x₀ = 2')).toContain('_{0}')
    expect(plainMathToLatex('h → 0')).toContain('\\to')
  })

  it('never mangles course codes, acronyms, or Vietnamese words into math tokens', () => {
    const prose = 'Course MI1111E teaches Calculus I in HK 1–2 using 3B1B and RREF visuals.'
    const tokens = tokenizeMathText(prose)
    const mathTokens = tokens.filter((t) => t.kind !== 'text').map((t) => t.raw)
    expect(mathTokens).not.toContain('MI1111E')
    expect(mathTokens).not.toContain('3B1B')
    expect(mathTokens).not.toContain('RREF')

    const vi = 'Giới hạn hàm số và đạo hàm riêng theo biến'
    const viTokens = tokenizeMathText(vi)
    expect(viTokens.every((t) => t.kind === 'text')).toBe(true)

    const lhopital = "L'Hôpital's Rule & Indeterminate Forms"
    const lhTokens = tokenizeMathText(lhopital)
    expect(lhTokens.every((t) => t.kind === 'text')).toBe(true)
  })

  it('tokenizes Greek letters, Δ terms, multivariable calls, and Unicode superscripts as inline KaTeX', () => {
    const t1 = tokenizeMathText('You pick a vertical target band L ± ε. Right now δ is wide.')
    const m1 = t1.filter((t) => t.kind === 'inline').map((t) => t.value)
    expect(m1.some((v) => v.includes('\\varepsilon'))).toBe(true)
    expect(m1.some((v) => v.includes('\\delta'))).toBe(true)

    const t2 = tokenizeMathText('Start with the shaded region under f(x, α) between a(α) and b(α).')
    const m2 = t2.filter((t) => t.kind === 'inline').map((t) => t.value)
    expect(m2.some((v) => v.includes('f(x,') && v.includes('\\alpha'))).toBe(true)
    expect(m2.some((v) => v.includes('a(') && v.includes('\\alpha'))).toBe(true)
    expect(m2.some((v) => v.includes('b(') && v.includes('\\alpha'))).toBe(true)

    const t3 = tokenizeMathText('Level 3: 1 term vanishes because u⁽ᵏ⁾ = 0.')
    const m3 = t3.filter((t) => t.kind === 'inline').map((t) => t.value)
    expect(m3.some((v) => v.includes('u^{(k)}'))).toBe(true)

    const t4 = tokenizeMathText('ΔI splits cleanly into pieces as Δα → 0.')
    const m4 = t4.filter((t) => t.kind === 'inline').map((t) => t.value)
    expect(m4.filter((v) => v.includes('\\Delta')).length).toBeGreaterThanOrEqual(2)
  })
})
