import { useState, type FormEvent } from 'react'
import { ApiError, asApiError, save, useResource } from '../api'
import { dollarAmount, localInput } from '../format'
import { closed, probabilities, stages, statuses, type Contact, type Deal, type Kind, type Organization, type RecordLink, type Stage } from '../types'
import { Field, FormActions, FormError, Loading, Modal } from '../ui'
import { labels } from './labels'

type RecordValues = Partial<Organization & Contact & Deal>
type Props = {
  kind: Kind
  record?: RecordValues
  stage?: Stage
  onClose: () => void
  onSaved: (record: RecordLink) => void
}

export function RecordForm({ kind, record, stage, onClose, onSaved }: Props) {
  const isDeal = kind === 'deals'
  const [selectedStage, setStage] = useState(record?.stage ?? stage ?? 'New')
  const [organization, setOrganization] = useState(String(record?.organization_id ?? ''))
  const [mainContact, setMainContact] = useState(String(record?.main_contact_id ?? ''))
  const [probability, setProbability] = useState(String(record?.probability ?? probabilities[selectedStage]))
  const [actualDate, setActualDate] = useState(record?.actual_close_date ?? '')
  const [error, setError] = useState<ApiError>()
  const [busy, setBusy] = useState(false)
  const organizations = useResource<Organization[]>(kind === 'organizations' ? null : '/organizations')
  const contacts = useResource<Contact[]>(isDeal ? '/contacts' : null)
  const changingStage = Boolean(record?.stage && record.stage !== selectedStage)
  const errors = error?.fields ?? {}

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data: Record<string, FormDataEntryValue | number | null> = Object.fromEntries(new FormData(event.currentTarget))
    if (kind !== 'organizations') data.organization_id = organization ? Number(organization) : null
    if (isDeal) {
      data.main_contact_id = mainContact ? Number(mainContact) : null
      data.probability = probability && !changingStage ? Number(probability) : null
      data.actual_close_date = closed(selectedStage) && actualDate ? actualDate : null
    }
    setError(undefined)
    setBusy(true)
    try {
      const saved = await save<RecordLink>(`/${kind}${record ? `/${record.id}` : ''}`, record ? 'PUT' : 'POST', data)
      onSaved(saved)
    } catch (failure) {
      setError(asApiError(failure))
    } finally {
      setBusy(false)
    }
  }

  function updateStage(next: Stage) {
    setStage(next)
    setProbability(String(record?.stage === next ? record.probability : probabilities[next]))
    setActualDate(record?.stage === next ? record.actual_close_date ?? '' : '')
  }

  const title = `${record ? 'Edit' : 'Add'} ${labels[kind].one}`
  const dependencies = kind !== 'organizations' && (!organizations.data || (isDeal && !contacts.data))
  return <Modal title={title} onClose={onClose}>
    {dependencies ? <Loading error={organizations.error ?? contacts.error} /> : <form className="record-form" onSubmit={submit} noValidate>
      <Field label="Name" error={errors.name}><input name="name" defaultValue={record?.name} autoFocus /></Field>
      {kind === 'organizations' ? <>
        <Field label="Website" error={errors.website}><input name="website" defaultValue={record?.website ?? ''} /></Field>
        <Field label="Industry" error={errors.industry}><input name="industry" defaultValue={record?.industry ?? ''} /></Field>
        <Field label="Notes" error={errors.notes}><textarea name="notes" defaultValue={record?.notes ?? ''} /></Field>
      </> : <Field label="Organization" error={errors.organization_id}>
        <select name="organization_id" value={organization} onChange={event => {
          setOrganization(event.target.value)
          setMainContact('')
        }}>
          <option value="">Choose an organization</option>
          {organizations.data?.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}
        </select>
      </Field>}
      {kind === 'contacts' && <>
        <Field label="Status" error={errors.status}><select name="status" defaultValue={record?.status ?? 'Lead'}>
          {statuses.map(status => <option key={status}>{status}</option>)}
        </select></Field>
        <div className="form-row">
          <Field label="Email" error={errors.email}><input name="email" type="email" defaultValue={record?.email ?? ''} /></Field>
          <Field label="Phone" error={errors.phone}><input name="phone" type="tel" defaultValue={record?.phone ?? ''} /></Field>
        </div>
        <Field label="Job title" error={errors.job_title}><input name="job_title" defaultValue={record?.job_title ?? ''} /></Field>
      </>}
      {isDeal && <>
        <Field label="Main contact" error={errors.main_contact_id}><select name="main_contact_id" value={mainContact}
          onChange={event => setMainContact(event.target.value)}>
          <option value="">No main contact</option>
          {contacts.data?.filter(contact => contact.organization_id === Number(organization)).map(contact =>
            <option key={contact.id} value={contact.id}>{contact.name}</option>)}
        </select></Field>
        <Field label="Stage" error={errors.stage}><select name="stage" value={selectedStage}
          onChange={event => updateStage(event.target.value as Stage)}>
          {stages.map(option => <option key={option}>{option}</option>)}
        </select></Field>
        <div className="form-row">
          <Field label="Value (USD)" error={errors.value}><input name="value" type="number" min="0" step="0.01"
            defaultValue={record?.value_cents === undefined ? '' : dollarAmount(record.value_cents)} /></Field>
          <Field label="Probability (%)" error={errors.probability}><input name="probability" type="number" min="0" max="100" step="1"
            value={probability} disabled={changingStage} onChange={event => setProbability(event.target.value)} /></Field>
        </div>
        {changingStage && <p className="muted">Moving to {selectedStage} sets probability to {probability}%.</p>}
        <Field label="Expected close date" error={errors.expected_close_date}><input name="expected_close_date" type="date"
          defaultValue={record?.expected_close_date ?? localInput(new Date()).slice(0, 10)} /></Field>
        {closed(selectedStage) && <Field label="Actual close date" error={errors.actual_close_date}>
          <input name="actual_close_date" type="date" value={actualDate} onChange={event => setActualDate(event.target.value)} />
        </Field>}
      </>}
      <FormError error={error} />
      <FormActions onClose={onClose} busy={busy} />
    </form>}
  </Modal>
}
