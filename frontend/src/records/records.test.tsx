import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import type { Kind } from '../types'
import { RecordTable, type RecordRow } from './RecordTable'
import { RecordDetail } from './RecordDetail'

const organizations = [
  { id: 1, name: 'Northline', website: 'https://north.example', industry: 'Architecture' },
]
const contacts = [
  {
    id: 2,
    name: 'Maya Chen',
    organization_name: 'Northline',
    organization_id: 1,
    status: 'Lead',
    email: 'maya@north.example',
    phone: '555-0102',
    job_title: 'Designer',
  },
  {
    id: 3,
    name: 'Nina Patel',
    organization_name: 'Northline',
    organization_id: 1,
    status: 'Customer',
    email: 'nina@north.example',
    phone: '555-0103',
    job_title: 'Buyer',
  },
] satisfies RecordRow[]
const deals = [
  {
    id: 4,
    name: 'New website',
    organization_name: 'Northline',
    organization_id: 1,
    main_contact_id: 2,
    main_contact_name: 'Maya Chen',
    stage: 'Proposal',
    value_cents: 1000,
    probability: 35,
    close_date: '2026-03-02',
    late: true,
  },
  {
    id: 5,
    name: 'New signage',
    organization_name: 'Harbor',
    organization_id: 2,
    stage: 'New',
    value_cents: 200,
    probability: 5,
    close_date: '2026-02-28',
    late: false,
  },
] satisfies RecordRow[]

function renderTable(kind: Kind, rows: RecordRow[]) {
  const request = vi.fn().mockResolvedValue(Response.json(rows))
  vi.stubGlobal('fetch', request)
  render(
    <MemoryRouter>
      <RecordTable kind={kind} />
    </MemoryRouter>,
  )
  return request
}

function renderDetail(kind: Kind, id: number, responses: Record<string, unknown>) {
  const request = vi.fn<typeof fetch>(async (path) => Response.json(responses[String(path)]))
  vi.stubGlobal('fetch', request)
  render(
    <MemoryRouter initialEntries={[`/${kind}/${id}`]}>
      <Routes>
        <Route path={`/${kind}/:id`} element={<RecordDetail kind={kind} />} />
        <Route path={`/${kind}`} element={<RecordTable kind={kind} />} />
      </Routes>
    </MemoryRouter>,
  )
  return request
}

test.each([
  ['organizations', organizations, ['NORTHLINE', 'NORTH.EXAMPLE', 'ARCHITECTURE'], 'Northline'],
  ['contacts', contacts, ['MAYA', 'NORTHLINE', 'LEAD', 'MAYA@', '0102', 'DESIGNER'], 'Maya Chen'],
  ['deals', deals, ['WEBSITE', 'NORTHLINE', 'MAYA', 'PROPOSAL'], 'New website'],
] as const)(
  'searches every specified field in %s without case sensitivity',
  async (kind, rows, terms, name) => {
    renderTable(kind, [...rows])
    const user = userEvent.setup()
    const search = screen.getByRole('searchbox')
    for (const term of terms) {
      await user.clear(search)
      await user.type(search, term)
      expect(await screen.findByRole('link', { name })).toBeVisible()
    }
  },
)

test('combines contact status and search', async () => {
  renderTable('contacts', contacts)
  const user = userEvent.setup()
  await user.selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'Customer')
  await user.type(screen.getByRole('searchbox'), 'NORTHLINE')
  expect(screen.getByRole('link', { name: 'Nina Patel' })).toBeVisible()
  expect(screen.queryByRole('link', { name: 'Maya Chen' })).toBeNull()
})

test('sorts by numeric value and calendar date and shows the direction', async () => {
  renderTable('deals', deals)
  const user = userEvent.setup()
  const rowNames = () =>
    screen
      .getAllByRole('row')
      .slice(1)
      .map((row) => within(row).getAllByRole('link')[0].textContent)
  await screen.findByText('USD 10.00')
  expect(screen.getByText('Late')).toBeVisible()
  const value = screen.getByRole('button', { name: 'Value' })
  await user.click(value)
  expect(rowNames()).toEqual(['New website', 'New signage'])
  expect(value.closest('th')).toHaveAttribute('aria-sort', 'descending')
  expect(within(value).getByText('↓')).toBeVisible()
  await user.click(value)
  expect(rowNames()).toEqual(['New signage', 'New website'])
  const closeDate = screen.getByRole('button', { name: 'Close date' })
  await user.click(closeDate)
  expect(rowNames()).toEqual(['New signage', 'New website'])
  expect(closeDate.closest('th')).toHaveAttribute('aria-sort', 'ascending')
  await user.click(closeDate)
  expect(rowNames()).toEqual(['New website', 'New signage'])
})

