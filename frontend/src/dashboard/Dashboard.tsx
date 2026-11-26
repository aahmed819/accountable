import { Link } from 'react-router-dom'
import { CompleteFollowUp } from '../activities/FollowUp'
import { activityIcons } from '../activities/types'
import { useResource } from '../api'
import { dateLabel, money, timeLabel } from '../format'
import { PipelineMetrics } from '../pipeline/Pipeline'
import type { Deal } from '../types'
import { Icon, Loading, PageHeader, StageLabel } from '../ui'
import { SalesCharts, SalesFunnel } from './SalesCharts'
import type { DashboardData, Recent, Task } from './types'

function ownerPath(row: Pick<Task, 'owner_kind' | 'owner_id'>) {
  return `/${row.owner_kind}/${row.owner_id}`
}

function TaskPanel({
  overdue = false,
  tasks,
  onComplete,
}: {
  overdue?: boolean
  tasks: Task[]
  onComplete: () => void
}) {
  const prefix = overdue ? 'Overdue' : 'Upcoming'
  const id = `${prefix.toLowerCase()}-heading`
  return (
    <section className={`panel ${overdue ? 'overdue' : 'upcoming'}`} aria-labelledby={id}>
      <div className="list-heading">
        <h2 id={id}>{prefix} follow-ups</h2>
        <span className={`count${overdue && tasks.length ? ' alert' : ''}`}>{tasks.length}</span>
      </div>
      {tasks.length ? (
        <ul className="dashboard-rows">
          {tasks.map((task) => (
            <li key={task.id} className="dashboard-row task-row">
              <CompleteFollowUp
                id={task.id}
                description={task.description}
                compact
                onComplete={onComplete}
              />
              <div className="row-copy">
                <Link to={ownerPath(task)}>{task.description}</Link>
                <span>{task.owner_name}</span>
              </div>
              <time
                className={`date-label${task.due_today ? ' due-today' : ''}`}
                dateTime={task.follow_up_date}
              >
                {task.due_today ? 'Due today' : dateLabel(task.follow_up_date)}
              </time>
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty-list">No {prefix.toLowerCase()} follow-ups.</p>
      )}
    </section>
  )
}

function LateDeals({ deals }: { deals: Deal[] }) {
  return (
    <section className="panel late-deals" aria-labelledby="late-deals-heading">
      <div className="list-heading">
        <h2 id="late-deals-heading">Late open deals</h2>
        <span className={`count${deals.length ? ' alert' : ''}`}>{deals.length}</span>
      </div>
      {deals.length ? (
        <ul className="dashboard-rows">
          {deals.map((deal) => (
            <li key={deal.id} className="dashboard-row late-row">
              <span className="event-icon">
                <Icon name="warning" />
              </span>
              <div className="row-copy">
                <Link to={`/deals/${deal.id}`}>{deal.name}</Link>
                <span>{deal.organization_name}</span>
              </div>
              <div className="late-row-figures">
                <StageLabel stage={deal.stage} />
                <div>
                  <strong className="numeric">{money(deal.value_cents)}</strong>
                  <time className="date-label" dateTime={deal.expected_close_date}>
                    {dateLabel(deal.expected_close_date)}
                  </time>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty-list">No late open deals.</p>
      )}
    </section>
  )
}

function RecentActivity({ entries }: { entries: Recent[] }) {
  return (
    <section className="panel recent" aria-labelledby="recent-heading">
      <div className="list-heading">
        <h2 id="recent-heading">Recent activity</h2>
      </div>
      {entries.length ? (
        <ol className="dashboard-rows recent-rows">
          {entries.map((entry) => (
            <li key={`${entry.event}-${entry.id}`} className="dashboard-row recent-row">
              <span className="event-icon">
                <Icon name={activityIcons[entry.event === 'activity' ? entry.type : 'stage']} />
              </span>
              <div className="row-copy">
                <Link to={ownerPath(entry)}>{entry.description}</Link>
                <span>{entry.owner_name}</span>
              </div>
              <time
                className="date-label"
                dateTime={entry.occurred_at}
                title={timeLabel(entry.occurred_at)}
              >
                {timeLabel(entry.occurred_at, false)}
              </time>
            </li>
          ))}
        </ol>
      ) : (
        <p className="empty-list">No recent activity.</p>
      )}
    </section>
  )
}

export function Dashboard() {
  const resource = useResource<DashboardData>('/dashboard')
  const dashboard = resource.data
  return (
    <>
      <PageHeader title="Dashboard">
        {dashboard && (
          <time className="page-date" dateTime={dashboard.today}>
            <Icon name="calendar_today" />
            {dateLabel(dashboard.today, true)}
          </time>
        )}
      </PageHeader>
      {!dashboard ? (
        <Loading error={resource.error} />
      ) : (
        <>
          <section className="panel portfolio" aria-label="Pipeline totals">
            <div className="portfolio-content">
              <PipelineMetrics totals={dashboard} />
              <Link className="button portfolio-link" to="/pipeline">
                View pipeline <Icon name="arrow_outward" />
              </Link>
            </div>
            <ul className="stage-strip" aria-label="Open deals by stage">
              {dashboard.stages.map((stage) => (
                <li key={stage.stage} data-stage={stage.stage}>
                  <Link to="/pipeline">
                    <span className="stage-strip-heading">
                      <StageLabel stage={stage.stage} />
                      <span>{stage.open_count}</span>
                    </span>
                    <strong className="numeric">{money(stage.open_value_cents)}</strong>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          <div className="priority-grid">
            <TaskPanel overdue tasks={dashboard.overdue} onComplete={resource.reload} />
            <LateDeals deals={dashboard.late_deals} />
          </div>
          <div className="dashboard-grid">
            <SalesFunnel steps={dashboard.funnel} />
            <SalesCharts months={dashboard.months} />
            <TaskPanel tasks={dashboard.upcoming} onComplete={resource.reload} />
            <RecentActivity entries={dashboard.recent_activity} />
          </div>
        </>
      )}
    </>
  )
}
