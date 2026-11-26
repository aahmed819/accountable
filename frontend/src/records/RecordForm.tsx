import { useState, type ComponentProps, type FormEvent } from 'react'
import { ApiError, asApiError, save, useResource } from '../api'
import { dollarAmount, localInput } from '../format'
import {
  closed,
  probabilities,
  stages,
  statuses,
  type Contact,
  type Deal,
  type Kind,
  type Organization,
  type RecordLink,
  type Stage,
} from '../types'
import { Field, FormActions, FormError, Loading, Modal } from '../ui'
import { labels } from './labels'

type RecordValues = Partial<Organization & Contact & Deal>
type Errors = ApiError['fields']
type Props = {
  kind: Kind
  record?: RecordValues
  stage?: Stage
  onClose: () => void
  onSaved: (record: RecordLink) => void
}

function OrganizationFields({ record, errors }: { record: RecordValues; errors: Errors }) {
  return (
    <>
      <Field label="Website" error={errors.website}>
        <input name="website" defaultValue={record.website ?? ''} />
      </Field>
      <Field label="Industry" error={errors.industry}>
        <input name="industry" defaultValue={record.industry ?? ''} />
      </Field>
      <Field label="Notes" error={errors.notes}>
        <textarea name="notes" defaultValue={record.notes ?? ''} />
      </Field>
    </>
  )
}

