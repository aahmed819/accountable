import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import type { Deal, Totals } from '../types'
import { Pipeline } from './Pipeline'
import type { Board } from './board'

const first: Deal = {
  id: 1, name: 'Sales site', organization_id: 1, organization_name: 'Demo Co', stage: 'New',
  value_cents: 10000, probability: 5, position: 0, expected_close_date: '2026-11-25',
  close_date: '2026-11-25', actual_close_date: null, late: false, main_contact_id: null, main_contact_name: null,
}
const second = { ...first, id: 2, name: 'Onboarding', position: 1 }
const empty: Totals = { open_count: 0, open_value_cents: 0, expected_revenue_cents: 0 }
const totals: Totals = { open_count: 2, open_value_cents: 20000, expected_revenue_cents: 1000 }
const board: Board = {
  ...totals,
  columns: [
    { stage: 'New', deals: [first, second], ...totals },
    { stage: 'Qualified', deals: [], ...empty },
  ],
}

test('restores saved order and totals when a board move fails', async () => {
  let rejectMove!: (response: Response) => void
  const moveResponse = new Promise<Response>(resolve => { rejectMove = resolve })
  const request = vi.fn()
    .mockResolvedValueOnce(Response.json(board))
    .mockReturnValueOnce(moveResponse)
  vi.stubGlobal('fetch', request)
  render(<MemoryRouter><Pipeline /></MemoryRouter>)
  const user = userEvent.setup()
  await user.click(await screen.findByRole('button', { name: 'Move Sales site' }))
  await user.selectOptions(screen.getByLabelText('Destination stage'), 'Qualified')
  await user.click(screen.getByRole('button', { name: 'Move deal' }))
  const qualified = screen.getByRole('region', { name: 'Qualified column' })
  const initial = screen.getByRole('region', { name: 'New column' })
  expect(within(qualified).getByRole('link', { name: 'Sales site' })).toBeVisible()
  const header = screen.getByRole('region', { name: 'Pipeline totals' })
  expect(within(header).getByText('USD 20.00')).toBeVisible()
  rejectMove(Response.json({ message: 'The destination changed.' }, { status: 422 }))
  expect(await screen.findByRole('alert')).toHaveTextContent('The destination changed.')
  expect(within(qualified).queryByRole('link', { name: 'Sales site' })).toBeNull()
  expect(within(initial).getAllByRole('link').map(link => link.textContent)).toEqual(['Sales site', 'Onboarding'])
  expect(within(header).getByText('USD 10.00')).toBeVisible()
  expect(within(header).getByText('USD 200.00')).toBeVisible()
})
