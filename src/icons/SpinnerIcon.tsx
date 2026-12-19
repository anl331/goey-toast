import type { FC } from 'react'

interface SpinnerIconProps {
  size?: number
  className?: string
}

export const SpinnerIcon: FC<SpinnerIconProps> = ({ size = 20, className }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2.5}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    {/* Fills the same 24-unit circle as the type dots, so it matches their size */}
    <circle cx="12" cy="12" r="10.75" strokeOpacity={0.2} />
    <path d="M22.75 12A10.75 10.75 0 1 1 12 1.25" />
  </svg>
)
