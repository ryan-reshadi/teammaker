import { useId, useState } from 'react'

const LEVELS = Array.from({ length: 10 }, (_, index) => index + 1)

type Props = {
  value: number
  onChange: (value: number) => void
  label: string
  readOnly?: boolean
}

/** Ten ticks plus the number, so the rating is fast to set and hard to misread. */
export function SkillPicker({ value, onChange, label, readOnly }: Props) {
  const hint = useId()
  const [focused, setFocused] = useState<number | null>(null)
  // Committing logs an adjustment. Only activate a tick on click, Space or Enter.
  const tabStop = focused ?? (value || 5)
  return (
    <div className="skill" role="toolbar" aria-label={label}
      aria-describedby={readOnly ? undefined : hint}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(null)
      }}>
      {!readOnly && (
        <span className="sr-only" id={hint}>
          Use the arrow keys to explore ratings. Press Space or Enter to apply.
        </span>
      )}
      <div className="skill-ticks">
        {LEVELS.map((level) => (
          <button
            key={level}
            type="button"
            disabled={readOnly}
            tabIndex={!readOnly && level === tabStop ? 0 : -1}
            aria-pressed={level === value}
            aria-label={`${level} out of 10`}
            title={`${level} / 10`}
            className={`skill-tick${level <= value ? ' filled' : ''}`}
            onFocus={() => setFocused(level)}
            onKeyDown={(event) => {
              let index = level - 1
              switch (event.key) {
                case 'ArrowLeft':
                case 'ArrowDown': index--; break
                case 'ArrowRight':
                case 'ArrowUp': index++; break
                case 'Home': index = 0; break
                case 'End': index = LEVELS.length - 1; break
                default: return
              }
              event.preventDefault()
              const ticks = event.currentTarget.parentElement?.querySelectorAll('button')
              ticks?.[(index + LEVELS.length) % LEVELS.length]?.focus()
            }}
            onClick={() => onChange(level)}
          />
        ))}
      </div>
      <output className="skill-value" aria-hidden="true">
        {value || '–'}
      </output>
    </div>
  )
}
