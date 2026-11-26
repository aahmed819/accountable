import type { Cents } from './types'

export function dollarAmount(cents: Cents, grouped = false) {
  const amount = BigInt(cents)
  const dollars = amount / 100n
  const fraction = (amount % 100n).toString().padStart(2, '0')
  return `${grouped ? dollars.toLocaleString('en-US') : dollars}.${fraction}`
}

export const money = (cents: Cents) => `USD ${dollarAmount(cents, true)}`

export function formatCalendarDate(value: string, options: Intl.DateTimeFormatOptions) {
  return new Date(`${value}T00:00:00Z`).toLocaleDateString('en-GB', { ...options, timeZone: 'UTC' })
}

export function dateLabel(value: string, long = false) {
  return formatCalendarDate(value, {
    day: 'numeric',
    month: long ? 'long' : 'short',
    ...(long ? { year: 'numeric' } : {}),
  })
}

export const timeLabel = (value: string, includeYear = true) =>
  new Date(value).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    ...(includeYear ? { year: 'numeric' } : {}),
    hour: '2-digit',
    minute: '2-digit',
  })

export function localInput(date: Date) {
  const pad = (value: number) => String(value).padStart(2, '0')
  const year = String(date.getFullYear()).padStart(4, '0')
  const day = `${year}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
  return `${day}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}
