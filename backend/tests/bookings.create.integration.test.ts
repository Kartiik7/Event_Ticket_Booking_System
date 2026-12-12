import { randomUUID } from "node:crypto";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
import { createApp } from "../src/app";
import { config } from "../src/config";
import { prisma } from "../src/db";
import { resetDb } from "./helpers/db";
import { createEvent, createUser } from "./helpers/factories";

const eventsUrl = "/api/events";

beforeEach(async () => {
  await resetDb();
});

afterAll(async () => {
  await prisma.$disconnect();
});

async function createUserToken() {
  const user = await createUser();
  const token = jwt.sign({ sub: user.id, role: user.role }, config.jwtSecret, {
    expiresIn: "24h",
  });

  return { user, token };
}

describe("POST /api/events/:id/book", () => {
  it("creates a booking and decrements event seats", async () => {
    const { user, token } = await createUserToken();
    const event = await createEvent({
      code: "BOOKING-EVENT",
      name: "Booking Event",
      venue: "Main Hall",
      dateTime: new Date(Date.now() + 60 * 60 * 1000),
      priceCents: 2_500,
      seatsAvailable: 10,
    });

    const requestStartedAt = Date.now();
    const response = await request(createApp())
      .post(`${eventsUrl}/${event.id}/book`)
      .set("Authorization", `Bearer ${token}`)
      .send({ tickets: 3 });
    const requestFinishedAt = Date.now();

    expect(response.status).toBe(201);
    expect(response.body.booking).toMatchObject({
      userId: user.id,
      eventId: event.id,
      tickets: 3,
      totalPriceCents: 7_500,
      status: "CONFIRMED",
      event: {
        id: event.id,
        code: event.code,
        name: event.name,
        venue: event.venue,
        dateTime: event.dateTime.toISOString(),
      },
    });
    await expect(
      prisma.event.findUnique({ where: { id: event.id } }),
    ).resolves.toMatchObject({ seatsAvailable: 7 });

    const booking = await prisma.booking.findUniqueOrThrow({
      where: { id: response.body.booking.id },
    });
    expect(booking.status).toBe("CONFIRMED");
    expect(booking.bookedAt.getTime()).toBeGreaterThanOrEqual(
      requestStartedAt - 5_000,
    );
    expect(booking.bookedAt.getTime()).toBeLessThanOrEqual(
      requestFinishedAt + 5_000,
    );
    expect(response.body.booking.bookedAt).toBe(booking.bookedAt.toISOString());
  });

  it("rejects booking a sold-out event", async () => {
    const { token } = await createUserToken();
    const event = await createEvent({ seatsAvailable: 0 });

    const response = await request(createApp())
      .post(`${eventsUrl}/${event.id}/book`)
      .set("Authorization", `Bearer ${token}`)
      .send({ tickets: 1 });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("INSUFFICIENT_SEATS");
    await expect(
      prisma.event.findUnique({ where: { id: event.id } }),
    ).resolves.toMatchObject({ seatsAvailable: 0 });
    await expect(
      prisma.booking.count({ where: { eventId: event.id } }),
    ).resolves.toBe(0);
  });

  it("rejects more tickets than available without changing seats", async () => {
    const { token } = await createUserToken();
    const event = await createEvent({ seatsAvailable: 10 });

    const response = await request(createApp())
      .post(`${eventsUrl}/${event.id}/book`)
      .set("Authorization", `Bearer ${token}`)
      .send({ tickets: 11 });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("INSUFFICIENT_SEATS");
    await expect(
      prisma.event.findUnique({ where: { id: event.id } }),
    ).resolves.toMatchObject({ seatsAvailable: 10 });
    await expect(
      prisma.booking.count({ where: { eventId: event.id } }),
    ).resolves.toBe(0);
  });

  it("allows booking exactly all remaining seats", async () => {
    const { token } = await createUserToken();
    const event = await createEvent({ seatsAvailable: 10 });

    const response = await request(createApp())
      .post(`${eventsUrl}/${event.id}/book`)
      .set("Authorization", `Bearer ${token}`)
      .send({ tickets: 10 });

    expect(response.status).toBe(201);
    expect(response.body.booking.tickets).toBe(10);
    await expect(
      prisma.event.findUnique({ where: { id: event.id } }),
    ).resolves.toMatchObject({ seatsAvailable: 0 });
  });

  it.each([
    { scenario: "zero", body: { tickets: 0 } },
    { scenario: "negative", body: { tickets: -1 } },
    { scenario: "fractional", body: { tickets: 1.5 } },
    { scenario: "string", body: { tickets: "2" } },
    { scenario: "null", body: { tickets: null } },
    { scenario: "missing", body: {} },
  ])(
    "rejects a $scenario ticket count without changing seats",
    async ({ body }) => {
      const { token } = await createUserToken();
      const event = await createEvent({ seatsAvailable: 10 });

      const response = await request(createApp())
        .post(`${eventsUrl}/${event.id}/book`)
        .set("Authorization", `Bearer ${token}`)
        .send(body);

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe("VALIDATION_ERROR");
      await expect(
        prisma.event.findUnique({ where: { id: event.id } }),
      ).resolves.toMatchObject({ seatsAvailable: 10 });
      await expect(
        prisma.booking.count({ where: { eventId: event.id } }),
      ).resolves.toBe(0);
    },
  );

  it("rejects booking an event that has already started", async () => {
    const { token } = await createUserToken();
    const event = await createEvent({
      dateTime: new Date(Date.now() - 60_000),
      seatsAvailable: 10,
    });

    const response = await request(createApp())
      .post(`${eventsUrl}/${event.id}/book`)
      .set("Authorization", `Bearer ${token}`)
      .send({ tickets: 1 });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("EVENT_STARTED");
    await expect(
      prisma.event.findUnique({ where: { id: event.id } }),
    ).resolves.toMatchObject({ seatsAvailable: 10 });
    await expect(
      prisma.booking.count({ where: { eventId: event.id } }),
    ).resolves.toBe(0);
  });

  it("returns 404 for an unknown event", async () => {
    const { token } = await createUserToken();

    const response = await request(createApp())
      .post(`${eventsUrl}/${randomUUID()}/book`)
      .set("Authorization", `Bearer ${token}`)
      .send({ tickets: 1 });

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
    await expect(prisma.booking.count()).resolves.toBe(0);
  });

  it("rejects a request without a token", async () => {
    const event = await createEvent();

    const response = await request(createApp())
      .post(`${eventsUrl}/${event.id}/book`)
      .send({ tickets: 1 });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
    await expect(
      prisma.event.findUnique({ where: { id: event.id } }),
    ).resolves.toMatchObject({ seatsAvailable: event.seatsAvailable });
    await expect(
      prisma.booking.count({ where: { eventId: event.id } }),
    ).resolves.toBe(0);
  });

  it("preserves the booking price snapshot when the event price changes", async () => {
    const { token } = await createUserToken();
    const event = await createEvent({
      priceCents: 1_500,
      seatsAvailable: 5,
    });

    const response = await request(createApp())
      .post(`${eventsUrl}/${event.id}/book`)
      .set("Authorization", `Bearer ${token}`)
      .send({ tickets: 2 });

    expect(response.status).toBe(201);

    await prisma.event.update({
      where: { id: event.id },
      data: { priceCents: 9_000 },
    });

    await expect(
      prisma.booking.findUnique({
        where: { id: response.body.booking.id },
      }),
    ).resolves.toMatchObject({ totalPriceCents: 3_000 });
  });
});
