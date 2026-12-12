import { randomUUID } from "node:crypto";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
import { createApp } from "../src/app";
import { config } from "../src/config";
import { prisma } from "../src/db";
import { resetDb } from "./helpers/db";
import { createBooking, createEvent, createUser } from "./helpers/factories";

const bookingsUrl = "/api/bookings";

beforeEach(async () => {
  await resetDb();
});

afterAll(async () => {
  await prisma.$disconnect();
});

async function createUserToken(role: "USER" | "ADMIN" = "USER") {
  const user = await createUser({ role });
  const token = jwt.sign({ sub: user.id, role: user.role }, config.jwtSecret, {
    expiresIn: "24h",
  });

  return { user, token };
}

describe("POST /api/bookings/:id/cancel", () => {
  it("allows the owner to cancel and restores the booked seats", async () => {
    const { user, token } = await createUserToken();
    const event = await createEvent({ seatsAvailable: 7 });
    const booking = await createBooking({
      userId: user.id,
      eventId: event.id,
      tickets: 3,
      totalPriceCents: 15_000,
    });

    const response = await request(createApp())
      .post(`${bookingsUrl}/${booking.id}/cancel`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.booking).toMatchObject({
      id: booking.id,
      userId: user.id,
      eventId: event.id,
      tickets: 3,
      status: "CANCELLED",
    });
    await expect(
      prisma.event.findUnique({ where: { id: event.id } }),
    ).resolves.toMatchObject({ seatsAvailable: 10 });
  });

  it("only allows one concurrent cancellation to restore seats", async () => {
    const { user, token } = await createUserToken();
    const event = await createEvent({ seatsAvailable: 7 });
    const booking = await createBooking({
      userId: user.id,
      eventId: event.id,
      tickets: 3,
    });

    const responses = await Promise.all(
      Array.from({ length: 10 }, () =>
        request(createApp())
          .post(`${bookingsUrl}/${booking.id}/cancel`)
          .set("Authorization", `Bearer ${token}`),
      ),
    );

    const successfulCancellations = responses.filter(
      (response) => response.status === 200,
    );
    const alreadyCancelledResponses = responses.filter(
      (response) =>
        response.status === 409 &&
        response.body.error.code === "ALREADY_CANCELLED",
    );

    expect(successfulCancellations).toHaveLength(1);
    expect(alreadyCancelledResponses).toHaveLength(9);
    expect(responses).toHaveLength(10);
    await expect(
      prisma.event.findUnique({ where: { id: event.id } }),
    ).resolves.toMatchObject({ seatsAvailable: 10 });
  });

  it("rejects cancellation by another user", async () => {
    const owner = await createUserToken();
    const anotherUser = await createUserToken();
    const event = await createEvent({ seatsAvailable: 7 });
    const booking = await createBooking({
      userId: owner.user.id,
      eventId: event.id,
      tickets: 3,
    });

    const response = await request(createApp())
      .post(`${bookingsUrl}/${booking.id}/cancel`)
      .set("Authorization", `Bearer ${anotherUser.token}`);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("NOT_BOOKING_OWNER");
  });

  it("does not allow an admin to cancel another user's booking", async () => {
    const owner = await createUserToken();
    const admin = await createUserToken("ADMIN");
    const event = await createEvent({ seatsAvailable: 7 });
    const booking = await createBooking({
      userId: owner.user.id,
      eventId: event.id,
      tickets: 3,
    });

    const response = await request(createApp())
      .post(`${bookingsUrl}/${booking.id}/cancel`)
      .set("Authorization", `Bearer ${admin.token}`);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("NOT_BOOKING_OWNER");
  });

  it("returns 404 for an unknown booking", async () => {
    const { token } = await createUserToken();

    const response = await request(createApp())
      .post(`${bookingsUrl}/${randomUUID()}/cancel`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });

  it("rejects cancellation after the event has started", async () => {
    const { user, token } = await createUserToken();
    const event = await createEvent({
      dateTime: new Date(Date.now() - 60_000),
      seatsAvailable: 7,
    });
    const booking = await createBooking({
      userId: user.id,
      eventId: event.id,
      tickets: 3,
    });

    const response = await request(createApp())
      .post(`${bookingsUrl}/${booking.id}/cancel`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("EVENT_STARTED");
    await expect(
      prisma.event.findUnique({ where: { id: event.id } }),
    ).resolves.toMatchObject({ seatsAvailable: 7 });
  });

  it("rejects an already-cancelled booking without crediting seats twice", async () => {
    const { user, token } = await createUserToken();
    const event = await createEvent({ seatsAvailable: 7 });
    const booking = await createBooking({
      userId: user.id,
      eventId: event.id,
      tickets: 3,
      status: "CANCELLED",
    });

    const response = await request(createApp())
      .post(`${bookingsUrl}/${booking.id}/cancel`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("ALREADY_CANCELLED");
    await expect(
      prisma.event.findUnique({ where: { id: event.id } }),
    ).resolves.toMatchObject({ seatsAvailable: 7 });
  });

  it("rejects a request without a token", async () => {
    const user = await createUser();
    const event = await createEvent();
    const booking = await createBooking({
      userId: user.id,
      eventId: event.id,
    });

    const response = await request(createApp()).post(
      `${bookingsUrl}/${booking.id}/cancel`,
    );

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
  });
});
