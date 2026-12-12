export type BookingStatus = 'CONFIRMED' | 'CANCELLED'

export interface BookingListItem {
  id: string
  tickets: number
  totalPriceCents: number
  status: BookingStatus
  bookedAt: string
  event: {
    id: string
    code: string
    name: string
    venue: string
    dateTime: string
  }
}
