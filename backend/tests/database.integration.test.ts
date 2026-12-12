import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "../src/db";
import { resetDb } from "./helpers/db";
import { createBooking, createEvent, createUser } from "./helpers/factories";

const missingId = "00000000-0000-4000-8000-000000000001";

beforeEach(async () => {
  await resetDb();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("database constraints", () => {
  it("creates and persists a user and event", async () => {
    const user = await createUser();
    const event = await createEvent();

    await expect(
      prisma.user.findUnique({ where: { id: user.id } }),
    ).resolves.toMatchObject({ id: user.id });
    await expect(
      prisma.event.findUnique({ where: { id: event.id } }),
    ).resolves.toMatchObject({ id: event.id });
  });

  it("rejects a duplicate event code", async () => {
    const event = await createEvent();

    await expect(createEvent({ code: event.code })).rejects.toMatchObject({
      code: "P2002",
    });
  });

  it("rejects a negative seatsAvailable value", async () => {
    await expect(createEvent({ seatsAvailable: -1 })).rejects.toThrow(
      "events_seatsAvailable_check",
    );
  });

  it.each([0, -1])(
    "rejects a booking with tickets = %i",
    async (tickets) => {
      const user = await createUser();
      const event = await createEvent();

      await expect(
        createBooking({
          userId: user.id,
          eventId: event.id,
          tickets,
        }),
      ).rejects.toThrow("bookings_tickets_check");
    },
  );

  it("rejects a booking with a non-existent user", async () => {
    const event = await createEvent();

    await expect(
      createBooking({ userId: missingId, eventId: event.id }),
    ).rejects.toMatchObject({ code: "P2003" });
  });

  it("rejects a booking with a non-existent event", async () => {
    const user = await createUser();

    await expect(
      createBooking({ userId: user.id, eventId: missingId }),
    ).rejects.toMatchObject({ code: "P2003" });
  });
});
