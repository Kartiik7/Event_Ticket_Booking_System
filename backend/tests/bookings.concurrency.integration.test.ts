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

describe("concurrent ticket bookings", () => {
  it("limits successful bookings to the seats available", async () => {
    const event = await createEvent({ seatsAvailable: 5 });
    const tokens = await Promise.all(
      Array.from({ length: 10 }, async () => {
        const user = await createUser();

        return jwt.sign({ sub: user.id, role: user.role }, config.jwtSecret, {
          expiresIn: "24h",
        });
      }),
    );

    const responses = await Promise.all(
      tokens.map((token) =>
        request(createApp())
          .post(`${eventsUrl}/${event.id}/book`)
          .set("Authorization", `Bearer ${token}`)
          .send({ tickets: 1 }),
      ),
    );

    const successfulBookings = responses.filter(
      (response) => response.status === 201,
    );
    const insufficientSeatResponses = responses.filter(
      (response) =>
        response.status === 409 &&
        response.body.error.code === "INSUFFICIENT_SEATS",
    );

    expect(successfulBookings).toHaveLength(5);
    expect(insufficientSeatResponses).toHaveLength(5);
    expect(responses).toHaveLength(10);

    await expect(
      prisma.event.findUnique({ where: { id: event.id } }),
    ).resolves.toMatchObject({ seatsAvailable: 0 });
    await expect(
      prisma.booking.count({ where: { eventId: event.id } }),
    ).resolves.toBe(5);
  });
});
