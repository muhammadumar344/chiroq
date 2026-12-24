export interface Payment {
  /** Paid on the day of the contract. */
  first: number
  /** Paid every month except the last one. */
  monthly: number
  /** The last month takes what the rounding left over. */
  last: number
  months: number
}

export const FIRST_SHARE = { min: 20, max: 80, step: 5, start: 30 } as const
export const MONTHS = { min: 6, max: 36, step: 1, start: 24 } as const

const FIRST_STEP = 1_000_000
const MONTH_STEP = 10_000

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value))

/** Splits a price into a first payment and equal months, with no interest added. */
export const splitPrice = (price: number, share: number, months: number): Payment => {
  const count = Math.round(clamp(months, MONTHS.min, MONTHS.max))
  const part = clamp(share, FIRST_SHARE.min, FIRST_SHARE.max) / 100
  const first = Math.ceil((price * part) / FIRST_STEP) * FIRST_STEP
  const rest = price - first
  const monthly = Math.ceil(rest / count / MONTH_STEP) * MONTH_STEP

  return { first, monthly, last: rest - monthly * (count - 1), months: count }
}
