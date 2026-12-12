import { describe, expect, it } from 'vitest'
import { formatEventDate, formatPrice } from './format'

describe('formatPrice', () => {
  it('formats cents as US currency', () => {
    expect(formatPrice(2500)).toBe('$25.00')
    expect(formatPrice(105)).toBe('$1.05')
    expect(formatPrice(0)).toBe('$0.00')
  })
})

describe('formatEventDate', () => {
  it('formats an ISO timestamp in UTC', () => {
    expect(formatEventDate('2027-06-18T19:00:00.000Z')).toBe(
      'Jun 18, 2027, 7:00 PM',
    )
  })
})
