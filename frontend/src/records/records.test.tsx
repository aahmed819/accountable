import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import type { Kind } from '../types'
import { RecordTable, type RecordRow } from './RecordTable'
import { RecordDetail } from './RecordDetail'

const organizations = [{ id: 1, name: 'Northline', website: 'https://north.example', industry: 'Architecture' }]
const contacts = [
  { id: 2, name: 'Maya Chen', organization_name: 'Northline', organization_id: 1, status: 'Lead', email: 'maya@north.example', phone: '555-0102', job_title: 'Designer' },
  { id: 3, name: 'Nina Patel', organization_name: 'Northline', organization_id: 1, status: 'Customer', email: 'nina@north.example', phone: '555-0103', job_title: 'Buyer' },
] satisfies RecordRow[]
const deals = [
  { id: 4, name: 'New website', organization_name: 'Northline', organization_id: 1, main_contact_id: 2, main_contact_name: 'Maya Chen', stage: 'Proposal', value_cents: 1000, probability: 35, close_date: '2026-03-02', late: true },
  { id: 5, name: 'New signage', organization_name: 'Harbor', organization_id: 2, stage: 'New', value_cents: 200, probability: 5, close_date: '2026-02-28', late: false },
] satisfies RecordRow[]

function renderTable(kind: Kind, rows: RecordRow[]) {
  const request = vi.fn().mockResolvedValue(Response.json(rows))
  vi.stubGlobal('fetch', request)
  render(<MemoryRouter><RecordTable kind={kind} /></MemoryRouter>)
  return request
}

test.each([
  ['organizations', organizations, ['NORTHLINE', 'NORTH.EXAMPLE', 'ARCHITECTURE'], 'Northline'],
  ['contacts', contacts, ['MAYA', 'NORTHLINE', 'LEAD', 'MAYA@', '0102', 'DESIGNER'], 'Maya Chen'],
  ['deals', deals, ['WEBSITE', 'NORTHLINE', 'MAYA', 'PROPOSAL'], 'New website'],
] as const)('searches every specified field in %s without case sensitivity', async (kind, rows, terms, name) => {
  renderTable(kind, [...rows])
  const user = userEvent.setup()
  const search = screen.getByRole('searchbox')
  for (const term of terms) {
    await user.clear(search)
    await user.type(search, term)
    expect(await screen.findByRole('link', { name })).toBeVisible()
  }
})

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
  const rowNames = () => screen.getAllByRole('row').slice(1).map(row => within(row).getAllByRole('link')[0].textContent)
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
  request.mockResolvedValueOnce(Response.json({ message: 'Check fields', fields: { name: 'Enter a name.' } }, { status: 422 }))
  await user.click(within(dialog).getByRole('button', { name: 'Save' }))
  expect(await within(dialog).findByText('Enter a name.')).toBeVisible()
  expect(name).toHaveAccessibleDescription('Enter a name.')
  expect(notes).toHaveValue('Keep these changes')
})

test('explains a stale record URL and links to the list', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ message: 'Deal no longer exists.' }, { status: 404 })))
  render(<MemoryRouter initialEntries={['/deals/999']}><Routes>
    <Route path="/deals/:id" element={<RecordDetail kind="deals" />} />
  </Routes></MemoryRouter>)
  expect(await screen.findByRole('heading', { name: 'Record unavailable' })).toBeVisible()
  expect(screen.getByRole('alert')).toHaveTextContent('Deal no longer exists.')
  expect(screen.getByRole('link', { name: 'Back to Deals' })).toHaveAttribute('href', '/deals')
})
