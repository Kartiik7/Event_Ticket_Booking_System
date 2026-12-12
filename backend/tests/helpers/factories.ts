import { randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { prisma } from "../../src/db";

export function createUser(overrides: Partial<Prisma.UserCreateInput> = {}) {
  const uniqueId = randomUUID();

  return prisma.user.create({
    data: {
      name: `Test User ${uniqueId}`,
      email: `test-${uniqueId}@example.com`,
      passwordHash: "test-password-hash",
      ...overrides,
    },
  });
}

export function createEvent(overrides: Partial<Prisma.EventCreateInput> = {}) {
  const uniqueId = randomUUID();

  return prisma.event.create({
    data: {
      code: uniqueId.replace(/-/g, "").toUpperCase(),
      name: `Test Event ${uniqueId}`,
      venue: "Test Venue",
      category: "test",
      dateTime: new Date(Date.now() + 60_000),
      priceCents: 5_000,
      seatsAvailable: 10,
      ...overrides,
    },
  });
}

type BookingOverrides = Pick<
  Prisma.BookingUncheckedCreateInput,
  "userId" | "eventId"
> &
  Partial<Omit<Prisma.BookingUncheckedCreateInput, "userId" | "eventId">>;

export function createBooking(overrides: BookingOverrides) {
  return prisma.booking.create({
    data: {
      tickets: 1,
      totalPriceCents: 500,
      ...overrides,
    },
  });
}
