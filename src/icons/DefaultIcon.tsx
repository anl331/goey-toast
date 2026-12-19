import type { FC } from 'react'

interface DefaultIconProps {
  size?: number
  className?: string
}

export const DefaultIcon: FC<DefaultIconProps> = ({ size = 20, className }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="#ffffff"
    strokeWidth={2.25}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    {/* Solid dot in the default color, solid white bell on top */}
    <circle cx="12" cy="12" r="12" fill="currentColor" stroke="none" />
    <g className="gooey-iconBevel" stroke="none"><path d="M0.042 13A12 12 0 1 1 23.958 13A12 12 0 0 0 0.042 13Z" fill="#ffffff" fillOpacity={0.35} /><path d="M0.042 11A12 12 0 1 0 23.958 11A12 12 0 0 1 0.042 11Z" fill="#000000" fillOpacity={0.12} /></g>
    <path d="M12 5.6a4 4 0 0 0-4 4v2.4c0 .95-.38 1.86-1.05 2.53l-.45.45c-.5.5-.15 1.37.56 1.37h9.88c.71 0 1.06-.87.56-1.37l-.45-.45A3.58 3.58 0 0 1 16 12V9.6a4 4 0 0 0-4-4z" fill="#ffffff" stroke="none" />
    <path d="M10.2 17.4a1.85 1.85 0 0 0 3.6 0z" fill="#ffffff" stroke="none" />
  </svg>
)
