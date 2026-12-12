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

describe("POST /api/events/:id/add-seats", () => {
  it("adds seats to the existing event count", async () => {
    const token = await createToken("ADMIN");
    const event = await createEvent({ seatsAvailable: 25 });

    const response = await request(createApp())
      .post(`${eventsUrl}/${event.id}/add-seats`)
      .set("Authorization", `Bearer ${token}`)
      .send({ seats: 50 });

    expect(response.status).toBe(200);
    expect(response.body.event.seatsAvailable).toBe(75);
    await expect(
      prisma.event.findUnique({ where: { id: event.id } }),
    ).resolves.toMatchObject({ seatsAvailable: 75 });
  });

  it.each([
    { scenario: "zero", body: { seats: 0 } },
    { scenario: "negative", body: { seats: -1 } },
    { scenario: "fractional", body: { seats: 1.5 } },
    { scenario: "string", body: { seats: "50" } },
    { scenario: "missing", body: {} },
  ])("rejects a $scenario seat count", async ({ body }) => {
    const token = await createToken("ADMIN");
    const event = await createEvent();

    const response = await request(createApp())
      .post(`${eventsUrl}/${event.id}/add-seats`)
      .set("Authorization", `Bearer ${token}`)
      .send(body);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects a USER token", async () => {
    const token = await createToken("USER");
    const event = await createEvent();

    const response = await request(createApp())
      .post(`${eventsUrl}/${event.id}/add-seats`)
      .set("Authorization", `Bearer ${token}`)
      .send({ seats: 50 });

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("FORBIDDEN");
  });

  it("rejects a request without a token", async () => {
    const event = await createEvent();

    const response = await request(createApp())
      .post(`${eventsUrl}/${event.id}/add-seats`)
      .send({ seats: 50 });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
  });

  it("returns 404 for an unknown event", async () => {
    const token = await createToken("ADMIN");

    const response = await request(createApp())
      .post(`${eventsUrl}/${randomUUID()}/add-seats`)
      .set("Authorization", `Bearer ${token}`)
      .send({ seats: 50 });

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });
});