test.each([
  [[], 'No organizations yet.'],
  [organizations, 'No organizations match your search or filters.'],
] as const)('keeps controls for empty results', async (rows, message) => {
  renderTable('organizations', [...rows])
  const search = screen.getByRole('searchbox', { name: 'Search organizations' })
  await userEvent.setup().type(search, 'unknown')
  expect(await screen.findByText(message)).toBeVisible()
  expect(search).toBeVisible()
  expect(screen.getByRole('button', { name: 'Add organization' })).toBeVisible()
  expect(screen.getByRole('columnheader', { name: 'Website' })).toBeVisible()
})

test('shows server errors beside the field and preserves edits', async () => {
  const request = renderTable('organizations', organizations)
  const user = userEvent.setup()
  await user.click(await screen.findByRole('button', { name: 'Edit Northline' }))
  const dialog = screen.getByRole('dialog', { name: 'Edit organization' })
  const name = within(dialog).getByRole('textbox', { name: 'Name' })
  const notes = within(dialog).getByRole('textbox', { name: 'Notes' })
  await user.clear(name)
  await user.type(notes, 'Keep these changes')
  request.mockResolvedValueOnce(
    Response.json({ message: 'Check fields', fields: { name: 'Enter a name.' } }, { status: 422 }),
  )
  await user.click(within(dialog).getByRole('button', { name: 'Save' }))
  expect(await within(dialog).findByText('Enter a name.')).toBeVisible()
  expect(name).toHaveAccessibleDescription('Enter a name.')
  expect(notes).toHaveValue('Keep these changes')
})

test('explains a stale record URL and links to the list', async () => {
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValue(Response.json({ message: 'Deal no longer exists.' }, { status: 404 })),
  )
  render(
    <MemoryRouter initialEntries={['/deals/999']}>
      <Routes>
        <Route path="/deals/:id" element={<RecordDetail kind="deals" />} />
      </Routes>
    </MemoryRouter>,
  )
  expect(await screen.findByRole('heading', { name: 'Record unavailable' })).toBeVisible()
  expect(screen.getByRole('alert')).toHaveTextContent('Deal no longer exists.')
  expect(screen.getByRole('link', { name: 'Back to Deals' })).toHaveAttribute('href', '/deals')
})

test('links to an organization’s website and related records', async () => {
  renderDetail('organizations', 1, {
    '/api/organizations/1': { ...organizations[0], contacts: [contacts[0]], deals: [deals[0]] },
  })
  expect(await screen.findByRole('link', { name: 'https://north.example' })).toHaveAttribute(
    'href',
    'https://north.example/',
  )
  expect(screen.getByRole('link', { name: contacts[0].name })).toHaveAttribute(
    'href',
    '/contacts/2',
  )
  expect(screen.getByRole('link', { name: deals[0].name })).toHaveAttribute('href', '/deals/4')
})

test.each(['north.example', 'ftp://north.example'])(
  'displays a non-web address as text: %s',
  async (website) => {
    renderDetail('organizations', 1, { '/api/organizations/1': { ...organizations[0], website } })
    expect(await screen.findByText(website)).toBeVisible()
    expect(screen.queryByRole('link', { name: website })).not.toBeInTheDocument()
    expect(screen.getByText('No linked contacts.')).toBeVisible()
    expect(screen.getByText('No linked deals.')).toBeVisible()
  },
)

