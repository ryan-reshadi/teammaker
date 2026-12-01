import type { ChangeEvent, ReactNode } from 'react'
import { CaretDownIcon } from './Icons'

/** The three footprints a dropdown takes in the app. */
export type SelectSize = 'field' | 'compact' | 'pill'

/**
 * A native `<select>` wearing the app's own face: the OS chrome is switched
 * off, the caret is drawn on the shared glyph grid, and the geometry comes in
 * one of three sizes. It stays a real select, so the keyboard, typeahead,
 * screen readers and a phone's own picker keep working; only the closed
 * control is ours.
 */
export function Select({
  value,
  onChange,
  children,
  className = '',
  size = 'field',
  label,
}: {
  value: string | number
  onChange: (event: ChangeEvent<HTMLSelectElement>) => void
  children: ReactNode
  /** The select's own classes, kept as each call site already names them. */
  className?: string
  size?: SelectSize
  /** The accessible name, for a select without a visible `<label>`. */
  label?: string
}) {
  return (
    <span className={`select select--${size}`}>
      <select
        className={className ? `select-input ${className}` : 'select-input'}
        value={value}
        aria-label={label}
        onChange={onChange}
      >
        {children}
      </select>
      <CaretDownIcon />
    </span>
  )
}
