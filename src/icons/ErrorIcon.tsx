import type { FC } from 'react'

interface ErrorIconProps {
  size?: number
  className?: string
}

export const ErrorIcon: FC<ErrorIconProps> = ({ size = 20, className }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="#ffffff"
    strokeWidth={2.75}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    {/* Solid dot in the type's color, white glyph on top */}
    <circle cx="12" cy="12" r="12" fill="currentColor" stroke="none" />
    <ellipse className="gooey-iconGloss" cx="12" cy="6.5" rx="7.5" ry="4" fill="#ffffff" stroke="none" />
    <path d="M8.5 8.5l7 7M15.5 8.5l-7 7" />
  </svg>
)
