import { useState, type FormEvent } from 'react'
import { api, ApiError, asApiError } from '../api'
import type { Kind, RecordLink, Stage } from '../types'
import { FormActions, FormError, Modal } from '../ui'

const effects = {
  organizations:
    'If this organization has linked contacts or deals, reassign or remove them before deleting it.',
  contacts:
    'This removes the contact’s activities and follow-ups and clears their assignment as main contact on linked deals.',
  deals:
    'This removes the deal’s activities, follow-ups, stage history, and contribution to the sales funnel.',
}

export function DeleteRecord({
  kind,
  record,
  onClose,
  onDeleted,
}: {
  kind: Kind
  record: RecordLink & { stage?: Stage }
  onClose: () => void
  onDeleted: () => void
}) {
  const [error, setError] = useState<ApiError>()
  const [busy, setBusy] = useState(false)
  async function remove(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    try {
      await api(`/${kind}/${record.id}`, { method: 'DELETE' })
      onDeleted()
    } catch (failure) {
      setError(asApiError(failure))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Modal title={`Delete ${record.name}?`} onClose={onClose}>
      <form className="record-form" onSubmit={remove}>
        <p>{effects[kind]}</p>
        {record.stage === 'Won' && (
          <p>Revenue won and deals won will decrease for its actual close month.</p>
        )}
        <FormError error={error} />
        <FormActions onClose={onClose} busy={busy} action="Delete" danger />
      </form>
    </Modal>
  )
}
