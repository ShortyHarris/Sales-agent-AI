export const RANGES = [7, 30, 90] as const
export type Days = (typeof RANGES)[number]

/** Midnight at the start of the first of the last `days` local calendar days, today included. */
export function rangeStart(days: number) {
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  date.setDate(date.getDate() - (days - 1))
  return date
}
