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

async function createToken(role: "USER" | "ADMIN"): Promise<string> {
  const user = await createUser({ role });

  return jwt.sign({ sub: user.id, role: user.role }, config.jwtSecret, {
    expiresIn: "24h",
  });
}

describe("PUT /api/events/:id", () => {
  it("allows an admin to update event fields", async () => {
    const token = await createToken("ADMIN");
    const event = await createEvent();
    const dateTime = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();

    const response = await request(createApp())
      .put(`${eventsUrl}/${event.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        code: " updated-code ",
        name: "Updated Event",
        venue: "Updated Venue",
        category: "updated",
        dateTime,
        priceCents: 7_500,
      });

    expect(response.status).toBe(200);
    expect(response.body.event).toMatchObject({
      id: event.id,
      code: "UPDATED-CODE",
      name: "Updated Event",
      venue: "Updated Venue",
      category: "updated",
      dateTime,
      priceCents: 7_500,
      seatsAvailable: event.seatsAvailable,
    });
    await expect(
      prisma.event.findUnique({ where: { id: event.id } }),
    ).resolves.toMatchObject({
      code: "UPDATED-CODE",
      name: "Updated Event",
      priceCents: 7_500,
    });
  });

  it("returns 404 for an unknown event", async () => {
    const token = await createToken("ADMIN");

    const response = await request(createApp())
      .put(`${eventsUrl}/${randomUUID()}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Updated Event" });

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });

  it("rejects a request without a token and leaves the event unchanged", async () => {
    const event = await createEvent();

    const response = await request(createApp())
      .put(`${eventsUrl}/${event.id}`)
      .send({ name: "Unauthorized update" });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
    await expect(
      prisma.event.findUnique({ where: { id: event.id } }),
    ).resolves.toEqual(event);
  });

  it("rejects changing the code to another event's code", async () => {
    const token = await createToken("ADMIN");
    const event = await createEvent();
    const otherEvent = await createEvent();

    const response = await request(createApp())
      .put(`${eventsUrl}/${event.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ code: otherEvent.code });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("DUPLICATE_EVENT_CODE");
  });

  it("allows resubmitting the event's own code", async () => {
    const token = await createToken("ADMIN");
    const event = await createEvent();

    const response = await request(createApp())
      .put(`${eventsUrl}/${event.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ code: event.code });

    expect(response.status).toBe(200);
    expect(response.body.event.code).toBe(event.code);
  });

  it("rejects seatsAvailable in the update body", async () => {
    const token = await createToken("ADMIN");
    const event = await createEvent();

    const response = await request(createApp())
      .put(`${eventsUrl}/${event.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ seatsAvailable: 20 });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects a USER token", async () => {
    const token = await createToken("USER");
    const event = await createEvent();

    const response = await request(createApp())
      .put(`${eventsUrl}/${event.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Updated Event" });

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("FORBIDDEN");
  });

  it.each([
    { scenario: "a negative price", body: { priceCents: -1 } },
    { scenario: "a non-integer price", body: { priceCents: 1.5 } },
    { scenario: "an invalid date", body: { dateTime: "not-a-date" } },
    {
      scenario: "a date in the past",
      body: { dateTime: new Date(Date.now() - 60_000).toISOString() },
    },
    { scenario: "an empty code", body: { code: "  " } },
  ])("rejects $scenario", async ({ body }) => {
    const token = await createToken("ADMIN");
    const event = await createEvent();

    const response = await request(createApp())
      .put(`${eventsUrl}/${event.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send(body);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });
});
