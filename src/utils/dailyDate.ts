export const DAILY_TIME_ZONE = 'America/Los_Angeles'

const dailyDateFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: DAILY_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

export function getDailyDate(date: Date = new Date()): string {
  const parts = dailyDateFormatter.formatToParts(date)
  const year = parts.find((part) => part.type === 'year')?.value
  const month = parts.find((part) => part.type === 'month')?.value
  const day = parts.find((part) => part.type === 'day')?.value

  if (!year || !month || !day) {
    throw new Error('Could not format the daily date.')
  }

  return `${year}-${month}-${day}`
}