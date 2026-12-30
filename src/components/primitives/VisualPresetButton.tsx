import React from 'react'
import { KaTeXBlock } from '../common/KaTeXBlock'
import { MathText } from '../common/MathText'

export interface VisualPresetButtonProps {
  active?: boolean
  onClick: () => void
  latex?: string
  label?: string
  subLatex?: string
  thumbnail?: React.ReactNode
  accentColor?: string
  compact?: boolean
  className?: string
  title?: string
}

/**
 * Compact visual/symbolic button showing a geometric SVG thumbnail and/or
 * rendered KaTeX math so the button demonstrates the core concept directly.
 */
export const VisualPresetButton: React.FC<VisualPresetButtonProps> = ({
  active = false,
  onClick,
  latex,
  label,
  subLatex,
  thumbnail,
  accentColor = '#ffffff',
  compact = false,
  className = '',
  title,
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={`w-full flex items-center gap-1.5 rounded border text-left cursor-pointer transition-colors hover:bg-[#141414] ${
        compact ? 'px-1.5 py-1 text-[10.5px]' : 'px-2 py-1 text-[11.5px]'
      } ${className}`}
      style={{
        borderColor: active ? accentColor : '#1f1f1f',
        backgroundColor: active ? `${accentColor === '#ffffff' ? '#141414' : `${accentColor}16`}` : '#000000',
        color: active ? '#ffffff' : '#a3a3a3',
      }}
    >
      {thumbnail && (
        <span
          className="shrink-0 flex items-center justify-center rounded border overflow-hidden"
          style={{
            width: compact ? 22 : 28,
            height: compact ? 15 : 18,
            borderColor: active ? `${accentColor}55` : '#1f1f1f',
            backgroundColor: '#050505',
          }}
        >
          {thumbnail}
        </span>
      )}
      <span className="min-w-0 flex-1 flex flex-col justify-center leading-tight">
        {latex && (
          <span className="no-scrollbar overflow-x-auto overflow-y-visible py-0.5 max-w-full">
            <KaTeXBlock math={latex} throttleMs={0} />
          </span>
        )}
        {label && (
          <span
            className={`truncate ${
              latex ? 'text-[11px] text-[#8a8a8a]' : 'text-[12.5px] font-medium'
            }`}
          >
            <MathText text={label} />
          </span>
        )}
        {subLatex && (
          <span className="no-scrollbar overflow-x-auto overflow-y-visible py-0.5 text-[11.5px] opacity-85">
            <KaTeXBlock math={subLatex} throttleMs={0} />
          </span>
        )}
      </span>
    </button>
  )
}

const SvgWrap: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg
    viewBox="0 0 32 22"
    className="w-full h-full"
    fill="none"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {children}
  </svg>
)

/**
 * Reusable monochrome/Manim-accented mini SVG thumbnails representing core math objects.
 */
