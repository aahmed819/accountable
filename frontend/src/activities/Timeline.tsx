import { useState, type FormEvent } from 'react'
import { api, asApiError, type ApiError, useResource } from '../api'
import { dateLabel, timeLabel } from '../format'
import { FormActions, FormError, Icon, Loading, Modal } from '../ui'
import { ActivityForm } from './ActivityForm'
import { CompleteFollowUp } from './FollowUp'
import {
  activityIcons,
  activityNames,
  type Activity,
  type ActivityOwner,
  type TimelineEvent,
} from './types'

function DeleteActivity({
  activity,
  onClose,
  onDeleted,
}: {
  activity: Activity
  onClose: () => void
  onDeleted: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ApiError>()
  async function remove(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    try {
      await api(`/activities/${activity.id}`, { method: 'DELETE' })
      onDeleted()
    } catch (failure) {
      setError(asApiError(failure))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Modal title="Delete activity?" onClose={onClose}>
      <form className="record-form" onSubmit={remove}>
        <p>Delete “{activity.description}” and its follow-up, if scheduled?</p>
        <FormError error={error} />
        <FormActions action="Delete" danger onClose={onClose} busy={busy} />
      </form>
    </Modal>
  )
}

export function Timeline({ owner, id }: { owner: ActivityOwner; id: number }) {
  const resource = useResource<TimelineEvent[]>(`/${owner}/${id}/timeline`)
  const [dialog, setDialog] = useState<{ action: 'log' | 'edit' | 'delete'; activity?: Activity }>()
  const close = () => setDialog(undefined)
  const saved = () => {
    close()
    resource.reload()
  }

  return (
    <section className="panel timeline" aria-labelledby="timeline-title">
      <div className="section-heading">
        <h2 id="timeline-title">Timeline</h2>
        <button className="button secondary" onClick={() => setDialog({ action: 'log' })}>
          <Icon name="add" />
          Log activity
        </button>
      </div>
      {!resource.data ? (
        <Loading error={resource.error} />
      ) : resource.data.length === 0 ? (
        <p className="message">No activity yet.</p>
      ) : (
        <ol className="timeline-list">
          {resource.data.map((entry) => (
            <li key={`${entry.event}-${entry.id}`}>
              <span className="event-icon">
                <Icon name={activityIcons[entry.event === 'activity' ? entry.type : 'stage']} />
              </span>
              <div className="event-content">
                <div className="event-meta">
                  <span>
                    {entry.event === 'activity' ? activityNames[entry.type] : 'Stage history'}
                  </span>
                  <time dateTime={entry.occurred_at}>{timeLabel(entry.occurred_at)}</time>
                </div>
                <p>{entry.description}</p>
                {entry.event === 'activity' && entry.follow_up_date && (
                  <div className="event-follow-up">
                    <span>
                      Follow-up{' '}
                      <time dateTime={entry.follow_up_date}>
                        {dateLabel(entry.follow_up_date, true)}
                      </time>
                    </span>
                    {entry.completed_at ? (
                      <span className="completed">
                        <Icon name="check" />
                        Completed
                      </span>
                    ) : (
                      <CompleteFollowUp
                        id={entry.id}
                        description={entry.description}
                        onComplete={resource.reload}
                      />
                    )}
                  </div>
                )}
              </div>
              {entry.event === 'activity' && (
                <div className="row-actions">
                  <button
                    className="text-button"
                    aria-label={`Edit activity: ${entry.description}`}
                    onClick={() => setDialog({ action: 'edit', activity: entry })}
                  >
                    Edit
                  </button>
                  <button
                    className="text-button destructive"
                    aria-label={`Delete activity: ${entry.description}`}
                    onClick={() => setDialog({ action: 'delete', activity: entry })}
                  >
                    Delete
                  </button>
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
      {dialog && dialog.action !== 'delete' && (
        <ActivityForm
          owner={owner}
          id={id}
          activity={dialog.activity}
          onClose={close}
          onSaved={saved}
        />
      )}
      {dialog?.action === 'delete' && dialog.activity && (
        <DeleteActivity activity={dialog.activity} onClose={close} onDeleted={saved} />
      )}
    </section>
  )
}
