import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import type { Deal, Totals } from '../types'
import { Pipeline } from './Pipeline'
import { optimisticMove, type Board } from './board'

const first: Deal = {
  id: 1,
  name: 'Sales site',
  organization_id: 1,
  organization_name: 'Demo Co',
  stage: 'New',
  value_cents: 10000,
  probability: 5,
  position: 0,
  expected_close_date: '2026-11-25',
  close_date: '2026-11-25',
  actual_close_date: null,
  late: false,
  main_contact_id: null,
  main_contact_name: null,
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
  const moveResponse = new Promise<Response>((resolve) => {
    rejectMove = resolve
  })
  const request = vi
    .fn()
    .mockResolvedValueOnce(Response.json(board))
    .mockReturnValueOnce(moveResponse)
  vi.stubGlobal('fetch', request)
  render(
    <MemoryRouter>
      <Pipeline />
    </MemoryRouter>,
  )
  const user = userEvent.setup()
  await user.click(await screen.findByRole('button', { name: 'Move Sales site' }))
  await user.selectOptions(screen.getByLabelText('Destination stage'), 'Qualified')
  await user.click(screen.getByRole('button', { name: 'Move deal' }))
  const qualified = screen.getByRole('region', { name: 'Qualified column' })
  const initial = screen.getByRole('region', { name: 'New column' })
  expect(within(qualified).getByRole('link', { name: 'Sales site' })).toBeVisible()
  const addDeal = screen.getByRole('button', { name: 'Add deal' })
  expect(addDeal).toBeDisabled()
  const header = screen.getByRole('region', { name: 'Pipeline totals' })
  expect(within(header).getByText('USD 20.00')).toBeVisible()
  rejectMove(Response.json({ message: 'The destination changed.' }, { status: 422 }))
  expect(await screen.findByRole('alert')).toHaveTextContent('The destination changed.')
  expect(addDeal).toBeEnabled()
  expect(within(qualified).queryByRole('link', { name: 'Sales site' })).toBeNull()
  expect(
    within(initial)
      .getAllByRole('link')
      .map((link) => link.textContent),
  ).toEqual(['Sales site', 'Onboarding'])
  expect(within(header).getByText('USD 10.00')).toBeVisible()
  expect(within(header).getByText('USD 200.00')).toBeVisible()
})

test('prevents adding a deal until a pending move saves', async () => {
  let finishMove!: (response: Response) => void
  const moveResponse = new Promise<Response>((resolve) => {
    finishMove = resolve
  })
  const savedBoard: Board = {
    ...board,
    expected_revenue_cents: 2000,
    columns: [
      {
        stage: 'New',
        deals: [second],
        open_count: 1,
        open_value_cents: 10000,
        expected_revenue_cents: 500,
      },
      {
        stage: 'Qualified',
        deals: [{ ...first, stage: 'Qualified', probability: 15 }],
        open_count: 1,
        open_value_cents: 10000,
        expected_revenue_cents: 1500,
      },
    ],
  }
  const request = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json(board))
    .mockReturnValueOnce(moveResponse)
    .mockResolvedValueOnce(Response.json([{ id: 1, name: 'Demo Co' }]))
    .mockResolvedValueOnce(Response.json([]))
  vi.stubGlobal('fetch', request)

  render(
    <MemoryRouter>
      <Pipeline />
    </MemoryRouter>,
  )
  const user = userEvent.setup()
  await user.click(await screen.findByRole('button', { name: 'Move Sales site' }))
  await user.selectOptions(screen.getByLabelText('Destination stage'), 'Qualified')
  await user.click(screen.getByRole('button', { name: 'Move deal' }))

  const addDeal = screen.getByRole('button', { name: 'Add deal' })
  expect(addDeal).toBeDisabled()
  await user.click(addDeal)
  expect(screen.queryByRole('dialog', { name: 'Add deal' })).not.toBeInTheDocument()

  await act(async () => finishMove(Response.json(savedBoard)))
  expect(addDeal).toBeEnabled()
  await user.click(addDeal)
  expect(
    await within(screen.getByRole('dialog', { name: 'Add deal' })).findByLabelText('Name'),
  ).toBeVisible()
})

