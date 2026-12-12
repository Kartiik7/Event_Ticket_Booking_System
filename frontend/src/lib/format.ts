const priceFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
})

const eventDateFormatter = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'UTC',
})

export function formatPrice(priceCents: number): string {
  return priceFormatter.format(priceCents / 100)
}

export function formatEventDate(dateTime: string): string {
  return eventDateFormatter.format(new Date(dateTime))
}
