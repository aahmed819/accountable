import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ActivityForm } from './ActivityForm'
import { localInput, timeLabel } from '../format'
import { Timeline } from './Timeline'
import type { Activity, StageEvent } from './types'

afterEach(() => {
  vi.unstubAllEnvs()
})

const followUp: Activity = {
  id: 2,
  event: 'activity',
  type: 'call',
  description: 'Confirm next steps',
  occurred_at: '2026-03-16T10:00:00Z',
  follow_up_date: '2026-03-19',
  completed_at: null,
}

test('completes a follow-up on a deal timeline and keeps stage history read-only', async () => {
  const stage: StageEvent = {
    id: 1,
    event: 'stage',
    description: 'Moved from New to Qualified',
    occurred_at: '2026-03-11T09:00:00Z',
  }
  const request = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json([followUp, stage]))
    .mockResolvedValueOnce(Response.json({ message: 'Could not save follow-up.' }, { status: 503 }))
    .mockResolvedValueOnce(Response.json({ ...followUp, completed_at: followUp.occurred_at }))
    .mockResolvedValueOnce(
      Response.json([{ ...followUp, completed_at: followUp.occurred_at }, stage]),
    )
  vi.stubGlobal('fetch', request)
  render(<Timeline owner="deals" id={4} />)
  const user = userEvent.setup()
  const complete = await screen.findByRole('button', { name: 'Mark done: Confirm next steps' })
  const rows = screen.getAllByRole('listitem')
  expect(rows[0]).toHaveTextContent('Confirm next steps')
  expect(rows[1]).toHaveTextContent('Moved from New to Qualified')
  expect(within(rows[1]).queryByRole('button')).not.toBeInTheDocument()
  await user.click(complete)
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not save follow-up.')
  await user.click(complete)
  expect(await screen.findByText('Completed')).toBeVisible()
  expect(complete).not.toBeInTheDocument()
  expect(request).toHaveBeenCalledWith(
    '/api/activities/2/completion',
    expect.objectContaining({ method: 'PUT', body: '{"completed":true}' }),
  )
})

test('logs and deletes an activity from the contact timeline', async () => {
  const note: Activity = {
    ...followUp,
    type: 'note',
    description: 'Asked for a quote',
    follow_up_date: null,
  }
  const request = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json([]))
    .mockResolvedValueOnce(Response.json(note, { status: 201 }))
    .mockResolvedValueOnce(Response.json([note]))
    .mockResolvedValueOnce(
      Response.json({ message: 'Could not delete activity.' }, { status: 503 }),
    )
    .mockResolvedValueOnce(new Response(null, { status: 204 }))
    .mockResolvedValueOnce(Response.json([]))
  vi.stubGlobal('fetch', request)
  render(<Timeline owner="contacts" id={3} />)
  const user = userEvent.setup()
  expect(await screen.findByText('No activity yet.')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Log activity' }))
  const log = within(screen.getByRole('dialog', { name: 'Log activity' }))
  await user.type(log.getByLabelText('Description'), note.description)
  await user.click(log.getByRole('button', { name: 'Save' }))
  expect(await screen.findByText(note.description)).toBeVisible()
  const create = request.mock.calls.find(([, options]) => options?.method === 'POST')
  expect(JSON.parse(String(create?.[1]?.body))).toMatchObject({
    description: note.description,
    contact_id: 3,
  })

  await user.click(screen.getByRole('button', { name: `Edit activity: ${note.description}` }))
  const edit = within(screen.getByRole('dialog', { name: 'Edit activity' }))
  expect(edit.getByLabelText('Description')).toHaveValue(note.description)
  await user.click(edit.getByRole('button', { name: 'Cancel' }))
  await user.click(screen.getByRole('button', { name: `Delete activity: ${note.description}` }))
  const deletion = within(screen.getByRole('dialog', { name: 'Delete activity?' }))
  expect(deletion.getByText(/and its follow-up/)).toBeVisible()
  await user.click(deletion.getByRole('button', { name: 'Delete' }))
  expect(await deletion.findByRole('alert')).toHaveTextContent('Could not delete activity.')
  await user.click(deletion.getByRole('button', { name: 'Delete' }))
  expect(await screen.findByText('No activity yet.')).toBeVisible()
  expect(request).toHaveBeenCalledWith(
    '/api/activities/2',
    expect.objectContaining({ method: 'DELETE' }),
  )
})