test.each(['a snapshot', 'an error'])(
  'keeps the saved board when an older refresh returns %s',
  async (staleResult) => {
    const added = { ...first, id: 3, name: 'New project', position: 2 }
    const afterAddTotals = { open_count: 3, open_value_cents: 30000, expected_revenue_cents: 1500 }
    const afterAdd: Board = {
      ...afterAddTotals,
      columns: [
        { stage: 'New', deals: [first, second, added], ...afterAddTotals },
        board.columns[1],
      ],
    }
    const moved: Deal = { ...first, stage: 'Qualified', probability: 15 }
    const afterMove: Board = {
      ...afterAddTotals,
      expected_revenue_cents: 2500,
      columns: [
        { stage: 'New', deals: [second, added], ...totals },
        {
          stage: 'Qualified',
          deals: [moved],
          open_count: 1,
          open_value_cents: 10000,
          expected_revenue_cents: 1500,
        },
      ],
    }
    let finishRefresh!: (response: Response) => void
    const refresh = new Promise<Response>((resolve) => {
      finishRefresh = resolve
    })
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json(board))
      .mockResolvedValueOnce(Response.json([{ id: 1, name: 'Demo Co' }]))
      .mockResolvedValueOnce(Response.json([]))
      .mockResolvedValueOnce(Response.json(added, { status: 201 }))
      .mockReturnValueOnce(refresh)
      .mockResolvedValueOnce(Response.json(afterMove))
    vi.stubGlobal('fetch', request)

    render(
      <MemoryRouter>
        <Pipeline />
      </MemoryRouter>,
    )
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Add deal' }))
    const dialog = within(screen.getByRole('dialog', { name: 'Add deal' }))
    await user.type(await dialog.findByLabelText('Name'), added.name)
    await user.selectOptions(dialog.getByLabelText('Organization'), '1')
    await user.type(dialog.getByLabelText('Value (USD)'), '100')
    await user.click(dialog.getByRole('button', { name: 'Save' }))

    await user.click(await screen.findByRole('button', { name: 'Move Sales site' }))
    await user.selectOptions(screen.getByLabelText('Destination stage'), 'Qualified')
    await user.click(screen.getByRole('button', { name: 'Move deal' }))
    await screen.findByRole('link', { name: added.name })

    await act(async () =>
      finishRefresh(
        staleResult === 'a snapshot'
          ? Response.json(afterAdd)
          : Response.json({ message: 'Could not load the board.' }, { status: 503 }),
      ),
    )

    const qualified = within(screen.getByRole('region', { name: 'Qualified column' }))
    const boardTotals = within(screen.getByRole('region', { name: 'Pipeline totals' }))
    expect(qualified.getByRole('link', { name: first.name })).toBeVisible()
    expect(boardTotals.getByText('USD 25.00')).toBeVisible()
    expect(screen.queryByRole('alert')).toBeNull()
  },
)

test('uses exact cents to update large board totals and weighted values on drop', () => {
  const largeDeal = { ...first, value_cents: 9007199254740982 }
  const otherDeal: Deal = {
    ...second,
    stage: 'Proposal',
    value_cents: 9007199254740991,
    probability: 100,
  }
  const result = optimisticMove(
    {
      open_count: 2,
      open_value_cents: '18014398509481973',
      expected_revenue_cents: '9457559217478040',
      columns: [
        {
          stage: 'New',
          deals: [largeDeal],
          open_count: 1,
          open_value_cents: largeDeal.value_cents,
          expected_revenue_cents: 450359962737049,
        },
        { stage: 'Negotiation', deals: [], ...empty },
        {
          stage: 'Proposal',
          deals: [otherDeal],
          open_count: 1,
          open_value_cents: otherDeal.value_cents,
          expected_revenue_cents: otherDeal.value_cents,
        },
      ],
    },
    largeDeal,
    { stage: 'Negotiation', next_id: null },
    '2026-11-25',
  )
  expect(result.columns[1].expected_revenue_cents).toBe(6755399441055737n)
  expect(result.open_value_cents).toBe(18014398509481973n)
  expect(result.expected_revenue_cents).toBe(15762598695796728n)
})

test('preserves probability on reorder and removes a won deal from open totals', () => {
  const today = '2026-12-01'
  const customized = { ...second, probability: 42, late: true }
  const initial: Board = {
    ...board,
    columns: [
      { ...board.columns[0], deals: [first, customized] },
      { stage: 'Won', deals: [], ...empty },
    ],
  }
  const reordered = optimisticMove(initial, customized, { stage: 'New', next_id: first.id }, today)
  expect(reordered.columns[0].deals).toEqual([customized, first])
  expect(reordered.expected_revenue_cents).toBe(4700n)

  const closed = optimisticMove(reordered, customized, { stage: 'Won', next_id: null }, today)
  expect(closed.columns[1].deals[0]).toMatchObject({
    stage: 'Won',
    probability: 100,
    close_date: today,
    actual_close_date: today,
    late: false,
  })
  expect(closed.columns[1].open_count).toBe(0)
  expect(closed.open_value_cents).toBe(10000n)
  expect(closed.expected_revenue_cents).toBe(500n)
})
