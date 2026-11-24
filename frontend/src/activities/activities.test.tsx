import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ActivityForm } from './ActivityForm'
import { localInput, timeLabel } from '../format'

afterEach(() => { vi.unstubAllEnvs() })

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
  expect(occurredAt).toHaveAccessibleDescription('This time was skipped when the clocks changed. Choose another time.')
  expect(occurredAt).toHaveValue('2026-03-29T01:30')
  expect(description).toHaveValue('Discussed next steps')
  expect(request).not.toHaveBeenCalled()
  expect(onSaved).not.toHaveBeenCalled()

  fireEvent.change(occurredAt, { target: { value: '2026-03-29T02:30' } })
  await user.click(save)
  await waitFor(() => expect(onSaved).toHaveBeenCalledOnce())
  expect(JSON.parse(String(request.mock.calls[0][1]?.body))).toMatchObject({ occurred_at: '2026-03-29T01:30:00.000Z' })
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

test('keeps the original UTC timestamp when editing a repeated local time', async () => {
  vi.stubEnv('TZ', 'Europe/London')
  const occurredAt = '2026-10-25T01:30:45Z'
  const onSaved = vi.fn()
  const request = vi.fn<typeof fetch>().mockResolvedValue(Response.json({}))
  vi.stubGlobal('fetch', request)
  render(<ActivityForm owner="contacts" id={1} onClose={vi.fn()} onSaved={onSaved} activity={{
    id: 2, event: 'activity', type: 'note', description: 'Original note',
    occurred_at: occurredAt, follow_up_date: null, completed_at: null,
  }} />)
  expect(screen.getByLabelText('Occurred at')).toHaveValue('2026-10-25T01:30')
  fireEvent.change(screen.getByLabelText('Description'), { target: { value: 'Revised note' } })
  await userEvent.click(screen.getByRole('button', { name: 'Save' }))
  await waitFor(() => expect(onSaved).toHaveBeenCalledOnce())
  expect(JSON.parse(String(request.mock.calls[0][1]?.body))).toMatchObject({
    description: 'Revised note', occurred_at: occurredAt,
  })
})
