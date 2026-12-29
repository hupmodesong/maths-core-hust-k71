export type CalcMainTab = 'area' | 'arc' | 'volume' | 'surface'

export interface CalcPreset {
  name: string
  tier: 'starter' | 'standard' | 'edge'
  exprs: Record<string, string>
  a: number
  b: number
  p: number
  q: number
  pLabel?: string
  qLabel?: string
  liveLatex: (p: string, q: string, axis: 'Ox' | 'Oy') => string
}

export interface CalcSubMode {
  id: string
  tab: CalcMainTab
  pill: string
  title: string
  coordBadge: string
  is3D: boolean
  hasAxisToggle?: boolean
  defaultAxis?: 'Ox' | 'Oy'
  supportsShellUnroll?: boolean
  varName: string
  boundLabels: [string, string]
  formulaLatex: string | { Ox: string; Oy: string }
  note: string | { Ox: string; Oy: string }
  inputs: { key: string; label: string }[]
  presets: CalcPreset[]
}

export const CALC_MODES: CalcSubMode[] = [
  // 1. PLANAR AREA
  {
    id: 'area_fx',
    tab: 'area',
    pill: 'y = f(x), g(x)',
    title: 'Planar Area Between Curves',
    coordBadge: 'Cartesian (dx)',
    is3D: false,
    varName: 'x',
    boundLabels: ['a', 'b'],
    formulaLatex: 'A = \\int_a^b |f(x) - g(x)|\\,dx',
    note: 'Vertical slice of width dx and height |f(x) - g(x)|.',
    inputs: [
      { key: 'f', label: 'f(x)' },
      { key: 'g', label: 'g(x)' },
    ],
    presets: [
      {
        name: 'Parabola & Line: p·x - q·x² vs x',
        tier: 'starter',
        exprs: { f: 'p*x - q*x^2', g: 'x' },
        a: 0,
        b: 2,
        p: 3,
        q: 1,
        pLabel: 'Slope p',
        qLabel: 'Curvature q',
        liveLatex: (p, q) => `f(x)=${p}x-${q}x^2,\\; g(x)=x`,
      },
      {
        name: 'Sine & Cosine Wave: p·cos(q·x) vs sin(q·x)',
        tier: 'standard',
        exprs: { f: 'p*cos(q*x)', g: 'sin(q*x)' },
        a: 0,
        b: 0.79,
        p: 1,
        q: 1,
        pLabel: 'Amplitude p',
        qLabel: 'Frequency q',
        liveLatex: (p, q) => `f(x)=${p}\\cos(${q}x),\\; g(x)=\\sin(${q}x)`,
      },
      {
        name: 'Root vs Power: p·sqrt(x) vs q·x²',
        tier: 'edge',
        exprs: { f: 'p*sqrt(max(0, x))', g: 'q*x^2' },
        a: 0,
        b: 1,
        p: 1,
        q: 1,
        pLabel: 'Scale p',
        qLabel: 'Scale q',
        liveLatex: (p, q) => `f(x)=${p}\\sqrt{x},\\; g(x)=${q}x^2`,
      },
    ],
  },
  {
    id: 'area_polar',
    tab: 'area',
    pill: 'Polar r(θ)',
    title: 'Polar Area',
    coordBadge: 'Polar (dθ)',
    is3D: false,
    varName: 'theta',
    boundLabels: ['α', 'β'],
    formulaLatex: 'A = \\frac{1}{2}\\int_\\alpha^\\beta (r_{\\text{out}}^2 - r_{\\text{in}}^2)\\,d\\theta',
    note: 'Angular sector wedge dθ has area ½(r_out² - r_in²) dθ.',
    inputs: [
      { key: 'rOuter', label: 'r_out(theta)' },
      { key: 'rInner', label: 'r_in(theta)' },
    ],
    presets: [
      {
        name: 'Cardioid: p·(1 + q·cos θ)',
        tier: 'starter',
        exprs: { rOuter: 'p*(1 + q*cos(theta))', rInner: '0' },
        a: 0,
        b: 6.28,
        p: 1.5,
        q: 1,
        pLabel: 'Radius p',
        qLabel: 'Dimple q',
        liveLatex: (p, q) => `r(\\theta) = ${p}(1 + ${q}\\cos\\theta)`,
      },
      {
        name: 'Rose Curve: p·sin(q·θ)',
        tier: 'standard',
        exprs: { rOuter: 'p*sin(q*theta)', rInner: '0' },
        a: 0,
        b: 1.57,
        p: 2.2,
        q: 2,
        pLabel: 'Petal length p',
        qLabel: 'Freq q',
        liveLatex: (p, q) => `r(\\theta) = ${p}\\sin(${q}\\theta)`,
      },
    ],
  },

  // 2. ARC LENGTH
  {
    id: 'arc_fx',
    tab: 'arc',
    pill: 'y = f(x)',
    title: 'Arc Length of Curve',
    coordBadge: 'Cartesian (ds)',
    is3D: false,
    varName: 'x',
    boundLabels: ['a', 'b'],
    formulaLatex: 'L = \\int_a^b \\sqrt{1 + [f\'(x)]^2}\\,dx',
    note: 'Polygonal chords converge to ds = √(dx² + dy²) as N increases.',
    inputs: [{ key: 'f', label: 'f(x)' }],
    presets: [
      {
        name: 'Catenary: p·cosh(q·x)',
        tier: 'starter',
        exprs: { f: 'p*cosh(q*x)' },
        a: -1.5,
        b: 1.5,
        p: 1,
        q: 1,
        pLabel: 'Height p',
        qLabel: 'Steepness q',
        liveLatex: (p, q) => `f(x) = ${p}\\cosh(${q}x)`,
      },
      {
        name: 'Wave: p·sin(q·x)',
        tier: 'standard',
        exprs: { f: 'p*sin(q*x)' },
        a: 0,
        b: 3.14,
        p: 1.4,
        q: 2,
        pLabel: 'Amplitude p',
        qLabel: 'Frequency q',
        liveLatex: (p, q) => `f(x) = ${p}\\sin(${q}x)`,
      },
    ],
  },
  {
    id: 'arc_param',
    tab: 'arc',
    pill: 'Parametric (x(t), y(t))',
    title: 'Parametric Arc Length',
    coordBadge: 'Parametric (ds)',
    is3D: false,
    varName: 't',
    boundLabels: ['t₁', 't₂'],
    formulaLatex: 'L = \\int_{t_1}^{t_2} \\sqrt{[x\'(t)]^2 + [y\'(t)]^2}\\,dt',
    note: 'Speed ds/dt = √(x\'² + y\'²) integrated along parameter t.',
    inputs: [
      { key: 'xt', label: 'x(t)' },
      { key: 'yt', label: 'y(t)' },
    ],
    presets: [
      {
        name: 'Ellipse: p·cos(t), q·sin(t)',
        tier: 'starter',
        exprs: { xt: 'p*cos(t)', yt: 'q*sin(t)' },
        a: 0,
        b: 6.28,
        p: 2.2,
        q: 1.4,
        pLabel: 'Semi-axis p',
        qLabel: 'Semi-axis q',
        liveLatex: (p, q) => `x(t)=${p}\\cos t,\\; y(t)=${q}\\sin t`,
      },
    ],
  },

  // 3. VOLUME OF REVOLUTION + FORMULA CONSTRUCTION
  {
    id: 'vol_disk_ox',
    tab: 'volume',
    pill: 'Disk (Ox)',
    title: 'Volume by Disks Around Ox',
    coordBadge: 'Cartesian (dx)',
    defaultAxis: 'Ox',
    is3D: true,
    varName: 'x',
    boundLabels: ['a', 'b'],
    formulaLatex: 'V_{Ox} = \\pi \\int_a^b [f(x)]^2\\,dx',
    note: 'Cross-section perpendicular to Ox has area π[f(x)]².',
    inputs: [{ key: 'f', label: 'Radius f(x)' }],
    presets: [
      {
        name: 'Paraboloid: p·sqrt(q·x)',
        tier: 'starter',
        exprs: { f: 'p*sqrt(max(0, q*x))' },
        a: 0,
        b: 3,
        p: 1,
        q: 1,
        pLabel: 'Scale p',
        qLabel: 'Rate q',
        liveLatex: (p, q) => `f(x) = ${p}\\sqrt{${q}x}`,
      },
      {
        name: 'Sine Vase: p + 0.6·sin(q·x)',
        tier: 'standard',
        exprs: { f: 'p + 0.6*sin(q*x)' },
        a: 0,
        b: 3.14,
        p: 1.4,
        q: 2,
        pLabel: 'Base radius p',
        qLabel: 'Ripple q',
        liveLatex: (p, q) => `f(x) = ${p} + 0.6\\sin(${q}x)`,
      },
      {
        name: 'Horn: p / (x + q)',
        tier: 'edge',
        exprs: { f: 'p / max(0.2, x + q)' },
        a: 0.2,
        b: 3.5,
        p: 1.2,
        q: 0.3,
        pLabel: 'Scale p',
        qLabel: 'Shift q',
        liveLatex: (p, q) => `f(x) = \\frac{${p}}{x + ${q}}`,
      },
    ],
  },
  {
    id: 'vol_washer_ox',
    tab: 'volume',
    pill: 'Washer (Ox)',
    title: 'Volume by Washers Around Ox',
    coordBadge: 'Cartesian (dx)',
    defaultAxis: 'Ox',
    is3D: true,
    varName: 'x',
    boundLabels: ['a', 'b'],
    formulaLatex: 'V_{Ox} = \\pi \\int_a^b ([f(x)]^2 - [g(x)]^2)\\,dx',
    note: 'Outer radius f(x) minus inner hole radius g(x).',
    inputs: [
      { key: 'f', label: 'Outer f(x)' },
      { key: 'g', label: 'Inner g(x)' },
    ],
    presets: [
      {
        name: 'Bowl: p vs q·x²',
        tier: 'starter',
        exprs: { f: 'p', g: 'q*x^2' },
        a: 0,
        b: 1.4,
        p: 2,
        q: 1,
        pLabel: 'Outer p',
        qLabel: 'Inner q',
        liveLatex: (p, q) => `R_{\\text{out}}=${p},\\; R_{\\text{in}}=${q}x^2`,
      },
      {
        name: 'Lens Spindle: p·sqrt(x) vs q·x²',
        tier: 'standard',
        exprs: { f: 'p*sqrt(max(0, x))', g: 'q*x^2' },
        a: 0,
        b: 1.2,
        p: 1.6,
        q: 1.2,
        pLabel: 'Outer p',
        qLabel: 'Inner q',
        liveLatex: (p, q) => `R_{\\text{out}}=${p}\\sqrt{x},\\; R_{\\text{in}}=${q}x^2`,
      },
    ],
  },
  {
    id: 'vol_shell_oy',
    tab: 'volume',
    pill: 'Shell (Oy) + Unroll',
    title: 'Cylindrical Shells Around Oy',
    coordBadge: 'Cartesian (dx)',
    defaultAxis: 'Oy',
    is3D: true,
    supportsShellUnroll: true,
    varName: 'x',
    boundLabels: ['a', 'b'],
    formulaLatex: 'V_{Oy} = 2\\pi \\int_a^b |x|\\,|f(x) - g(x)|\\,dx',
    note: 'Slice & unroll the amber shell into a 2πr × h × dx slab.',
    inputs: [
      { key: 'f', label: 'Upper f(x)' },
      { key: 'g', label: 'Lower g(x)' },
    ],
    presets: [
      {
        name: 'Parabola & Line: p·x - q·x² vs x',
        tier: 'starter',
        exprs: { f: 'p*x - q*x^2', g: 'x' },
        a: 0,
        b: 2,
        p: 3,
        q: 1,
        pLabel: 'Slope p',
        qLabel: 'Curvature q',
        liveLatex: (p, q) => `f(x)=${p}x-${q}x^2,\\; g(x)=x`,
      },
      {
        name: 'Gaussian Bell: p·exp(-q·x²)',
        tier: 'standard',
        exprs: { f: 'p*exp(-q*x^2)', g: '0' },
        a: 0,
        b: 2.2,
        p: 2.4,
        q: 0.5,
        pLabel: 'Peak p',
        qLabel: 'Width q',
        liveLatex: (p, q) => `f(x)=${p}e^{-${q}x^2}`,
      },
    ],
  },
  {
    id: 'vol_shell_ox',
    tab: 'volume',
    pill: 'Shell (Ox) + Unroll',
    title: 'Cylindrical Shells Around Ox',
    coordBadge: 'Cartesian (dy)',
    defaultAxis: 'Ox',
    is3D: true,
    supportsShellUnroll: true,
    varName: 'y',
    boundLabels: ['c', 'd'],
    formulaLatex: 'V_{Ox} = 2\\pi \\int_c^d |y|\\,|f(y) - g(y)|\\,dy',
    note: 'Horizontal shell at radius |y| unrolls into a 2π|y| × |f(y) - g(y)| × dy slab.',
    inputs: [
      { key: 'f', label: 'Right f(y)' },
      { key: 'g', label: 'Left g(y)' },
    ],
    presets: [
      {
        name: 'Parabolic Cup: p·√y vs q·y',
        tier: 'starter',
        exprs: { f: 'p*sqrt(max(0, y))', g: 'q*y' },
        a: 0,
        b: 2.25,
        p: 1.5,
        q: 1,
        pLabel: 'Width p',
        qLabel: 'Slope q',
        liveLatex: (p, q) => `f(y)=${p}\\sqrt{y},\\; g(y)=${q}y`,
      },
      {
        name: 'Sideways Parabola: p·y - q·y² vs 0',
        tier: 'standard',
        exprs: { f: 'p*y - q*y^2', g: '0' },
        a: 0,
        b: 2.5,
        p: 2.5,
        q: 1,
        pLabel: 'Peak p',
        qLabel: 'Curvature q',
        liveLatex: (p, q) => `f(y)=${p}y-${q}y^2,\\; g(y)=0`,
      },
    ],
  },

  // 4. SURFACE AREA
  {
    id: 'surf_fx',
    tab: 'surface',
    pill: 'y = f(x)',
    title: 'Surface Area of Revolution',
    coordBadge: 'Cartesian (ds)',
    is3D: true,
    hasAxisToggle: true,
    varName: 'x',
    boundLabels: ['a', 'b'],
    formulaLatex: {
      Ox: 'S_{Ox} = 2\\pi \\int_a^b |f(x)|\\sqrt{1+[f\'(x)]^2}\\,dx',
      Oy: 'S_{Oy} = 2\\pi \\int_a^b |x|\\sqrt{1+[f\'(x)]^2}\\,dx',
    },
    note: {
      Ox: 'Frustum ribbon dS = 2π|f(x)| ds.',
      Oy: 'Frustum ribbon dS = 2π|x| ds.',
    },
    inputs: [{ key: 'f', label: 'Curve f(x)' }],
    presets: [
      {
        name: 'Catenoid: p·cosh(q·x)',
        tier: 'starter',
        exprs: { f: 'p*cosh(q*x)' },
        a: -1.1,
        b: 1.1,
        p: 1,
        q: 1,
        pLabel: 'Waist p',
        qLabel: 'Flare q',
        liveLatex: (p, q) => `f(x) = ${p}\\cosh(${q}x)`,
      },
    ],
  },
]
