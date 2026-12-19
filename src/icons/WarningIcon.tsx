import type { FC } from 'react'

interface WarningIconProps {
  size?: number
  className?: string
}

export const WarningIcon: FC<WarningIconProps> = ({ size = 20, className }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.8}
    strokeLinecap="round"
    className={className}
  >
    {/* Yellow dot in the type's color; a small solid ink triangle with a cut-out "!" inside */}
    <circle cx="12" cy="12" r="12" fill="currentColor" stroke="none" />
    <g className="gooey-iconBevel" stroke="none"><path d="M0.042 13A12 12 0 1 1 23.958 13A12 12 0 0 0 0.042 13Z" fill="#ffffff" fillOpacity={0.35} /><path d="M0.042 11A12 12 0 1 0 23.958 11A12 12 0 0 1 0.042 11Z" fill="#000000" fillOpacity={0.12} /></g>
    <path
      className="gooey-warningGlyph"
      d="M12 5.6c.5 0 .95.26 1.2.7l4.9 8.5c.52.9-.13 2.02-1.17 2.02H7.07c-1.04 0-1.69-1.12-1.17-2.02l4.9-8.5c.25-.44.7-.7 1.2-.7z"
      fill="#17150F"
      stroke="none"
    />
    <path d="M12 9.4v3.2" />
    <circle cx="12" cy="14.7" r="0.95" fill="currentColor" stroke="none" />
  </svg>
)