export const PresetIcons = {
  curveLine: (color = '#58C4DD') => (
    <SvgWrap>
      <path d="M3 16 L29 6" stroke={color} />
      <path d="M3 19 H29" stroke="#333333" strokeWidth="1" />
    </SvgWrap>
  ),
  curvePoly2: (color = '#58C4DD') => (
    <SvgWrap>
      <path d="M4 5 Q16 25 28 5" stroke={color} />
      <path d="M3 18 H29" stroke="#333333" strokeWidth="1" />
    </SvgWrap>
  ),
  curvePoly3: (color = '#58C4DD') => (
    <SvgWrap>
      <path d="M4 18 C10 18, 12 4, 16 11 C20 18, 22 4, 28 4" stroke={color} />
    </SvgWrap>
  ),
  curveExp: (color = '#F4D03F') => (
    <SvgWrap>
      <path d="M3 17 Q18 16 28 4" stroke={color} />
      <path d="M3 18 H29" stroke="#333333" strokeWidth="1" />
    </SvgWrap>
  ),
  curveSin: (color = '#F4D03F') => (
    <SvgWrap>
      <path d="M3 11 C7 3, 12 3, 16 11 C20 19, 25 19, 29 11" stroke={color} />
    </SvgWrap>
  ),
  curveCos: (color = '#F4D03F') => (
    <SvgWrap>
      <path d="M3 5 C8 5, 11 17, 16 17 C21 17, 24 5, 29 5" stroke={color} />
    </SvgWrap>
  ),
  curveLog: (color = '#83C167') => (
    <SvgWrap>
      <path d="M8 20 Q10 7 29 5" stroke={color} />
      <path d="M6 2 V20" stroke="#FC6255" strokeWidth="1" strokeDasharray="2 2" />
    </SvgWrap>
  ),
  circle: (color = '#58C4DD') => (
    <SvgWrap>
      <circle cx="16" cy="11" r="7.5" stroke={color} />
      <circle cx="21.3" cy="5.7" r="1.6" fill="#F4D03F" stroke="none" />
    </SvgWrap>
  ),
  ellipse: (color = '#58C4DD') => (
    <SvgWrap>
      <ellipse cx="16" cy="11" rx="11" ry="5.5" transform="rotate(-22 16 11)" stroke={color} />
      <circle cx="23" cy="6" r="1.5" fill="#F4D03F" stroke="none" />
    </SvgWrap>
  ),
  folium: (color = '#58C4DD') => (
    <SvgWrap>
      <path d="M16 14 C25 2, 27 12, 16 14 C10 15, 7 18, 4 20" stroke={color} />
      <path d="M16 14 C22 8, 12 2, 16 14" stroke={color} />
      <circle cx="16" cy="14" r="1.6" fill="#FC6255" stroke="none" />
    </SvgWrap>
  ),
  implicitCurve: (color = '#58C4DD') => (
    <SvgWrap>
      <path d="M4 17 C11 16, 13 6, 20 8 C25 9, 26 4, 29 4" stroke={color} />
      <line x1="9" y1="15" x2="23" y2="5" stroke="#83C167" strokeWidth="1.2" />
    </SvgWrap>
  ),
  bowl: (color = '#83C167') => (
    <SvgWrap>
      <ellipse cx="16" cy="7" rx="10" ry="3" stroke={color} strokeWidth="1.2" />
      <path d="M6 7 Q16 24 26 7" stroke={color} />
      <circle cx="16" cy="15.5" r="1.5" fill={color} stroke="none" />
    </SvgWrap>
  ),
  cap: (color = '#58C4DD') => (
    <SvgWrap>
      <ellipse cx="16" cy="15" rx="10" ry="3" stroke={color} strokeWidth="1.2" />
      <path d="M6 15 Q16 -2 26 15" stroke={color} />
      <circle cx="16" cy="6.5" r="1.5" fill={color} stroke="none" />
    </SvgWrap>
  ),
  saddle: (color = '#FC6255') => (
    <SvgWrap>
      <path d="M4 8 Q16 18 28 8" stroke={color} />
      <path d="M10 18 Q16 4 22 18" stroke="#58C4DD" strokeWidth="1.2" />
    </SvgWrap>
  ),
  trough: (color = '#F4D03F') => (
    <SvgWrap>
      <path d="M5 6 L12 16 L27 12" stroke={color} />
      <path d="M5 6 L20 2 L27 12" stroke={color} strokeOpacity="0.45" />
    </SvgWrap>
  ),
  ridge: (color = '#FC6255') => (
    <SvgWrap>
      <path d="M3 16 L13 6 L19 16 L29 6" stroke={color} />
      <circle cx="16" cy="11" r="1.6" fill="#000000" stroke="#F4D03F" strokeWidth="1.2" />
    </SvgWrap>
  ),
  surface3D: (color = '#58C4DD') => (
    <SvgWrap>
      <path d="M4 15 Q12 6 20 11 T28 7" stroke={color} />
      <path d="M4 18 Q12 9 20 14 T28 10" stroke={color} strokeOpacity="0.5" />
    </SvgWrap>
  ),
  boundarySquare: (color = '#83C167') => (
    <SvgWrap>
      <rect x="8" y="4" width="16" height="14" stroke={color} strokeDasharray="2 1" />
      <circle cx="16" cy="11" r="1.5" fill="#58C4DD" stroke="none" />
      <circle cx="24" cy="4" r="1.8" fill="#83C167" stroke="none" />
    </SvgWrap>
  ),
  boundaryDisk: (color = '#83C167') => (
    <SvgWrap>
      <circle cx="16" cy="11" r="7.5" stroke={color} strokeDasharray="2 1" />
      <circle cx="16" cy="11" r="1.5" fill="#58C4DD" stroke="none" />
      <circle cx="22" cy="6" r="1.8" fill="#FC6255" stroke="none" />
    </SvgWrap>
  ),
  boundaryTri: (color = '#83C167') => (
    <SvgWrap>
      <polygon points="7,18 25,18 7,4" stroke={color} strokeDasharray="2 1" />
      <circle cx="12" cy="13" r="1.6" fill="#83C167" stroke="none" />
    </SvgWrap>
  ),
  distinctPoles: (color = '#58C4DD') => (
    <SvgWrap>
      <line x1="10" y1="2" x2="10" y2="20" stroke="#FC6255" strokeWidth="1" strokeDasharray="2 2" />
      <line x1="22" y1="2" x2="22" y2="20" stroke="#F4D03F" strokeWidth="1" strokeDasharray="2 2" />
      <path d="M3 13 Q8 13 9 4 M11 19 Q16 10 21 4 M23 19 Q24 11 29 10" stroke={color} strokeWidth="1.2" />
    </SvgWrap>
  ),
  doublePole: (color = '#83C167') => (
    <SvgWrap>
      <line x1="16" y1="2" x2="16" y2="20" stroke="#FC6255" strokeWidth="1" strokeDasharray="2 2" />
      <path d="M4 17 Q14 16 15 3 M17 3 Q18 16 28 17" stroke={color} strokeWidth="1.3" />
    </SvgWrap>
  ),
  quadPole: (color = '#9A72AC') => (
    <SvgWrap>
      <path d="M3 16 C9 16, 11 5, 16 5 C21 5, 23 16, 29 16" stroke={color} strokeWidth="1.4" />
      <path d="M3 17 H29" stroke="#333333" strokeWidth="1" />
    </SvgWrap>
  ),
  shear: (color = '#83C167') => (
    <SvgWrap>
      <rect x="6" y="7" width="12" height="10" stroke="#444444" strokeDasharray="2 1" strokeWidth="1" />
      <polygon points="6,17 18,17 25,7 13,7" stroke={color} fill={`${color}22`} />
    </SvgWrap>
  ),
  swap: (color = '#F4D03F') => (
    <SvgWrap>
      <path d="M6 7 H24 M20 4 L24 7 L20 10" stroke={color} strokeWidth="1.3" />
      <path d="M26 15 H8 M12 12 L8 15 L12 18" stroke="#58C4DD" strokeWidth="1.3" />
    </SvgWrap>
  ),
  scale: (color = '#58C4DD') => (
    <SvgWrap>
      <rect x="5" y="10" width="8" height="8" stroke="#444444" strokeWidth="1" />
      <rect x="5" y="4" width="20" height="14" stroke={color} strokeDasharray="2 1" />
    </SvgWrap>
  ),
  matrix2: (color = '#58C4DD') => (
    <SvgWrap>
      <path d="M9 4 H6 V18 H9 M23 4 H26 V18 H23" stroke="#737373" strokeWidth="1.2" />
      <circle cx="13" cy="8.5" r="1.4" fill={color} stroke="none" />
      <circle cx="19" cy="8.5" r="1.4" fill="#F4D03F" stroke="none" />
      <circle cx="13" cy="13.5" r="1.4" fill="#F4D03F" stroke="none" />
      <circle cx="19" cy="13.5" r="1.4" fill={color} stroke="none" />
    </SvgWrap>
  ),
  matrix3: (color = '#58C4DD') => (
    <SvgWrap>
      <path d="M8 3 H5 V19 H8 M24 3 H27 V19 H24" stroke="#737373" strokeWidth="1.2" />
      <circle cx="11" cy="7" r="1.2" fill={color} stroke="none" />
      <circle cx="16" cy="7" r="1.2" fill="#888888" stroke="none" />
      <circle cx="21" cy="7" r="1.2" fill="#888888" stroke="none" />
      <circle cx="11" cy="11" r="1.2" fill="#888888" stroke="none" />
      <circle cx="16" cy="11" r="1.2" fill={color} stroke="none" />
      <circle cx="21" cy="11" r="1.2" fill="#888888" stroke="none" />
      <circle cx="11" cy="15" r="1.2" fill="#888888" stroke="none" />
      <circle cx="16" cy="15" r="1.2" fill="#888888" stroke="none" />
      <circle cx="21" cy="15" r="1.2" fill={color} stroke="none" />
    </SvgWrap>
  ),
  planes: (color = '#F4D03F') => (
    <SvgWrap>
      <line x1="4" y1="17" x2="26" y2="5" stroke="#58C4DD" />
      <line x1="5" y1="5" x2="27" y2="17" stroke={color} />
      <circle cx="16" cy="11" r="2" fill="#83C167" stroke="#000000" strokeWidth="1" />
    </SvgWrap>
  ),
  spaceBox: (color = '#58C4DD') => (
    <SvgWrap>
      <polygon points="6,16 18,18 26,12 14,10" stroke={color} fill={`${color}1F`} />
      <polygon points="6,10 18,12 26,6 14,4" stroke={color} />
      <line x1="6" y1="16" x2="6" y2="10" stroke={color} />
      <line x1="18" y1="18" x2="18" y2="12" stroke={color} />
      <line x1="26" y1="12" x2="26" y2="6" stroke={color} />
    </SvgWrap>
  ),
  zoomBox: (color = '#83C167') => (
    <SvgWrap>
      <rect x="6" y="4" width="12" height="12" stroke={color} />
      <path d="M8 13 Q12 8 16 7" stroke="#58C4DD" />
      <line x1="16" y1="14" x2="25" y2="19" stroke="#737373" />
    </SvgWrap>
  ),
  slice3D: (color = '#5CD0B3') => (
    <SvgWrap>
      <path d="M4 14 Q16 2 28 14" stroke="#58C4DD" />
      <polygon points="3,12 29,12 25,17 7,17" stroke={color} fill={`${color}22`} strokeWidth="1" />
    </SvgWrap>
  ),
  tree: (color = '#83C167') => (
    <SvgWrap>
      <line x1="16" y1="4" x2="9" y2="11" stroke="#58C4DD" />
      <line x1="16" y1="4" x2="23" y2="11" stroke="#F4D03F" />
      <line x1="9" y1="11" x2="5" y2="18" stroke="#555555" strokeDasharray="1 1" />
      <line x1="9" y1="11" x2="13" y2="18" stroke={color} />
      <line x1="23" y1="11" x2="19" y2="18" stroke={color} />
      <line x1="23" y1="11" x2="27" y2="18" stroke="#F4D03F" />
      <circle cx="16" cy="4" r="1.5" fill="#ffffff" stroke="none" />
    </SvgWrap>
  ),
  vectorArrow: (color = '#5CD0B3') => (
    <SvgWrap>
      <line x1="5" y1="17" x2="25" y2="5" stroke={color} />
      <polyline points="19,5 25,5 23,11" stroke={color} />
    </SvgWrap>
  ),
  areaFill: (color = '#58C4DD') => (
    <SvgWrap>
      <path d="M4 17 H28" stroke="#333333" strokeWidth="1" />
      <path d="M6 17 L6 12 Q16 2 26 9 L26 17 Z" fill={`${color}33`} stroke={color} />
    </SvgWrap>
  ),
  bars: (color = '#F4D03F') => (
    <SvgWrap>
      <rect x="6" y="10" width="4" height="8" stroke={color} fill={`${color}33`} />
      <rect x="13" y="5" width="4" height="13" stroke="#58C4DD" fill="#58C4DD33" />
      <rect x="20" y="13" width="4" height="5" stroke="#83C167" fill="#83C16733" />
    </SvgWrap>
  ),
  dots: (color = '#58C4DD') => (
    <SvgWrap>
      <circle cx="6" cy="5" r="1.6" fill={color} stroke="none" />
      <circle cx="12" cy="15" r="1.6" fill={color} stroke="none" />
      <circle cx="18" cy="8" r="1.6" fill={color} stroke="none" />
      <circle cx="25" cy="11" r="1.6" fill="#83C167" stroke="none" />
      <line x1="3" y1="11" x2="29" y2="11" stroke="#333333" strokeDasharray="2 2" strokeWidth="1" />
    </SvgWrap>
  ),
  polar: (color = '#5CD0B3') => (
    <SvgWrap>
      <circle cx="16" cy="11" r="7" stroke="#333333" strokeDasharray="2 2" strokeWidth="1" />
      <circle cx="16" cy="11" r="3" stroke="#333333" strokeWidth="0.8" />
      <line x1="16" y1="11" x2="23" y2="6" stroke={color} />
      <circle cx="23" cy="6" r="1.4" fill="#F4D03F" stroke="none" />
    </SvgWrap>
  ),
  triangle: (color = '#F4D03F') => (
    <SvgWrap>
      <polygon points="6,17 26,17 26,5" stroke={color} fill={`${color}1A`} />
      <polyline points="22,17 22,13 26,13" stroke="#737373" strokeWidth="1" />
    </SvgWrap>
  ),
  wave: (color = '#58C4DD') => (
    <SvgWrap>
      <path d="M3 13 Q7 5 11 11 T19 11 T29 9" stroke={color} />
    </SvgWrap>
  ),
  asymptote: (color = '#FC6255') => (
    <SvgWrap>
      <line x1="16" y1="2" x2="16" y2="20" stroke={color} strokeDasharray="2 2" strokeWidth="1" />
      <path d="M3 17 Q14 16 14 3" stroke="#58C4DD" />
    </SvgWrap>
  ),
  spiral: (color = '#58C4DD') => (
    <SvgWrap>
      <path d="M16 11 m-1 0 a1 1 0 1 0 2 0 a2.5 2.5 0 1 0 -5 0 a4.5 4.5 0 1 0 9 0 a6.5 6.5 0 1 0 -13 0" stroke={color} strokeWidth="1.2" />
    </SvgWrap>
  ),
  svd: (color = '#58C4DD') => (
    <SvgWrap>
      <ellipse cx="16" cy="11" rx="10" ry="4.5" transform="rotate(-20 16 11)" stroke={color} />
      <line x1="16" y1="11" x2="25" y2="7.5" stroke="#83C167" />
      <line x1="16" y1="11" x2="14.5" y2="6.8" stroke="#F4D03F" />
    </SvgWrap>
  ),
  basis: (color = '#58C4DD') => (
    <SvgWrap>
      <line x1="8" y1="17" x2="23" y2="12" stroke={color} />
      <line x1="8" y1="17" x2="13" y2="4" stroke="#F4D03F" />
      <line x1="8" y1="17" x2="26" y2="17" stroke="#333333" strokeDasharray="1.5 1.5" strokeWidth="1" />
    </SvgWrap>
  ),
  ortho: (color = '#83C167') => (
    <SvgWrap>
      <line x1="8" y1="17" x2="25" y2="17" stroke="#58C4DD" />
      <line x1="8" y1="17" x2="8" y2="4" stroke={color} />
      <polyline points="8,13 12,13 12,17" stroke="#737373" strokeWidth="1" />
    </SvgWrap>
  ),
  singular: (color = '#FC6255') => (
    <SvgWrap>
      <line x1="4" y1="18" x2="28" y2="4" stroke={color} strokeWidth="2" />
      <circle cx="16" cy="11" r="1.8" fill="#000000" stroke="#ffffff" strokeWidth="1" />
    </SvgWrap>
  ),
}