test('edits a contact from its detail page and refreshes the saved profile', async () => {
  const contact = contacts[0]
  const updated = { ...contact, status: 'Qualified' }
  const responses: Record<string, unknown> = {
    '/api/contacts/2': contact,
    '/api/contacts/2/timeline': [],
    '/api/organizations': organizations,
  }
  const request = renderDetail('contacts', 2, responses)
  const user = userEvent.setup()
  expect(await screen.findByText('No activity yet.')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Edit' }))
  const dialog = within(screen.getByRole('dialog', { name: 'Edit contact' }))
  expect(await dialog.findByLabelText('Organization')).toHaveValue('1')
  await user.selectOptions(dialog.getByLabelText('Status'), updated.status)
  responses['/api/contacts/2'] = updated
  request.mockResolvedValueOnce(Response.json(updated))
  await user.click(dialog.getByRole('button', { name: 'Save' }))
  expect(await screen.findByText('Qualified')).toBeVisible()
  const update = request.mock.calls.find(([, options]) => options?.method === 'PUT')
  expect(JSON.parse(String(update?.[1]?.body))).toMatchObject({
    organization_id: 1,
    status: 'Qualified',
  })
})

test('changes organization and stage on a deal and saves the actual close date', async () => {
  const deal = { ...deals[0], expected_close_date: '2026-03-02' }
  const request = renderDetail('deals', 4, {
    '/api/deals/4': deal,
    '/api/deals/4/timeline': [],
    '/api/organizations': [...organizations, { id: 7, name: 'Harbor' }],
    '/api/contacts': [...contacts, { id: 8, name: 'Ellis', organization_id: 7 }],
  })
  const user = userEvent.setup()
  expect(await screen.findByText('No activity yet.')).toBeVisible()
  expect(screen.getByRole('link', { name: 'Maya Chen' })).toHaveAttribute('href', '/contacts/2')
  await user.click(screen.getByRole('button', { name: 'Edit' }))
  const dialog = within(screen.getByRole('dialog', { name: 'Edit deal' }))
  const mainContact = await dialog.findByLabelText('Main contact')
  expect(mainContact).toHaveValue('2')
  await user.selectOptions(dialog.getByLabelText('Organization'), '7')
  expect(mainContact).toHaveValue('')
  expect(dialog.queryByRole('option', { name: 'Maya Chen' })).not.toBeInTheDocument()
  await user.selectOptions(mainContact, '8')
  await user.selectOptions(dialog.getByLabelText('Stage'), 'Won')
  const probability = dialog.getByLabelText('Probability (%)')
  expect(probability).toBeDisabled()
  expect(probability).toHaveValue(100)
  await user.selectOptions(dialog.getByLabelText('Stage'), 'Proposal')
  expect(probability).toBeEnabled()
  expect(probability).toHaveValue(35)
  await user.selectOptions(dialog.getByLabelText('Stage'), 'Won')
  fireEvent.change(dialog.getByLabelText('Actual close date'), { target: { value: '2026-03-17' } })
  await user.click(dialog.getByRole('button', { name: 'Save' }))
  const update = request.mock.calls.find(([, options]) => options?.method === 'PUT')
  expect(JSON.parse(String(update?.[1]?.body))).toMatchObject({
    organization_id: 7,
    main_contact_id: 8,
    stage: 'Won',
    probability: null,
    expected_close_date: deal.expected_close_date,
    actual_close_date: '2026-03-17',
  })
})

test('explains the impact of deleting a won deal and returns to the list after a retry', async () => {
  const deal = { ...deals[0], stage: 'Won', actual_close_date: '2026-03-02' }
  const request = renderDetail('deals', 4, {
    '/api/deals/4': deal,
    '/api/deals/4/timeline': [],
    '/api/deals': [],
  })
  const user = userEvent.setup()
  expect(await screen.findByText('No activity yet.')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Delete' }))
  const dialog = within(screen.getByRole('dialog', { name: 'Delete New website?' }))
  expect(dialog.getByText(/Revenue won and deals won will decrease/)).toBeVisible()
  request.mockResolvedValueOnce(
    Response.json({ message: 'Could not delete the deal.' }, { status: 503 }),
  )
  await user.click(dialog.getByRole('button', { name: 'Delete' }))
  expect(await dialog.findByRole('alert')).toHaveTextContent('Could not delete the deal.')
  request.mockResolvedValueOnce(new Response(null, { status: 204 }))
  await user.click(dialog.getByRole('button', { name: 'Delete' }))
  expect(await screen.findByText('No deals yet.')).toBeVisible()
})
