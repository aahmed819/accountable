export const money = (cents: number) =>
  `USD ${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export function calendarDate(value: string) {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function dateLabel(value: string, long = false) {
  return calendarDate(value).toLocaleDateString('en-GB', {
    day: 'numeric', month: long ? 'long' : 'short', ...(long ? { year: 'numeric' } : {}),
  })
}

export const timeLabel = (value: string, includeYear = true) => new Date(value).toLocaleString('en-GB', {
  day: 'numeric', month: 'short', ...(includeYear ? { year: 'numeric' } : {}), hour: '2-digit', minute: '2-digit',
})

export function localInput(date: Date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 16)
}
