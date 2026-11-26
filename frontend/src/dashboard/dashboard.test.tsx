import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { Dashboard } from './Dashboard'
import type { DashboardData } from './types'

const snapshot: DashboardData = {
  today: '2026-03-17',
  open_count: 0,
  open_value_cents: 0,
  expected_revenue_cents: 0,
  stages: [],
  late_deals: [],
  overdue: [],
  upcoming: [],
  recent_activity: [],
  months: [
    { month: '2026-02-01', revenue_cents: 0, count: 0 },
    { month: '2026-03-01', revenue_cents: 1250000, count: 2 },
  ],
  funnel: [
    { stage: 'New', value_cents: 850 },
    { stage: 'Proposal', value_cents: 1500 },
  ],
}

function renderDashboard(data: DashboardData) {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(data)))
  render(
    <MemoryRouter>
      <Dashboard />
    </MemoryRouter>,
  )
}

test('has explicit empty dashboard messages and readable exact chart values', async () => {
  renderDashboard(snapshot)
  expect(await screen.findByText('No overdue follow-ups.')).toBeVisible()
  for (const text of ['No late open deals.', 'No upcoming follow-ups.', 'No recent activity.']) {
    expect(screen.getByText(text)).toBeVisible()
  }
  const user = userEvent.setup()
  for (const label of ['Monthly revenue values', 'Monthly deal counts']) {
    const disclosure = screen.getByText(label)
    await user.click(disclosure)
    const details = disclosure.closest('details')!
    expect(details).toHaveAttribute('open')
    expect(within(details).getByText('March 2026')).toBeVisible()
    expect(
      within(details).getByText(label === 'Monthly revenue values' ? 'USD 12,500.00' : '2'),
    ).toBeVisible()
    expect(
      within(details).getByText(label === 'Monthly revenue values' ? 'USD 0.00' : '0'),
    ).toBeVisible()
  }
  const funnel = screen.getByRole('region', { name: 'Sales funnel' })
  expect(within(funnel).getByText('USD 15.00')).toBeVisible()
  expect(within(funnel).getByText('USD 8.50')).toBeVisible()
})

test('labels a follow-up due today and links to the owner', async () => {
  renderDashboard({
    ...snapshot,
    upcoming: [
      {
        id: 1,
        event: 'activity',
        type: 'call',
        description: 'Call Jordan',
        occurred_at: '2026-03-16T10:00:00Z',
        follow_up_date: snapshot.today,
        completed_at: null,
        due_today: true,
        owner_id: 3,
        owner_name: 'Jordan',
        owner_kind: 'contacts',
      },
    ],
  })
  expect(await screen.findByText('Due today')).toBeVisible()
  expect(screen.getByRole('link', { name: 'Call Jordan' })).toHaveAttribute('href', '/contacts/3')
})

test('displays exact totals for revenue and funnel values above the safe integer range', async () => {
  const cents = '18014398509481973'
  const formatted = 'USD 180,143,985,094,819.73'
  renderDashboard({
    ...snapshot,
    open_value_cents: cents,
    months: [{ month: '2026-03-01', revenue_cents: cents, count: 2 }],
    funnel: [{ stage: 'Won', value_cents: cents }],
  })
  await userEvent.click(await screen.findByText('Monthly revenue values'))
  expect(
    within(screen.getByRole('region', { name: 'Pipeline totals' })).getByText(formatted),
  ).toBeVisible()
  expect(
    within(screen.getByRole('region', { name: 'Sales funnel' })).getByText(formatted),
  ).toBeVisible()
  const details = screen.getByText('Monthly revenue values').closest('details')!
  expect(within(details).getByText(formatted)).toBeVisible()
})

test('links overdue work, late deals, and recent stage moves to the owning records', async () => {
  const due = '2026-03-16'
  const owner = { owner_kind: 'deals', owner_id: 4, owner_name: 'New website' } as const
  const dashboard: DashboardData = {
    ...snapshot,
    open_count: 1,
    open_value_cents: 1000,
    expected_revenue_cents: 350,
    stages: [
      { stage: 'Proposal', open_count: 1, open_value_cents: 1000, expected_revenue_cents: 350 },
    ],
    late_deals: [
      {
        id: 4,
        name: owner.owner_name,
        organization_id: 1,
        organization_name: 'Northline',
        main_contact_id: null,
        main_contact_name: null,
        stage: 'Proposal',
        position: 0,
        value_cents: 1000,
        probability: 35,
        close_date: due,
        expected_close_date: due,
        actual_close_date: null,
        late: true,
      },
    ],
    overdue: [
      {
        ...owner,
        id: 2,
        event: 'activity',
        type: 'email',
        description: 'Send the revised quote',
        occurred_at: '2026-03-15T12:00:00Z',
        follow_up_date: due,
        completed_at: null,
        due_today: false,
      },
    ],
    recent_activity: [
      {
        ...owner,
        id: 1,
        event: 'stage',
        description: 'Moved from Qualified to Proposal',
        occurred_at: '2026-03-16T12:00:00Z',
      },
      {
        ...owner,
        id: 2,
        event: 'activity',
        type: 'email',
        description: 'Requested a quote',
        occurred_at: '2026-03-15T12:00:00Z',
        follow_up_date: null,
        completed_at: null,
      },
    ],
  }
  const request = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json(dashboard))
    .mockResolvedValueOnce(Response.json({}))
    .mockResolvedValueOnce(Response.json({ ...dashboard, overdue: [] }))
  vi.stubGlobal('fetch', request)
  render(
    <MemoryRouter>
      <Dashboard />
    </MemoryRouter>,
  )

  const followUps = within(await screen.findByRole('region', { name: 'Overdue follow-ups' }))
  expect(followUps.getByRole('link', { name: 'Send the revised quote' })).toHaveAttribute(
    'href',
    '/deals/4',
  )
  const late = within(screen.getByRole('region', { name: 'Late open deals' }))
  expect(late.getByRole('link', { name: owner.owner_name })).toHaveAttribute('href', '/deals/4')
  expect(late.getByText('USD 10.00')).toBeVisible()
  const recent = within(screen.getByRole('region', { name: 'Recent activity' }))
  expect(recent.getByRole('link', { name: 'Moved from Qualified to Proposal' })).toHaveAttribute(
    'href',
    '/deals/4',
  )
  expect(recent.getByRole('link', { name: 'Requested a quote' })).toBeVisible()
  const stages = within(screen.getByRole('list', { name: 'Open deals by stage' }))
  const proposal = stages.getByRole('link', { name: /Proposal/ })
  expect(proposal).toHaveAttribute('href', '/pipeline')
  expect(within(proposal).getByText('USD 10.00')).toBeVisible()

  await userEvent.click(
    followUps.getByRole('button', { name: 'Mark done: Send the revised quote' }),
  )
  expect(await followUps.findByText('No overdue follow-ups.')).toBeVisible()
  expect(request).toHaveBeenCalledWith(
    '/api/activities/2/completion',
    expect.objectContaining({ method: 'PUT' }),
  )
})
