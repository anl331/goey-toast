import type { FC } from 'react'

interface InfoIconProps {
  size?: number
  className?: string
}

export const InfoIcon: FC<InfoIconProps> = ({ size = 20, className }) => (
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
    <g className="gooey-iconBevel" stroke="none"><path d="M0.042 13A12 12 0 1 1 23.958 13A12 12 0 0 0 0.042 13Z" fill="#ffffff" fillOpacity={0.35} /><path d="M0.042 11A12 12 0 1 0 23.958 11A12 12 0 0 1 0.042 11Z" fill="#000000" fillOpacity={0.12} /></g>
    <circle cx="12" cy="7.5" r="0.6" fill="#ffffff" />
    <path d="M12 11v6" />
  </svg>
)
