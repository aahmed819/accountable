import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { Dashboard } from './Dashboard'
import type { DashboardData } from './types'

const snapshot: DashboardData = {
  today: '2026-03-17',
  open_count: 0, open_value_cents: 0, expected_revenue_cents: 0,
  stages: [],
  late_deals: [], overdue: [], upcoming: [], recent_activity: [],
  months: [
    { month: '2026-02-01', revenue_cents: 0, count: 0 },
    { month: '2026-03-01', revenue_cents: 1250000, count: 2 },
  ],
  funnel: [{ stage: 'New', value_cents: 850 }, { stage: 'Proposal', value_cents: 1500 }],
}

function renderDashboard(data: DashboardData) {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(data)))
  render(<MemoryRouter><Dashboard /></MemoryRouter>)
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
    expect(within(details).getByText(label === 'Monthly revenue values' ? 'USD 12,500.00' : '2')).toBeVisible()
    expect(within(details).getByText(label === 'Monthly revenue values' ? 'USD 0.00' : '0')).toBeVisible()
  }
  const funnel = screen.getByRole('region', { name: 'Sales funnel' })
  expect(within(funnel).getByText('USD 15.00')).toBeVisible()
  expect(within(funnel).getByText('USD 8.50')).toBeVisible()
})

test('labels a follow-up due today and links to the owner', async () => {
  renderDashboard({ ...snapshot, upcoming: [{
    id: 1, event: 'activity', type: 'call', description: 'Call Jordan', occurred_at: '2026-03-16T10:00:00Z',
    follow_up_date: snapshot.today, completed_at: null, due_today: true,
    owner_id: 3, owner_name: 'Jordan', owner_kind: 'contacts',
  }] })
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
  expect(within(screen.getByRole('region', { name: 'Pipeline totals' })).getByText(formatted)).toBeVisible()
  expect(within(screen.getByRole('region', { name: 'Sales funnel' })).getByText(formatted)).toBeVisible()
  const details = screen.getByText('Monthly revenue values').closest('details')!
  expect(within(details).getByText(formatted)).toBeVisible()
})