test('starts an activity at the current local time', () => {
  const now = new Date('2026-03-01T00:35:17Z')
  vi.setSystemTime(now)
  try {
    render(<ActivityForm owner="contacts" id={1} onClose={vi.fn()} onSaved={vi.fn()} />)
    expect(screen.getByLabelText('Occurred at')).toHaveValue(localInput(now))
    expect(screen.getByLabelText('Follow-up date')).toHaveValue('')
  } finally {
    vi.useRealTimers()
  }
})

test('renders a UTC event timestamp on the local clock', () => {
  const event = '2026-03-01T00:35:17Z'
  const local = new Date(event)
  const clock = `${String(local.getHours()).padStart(2, '0')}:${String(local.getMinutes()).padStart(2, '0')}`
  expect(timeLabel(event)).toContain(clock)
  expect(timeLabel(event)).toContain(String(local.getFullYear()))
})

test('rejects a time skipped by daylight saving and saves a corrected time', async () => {
  vi.stubEnv('TZ', 'Europe/London')
  const onSaved = vi.fn()
  const request = vi.fn<typeof fetch>().mockResolvedValue(Response.json({}))
  vi.stubGlobal('fetch', request)
  render(<ActivityForm owner="contacts" id={1} onClose={vi.fn()} onSaved={onSaved} />)
  const user = userEvent.setup()
  const occurredAt = screen.getByLabelText('Occurred at')
  const description = screen.getByLabelText('Description')
  const save = screen.getByRole('button', { name: 'Save' })
  await user.type(description, 'Discussed next steps')
  fireEvent.change(occurredAt, { target: { value: '2026-03-29T01:30' } })
  await user.click(save)
  expect(occurredAt).toHaveAccessibleDescription(
    'This time was skipped when the clocks changed. Choose another time.',
  )
  expect(occurredAt).toHaveValue('2026-03-29T01:30')
  expect(description).toHaveValue('Discussed next steps')
  expect(request).not.toHaveBeenCalled()
  expect(onSaved).not.toHaveBeenCalled()

  fireEvent.change(occurredAt, { target: { value: '2026-03-29T02:30' } })
  await user.click(save)
  await waitFor(() => expect(onSaved).toHaveBeenCalledOnce())
  expect(JSON.parse(String(request.mock.calls[0][1]?.body))).toMatchObject({
    occurred_at: '2026-03-29T01:30:00.000Z',
  })
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

test('keeps the original UTC timestamp when editing a repeated local time', async () => {
  vi.stubEnv('TZ', 'Europe/London')
  const occurredAt = '2026-10-25T01:30:45Z'
  const onSaved = vi.fn()
  const request = vi.fn<typeof fetch>().mockResolvedValue(Response.json({}))
  vi.stubGlobal('fetch', request)
  render(
    <ActivityForm
      owner="contacts"
      id={1}
      onClose={vi.fn()}
      onSaved={onSaved}
      activity={{
        id: 2,
        event: 'activity',
        type: 'note',
        description: 'Original note',
        occurred_at: occurredAt,
        follow_up_date: null,
        completed_at: null,
      }}
    />,
  )
  expect(screen.getByLabelText('Occurred at')).toHaveValue('2026-10-25T01:30')
  fireEvent.change(screen.getByLabelText('Description'), { target: { value: 'Revised note' } })
  await userEvent.click(screen.getByRole('button', { name: 'Save' }))
  await waitFor(() => expect(onSaved).toHaveBeenCalledOnce())
  expect(JSON.parse(String(request.mock.calls[0][1]?.body))).toMatchObject({
    description: 'Revised note',
    occurred_at: occurredAt,
  })
})
