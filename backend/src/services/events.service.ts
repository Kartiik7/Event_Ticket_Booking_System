import { Prisma } from "@prisma/client";
import { prisma } from "../db";
import { AppError } from "../errors";
import type {
  CreateEventInput,
  SearchEventsInput,
  UpdateEventInput,
} from "../schemas/events.schema";

export async function listUpcomingEvents() {
  return prisma.event.findMany({
    where: { dateTime: { gt: new Date() } },
    orderBy: { dateTime: "asc" },
  });
}

export async function searchEvents(input: SearchEventsInput) {
  const toExclusive = input.to
    ? new Date(`${input.to}T00:00:00.000Z`)
    : undefined;
  if (toExclusive) {
    toExclusive.setUTCDate(toExclusive.getUTCDate() + 1);
  }

  return prisma.event.findMany({
    where: {
      dateTime: {
        gt: new Date(),
        ...(input.from !== undefined
          ? { gte: new Date(`${input.from}T00:00:00.000Z`) }
          : {}),
        ...(toExclusive !== undefined ? { lt: toExclusive } : {}),
      },
      ...(input.name !== undefined
        ? { name: { contains: input.name, mode: "insensitive" } }
        : {}),
      ...(input.venue !== undefined
        ? { venue: { contains: input.venue, mode: "insensitive" } }
        : {}),
      ...(input.category !== undefined
        ? { category: { equals: input.category, mode: "insensitive" } }
        : {}),
      ...(input.minPrice !== undefined || input.maxPrice !== undefined
        ? {
            priceCents: {
              ...(input.minPrice !== undefined ? { gte: input.minPrice } : {}),
              ...(input.maxPrice !== undefined ? { lte: input.maxPrice } : {}),
            },
          }
        : {}),
    },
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

export async function updateEvent(id: string, input: UpdateEventInput) {
  try {
    return await prisma.event.update({
      where: { id },
      data: input,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      throw new AppError(404, "NOT_FOUND", "Event not found");
    }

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
