import { useState, type ReactNode } from 'react'
import { Timeline } from '../activities/Timeline'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useResource } from '../api'
import { dateLabel, money } from '../format'
import type { Kind, RecordLink } from '../types'
import { LateLabel, Loading, Missing, PageHeader, StageLabel } from '../ui'
import { DeleteRecord } from './DeleteRecord'
import { labels } from './labels'
import { RecordForm } from './RecordForm'
import type { RecordRow } from './RecordTable'

type Detail = RecordRow & { contacts?: RecordLink[]; deals?: RecordLink[] }

function Related({ items, kind }: { items?: RecordLink[]; kind: Kind }) {
  return items?.length ? (
    <ul className="related-list">
      {items.map((row) => (
        <li key={row.id}>
          <Link to={`/${kind}/${row.id}`}>{row.name}</Link>
        </li>
      ))}
    </ul>
  ) : (
    <p className="muted">No linked {kind}.</p>
  )
}

function Site({ address }: { address?: string | null }) {
  if (!address) return '—'
  let url: URL
  try {
    url = new URL(address)
  } catch {
    return address
  }
  return ['http:', 'https:'].includes(url.protocol) ? <a href={url.href}>{address}</a> : address
}

function detailFields(kind: Kind, row: Detail): [string, ReactNode][] {
  const organization = (
    <Link to={`/organizations/${row.organization_id}`}>{row.organization_name}</Link>
  )
  if (kind === 'organizations') {
    return [
      ['Website', <Site address={row.website} />],
      ['Industry', row.industry],
      ['Notes', row.notes],
    ]
  }
  if (kind === 'contacts') {
    return [
      ['Organization', organization],
      [
        'Status',
        <span className="status-label" data-status={row.status}>
          {row.status}
        </span>,
      ],
      ['Email', row.email],
      ['Phone', row.phone],
      ['Job title', row.job_title],
    ]
  }
  return [
    ['Organization', organization],
    [
      'Main contact',
      row.main_contact_id && (
        <Link to={`/contacts/${row.main_contact_id}`}>{row.main_contact_name}</Link>
      ),
    ],
    ['Stage', row.stage && <StageLabel stage={row.stage} />],
    ['Value', <span className="numeric">{money(row.value_cents!)}</span>],
    ['Probability', <span className="numeric">{row.probability}%</span>],
    [
      'Expected close date',
      row.expected_close_date && (
        <span className="close-date">
          {dateLabel(row.expected_close_date, true)}
          {row.late && <LateLabel />}
        </span>
      ),
    ],
    ['Actual close date', row.actual_close_date && dateLabel(row.actual_close_date, true)],
  ]
}

export function RecordDetail({ kind }: { kind: Kind }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const resource = useResource<Detail>(`/${kind}/${id}`)
  const [dialog, setDialog] = useState<'edit' | 'delete'>()
  const { many } = labels[kind]
  const back = `/${kind}`
  const close = () => setDialog(undefined)
  if (resource.error) return <Missing error={resource.error} back={back} label={many} />
  const row = resource.data
  if (!row) return <Loading />
  const fields = detailFields(kind, row)

  return (
    <>
      <Link className="back-link" to={back}>
        ← {many}
      </Link>
      <PageHeader title={row.name}>
        <div className="row-actions">
          <button className="button" onClick={() => setDialog('edit')}>
            Edit
          </button>
          <button className="button danger" onClick={() => setDialog('delete')}>
            Delete
          </button>
        </div>
      </PageHeader>
      <div className="detail-grid">
        <section className="panel">
          <h2>Details</h2>
          <dl className="record-details">
            {fields.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value || '—'}</dd>
              </div>
            ))}
          </dl>
        </section>
        {kind !== 'deals' && (
          <section className="panel related-panel">
            {kind === 'organizations' && (
              <>
                <h2>Contacts</h2>
                <Related items={row.contacts} kind="contacts" />
              </>
            )}
            <h2>Deals</h2>
            <Related items={row.deals} kind="deals" />
          </section>
        )}
      </div>
      {kind !== 'organizations' && (
        <Timeline key={`${row.id}:${row.stage ?? ''}`} owner={kind} id={row.id} />
      )}
      {dialog === 'edit' && (
        <RecordForm
          kind={kind}
          record={row}
          onClose={close}
          onSaved={() => {
            close()
            resource.reload()
          }}
        />
      )}
      {dialog === 'delete' && (
        <DeleteRecord kind={kind} record={row} onClose={close} onDeleted={() => navigate(back)} />
      )}
    </>
  )
}
