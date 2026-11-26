import { render, screen } from '@testing-library/react'
import { App } from './App'

test('opens the dashboard and marks its navigation link active at the root URL', () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(() => new Promise(() => {})),
  )
  render(<App />)
  expect(screen.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
  expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('aria-current', 'page')
})
