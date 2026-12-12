import { Prisma } from "@prisma/client";
import { prisma } from "../db";
import { AppError } from "../errors";
import type { CreateEventInput } from "../schemas/events.schema";

export async function listUpcomingEvents() {
  return prisma.event.findMany({
    where: { dateTime: { gt: new Date() } },
    orderBy: { dateTime: "asc" },
  });
}

export async function createEvent(input: CreateEventInput) {
  try {
    return await prisma.event.create({ data: input });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new AppError(
        409,
        "DUPLICATE_EVENT_CODE",
        "Event code is already in use",
      );
    }

    throw error;
  }
}
