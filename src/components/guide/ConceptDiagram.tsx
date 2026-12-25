import React from 'react'

interface ConceptDiagramProps {
  moduleId: string
  activeStep: number
  completed: boolean
}

export const CONCEPT_DIAGRAM_IDS = [
  'limits-epsilon-delta',
  'derivative-geometry',
  'fundamental-theorem',
  'calculus-studio',
  'logic-sets-complex',
  'span-dot-duality',
  'lin-transform',
  'cross-product-3d',
  'change-of-basis',
  'gram-schmidt',
  'eigen-quadratic',
  'multivariable-jacobian',
  'contour-integral',
  'calculus-3-series',
  'discrete-graphs',
  'gradient-descent',
  'prob-clt',
  'abstract-groups',
  'numerical-analysis',
  'functional-lp',
  'numerical-ode',
  'optimal-control',
  'combinatorial-tsp',
  'pde-heat-wave',
  'modeling-dynamics',
  'time-series-ar1',
  'queueing-mm1',
  'monte-carlo-pi',
  'complex-conformal',
] as const

export function hasConceptDiagram(moduleId: string): boolean {
  return (CONCEPT_DIAGRAM_IDS as readonly string[]).includes(moduleId)
}

export const ConceptDiagram: React.FC<ConceptDiagramProps> = ({
  moduleId,
  activeStep,
  completed,
}) => {
  const sOp = (idx: number): number => {
    if (completed) return 1
    if (idx === activeStep) return 1
    if (idx < activeStep) return 0.82
    return 0.32
  }
  const isAct = (idx: number): boolean => !completed && idx === activeStep

  const renderScene = () => {
    switch (moduleId) {
      case 'limits-epsilon-delta':
        return (
          <>
            {/* L +- eps horizontal band (Step 1) */}
            <g opacity={sOp(1)}>
              <rect x="28" y="34" width="264" height="44" fill="var(--hl-emerald-soft)" />
              <line x1="28" y1="34" x2="292" y2="34" stroke="var(--hl-emerald)" strokeWidth={isAct(1) ? 1.8 : 1.1} strokeDasharray="4 3" />
              <line x1="28" y1="78" x2="292" y2="78" stroke="var(--hl-emerald)" strokeWidth={isAct(1) ? 1.8 : 1.1} strokeDasharray="4 3" />
              <text x="34" y="45" fill="var(--hl-emerald)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">L + ε</text>
              <text x="34" y="74" fill="var(--hl-emerald)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">L − ε</text>
            </g>
            {/* c +- delta vertical window (Step 0) */}
            <g opacity={sOp(0)}>
              <rect x="132" y="14" width="56" height="98" fill="rgba(245,158,11,0.14)" />
              <line x1="132" y1="14" x2="132" y2="112" stroke="var(--hl-amber)" strokeWidth={isAct(0) ? 1.8 : 1.1} strokeDasharray="4 3" />
              <line x1="188" y1="14" x2="188" y2="112" stroke="var(--hl-amber)" strokeWidth={isAct(0) ? 1.8 : 1.1} strokeDasharray="4 3" />
              <text x="122" y="122" fill="var(--hl-amber)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">a−δ</text>
              <text x="180" y="122" fill="var(--hl-amber)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">a+δ</text>
            </g>
            {/* Curve + punctured point */}
            <path d="M 32 96 Q 105 84, 160 56 T 288 22" fill="none" stroke="var(--hl-sky)" strokeWidth="2.4" />
            <circle cx="160" cy="56" r="4.5" fill="var(--bg-canvas)" stroke="var(--hl-emerald)" strokeWidth="2" />
            {/* Trapping box & dependency arrow (Step 2) */}
            <g opacity={sOp(2)}>
              <rect x="132" y="34" width="56" height="44" fill="none" stroke="var(--hl-emerald)" strokeWidth={isAct(2) ? 2 : 1.2} />
              <path d="M 218 36 L 218 76" stroke="var(--hl-emerald)" strokeWidth="1.3" />
              <text x="223" y="59" fill="var(--hl-emerald)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">ε → δ(ε)</text>
            </g>
          </>
        )

      case 'derivative-geometry':
        return (
          <>
            <path d="M 36 102 Q 125 94, 185 60 T 282 18" fill="none" stroke="var(--hl-sky)" strokeWidth="2.4" />
            {/* Tangent & secant line (Step 0) */}
            <g opacity={sOp(0)}>
              <line x1="65" y1="106" x2="262" y2="22" stroke="var(--hl-amber)" strokeWidth={isAct(0) ? 2.2 : 1.5} />
              <text x="222" y="25" fill="var(--hl-amber)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">h → 0</text>
            </g>
            {/* Rise (Step 1) */}
            <g opacity={sOp(1)}>
              <line x1="210" y1="80" x2="210" y2="45" stroke="var(--hl-amber)" strokeWidth={isAct(1) ? 2.6 : 1.8} />
              <text x="216" y="66" fill="var(--hl-amber)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">f(x+h)−f(x)</text>
            </g>
            {/* Run h (Step 2) */}
            <g opacity={sOp(2)}>
              <line x1="126" y1="80" x2="210" y2="80" stroke="var(--hl-emerald)" strokeWidth={isAct(2) ? 2.6 : 1.8} />
              <polyline points="202,80 202,72 210,72" fill="none" stroke="var(--hl-emerald)" strokeWidth="1.2" />
              <text x="164" y="94" fill="var(--hl-emerald)" fontSize="10" fontFamily="JetBrains Mono, monospace">h</text>
            </g>
            <circle cx="126" cy="80" r="4" fill="var(--hl-sky)" />
            <circle cx="210" cy="45" r="3.5" fill="var(--hl-amber)" />
          </>
        )

      case 'fundamental-theorem':
        return (
          <>
            {/* Axes */}
            <line x1="28" y1="98" x2="292" y2="98" stroke="var(--grid-axis)" strokeWidth="1.2" />
            {/* Accumulated Area (Step 0) */}
            <g opacity={sOp(0)}>
              <path d="M 62 98 L 62 72 Q 125 36, 198 50 L 198 98 Z" fill="var(--hl-sky-soft)" />
              <text x="112" y="82" fill="var(--hl-sky)" fontSize="10" fontFamily="JetBrains Mono, monospace">A(x)</text>
            </g>
            {/* Curve f(t) */}
            <path d="M 38 82 Q 125 30, 225 56 T 286 38" fill="none" stroke="var(--hl-sky)" strokeWidth="2.3" />
            {/* Slice dA = f(x)dx (Step 1) */}
            <g opacity={sOp(1)}>
              <rect x="196" y="50" width="9" height="48" fill="var(--hl-amber)" opacity="0.8" />
              <text x="210" y="72" fill="var(--hl-amber)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">dA = f(x)dx</text>
            </g>
            {/* Endpoints a, b for F(b)-F(a) (Step 2) */}
            <g opacity={sOp(2)}>
              <line x1="62" y1="70" x2="62" y2="104" stroke="var(--hl-emerald)" strokeWidth={isAct(2) ? 2 : 1.3} strokeDasharray="3 2" />
              <line x1="252" y1="48" x2="252" y2="104" stroke="var(--hl-emerald)" strokeWidth={isAct(2) ? 2 : 1.3} strokeDasharray="3 2" />
              <text x="58" y="116" fill="var(--hl-emerald)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">a</text>
              <text x="248" y="116" fill="var(--hl-emerald)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">b</text>
            </g>
          </>
        )

      case 'calculus-studio':
        return (
          <>
            {/* Axis Oy */}
            <line x1="74" y1="12" x2="74" y2="116" stroke="var(--grid-axis)" strokeWidth="1.3" strokeDasharray="4 3" />
            <text x="64" y="20" fill="var(--fg-muted)" fontSize="9" fontFamily="JetBrains Mono, monospace">Oy</text>
            {/* Circumference 2pi (Step 0) */}
            <g opacity={sOp(0)}>
              <ellipse cx="74" cy="36" rx="48" ry="12" fill="none" stroke="var(--hl-sky)" strokeWidth={isAct(0) ? 2.2 : 1.4} />
              <text x="20" y="34" fill="var(--hl-sky)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">2πr</text>
            </g>
            {/* Radius |x| (Step 1) */}
            <g opacity={sOp(1)}>
              <line x1="74" y1="92" x2="122" y2="92" stroke="var(--hl-emerald)" strokeWidth={isAct(1) ? 2.5 : 1.6} />
              <text x="92" y="105" fill="var(--hl-emerald)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">r=|x|</text>
            </g>
            {/* Shell wall & unrolled slab (Step 2) */}
            <g opacity={sOp(2)}>
              <rect x="116" y="36" width="8" height="56" fill="var(--hl-amber)" opacity="0.85" />
              <path d="M 142 64 L 170 64" stroke="var(--fg-muted)" strokeWidth="1.4" markerEnd="url(#arrow)" />
              <rect x="182" y="38" width="110" height="52" rx="2" fill="rgba(245,158,11,0.18)" stroke="var(--hl-amber)" strokeWidth={isAct(2) ? 2 : 1.4} />
              <text x="198" y="67" fill="var(--hl-amber)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">2πr · h · dx</text>
            </g>
          </>
        )

      case 'span-dot-duality':
        return (
          <>
            <line x1="36" y1="98" x2="286" y2="98" stroke="var(--grid-axis)" strokeWidth="1" />
            {/* Angle theta & vectors (Step 0) */}
            <g opacity={sOp(0)}>
              <line x1="56" y1="98" x2="245" y2="98" stroke="var(--hl-sky)" strokeWidth="2.5" />
              <line x1="56" y1="98" x2="178" y2="30" stroke="var(--hl-emerald)" strokeWidth="2.5" />
              <path d="M 94 98 A 38 38 0 0 0 83 76" fill="none" stroke="var(--hl-sky)" strokeWidth="1.6" />
              <text x="98" y="88" fill="var(--hl-sky)" fontSize="10" fontFamily="JetBrains Mono, monospace">θ</text>
              <text x="250" y="102" fill="var(--hl-sky)" fontSize="10" fontFamily="JetBrains Mono, monospace">v</text>
              <text x="182" y="28" fill="var(--hl-emerald)" fontSize="10" fontFamily="JetBrains Mono, monospace">u</text>
            </g>
            {/* Orthogonal drop (Step 1) */}
            <g opacity={sOp(1)}>
              <line x1="178" y1="30" x2="178" y2="98" stroke="var(--hl-rose)" strokeWidth={isAct(1) ? 2 : 1.3} strokeDasharray="4 3" />
              <polyline points="170,98 170,90 178,90" fill="none" stroke="var(--hl-rose)" strokeWidth="1.4" />
            </g>
            {/* Projection shadow (Step 2) */}
            <g opacity={sOp(2)}>
              <line x1="56" y1="98" x2="178" y2="98" stroke="var(--hl-amber)" strokeWidth={isAct(2) ? 4 : 3} />
              <text x="92" y="115" fill="var(--hl-amber)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">proj_v(u)</text>
            </g>
          </>
        )

      case 'lin-transform':
        return (
          <>
            {/* Input grid (Step 2) */}
            <g opacity={sOp(2)}>
              <rect x="28" y="24" width="74" height="74" fill="var(--hl-sky-soft)" stroke="var(--hl-sky)" strokeWidth={isAct(2) ? 2 : 1.2} />
              <line x1="65" y1="24" x2="65" y2="98" stroke="var(--hl-sky)" strokeWidth="0.9" opacity="0.5" />
              <line x1="28" y1="61" x2="102" y2="61" stroke="var(--hl-sky)" strokeWidth="0.9" opacity="0.5" />
              <text x="45" y="114" fill="var(--hl-sky)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">dim = n</text>
            </g>
            <text x="116" y="65" fill="var(--fg-muted)" fontSize="13" fontFamily="JetBrains Mono, monospace">→</text>
            {/* Im(A) surviving line (Step 1) */}
            <g opacity={sOp(1)}>
              <line x1="145" y1="96" x2="292" y2="28" stroke="var(--hl-sky)" strokeWidth={isAct(1) ? 3.2 : 2.2} />
              <text x="230" y="34" fill="var(--hl-sky)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">Im(A)</text>
            </g>
            {/* ker(A) collapsing to 0 (Step 0) */}
            <g opacity={sOp(0)}>
              <line x1="168" y1="26" x2="268" y2="96" stroke="var(--hl-rose)" strokeWidth={isAct(0) ? 2.2 : 1.4} strokeDasharray="4 3" />
              <circle cx="218" cy="61" r="4.5" fill="var(--hl-rose)" />
              <text x="150" y="22" fill="var(--hl-rose)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">ker(A) → 0</text>
            </g>
          </>
        )

      case 'cross-product-3d':
        return (
          <>
            {/* Parallelogram u, v (Step 0) */}
            <g opacity={sOp(0)}>
              <polygon points="85,96 205,96 245,68 125,68" fill="var(--hl-sky-soft)" stroke="var(--hl-sky)" strokeWidth={isAct(0) ? 2 : 1.3} />
              <line x1="85" y1="96" x2="205" y2="96" stroke="var(--hl-sky)" strokeWidth="2.4" />
              <line x1="85" y1="96" x2="125" y2="68" stroke="var(--hl-emerald)" strokeWidth="2.4" />
              <text x="150" y="110" fill="var(--hl-sky)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">u</text>
              <text x="108" y="65" fill="var(--hl-emerald)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">v</text>
            </g>
            {/* Normal u x v & c volume (Step 1) */}
            <g opacity={sOp(1)}>
              <line x1="85" y1="96" x2="85" y2="20" stroke="var(--hl-amber)" strokeWidth={isAct(1) ? 3 : 2.2} />
              <line x1="85" y1="96" x2="145" y2="26" stroke="var(--hl-rose)" strokeWidth="1.8" strokeDasharray="3 3" />
              <text x="92" y="24" fill="var(--hl-amber)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">u × v</text>
              <text x="150" y="30" fill="var(--hl-rose)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">c</text>
            </g>
            {/* Collapse badge (Step 2) */}
            <g opacity={sOp(2)}>
              <text x="208" y="42" fill="var(--fg-secondary)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">u∥v ⇒ u×v=0</text>
            </g>
          </>
        )

      case 'change-of-basis':
        return (
          <>
            {/* Bob's basis P (Step 0) */}
            <g opacity={sOp(0)}>
              <rect x="24" y="28" width="66" height="66" rx="6" fill="var(--hl-sky-soft)" stroke="var(--hl-sky)" strokeWidth={isAct(0) ? 2 : 1.2} />
              <text x="37" y="58" fill="var(--hl-sky)" fontSize="10" fontFamily="JetBrains Mono, monospace">Basis B</text>
              <text x="43" y="74" fill="var(--fg-secondary)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">[v]_B</text>
              <path d="M 92 52 L 122 52" stroke="var(--hl-sky)" strokeWidth="1.8" />
              <text x="99" y="45" fill="var(--hl-sky)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">P</text>
            </g>
            {/* Standard operator A (Step 1) */}
            <g opacity={sOp(1)}>
              <rect x="126" y="28" width="68" height="66" rx="6" fill="rgba(245,158,11,0.14)" stroke="var(--hl-amber)" strokeWidth={isAct(1) ? 2 : 1.2} />
              <text x="137" y="58" fill="var(--hl-amber)" fontSize="10" fontFamily="JetBrains Mono, monospace">Std A</text>
              <text x="142" y="74" fill="var(--fg-secondary)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">v → Av</text>
            </g>
            {/* P^-1 return (Step 2) */}
            <g opacity={sOp(2)}>
              <path d="M 196 52 L 226 52" stroke="var(--hl-emerald)" strokeWidth="1.8" />
              <text x="200" y="45" fill="var(--hl-emerald)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">P⁻¹</text>
              <rect x="228" y="28" width="68" height="66" rx="6" fill="var(--hl-emerald-soft)" stroke="var(--hl-emerald)" strokeWidth={isAct(2) ? 2 : 1.2} />
              <text x="241" y="58" fill="var(--hl-emerald)" fontSize="10" fontFamily="JetBrains Mono, monospace">A_B</text>
              <text x="239" y="74" fill="var(--fg-secondary)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">P⁻¹AP</text>
            </g>
          </>
        )

      case 'gram-schmidt':
        return (
          <>
            <line x1="56" y1="98" x2="260" y2="98" stroke="var(--hl-sky)" strokeWidth="2.4" />
            <text x="252" y="112" fill="var(--hl-sky)" fontSize="10" fontFamily="JetBrains Mono, monospace">e₁</text>
            <line x1="56" y1="98" x2="188" y2="26" stroke="var(--fg-secondary)" strokeWidth="2" />
            <text x="192" y="26" fill="var(--fg-secondary)" fontSize="10" fontFamily="JetBrains Mono, monospace">v₂</text>
            {/* Subtracted shadow (Step 0) */}
            <g opacity={sOp(0)}>
              <line x1="56" y1="98" x2="188" y2="98" stroke="var(--hl-amber)" strokeWidth={isAct(0) ? 3.5 : 2.5} />
              <line x1="188" y1="26" x2="188" y2="98" stroke="var(--hl-amber)" strokeWidth="1.4" strokeDasharray="4 3" />
              <text x="102" y="114" fill="var(--hl-amber)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">(v₂·e₁)e₁</text>
            </g>
            {/* Normalized e2 (Step 1) */}
            <g opacity={sOp(1)}>
              <line x1="56" y1="98" x2="56" y2="28" stroke="var(--hl-emerald)" strokeWidth={isAct(1) ? 3 : 2.2} />
              <text x="34" y="34" fill="var(--hl-emerald)" fontSize="10" fontFamily="JetBrains Mono, monospace">e₂</text>
            </g>
            {/* Orthonormal right angle (Step 2) */}
            <g opacity={sOp(2)}>
              <polyline points="56,84 70,84 70,98" fill="none" stroke="var(--hl-emerald)" strokeWidth="1.6" />
              <text x="220" y="54" fill="var(--hl-emerald)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">A = QR</text>
            </g>
          </>
        )

      case 'eigen-quadratic':
        return (
          <>
            {/* Symmetric ellipses (Step 0) */}
            <g opacity={sOp(0)} transform="translate(160 64) rotate(-24)">
              <ellipse cx="0" cy="0" rx="82" ry="38" fill="var(--hl-sky-soft)" stroke="var(--hl-sky)" strokeWidth={isAct(0) ? 1.8 : 1.1} />
              <ellipse cx="0" cy="0" rx="50" ry="22" fill="none" stroke="var(--hl-sky)" strokeWidth="1.1" />
            </g>
            {/* Principal axes v1, v2 (Step 1) */}
            <g opacity={sOp(1)} transform="translate(160 64) rotate(-24)">
              <line x1="-92" y1="0" x2="92" y2="0" stroke="var(--hl-amber)" strokeWidth={isAct(1) ? 2.4 : 1.6} />
              <line x1="0" y1="-48" x2="0" y2="48" stroke="var(--hl-emerald)" strokeWidth={isAct(1) ? 2.4 : 1.6} />
              <text x="74" y="-8" fill="var(--hl-amber)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">v₁(λ₁)</text>
              <text x="6" y="-36" fill="var(--hl-emerald)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">v₂(λ₂)</text>
            </g>
            {/* Saddle indicator (Step 2) */}
            <g opacity={sOp(2)}>
              <text x="226" y="114" fill="var(--hl-rose)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">λ₁λ₂ &lt; 0: saddle</text>
            </g>
          </>
        )

      case 'multivariable-jacobian':
        return (
          <>
            {/* Input grid cell */}
            <g opacity={sOp(0)}>
              <rect x="34" y="42" width="44" height="44" fill="var(--hl-sky-soft)" stroke="var(--hl-sky)" strokeWidth="1.6" />
              <text x="41" y="102" fill="var(--hl-sky)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">du dv</text>
            </g>
            <text x="94" y="68" fill="var(--fg-muted)" fontSize="13">→</text>
            {/* Warped parallelogram |det J| (Step 1) */}
            <g opacity={sOp(1)}>
              <polygon points="122,90 198,74 222,28 146,44" fill="rgba(245,158,11,0.18)" stroke="var(--hl-amber)" strokeWidth={isAct(1) ? 2.2 : 1.4} />
              <text x="150" y="63" fill="var(--hl-amber)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">|det J|</text>
            </g>
            {/* Polar wedge r dr dtheta (Step 2) */}
            <g opacity={sOp(2)}>
              <path d="M 244 90 L 290 76 A 48 48 0 0 0 268 42 Z" fill="var(--hl-emerald-soft)" stroke="var(--hl-emerald)" strokeWidth={isAct(2) ? 2 : 1.2} />
              <text x="252" y="105" fill="var(--hl-emerald)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">r dr dθ</text>
            </g>
          </>
        )

      case 'contour-integral':
        return (
          <>
            {/* Field arrows F(r(t)) (Step 0) */}
            <g opacity={sOp(0)}>
              {[50, 110, 170, 230].map((x) => (
                <g key={x}>
                  <line x1={x} y1="30" x2={x + 22} y2="24" stroke="var(--hl-sky)" strokeWidth="1.5" />
                  <line x1={x} y1="96" x2={x + 22} y2="90" stroke="var(--hl-sky)" strokeWidth="1.5" />
                </g>
              ))}
              <text x="256" y="26" fill="var(--hl-sky)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">F(r)</text>
            </g>
            {/* Path C & tangent r'(t) (Step 1) */}
            <g opacity={sOp(1)}>
              <path d="M 48 88 Q 145 20, 254 78" fill="none" stroke="var(--hl-amber)" strokeWidth="2.2" />
              <line x1="148" y1="53" x2="196" y2="51" stroke="var(--hl-amber)" strokeWidth={isAct(1) ? 2.8 : 2} />
              <text x="156" y="44" fill="var(--hl-amber)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">r′(t)dt</text>
            </g>
            {/* Closed conservative loop (Step 2) */}
            <g opacity={sOp(2)}>
              <ellipse cx="268" cy="76" rx="28" ry="18" fill="none" stroke="var(--hl-emerald)" strokeWidth={isAct(2) ? 2 : 1.3} strokeDasharray="4 3" />
              <text x="245" y="110" fill="var(--hl-emerald)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">∮ = 0</text>
            </g>
          </>
        )

      case 'calculus-3-series':
        return (
          <>
            <path d="M 32 92 Q 110 22, 175 64 T 288 32" fill="none" stroke="var(--hl-sky)" strokeWidth="2.4" />
            {/* Taylor polynomials (Step 1) */}
            <g opacity={sOp(1)}>
              <line x1="70" y1="36" x2="215" y2="74" stroke="var(--hl-emerald)" strokeWidth="1.5" strokeDasharray="4 3" />
              <path d="M 62 76 Q 130 28, 224 72" fill="none" stroke="var(--hl-amber)" strokeWidth={isAct(1) ? 2.2 : 1.5} />
              <text x="228" y="76" fill="var(--hl-amber)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">T_N(x)</text>
            </g>
            {/* Center a (Step 0) */}
            <g opacity={sOp(0)}>
              <circle cx="136" cy="52" r="4.5" fill="var(--hl-sky)" />
              <text x="132" y="42" fill="var(--hl-sky)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">a</text>
            </g>
            {/* Radius (x-a)^n (Step 2) */}
            <g opacity={sOp(2)}>
              <line x1="84" y1="106" x2="188" y2="106" stroke="var(--hl-emerald)" strokeWidth={isAct(2) ? 2.2 : 1.4} />
              <text x="115" y="120" fill="var(--hl-emerald)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">(x − a)ⁿ</text>
            </g>
          </>
        )

      case 'discrete-graphs':
        return (
          <>
            <g opacity={sOp(2)}>
              <line x1="56" y1="64" x2="152" y2="30" stroke="var(--hl-sky)" strokeWidth="2" />
              <line x1="56" y1="64" x2="152" y2="96" stroke="var(--grid-axis)" strokeWidth="1.5" />
              <line x1="152" y1="96" x2="254" y2="64" stroke="var(--grid-axis)" strokeWidth="1.5" />
            </g>
            {/* Relaxation via u -> v (Step 1) */}
            <g opacity={sOp(1)}>
              <line x1="152" y1="30" x2="254" y2="64" stroke="var(--hl-amber)" strokeWidth={isAct(1) ? 3 : 2} />
              <text x="195" y="36" fill="var(--hl-amber)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">w(u,v) ≥ 0</text>
            </g>
            {/* min comparison at v (Step 0) */}
            <g opacity={sOp(0)}>
              <circle cx="56" cy="64" r="11" fill="var(--bg-canvas)" stroke="var(--hl-emerald)" strokeWidth="2" />
              <circle cx="152" cy="30" r="11" fill="var(--bg-canvas)" stroke="var(--hl-sky)" strokeWidth="2" />
              <circle cx="152" cy="96" r="11" fill="var(--bg-canvas)" stroke="var(--grid-axis)" strokeWidth="1.5" />
              <circle cx="254" cy="64" r="12" fill="var(--bg-canvas)" stroke="var(--hl-amber)" strokeWidth={isAct(0) ? 2.6 : 2} />
              <text x="52" y="68" fill="var(--hl-emerald)" fontSize="10" fontFamily="JetBrains Mono, monospace">s</text>
              <text x="148" y="34" fill="var(--hl-sky)" fontSize="10" fontFamily="JetBrains Mono, monospace">u</text>
              <text x="250" y="68" fill="var(--hl-amber)" fontSize="10" fontFamily="JetBrains Mono, monospace">v</text>
            </g>
          </>
        )

      case 'gradient-descent':
        return (
          <>
            <ellipse cx="215" cy="64" rx="76" ry="44" fill="none" stroke="var(--hl-sky)" strokeWidth="1.2" opacity="0.5" />
            <ellipse cx="215" cy="64" rx="48" ry="27" fill="none" stroke="var(--hl-sky)" strokeWidth="1.2" opacity="0.7" />
            <ellipse cx="215" cy="64" rx="22" ry="12" fill="var(--hl-emerald-soft)" stroke="var(--hl-emerald)" strokeWidth="1.4" />
            {/* Descent path & step alpha (Step 1) */}
            <g opacity={sOp(1)}>
              <polyline points="62,36 122,48 168,58 206,64" fill="none" stroke="var(--hl-amber)" strokeWidth={isAct(1) ? 2.8 : 2} />
              <circle cx="62" cy="36" r="4" fill="var(--hl-amber)" />
              <text x="54" y="26" fill="var(--hl-amber)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">x₀</text>
            </g>
            {/* -grad f vs +grad f (Step 0 & Step 2) */}
            <g opacity={sOp(0)}>
              <line x1="122" y1="48" x2="156" y2="55" stroke="var(--hl-emerald)" strokeWidth={isAct(0) || isAct(2) ? 2.6 : 1.8} />
              <line x1="122" y1="48" x2="94" y2="41" stroke="var(--hl-rose)" strokeWidth="1.5" strokeDasharray="3 2" />
              <text x="138" y="38" fill="var(--hl-emerald)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">−α∇f</text>
              <text x="82" y="57" fill="var(--hl-rose)" fontSize="9" fontFamily="JetBrains Mono, monospace">+∇f</text>
            </g>
          </>
        )

      case 'prob-clt':
        return (
          <>
            <line x1="28" y1="100" x2="292" y2="100" stroke="var(--grid-axis)" strokeWidth="1.2" />
            {/* Shift mean mu (Step 0) */}
            <g opacity={sOp(0)}>
              <rect x="40" y="64" width="60" height="36" fill="var(--hl-sky-soft)" stroke="var(--hl-sky)" strokeWidth="1.4" />
              <text x="58" y="114" fill="var(--hl-sky)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">μ</text>
              <path d="M 110 80 L 146 80" stroke="var(--hl-amber)" strokeWidth="1.8" />
            </g>
            {/* Width sigma / sqrt(n) (Step 1) */}
            <g opacity={sOp(1)}>
              <line x1="195" y1="62" x2="245" y2="62" stroke="var(--hl-amber)" strokeWidth={isAct(1) ? 2.2 : 1.5} />
              <text x="200" y="54" fill="var(--hl-amber)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">σ/√n</text>
            </g>
            {/* Gaussian bell N(0,1) (Step 2) */}
            <g opacity={sOp(2)}>
              <path d="M 152 100 C 178 100, 194 22, 220 22 C 246 22, 262 100, 288 100" fill="var(--hl-emerald-soft)" stroke="var(--hl-emerald)" strokeWidth={isAct(2) ? 2.6 : 1.8} />
              <text x="204" y="114" fill="var(--hl-emerald)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">N(0,1)</text>
            </g>
          </>
        )

      case 'abstract-groups':
        return (
          <>
            {/* Coset blocks (Step 0) */}
            <g opacity={sOp(0)}>
              {[0, 1, 2].map((i) => (
                <rect key={i} x={32 + i * 54} y="30" width="46" height="62" rx="5" fill={i === 0 ? 'var(--hl-sky-soft)' : 'var(--bg-panel)'} stroke={i === 0 ? 'var(--hl-sky)' : 'var(--border-grid)'} strokeWidth={isAct(0) ? 1.8 : 1.2} />
              ))}
              <text x="48" y="65" fill="var(--hl-sky)" fontSize="10" fontFamily="JetBrains Mono, monospace">H</text>
              <text x="98" y="65" fill="var(--fg-secondary)" fontSize="10" fontFamily="JetBrains Mono, monospace">gH</text>
              <text x="150" y="65" fill="var(--fg-secondary)" fontSize="10" fontFamily="JetBrains Mono, monospace">g²H</text>
              <text x="58" y="110" fill="var(--hl-sky)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">|G| = |H|·[G:H]</text>
            </g>
            {/* Cyclic identity & Cayley diagonal (Step 1 & Step 2) */}
            <g opacity={sOp(1)}>
              <circle cx="248" cy="58" r="26" fill="none" stroke="var(--hl-amber)" strokeWidth={isAct(1) ? 2 : 1.3} strokeDasharray="4 3" />
              <circle cx="248" cy="32" r="4" fill="var(--hl-emerald)" />
              <text x="244" y="23" fill="var(--hl-emerald)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">e</text>
              <text x="228" y="102" fill="var(--hl-amber)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">a^|G|=e</text>
            </g>
          </>
        )

      case 'numerical-analysis':
        return (
          <>
            <line x1="28" y1="94" x2="292" y2="94" stroke="var(--grid-axis)" strokeWidth="1.2" />
            <path d="M 48 106 Q 160 88, 250 18" fill="none" stroke="var(--hl-sky)" strokeWidth="2.3" />
            {/* Height f(x_n) (Step 0) */}
            <g opacity={sOp(0)}>
              <line x1="224" y1="38" x2="224" y2="94" stroke="var(--hl-emerald)" strokeWidth={isAct(0) ? 2.4 : 1.5} strokeDasharray="4 3" />
              <text x="230" y="68" fill="var(--hl-emerald)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">f(x_n)</text>
            </g>
            {/* Tangent line (Step 1) */}
            <g opacity={sOp(1)}>
              <line x1="118" y1="108" x2="246" y2="24" stroke="var(--hl-amber)" strokeWidth={isAct(1) ? 2.4 : 1.7} />
              <circle cx="140" cy="94" r="4" fill="var(--hl-amber)" />
              <text x="122" y="114" fill="var(--hl-amber)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">x_{'{'}n+1{'}'}</text>
            </g>
            {/* Flat tangent warning (Step 2) */}
            <g opacity={sOp(2)}>
              <text x="42" y="34" fill="var(--hl-rose)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">f′ ≈ 0 ⇒ shoot!</text>
            </g>
          </>
        )

      case 'functional-lp':
        return (
          <>
            {/* p=1 diamond, p=2 circle, p=inf square (Step 0 & 1) */}
            <g opacity={sOp(0)}>
              <rect x="118" y="22" width="84" height="84" fill="none" stroke="var(--fg-muted)" strokeWidth="1.2" strokeDasharray="3 3" />
              <circle cx="160" cy="64" r="42" fill="var(--hl-sky-soft)" stroke="var(--hl-sky)" strokeWidth={isAct(0) ? 2.2 : 1.5} />
              <polygon points="160,22 202,64 160,106 118,64" fill="none" stroke="var(--hl-amber)" strokeWidth={isAct(1) ? 2.2 : 1.5} />
            </g>
            {/* Pinched p < 1 non-convex (Step 2) */}
            <g opacity={sOp(2)}>
              <path d="M 160 22 Q 165 59, 202 64 Q 165 69, 160 106 Q 155 69, 118 64 Q 155 59, 160 22 Z" fill="none" stroke="var(--hl-rose)" strokeWidth={isAct(2) ? 2.2 : 1.4} />
              <text x="218" y="48" fill="var(--hl-sky)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">p ≥ 1 convex</text>
              <text x="218" y="66" fill="var(--hl-rose)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">p &lt; 1 pinched</text>
            </g>
          </>
        )

      case 'numerical-ode':
        return (
          <>
            <path d="M 38 28 Q 130 88, 276 98" fill="none" stroke="var(--hl-sky)" strokeWidth="2.2" />
            {/* Euler tangent step h*f (Step 0) */}
            <g opacity={sOp(0)}>
              <line x1="60" y1="42" x2="128" y2="78" stroke="var(--hl-amber)" strokeWidth={isAct(0) ? 2.6 : 1.8} />
              <line x1="60" y1="42" x2="128" y2="42" stroke="var(--fg-muted)" strokeWidth="1" strokeDasharray="3 2" />
              <text x="90" y="36" fill="var(--fg-secondary)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">h</text>
            </g>
            {/* Amplification (1+h*lambda) (Step 1) */}
            <g opacity={sOp(1)}>
              <circle cx="60" cy="42" r="4" fill="var(--hl-emerald)" />
              <circle cx="128" cy="78" r="4" fill="var(--hl-emerald)" />
              <text x="136" y="74" fill="var(--hl-emerald)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">(1+hλ)y_n</text>
            </g>
            {/* Stiff blowup (Step 2) */}
            <g opacity={sOp(2)}>
              <polyline points="175,92 204,34 232,108 260,22" fill="none" stroke="var(--hl-rose)" strokeWidth={isAct(2) ? 2.2 : 1.3} strokeDasharray="4 3" />
              <text x="206" y="20" fill="var(--hl-rose)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">h|λ|&gt;2</text>
            </g>
          </>
        )

      case 'optimal-control':
        return (
          <>
            <line x1="36" y1="64" x2="284" y2="64" stroke="var(--grid-axis)" strokeWidth="1" />
            <line x1="160" y1="14" x2="160" y2="114" stroke="var(--grid-axis)" strokeWidth="1" />
            {/* LQR spiral (Step 0 & 1) */}
            <g opacity={sOp(0)}>
              <path d="M 62 30 Q 190 22, 198 64 Q 196 86, 160 64" fill="none" stroke="var(--hl-emerald)" strokeWidth={isAct(0) || isAct(1) ? 2.4 : 1.6} />
              <text x="206" y="42" fill="var(--hl-emerald)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">LQR −Kx</text>
            </g>
            {/* Bang-bang switch curve (Step 2) */}
            <g opacity={sOp(2)}>
              <path d="M 96 18 Q 142 54, 160 64 Q 178 74, 224 110" fill="none" stroke="var(--hl-amber)" strokeWidth={isAct(2) ? 2.4 : 1.5} strokeDasharray="4 3" />
              <text x="52" y="108" fill="var(--hl-amber)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">switch curve</text>
            </g>
            <circle cx="160" cy="64" r="3.5" fill="var(--fg-primary)" />
          </>
        )

      case 'combinatorial-tsp':
        return (
          <>
            {/* Landscape curve */}
            <path d="M 32 50 Q 68 96, 102 68 Q 134 40, 168 62 Q 212 108, 268 40" fill="none" stroke="var(--hl-sky)" strokeWidth="2.2" />
            {/* Uphill escape (Step 1) */}
            <g opacity={sOp(1)}>
              <path d="M 86 78 Q 124 38, 160 56" fill="none" stroke="var(--hl-amber)" strokeWidth={isAct(1) ? 2.4 : 1.6} strokeDasharray="4 3" />
              <text x="100" y="34" fill="var(--hl-amber)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">exp(−ΔE/T)</text>
            </g>
            {/* Cooled global minimum (Step 0 & 2) */}
            <g opacity={sOp(2)}>
              <circle cx="218" cy="84" r="5" fill="var(--hl-emerald)" />
              <text x="200" y="106" fill="var(--hl-emerald)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">T→0 min</text>
            </g>
          </>
        )

      case 'pde-heat-wave':
        return (
          <>
            <line x1="28" y1="102" x2="292" y2="102" stroke="var(--grid-axis)" strokeWidth="1.2" />
            {/* Initial spike & diffused curve (Step 0) */}
            <g opacity={sOp(0)}>
              <path d="M 40 102 Q 160 12, 280 102" fill="none" stroke="var(--fg-muted)" strokeWidth="1.3" strokeDasharray="4 3" />
              <path d="M 40 102 Q 160 44, 280 102" fill="var(--hl-sky-soft)" stroke="var(--hl-sky)" strokeWidth={isAct(0) ? 2.6 : 2} />
            </g>
            {/* CFL ratio (Step 1) */}
            <g opacity={sOp(1)}>
              <text x="42" y="28" fill="var(--hl-amber)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">r = αΔt/(Δx)²</text>
            </g>
            {/* Sawtooth blowup r > 0.5 (Step 2) */}
            <g opacity={sOp(2)}>
              <polyline points="92,100 112,32 132,102 152,24 172,104 192,28 212,100" fill="none" stroke="var(--hl-rose)" strokeWidth={isAct(2) ? 2 : 1.2} />
              <text x="220" y="28" fill="var(--hl-rose)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">r &gt; 0.5</text>
            </g>
          </>
        )

      case 'modeling-dynamics':
        return (
          <>
            <line x1="28" y1="100" x2="292" y2="100" stroke="var(--grid-axis)" strokeWidth="1.2" />
            {/* S curve */}
            <path d="M 36 28 Q 130 30, 175 72 T 282 94" fill="none" stroke="var(--hl-sky)" strokeWidth="2" />
            {/* Epidemic I(t) spike R0 > 1 (Step 1 & 2) */}
            <g opacity={sOp(2)}>
              <path d="M 36 96 Q 120 88, 152 34 Q 186 88, 282 98" fill="rgba(245,158,11,0.14)" stroke="var(--hl-amber)" strokeWidth={isAct(2) ? 2.6 : 1.8} />
              <text x="130" y="25" fill="var(--hl-amber)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">R₀ = β/γ &gt; 1</text>
            </g>
            {/* R recovery (Step 0) */}
            <g opacity={sOp(0)}>
              <path d="M 36 98 Q 140 94, 190 48 T 282 26" fill="none" stroke="var(--hl-emerald)" strokeWidth="1.8" strokeDasharray="4 3" />
              <text x="242" y="22" fill="var(--hl-emerald)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">−γI → R</text>
            </g>
          </>
        )

      case 'time-series-ar1':
        return (
          <>
            {/* Stationary corridor (Step 1 & 2) */}
            <g opacity={sOp(1)}>
              <rect x="28" y="34" width="264" height="58" fill="var(--hl-emerald-soft)" />
              <line x1="28" y1="63" x2="292" y2="63" stroke="var(--grid-axis)" strokeWidth="1" strokeDasharray="3 3" />
              <text x="218" y="27" fill="var(--hl-emerald)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">|φ| &lt; 1</text>
            </g>
            {/* AR(1) series (Step 0) */}
            <g opacity={sOp(0)}>
              <polyline points="32,64 58,46 84,72 110,54 136,68 162,48 188,62 214,76 240,56 266,64" fill="none" stroke="var(--hl-sky)" strokeWidth={isAct(0) ? 2.4 : 1.8} />
            </g>
            {/* Unit root drift */}
            <g opacity={sOp(2)}>
              <polyline points="32,64 76,58 120,44 164,34 208,22 252,18" fill="none" stroke="var(--hl-rose)" strokeWidth="1.5" strokeDasharray="4 3" />
              <text x="34" y="114" fill="var(--hl-rose)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">φ=1 random walk</text>
            </g>
          </>
        )

      case 'queueing-mm1':
        return (
          <>
            <line x1="36" y1="100" x2="286" y2="100" stroke="var(--grid-axis)" strokeWidth="1.2" />
            <line x1="250" y1="16" x2="250" y2="100" stroke="var(--hl-rose)" strokeWidth="1.4" strokeDasharray="4 3" />
            <text x="234" y="114" fill="var(--hl-rose)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">ρ=1</text>
            {/* Queue curve rho/(1-rho) (Step 1) */}
            <g opacity={sOp(1)}>
              <path d="M 36 98 Q 186 94, 224 62 Q 238 42, 244 16" fill="none" stroke="var(--hl-amber)" strokeWidth={isAct(1) ? 2.8 : 2} />
              <text x="148" y="54" fill="var(--hl-amber)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">L = ρ/(1−ρ)</text>
            </g>
            <g opacity={sOp(0)}>
              <text x="42" y="34" fill="var(--hl-sky)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">ρ = λ/μ</text>
            </g>
            <g opacity={sOp(2)}>
              <text x="42" y="54" fill="var(--hl-emerald)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">L = λW</text>
            </g>
          </>
        )

      case 'monte-carlo-pi':
        return (
          <>
            {/* Quarter circle & dots (Step 0) */}
            <g opacity={sOp(0)}>
              <rect x="28" y="20" width="84" height="84" fill="none" stroke="var(--border-grid)" strokeWidth="1.4" />
              <path d="M 28 20 A 84 84 0 0 1 112 104 L 28 104 Z" fill="var(--hl-sky-soft)" stroke="var(--hl-sky)" strokeWidth="1.6" />
              <circle cx="52" cy="72" r="2.5" fill="var(--hl-emerald)" />
              <circle cx="76" cy="84" r="2.5" fill="var(--hl-emerald)" />
              <circle cx="96" cy="34" r="2.5" fill="var(--hl-rose)" />
            </g>
            {/* 1/sqrt(N) error line (Step 1 & 2) */}
            <g opacity={sOp(1)}>
              <line x1="146" y1="28" x2="286" y2="92" stroke="var(--hl-amber)" strokeWidth={isAct(1) ? 2.5 : 1.8} />
              <text x="194" y="44" fill="var(--hl-amber)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">RMSE ∝ σ/√N</text>
            </g>
            <g opacity={sOp(2)}>
              <line x1="146" y1="54" x2="286" y2="106" stroke="var(--hl-emerald)" strokeWidth="1.6" strokeDasharray="4 3" />
              <text x="150" y="98" fill="var(--hl-emerald)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">w = p/q</text>
            </g>
          </>
        )

      case 'logic-sets-complex':
        return (
          <>
            <g opacity={sOp(0)}>
              <circle cx="90" cy="64" r="40" fill="none" stroke="var(--hl-sky)" strokeWidth={isAct(0) ? 2.2 : 1.3} strokeDasharray="4 3" />
              <line x1="36" y1="64" x2="144" y2="64" stroke="var(--grid-axis)" strokeWidth="1" />
              <line x1="90" y1="16" x2="90" y2="112" stroke="var(--grid-axis)" strokeWidth="1" />
            </g>
            <g opacity={sOp(1)}>
              <polygon points="130,64 110,29 70,29 50,64 70,99 110,99" fill="var(--hl-sky-soft)" stroke="var(--hl-emerald)" strokeWidth={isAct(1) ? 2.1 : 1.4} />
              <circle cx="130" cy="64" r="3.5" fill="var(--hl-emerald)" />
              <circle cx="110" cy="29" r="3.5" fill="var(--hl-emerald)" />
              <circle cx="70" cy="29" r="3.5" fill="var(--hl-emerald)" />
              <circle cx="50" cy="64" r="3.5" fill="var(--hl-emerald)" />
              <circle cx="70" cy="99" r="3.5" fill="var(--hl-emerald)" />
              <circle cx="110" cy="99" r="3.5" fill="var(--hl-emerald)" />
              <text x="150" y="54" fill="var(--hl-emerald)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">wⁿ = r eⁱᶿ</text>
              <text x="150" y="72" fill="var(--hl-amber)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">zⁿ = rⁿ eⁱⁿᶿ</text>
              <text x="150" y="90" fill="var(--fg-muted)" fontSize="9" fontFamily="JetBrains Mono, monospace">step = 2π / n</text>
            </g>
          </>
        )

      case 'complex-conformal':
      default:
        return (
          <>
            {/* Straight grid in z-plane (Step 0) */}
            <g opacity={sOp(0)}>
              <rect x="26" y="26" width="76" height="76" fill="none" stroke="var(--border-grid)" strokeWidth="1.2" />
              <line x1="64" y1="26" x2="64" y2="102" stroke="var(--hl-sky)" strokeWidth="1.8" />
              <line x1="26" y1="64" x2="102" y2="64" stroke="var(--hl-amber)" strokeWidth="1.8" />
              <polyline points="64,54 74,54 74,64" fill="none" stroke="var(--hl-emerald)" strokeWidth="1.3" />
            </g>
            <text x="118" y="68" fill="var(--fg-muted)" fontSize="13">→</text>
            {/* Bent conformal curves keeping 90 deg (Step 1) */}
            <g opacity={sOp(1)}>
              <path d="M 156 100 Q 198 44, 274 28" fill="none" stroke="var(--hl-sky)" strokeWidth="2" />
              <path d="M 176 24 Q 214 66, 282 96" fill="none" stroke="var(--hl-amber)" strokeWidth="2" />
              <circle cx="212" cy="59" r="3" fill="var(--hl-emerald)" />
            </g>
            {/* Critical point f'(z0)=0 (Step 2) */}
            <g opacity={sOp(2)}>
              <circle cx="164" cy="96" r="4" fill="var(--hl-rose)" />
              <text x="172" y="114" fill="var(--hl-rose)" fontSize="9.5" fontFamily="JetBrains Mono, monospace">f′(z₀)=0 breaks 90°</text>
            </g>
          </>
        )
    }
  }

  return (
    <svg
      viewBox="0 0 320 128"
      className="w-full h-auto block select-none"
      role="img"
      aria-label={`Geometric schematic for ${moduleId}`}
    >
      {renderScene()}
    </svg>
  )
}
