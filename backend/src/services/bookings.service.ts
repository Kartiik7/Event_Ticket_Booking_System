import { prisma } from "../db";
import { AppError } from "../errors";
import type { CreateBookingInput } from "../schemas/bookings.schema";

export async function createBooking(
  userId: string,
  eventId: string,
  input: CreateBookingInput,
) {
  return prisma.$transaction(async (transaction) => {
    const now = new Date();
    const seatUpdate = await transaction.event.updateMany({
      where: {
        id: eventId,
        seatsAvailable: { gte: input.tickets },
        dateTime: { gt: now },
      },
      data: { seatsAvailable: { decrement: input.tickets } },
    });

    if (seatUpdate.count === 0) {
      const event = await transaction.event.findUnique({
        where: { id: eventId },
        select: { dateTime: true },
      });

      if (!event) {
        throw new AppError(404, "NOT_FOUND", "Event not found");
      }

      if (event.dateTime <= now) {
        throw new AppError(409, "EVENT_STARTED", "Event has already started");
      }

      throw new AppError(
        409,
        "INSUFFICIENT_SEATS",
        "Not enough seats are available",
      );
    }

    const event = await transaction.event.findUnique({
      where: { id: eventId },
      select: { priceCents: true },
    });

    if (!event) {
      throw new AppError(404, "NOT_FOUND", "Event not found");
    }

    return transaction.booking.create({
      data: {
        userId,
        eventId,
        tickets: input.tickets,
        totalPriceCents: event.priceCents * input.tickets,
        status: "CONFIRMED",
      },
      include: {
        event: {
          select: {
            id: true,
            code: true,
            name: true,
            venue: true,
            dateTime: true,
          },
        },
      },
    });
  });
}

export async function listUserBookings(userId: string) {
  return prisma.booking.findMany({
    where: { userId },
    orderBy: { bookedAt: "desc" },
    include: {
      event: {
        select: {
          id: true,
          code: true,
          name: true,
          venue: true,
          dateTime: true,
        },
      },
    },
  });
}
