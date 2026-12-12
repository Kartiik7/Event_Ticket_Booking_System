import { describe, expect, it } from 'vitest'
import { hasStarted, isSoldOut } from './eventStatus'

describe('isSoldOut', () => {
  it('returns true when no seats remain', () => {
    expect(isSoldOut(0)).toBe(true)
    expect(isSoldOut(1)).toBe(false)
  })
})

describe('hasStarted', () => {
  const now = new Date('2026-12-12T09:00:00.000Z')

  it('treats the exact start time as started', () => {
    expect(hasStarted(now.toISOString(), now)).toBe(true)
  })

  it('distinguishes future and past events', () => {
    expect(hasStarted('2026-12-12T09:00:01.000Z', now)).toBe(false)
    expect(hasStarted('2026-12-12T08:59:59.000Z', now)).toBe(true)
  })
})