function OrganizationField({
  organizations,
  error,
  ...selectProps
}: {
  organizations: Organization[]
  error?: string
} & Pick<ComponentProps<'select'>, 'defaultValue' | 'value' | 'onChange'>) {
  return (
    <Field label="Organization" error={error}>
      <select name="organization_id" {...selectProps}>
        <option value="">Choose an organization</option>
        {organizations.map(({ id, name }) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
    </Field>
  )
}

function ContactFields({
  record,
  errors,
  organizations,
}: {
  record: RecordValues
  errors: Errors
  organizations: Organization[]
}) {
  return (
    <>
      <OrganizationField
        organizations={organizations}
        error={errors.organization_id}
        defaultValue={record.organization_id ?? ''}
      />
      <Field label="Status" error={errors.status}>
        <select name="status" defaultValue={record.status ?? 'Lead'}>
          {statuses.map((status) => (
            <option key={status}>{status}</option>
          ))}
        </select>
      </Field>
      <div className="form-row">
        <Field label="Email" error={errors.email}>
          <input name="email" type="email" defaultValue={record.email ?? ''} />
        </Field>
        <Field label="Phone" error={errors.phone}>
          <input name="phone" type="tel" defaultValue={record.phone ?? ''} />
        </Field>
      </div>
      <Field label="Job title" error={errors.job_title}>
        <input name="job_title" defaultValue={record.job_title ?? ''} />
      </Field>
    </>
  )
}

function stageFields(stage: Stage, record: RecordValues) {
  const existing = stage === record.stage
  return {
    stage,
    probability: String((existing ? record.probability : undefined) ?? probabilities[stage]),
    actualDate: (existing ? record.actual_close_date : undefined) ?? '',
  }
}

function DealFields({
  record,
  errors,
  organizations,
  contacts,
  stage,
}: {
  record: RecordValues
  errors: Errors
  organizations: Organization[]
  contacts: Contact[]
  stage?: Stage
}) {
  const [organization, setOrganization] = useState(String(record.organization_id ?? ''))
  const [mainContact, setMainContact] = useState(String(record.main_contact_id ?? ''))
  const [draft, setDraft] = useState(() => stageFields(record.stage ?? stage ?? 'New', record))
  const [expectedDate] = useState(
    () => record.expected_close_date ?? localInput(new Date()).slice(0, 10),
  )
  const changingStage = Boolean(record.stage && record.stage !== draft.stage)
  const availableContacts = contacts.filter(
    (contact) => contact.organization_id === Number(organization),
  )

  return (
    <>
      <OrganizationField
        organizations={organizations}
        error={errors.organization_id}
        value={organization}
        onChange={(event) => {
          setOrganization(event.target.value)
          setMainContact('')
        }}
      />
      <Field label="Main contact" error={errors.main_contact_id}>
        <select
          name="main_contact_id"
          value={mainContact}
          onChange={(event) => setMainContact(event.target.value)}
        >
          <option value="">No main contact</option>
          {availableContacts.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Stage" error={errors.stage}>
        <select
          name="stage"
          value={draft.stage}
          onChange={(event) => setDraft(stageFields(event.target.value as Stage, record))}
        >
          {stages.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      </Field>
      <div className="form-row">
        <Field label="Value (USD)" error={errors.value}>
          <input
            name="value"
            type="number"
            min="0"
            step="0.01"
            defaultValue={record.value_cents === undefined ? '' : dollarAmount(record.value_cents)}
          />
        </Field>
        <Field label="Probability (%)" error={errors.probability}>
          <input
            name="probability"
            type="number"
            min="0"
            max="100"
            step="1"
            value={draft.probability}
            disabled={changingStage}
            onChange={(event) => setDraft({ ...draft, probability: event.target.value })}
          />
        </Field>
      </div>
      {changingStage && (
        <p className="muted">
          Moving to {draft.stage} sets probability to {draft.probability}%.
        </p>
      )}
      <Field label="Expected close date" error={errors.expected_close_date}>
        <input name="expected_close_date" type="date" defaultValue={expectedDate} />
      </Field>
      {closed(draft.stage) && (
        <Field label="Actual close date" error={errors.actual_close_date}>
          <input
            name="actual_close_date"
            type="date"
            value={draft.actualDate}
            onChange={(event) => setDraft({ ...draft, actualDate: event.target.value })}
          />
        </Field>
      )}
    </>
  )
}

function recordFields({
  kind,
  ...props
}: {
  kind: Kind
  record: RecordValues
  errors: Errors
  organizations: Organization[]
  contacts: Contact[]
  stage?: Stage
}) {
  if (kind === 'organizations')
    return <OrganizationFields record={props.record} errors={props.errors} />
  if (kind === 'contacts')
    return (
      <ContactFields
        record={props.record}
        errors={props.errors}
        organizations={props.organizations}
      />
    )
  return <DealFields {...props} />
}

function optionalNumber(form: FormData, name: string) {
  const value = form.get(name)
  return value ? Number(value) : null
}

function recordInput(kind: Kind, form: FormData) {
  const values = Object.fromEntries(form)
  if (kind === 'organizations') return values
  const organization_id = optionalNumber(form, 'organization_id')
  if (kind === 'contacts') return { ...values, organization_id }

  return {
    ...values,
    organization_id,
    main_contact_id: optionalNumber(form, 'main_contact_id'),
    probability: optionalNumber(form, 'probability'),
    actual_close_date: form.get('actual_close_date') || null,
  }
}

export function RecordForm({ kind, record, stage, onClose, onSaved }: Props) {
  const [error, setError] = useState<ApiError>()
  const [busy, setBusy] = useState(false)
  const organizations = useResource<Organization[]>(
    kind === 'organizations' ? null : '/organizations',
  )
  const contacts = useResource<Contact[]>(kind === 'deals' ? '/contacts' : null)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = recordInput(kind, new FormData(event.currentTarget))
    setError(undefined)
    setBusy(true)
    try {
      const saved = await save<RecordLink>(
        `/${kind}${record ? `/${record.id}` : ''}`,
        record ? 'PUT' : 'POST',
        data,
      )
      onSaved(saved)
    } catch (failure) {
      setError(asApiError(failure))
    } finally {
      setBusy(false)
    }
  }

  const title = `${record ? 'Edit' : 'Add'} ${labels[kind].one}`
  const waitingForOrganizations = kind !== 'organizations' && !organizations.data
  const waitingForContacts = kind === 'deals' && !contacts.data
  const errors = error?.fields ?? {}
  return (
    <Modal title={title} onClose={onClose}>
      {waitingForOrganizations || waitingForContacts ? (
        <Loading error={organizations.error ?? contacts.error} />
      ) : (
        <form className="record-form" onSubmit={submit} noValidate>
          <Field label="Name" error={errors.name}>
            <input name="name" defaultValue={record?.name} />
          </Field>
          {recordFields({
            kind,
            record: record ?? {},
            errors,
            organizations: organizations.data ?? [],
            contacts: contacts.data ?? [],
            stage,
          })}
          <FormError error={error} />
          <FormActions onClose={onClose} busy={busy} />
        </form>
      )}
    </Modal>
  )
}
