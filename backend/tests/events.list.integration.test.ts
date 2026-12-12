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

async function createUserToken(): Promise<string> {
  const user = await createUser();

  return jwt.sign({ sub: user.id, role: user.role }, config.jwtSecret, {
    expiresIn: "24h",
  });
}

describe("GET /api/events", () => {
  it("returns upcoming events in ascending order, including sold-out events", async () => {
    const token = await createUserToken();
    const now = Date.now();
    const laterEvent = await createEvent({
      name: "Later Event",
      dateTime: new Date(now + 3 * 60 * 60 * 1000),
    });
    await createEvent({
      name: "Past Event",
      dateTime: new Date(now - 60 * 60 * 1000),
    });
    const soldOutEvent = await createEvent({
      name: "Sold-out Event",
      dateTime: new Date(now + 60 * 60 * 1000),
      seatsAvailable: 0,
    });
    const middleEvent = await createEvent({
      name: "Middle Event",
      dateTime: new Date(now + 2 * 60 * 60 * 1000),
    });

    const response = await request(createApp())
      .get(eventsUrl)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.events.map((event: { id: string }) => event.id)).toEqual([
      soldOutEvent.id,
      middleEvent.id,
      laterEvent.id,
    ]);
    expect(
      response.body.events.find(
        (event: { id: string }) => event.id === soldOutEvent.id,
      ).seatsAvailable,
    ).toBe(0);
  });

  it("rejects a request without a token", async () => {
    const response = await request(createApp()).get(eventsUrl);

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
  });

  it("returns an empty list when there are no events", async () => {
    const token = await createUserToken();

    const response = await request(createApp())
      .get(eventsUrl)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ events: [] });
  });
});
