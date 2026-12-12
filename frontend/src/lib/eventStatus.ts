export function isSoldOut(seatsAvailable: number): boolean {
  return seatsAvailable <= 0
}

export function hasStarted(dateTime: string, now: Date = new Date()): boolean {
  return new Date(dateTime).getTime() <= now.getTime()
}
