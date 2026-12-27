import { useEffect, useState } from 'react'
import type { RoundConfig } from '../../shared/types'
import { lineupText } from '../lineup'

export type LineupHandlers = {
  availability?: string
  customize?: (config: RoundConfig) => string | void
  record?: (config: RoundConfig) => string | void
}

type Props = {
  config: RoundConfig
  handlers?: LineupHandlers
  disabled?: boolean
  onSave?: (config: RoundConfig) => Promise<void>
  saved?: string
}

export function LineupActions({ config, handlers, disabled, onSave, saved }: Props) {
  const [feedback, setFeedback] = useState('')
  const [manualCopy, setManualCopy] = useState(false)
  const text = lineupText(config)
  useEffect(() => {
    setFeedback('')
    setManualCopy(false)
  }, [text, handlers?.availability])

  const copy = async () => {
    setFeedback('')
    try {
      await navigator.clipboard.writeText(text)
      setManualCopy(false)
      setFeedback('Team names copied')
    } catch {
      setManualCopy(true)
      setFeedback('Select the team list below to copy it.')
    }
  }
  return (
    <div className="result-actions">
      {onSave && (
        <button className="primary" type="button" disabled={disabled}
          onClick={() => { setFeedback(''); void onSave(config) }}>
          Save round
        </button>
      )}
      {handlers?.record && (
        <button className="tool-button" type="button" disabled={disabled}
          onClick={() => setFeedback(handlers.record?.(config) || '')}>
          Enter result
        </button>
      )}
      {handlers?.customize && (
        <button type="button" className="tool-button" disabled={disabled}
          onClick={() => setFeedback(handlers.customize?.(config) || '')}>
          Edit in Custom
        </button>
      )}
      <button type="button" className="tool-button" disabled={disabled} onClick={() => void copy()}>
        Copy teams
      </button>
      <span className="lineup-feedback" role="status">{feedback || saved}</span>
      {manualCopy && !disabled && (
        <textarea className="input" aria-label="Team list to copy" readOnly rows={config.teams.length}
          value={text} onFocus={(event) => event.currentTarget.select()} />
      )}
    </div>
  )
}
