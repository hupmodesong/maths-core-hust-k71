import React, { useId } from 'react'

interface FamiLogoProps {
  variant?: 'mark' | 'lockup'
  className?: string
  title?: string
}

// Sculpted calligraphic contour-integral stem matching the uploaded FaMI 1956 emblem
const STEM_FILL_PATH =
  'M 54.4 9.8 C 47.4 7.6, 38.6 11.4, 38.8 25.0 C 39.0 37.0, 44.2 50.0, 46.8 63.0 C 48.6 72.2, 48.4 81.2, 42.4 84.2 L 42.8 89.2 C 52.8 87.8, 57.6 76.2, 55.2 61.6 C 52.8 47.4, 47.4 35.6, 47.0 24.4 C 46.6 15.8, 49.4 12.8, 53.6 13.6 Z'

const STEM_MASK_PATH =
  'M 52.8 11.0 C 46.2 9.4, 42.2 14.0, 42.6 24.6 C 43.0 36.2, 48.4 48.8, 51.0 62.2 C 53.2 73.8, 51.8 84.8, 43.6 87.6'

/**
 * Vector emblem & lockup modeled on the HUST Faculty of Mathematics and Informatics
 * (FaMI 1956) contour-integral trapezoid logo, tuned for dark and light surfaces.
 */
export const FamiLogo: React.FC<FamiLogoProps> = ({
  variant = 'mark',
  className = '',
  title = variant === 'lockup' ? 'FaMI 1956 logo' : 'FaMI logo',
}) => {
  const reactId = useId()
  const maskId = `fami-mask-${reactId.replace(/:/g, '')}`

  const markContent = (
    <>
      <defs>
        <mask id={maskId}>
          <rect x="0" y="0" width="100" height="100" fill="#ffffff" />
          {/* Negative-space halo around integral stem, bulbs, and ellipse loop */}
          <path
            d={STEM_MASK_PATH}
            fill="none"
            stroke="#000000"
            strokeWidth="15.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="53.6" cy="14.2" r="7.4" fill="#000000" />
          <circle cx="42.4" cy="84.6" r="7.4" fill="#000000" />
          <ellipse cx="47.2" cy="48.5" rx="18.2" ry="13.8" fill="#000000" />
        </mask>
      </defs>

      {/* Perspective cobalt-blue trapezoid */}
      <polygon
        points="16,23.5 85,11 85,86.5 16,74.5"
        fill="#0673B8"
        mask={`url(#${maskId})`}
      />

      {/* Horizontal elliptical contour ring */}
      <ellipse
        cx="47.2"
        cy="48.5"
        rx="13.8"
        ry="9.6"
        fill="none"
        stroke="#58C4DD"
        strokeWidth="4.4"
      />

      {/* Bold calligraphic contour-integral stem + upper/lower serif bulbs */}
      <path d={STEM_FILL_PATH} fill="#58C4DD" />
      <circle cx="53.6" cy="14.2" r="4.6" fill="#58C4DD" />
      <circle cx="42.4" cy="84.6" r="4.6" fill="#58C4DD" />
    </>
  )

  if (variant === 'mark') {
    return (
      <svg
        viewBox="8 4 84 92"
        className={className}
        role="img"
        aria-label={title}
        fill="none"
      >
        {markContent}
      </svg>
    )
  }

  return (
    <svg
      viewBox="6 4 88 128"
      className={className}
      role="img"
      aria-label={title}
      fill="none"
    >
      {markContent}
      <text
        x="50"
        y="112"
        textAnchor="middle"
        fill="#1584CA"
        fontSize="24"
        fontWeight="700"
        letterSpacing="0.03em"
        fontFamily="'IBM Plex Sans', -apple-system, BlinkMacSystemFont, sans-serif"
      >
        FaMI
      </text>
      <text
        x="50"
        y="128"
        textAnchor="middle"
        fill="#1584CA"
        fontSize="13.5"
        fontWeight="700"
        letterSpacing="0.14em"
        fontFamily="'IBM Plex Sans', -apple-system, BlinkMacSystemFont, sans-serif"
      >
        1956
      </text>
    </svg>
  )
}
