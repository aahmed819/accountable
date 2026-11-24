import { render, screen } from '@testing-library/react'
import { ActivityForm } from './ActivityForm'
import { localInput, timeLabel } from '../format'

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
