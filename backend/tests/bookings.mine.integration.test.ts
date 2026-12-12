import { afterAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
import { createApp } from "../src/app";
import { config } from "../src/config";
import { prisma } from "../src/db";
import { resetDb } from "./helpers/db";
import {
  createBooking,
  createEvent,
  createUser,
} from "./helpers/factories";

const bookingsUrl = "/api/bookings/me";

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

describe("GET /api/bookings/me", () => {
  it("returns only the caller's bookings newest first, including cancelled ones", async () => {
    const owner = await createUserToken();
    const otherUser = await createUserToken();
    const olderEvent = await createEvent({
      code: "OLDER-EVENT",
      name: "Older Event",
      venue: "West Hall",
    });
    const cancelledEvent = await createEvent({
      code: "CANCELLED-EVENT",
      name: "Cancelled Event",
      venue: "East Hall",
    });
    const otherEvent = await createEvent({
      code: "OTHER-EVENT",
      name: "Other User Event",
      venue: "North Hall",
    });
    const now = Date.now();
    const olderBooking = await createBooking({
      userId: owner.user.id,
      eventId: olderEvent.id,
      bookedAt: new Date(now - 60_000),
    });
    const cancelledBooking = await createBooking({
      userId: owner.user.id,
      eventId: cancelledEvent.id,
      status: "CANCELLED",
      bookedAt: new Date(now - 30_000),
    });
    await createBooking({
      userId: otherUser.user.id,
      eventId: otherEvent.id,
      bookedAt: new Date(now - 10_000),
    });

    const response = await request(createApp())
      .get(bookingsUrl)
      .set("Authorization", `Bearer ${owner.token}`);

    expect(response.status).toBe(200);
    expect(response.body.bookings.map((booking: { id: string }) => booking.id))
      .toEqual([cancelledBooking.id, olderBooking.id]);
    expect(response.body.bookings[0]).toMatchObject({
      userId: owner.user.id,
      status: "CANCELLED",
      event: {
        id: cancelledEvent.id,
        code: cancelledEvent.code,
        name: cancelledEvent.name,
        venue: cancelledEvent.venue,
        dateTime: cancelledEvent.dateTime.toISOString(),
      },
    });
    expect(response.body.bookings[1]).toMatchObject({
      userId: owner.user.id,
      status: "CONFIRMED",
      event: {
        id: olderEvent.id,
        code: olderEvent.code,
        name: olderEvent.name,
        venue: olderEvent.venue,
        dateTime: olderEvent.dateTime.toISOString(),
      },
    });
  });

  it("returns an empty list when the caller has no bookings", async () => {
    const { token } = await createUserToken();

    const response = await request(createApp())
      .get(bookingsUrl)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ bookings: [] });
  });

  it("rejects a request without a token", async () => {
    const response = await request(createApp()).get(bookingsUrl);

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
  });
});
