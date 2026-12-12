import { prisma } from "../db";
import { AppError } from "../errors";
import type { CreateBookingInput } from "../schemas/bookings.schema";

export async function createBooking(
  userId: string,
  eventId: string,
  input: CreateBookingInput,
) {
  return prisma.$transaction(async (transaction) => {
    const event = await transaction.event.findUnique({
      where: { id: eventId },
    });

    if (!event) {
      throw new AppError(404, "NOT_FOUND", "Event not found");
    }

    if (event.dateTime <= new Date()) {
      throw new AppError(409, "EVENT_STARTED", "Event has already started");
    }

    if (input.tickets > event.seatsAvailable) {
      throw new AppError(
        409,
        "INSUFFICIENT_SEATS",
        "Not enough seats are available",
      );
    }

    await transaction.event.update({
      where: { id: eventId },
      data: { seatsAvailable: event.seatsAvailable - input.tickets },
    });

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
