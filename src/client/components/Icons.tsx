type IconProps = {
  className?: string
}

/**
 * The action pills share one glyph grid and stroke weight so a header option
 * and a roster control read as the same family. Everything is drawn in
 * `currentColor`, so the pill owns the colour and the icon follows its state.
 */
const base = {
  viewBox: '0 0 16 16',
  'aria-hidden': true,
  focusable: 'false',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.4,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const

/** The full-roster grid: four cards in a field. */
export function GridIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <rect x="2.4" y="2.4" width="4.7" height="4.7" rx="1.2" />
      <rect x="8.9" y="2.4" width="4.7" height="4.7" rx="1.2" />
      <rect x="2.4" y="8.9" width="4.7" height="4.7" rx="1.2" />
      <rect x="8.9" y="8.9" width="4.7" height="4.7" rx="1.2" />
    </svg>
  )
}

/** Two chevrons; the button turns it over when the list is already folded. */
export function ChevronsIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="m4.4 4.9 3.6 3.5 3.6-3.5" />
      <path d="m4.4 9.1 3.6 3.5 3.6-3.5" />
    </svg>
  )
}

/** Explore: a compass needle on the public gallery. */
export function CompassIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <circle cx="8" cy="8" r="5.7" />
      <path d="m10.6 5.4-1.5 3.7-3.7 1.5 1.5-3.7z" />
    </svg>
  )
}

/** Settings: three sliders. */
export function SlidersIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M4 2.6v3.1" />
      <circle cx="4" cy="7.2" r="1.5" />
      <path d="M4 8.7v4.7" />
      <path d="M8 2.6v6.5" />
      <circle cx="8" cy="10.7" r="1.5" />
      <path d="M8 12.2v1.2" />
      <path d="M12 2.6v1.2" />
      <circle cx="12" cy="5.4" r="1.5" />
      <path d="M12 6.9v6.5" />
    </svg>
  )
}

/** Tags: a luggage tag with its eyelet. */
export function TagIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M2.6 7.3V3.7c0-.6.5-1.1 1.1-1.1h3.6c.3 0 .6.1.8.3l5.2 5.2c.4.4.4 1.1 0 1.5l-3.7 3.7c-.4.4-1.1.4-1.5 0L2.9 8.1a1.1 1.1 0 0 1-.3-.8Z" />
      <circle cx="5.4" cy="5.4" r=".85" />
    </svg>
  )
}

/** Requests: a tray of waiting claims. */
export function InboxIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M2.5 9.4 4 3.8c.1-.4.4-.6.8-.6h6.4c.4 0 .7.2.8.6l1.5 5.6" />
      <path d="M2.5 9.4h2.8l.9 1.7h3.6l.9-1.7h2.8v2.7c0 .6-.5 1.1-1.1 1.1H3.6c-.6 0-1.1-.5-1.1-1.1z" />
    </svg>
  )
}

/** Share: three connected people. */
export function ShareIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <circle cx="12" cy="3.9" r="1.8" />
      <circle cx="4" cy="8" r="1.8" />
      <circle cx="12" cy="12.1" r="1.8" />
      <path d="m10.4 4.8-4.8 2.4" />
      <path d="m5.6 8.8 4.8 2.4" />
    </svg>
  )
}

/** Bookmark: a ribbon, filled once the group is saved. */
export function BookmarkIcon({
  className,
  filled = false,
}: IconProps & { filled?: boolean }) {
  return (
    <svg
      {...base}
      className={className}
      fill={filled ? 'currentColor' : 'none'}
    >
      <path d="M4.3 2.6h7.4c.4 0 .7.3.7.7v9.7c0 .5-.6.8-1 .5L8 10.9l-3.4 2.6c-.4.3-1 0-1-.5V3.3c0-.4.3-.7.7-.7Z" />
    </svg>
  )
}

/** My groups: a stack of group cards. */
export function GroupsIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <rect x="2.6" y="4.8" width="10.8" height="8.6" rx="1.4" />
      <path d="M4.6 2.6h6.8" />
      <path d="M2.6 8.2h10.8" />
    </svg>
  )
}

/** Leaving the gallery for the group behind it. */
export function ArrowLeftIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M13 8H3.2" />
      <path d="m7 4.2-3.8 3.8 3.8 3.8" />
    </svg>
  )
}
