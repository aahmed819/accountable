import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from './App'

const preferences = new Map<string, string>()
const setItem = vi.fn((key: string, value: string) => {
  preferences.set(key, value)
})

beforeEach(() => {
  preferences.clear()
  setItem.mockReset()
  vi.stubGlobal('localStorage', { setItem })
  vi.stubGlobal(
    'fetch',
    vi.fn(() => new Promise(() => {})),
  )
})

afterEach(() => {
  delete document.documentElement.dataset.theme
})

test('opens the dashboard and marks its navigation link active at the root URL', () => {
  render(<App />)
  expect(screen.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
  expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('aria-current', 'page')
})

test('starts with dark mode unpressed and saves changes in both directions', async () => {
  const user = userEvent.setup()
  render(<App />)
  const toggle = screen.getByRole('button', { name: 'Dark mode' })
  expect(toggle).toHaveAttribute('aria-pressed', 'false')

  await user.click(toggle)
  expect(toggle).toHaveAttribute('aria-pressed', 'true')
  expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
  expect(preferences.get('accountable-theme')).toBe('dark')

  await user.click(toggle)
  expect(toggle).toHaveAttribute('aria-pressed', 'false')
  expect(document.documentElement).toHaveAttribute('data-theme', 'light')
  expect(preferences.get('accountable-theme')).toBe('light')
})

test('reflects dark mode already applied during HTML startup', () => {
  document.documentElement.dataset.theme = 'dark'
  render(<App />)
  expect(screen.getByRole('button', { name: 'Dark mode' })).toHaveAttribute('aria-pressed', 'true')
})

test('switches modes for the session when saving the preference fails', async () => {
  const user = userEvent.setup()
  setItem.mockImplementation(() => {
    throw new DOMException('Storage is blocked', 'SecurityError')
  })
  render(<App />)
  const toggle = screen.getByRole('button', { name: 'Dark mode' })

  await user.click(toggle)
  expect(toggle).toHaveAttribute('aria-pressed', 'true')
  expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
  expect(preferences.has('accountable-theme')).toBe(false)

  await user.click(toggle)
  expect(toggle).toHaveAttribute('aria-pressed', 'false')
  expect(document.documentElement).toHaveAttribute('data-theme', 'light')
})
