import { afterAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
import { createApp } from "../src/app";
import { config } from "../src/config";
import { prisma } from "../src/db";
import { resetDb } from "./helpers/db";
import { createUser } from "./helpers/factories";

const createEventUrl = "/api/events";

type EventRequest = {
  code: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  priceCents: number;
  seatsAvailable: number;
};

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

function validEvent(overrides: Partial<EventRequest> = {}): EventRequest {
  return {
    code: "  rock-2026  ",
    name: "Rock Concert",
    venue: "Central Hall",
    category: "music",
    dateTime: new Date(Date.now() + 60_000).toISOString(),
    priceCents: 2_500,
    seatsAvailable: 100,
    ...overrides,
  };
}

describe("POST /api/events", () => {
  it("creates an event for an admin and normalizes its code", async () => {
    const token = await createToken("ADMIN");
    const event = validEvent();

    const response = await request(createApp())
      .post(createEventUrl)
      .set("Authorization", `Bearer ${token}`)
      .send(event);

    expect(response.status).toBe(201);
    expect(response.body.event).toMatchObject({
      code: "ROCK-2026",
      name: "Rock Concert",
      venue: "Central Hall",
      category: "music",
      priceCents: 2_500,
      seatsAvailable: 100,
    });
    expect(response.body.event.id).toEqual(expect.any(String));
    expect(response.body.event.dateTime).toBe(
      new Date(event.dateTime).toISOString(),
    );
    await expect(
      prisma.event.findUnique({ where: { code: "ROCK-2026" } }),
    ).resolves.toMatchObject({ name: "Rock Concert" });
  });

  it("rejects a request without a token", async () => {
    const response = await request(createApp())
      .post(createEventUrl)
      .send(validEvent());

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
  });

  it("rejects a USER token", async () => {
    const token = await createToken("USER");

    const response = await request(createApp())
      .post(createEventUrl)
      .set("Authorization", `Bearer ${token}`)
      .send(validEvent());

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("FORBIDDEN");
  });

  it("rejects a duplicate code after trimming and uppercasing", async () => {
    const token = await createToken("ADMIN");
    const firstResponse = await request(createApp())
      .post(createEventUrl)
      .set("Authorization", `Bearer ${token}`)
      .send(validEvent({ code: "ROCK-2026" }));
    const duplicateResponse = await request(createApp())
      .post(createEventUrl)
      .set("Authorization", `Bearer ${token}`)
      .send(validEvent({ code: "  rock-2026 " }));

    expect(firstResponse.status).toBe(201);
    expect(duplicateResponse.status).toBe(409);
    expect(duplicateResponse.body.error.code).toBe("DUPLICATE_EVENT_CODE");
  });

  it("rejects missing fields", async () => {
    const token = await createToken("ADMIN");

    const response = await request(createApp())
      .post(createEventUrl)
      .set("Authorization", `Bearer ${token}`)
      .send({});

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it.each([
    { scenario: "non-integer price", body: { priceCents: 2_500.5 } },
    { scenario: "negative price", body: { priceCents: -1 } },
    { scenario: "non-integer seats", body: { seatsAvailable: 1.5 } },
    { scenario: "negative seats", body: { seatsAvailable: -1 } },
    { scenario: "invalid date", body: { dateTime: "not-a-date" } },
    {
      scenario: "date in the past",
      body: { dateTime: new Date(Date.now() - 60_000).toISOString() },
    },
  ])("rejects $scenario", async ({ body }) => {
    const token = await createToken("ADMIN");

    const response = await request(createApp())
      .post(createEventUrl)
      .set("Authorization", `Bearer ${token}`)
      .send(validEvent(body));

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });
});
