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

export async function cancelBooking(userId: string, bookingId: string) {
  return prisma.$transaction(async (transaction) => {
    const booking = await transaction.booking.findUnique({
      where: { id: bookingId },
      include: { event: true },
    });

    if (!booking) {
      throw new AppError(404, "NOT_FOUND", "Booking not found");
    }

    if (booking.userId !== userId) {
      throw new AppError(
        403,
        "NOT_BOOKING_OWNER",
        "You can only cancel your own booking",
      );
    }

    if (booking.event.dateTime <= new Date()) {
      throw new AppError(409, "EVENT_STARTED", "Event has already started");
    }

    if (booking.status === "CANCELLED") {
      throw new AppError(
        409,
        "ALREADY_CANCELLED",
        "Booking is already cancelled",
      );
    }

    const cancellation = await transaction.booking.updateMany({
      where: {
        id: bookingId,
        userId,
        status: "CONFIRMED",
      },
      data: { status: "CANCELLED" },
    });

    if (cancellation.count === 0) {
      const currentBooking = await transaction.booking.findUnique({
        where: { id: bookingId },
        include: { event: true },
      });

      if (!currentBooking) {
        throw new AppError(404, "NOT_FOUND", "Booking not found");
      }

      if (currentBooking.userId !== userId) {
        throw new AppError(
          403,
          "NOT_BOOKING_OWNER",
          "You can only cancel your own booking",
        );
      }

      if (currentBooking.event.dateTime <= new Date()) {
        throw new AppError(409, "EVENT_STARTED", "Event has already started");
      }

      throw new AppError(
        409,
        "ALREADY_CANCELLED",
        "Booking is already cancelled",
      );
    }

    await transaction.event.update({
      where: { id: booking.eventId },
      data: { seatsAvailable: { increment: booking.tickets } },
    });

    return transaction.booking.findUniqueOrThrow({
      where: { id: bookingId },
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
