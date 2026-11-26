import { dateLabel, formatCalendarDate, localInput, timeLabel } from './format'

afterEach(() => {
  vi.unstubAllEnvs()
})

test.each([
  ['0001-01-01', '1 January 1'],
  ['0099-04-23', '23 April 99'],
  ['0100-01-01', '1 January 100'],
  ['2000-02-29', '29 February 2000'],
])('formats %s in its original year', (date, expected) => {
  expect(dateLabel(date, true)).toBe(expected)
})

test('preserves a calendar date skipped in the local time zone', () => {
  vi.stubEnv('TZ', 'Pacific/Apia')
  expect(dateLabel('2011-12-30')).toBe('30 Dec')
  expect(dateLabel('2011-12-30', true)).toBe('30 December 2011')
})

test('preserves the first day of the year west of UTC', () => {
  vi.stubEnv('TZ', 'America/Los_Angeles')
  expect(dateLabel('2026-01-01')).toBe('1 Jan')
  expect(dateLabel('2026-01-01', true)).toBe('1 January 2026')
  expect(formatCalendarDate('2026-01-01', { month: 'long', year: 'numeric' })).toBe('January 2026')
  expect(timeLabel('2026-01-01T00:30:00Z')).toBe('31 Dec 2025, 16:30')
})

test('formats local input in a historical time zone with a seconds offset', () => {
  vi.stubEnv('TZ', 'Asia/Tokyo')
  expect(localInput(new Date('1887-12-31T01:30'))).toBe('1887-12-31T01:30')
})
