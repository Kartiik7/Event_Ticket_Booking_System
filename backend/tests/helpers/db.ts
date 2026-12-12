import { prisma } from "../../src/db";

export async function resetDb(): Promise<void> {
  await prisma.$executeRaw`TRUNCATE TABLE "bookings", "events", "users" RESTART IDENTITY CASCADE`;
}
