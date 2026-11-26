import { useState } from 'react'
import { asApiError, save } from '../api'
import { Icon } from '../ui'

export function CompleteFollowUp({
  id,
  description,
  onComplete,
  compact = false,
}: {
  id: number
  description: string
  onComplete: () => void
  compact?: boolean
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function complete() {
    setBusy(true)
    setError('')
    try {
      await save(`/activities/${id}/completion`, 'PUT', { completed: true })
      onComplete()
    } catch (failure) {
      setError(asApiError(failure).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="follow-up-action">
      <button
        type="button"
        className={compact ? 'complete-toggle' : 'text-button'}
        onClick={complete}
        disabled={busy}
        aria-label={`Mark done: ${description}`}
        title={compact ? 'Mark done' : undefined}
      >
        {compact ? <Icon name="check" /> : 'Mark done'}
      </button>
      {error && (
        <small className="field-error" role="alert">
          {error}
        </small>
      )}
    </div>
  )
}
