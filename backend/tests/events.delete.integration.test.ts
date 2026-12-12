import { randomUUID } from "node:crypto";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
import { createApp } from "../src/app";
import { config } from "../src/config";
import { prisma } from "../src/db";
import { resetDb } from "./helpers/db";
import { createBooking, createEvent, createUser } from "./helpers/factories";

const eventsUrl = "/api/events";

beforeEach(async () => {
  await resetDb();
});

afterAll(async () => {
  await prisma.$disconnect();
});

async function createToken(role: "USER" | "ADMIN"): Promise<string> {
  const user = await createUser({ role });

  return jwt.sign({ sub: user.id, role: user.role }, config.jwtSecret, {
    expiresIn: "24h",
  });
}

describe("DELETE /api/events/:id", () => {
  it("allows an admin to delete an event", async () => {
    const token = await createToken("ADMIN");
    const event = await createEvent();

    const response = await request(createApp())
      .delete(`${eventsUrl}/${event.id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(204);
    await expect(
      prisma.event.findUnique({ where: { id: event.id } }),
    ).resolves.toBeNull();
  });

  it("returns 404 for an unknown event", async () => {
    const token = await createToken("ADMIN");

    const response = await request(createApp())
      .delete(`${eventsUrl}/${randomUUID()}`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });

  it("rejects deletion when a booking exists and keeps the event", async () => {
    const token = await createToken("ADMIN");
    const user = await createUser();
    const event = await createEvent();
    await createBooking({
      userId: user.id,
      eventId: event.id,
      status: "CANCELLED",
    });

    const response = await request(createApp())
      .delete(`${eventsUrl}/${event.id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("EVENT_HAS_BOOKINGS");
    await expect(
      prisma.event.findUnique({ where: { id: event.id } }),
    ).resolves.not.toBeNull();
  });

  it("rejects a USER token", async () => {
    const token = await createToken("USER");
    const event = await createEvent();

    const response = await request(createApp())
      .delete(`${eventsUrl}/${event.id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("FORBIDDEN");
  });

  it("rejects a request without a token", async () => {
    const event = await createEvent();

    const response = await request(createApp()).delete(
      `${eventsUrl}/${event.id}`,
    );

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
  });
});
