import { useState, type FormEvent } from 'react'
import { ApiError, asApiError, save } from '../api'
import { localInput } from '../format'
import { Field, FormActions, FormError, Modal } from '../ui'
import { activityTypes, activityNames, type Activity, type ActivityOwner } from './types'

export function ActivityForm({
  owner,
  id,
  activity,
  onClose,
  onSaved,
}: {
  owner: ActivityOwner
  id: number
  activity?: Activity
  onClose: () => void
  onSaved: () => void
}) {
  const [defaultTime] = useState(() => activity?.occurred_at ?? new Date().toISOString())
  const occurredAt = localInput(new Date(defaultTime))
  const [error, setError] = useState<ApiError>()
  const [busy, setBusy] = useState(false)
  const fields = error?.fields ?? {}

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const localValue = String(data.get('occurred_at'))
    const localTime = new Date(localValue)
    const validTime = Number.isFinite(localTime.getTime())
    const localMinute = validTime ? localInput(localTime) : ''
    if (!validTime || (localValue !== localMinute && !localValue.startsWith(`${localMinute}:`))) {
      setError(
        new ApiError(422, 'Check the highlighted fields.', {
          occurred_at: validTime
            ? 'This time was skipped when the clocks changed. Choose another time.'
            : 'Enter a date and time.',
        }),
      )
      return
    }
    const values = {
      type: data.get('type'),
      description: data.get('description'),
      occurred_at: localValue === occurredAt ? defaultTime : localTime.toISOString(),
      follow_up_date: data.get('follow_up_date') || null,
    }
    setBusy(true)
    setError(undefined)
    try {
      if (activity) {
        await save(`/activities/${activity.id}`, 'PUT', values)
      } else {
        await save('/activities', 'POST', {
          ...values,
          [owner === 'contacts' ? 'contact_id' : 'deal_id']: id,
        })
      }
      onSaved()
    } catch (failure) {
      setError(asApiError(failure))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal title={activity ? 'Edit activity' : 'Log activity'} onClose={onClose}>
      <form className="record-form" onSubmit={submit} noValidate>
        <Field label="Type" error={fields.type}>
          <select name="type" defaultValue={activity?.type ?? 'note'}>
            {activityTypes.map((type) => (
              <option key={type} value={type}>
                {activityNames[type]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Description" error={fields.description}>
          <textarea name="description" defaultValue={activity?.description} />
        </Field>
        <div className="form-row">
          <Field label="Occurred at" error={fields.occurred_at}>
            <input name="occurred_at" type="datetime-local" defaultValue={occurredAt} />
          </Field>
          <Field label="Follow-up date" error={fields.follow_up_date}>
            <input
              name="follow_up_date"
              type="date"
              defaultValue={activity?.follow_up_date ?? ''}
            />
          </Field>
        </div>
        {(fields.contact_id || fields.deal_id) && (
          <p className="field-error" role="alert">
            {fields.contact_id ?? fields.deal_id}
          </p>
        )}
        <FormError error={error} />
        <FormActions onClose={onClose} busy={busy} />
      </form>
    </Modal>
  )
}
