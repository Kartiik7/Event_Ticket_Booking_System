import { afterAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
import { createApp } from "../src/app";
import { config } from "../src/config";
import { prisma } from "../src/db";
import { resetDb } from "./helpers/db";
import { createEvent, createUser } from "./helpers/factories";

const searchUrl = "/api/events/search";
const dayInMilliseconds = 24 * 60 * 60 * 1000;
const futureBaseDate = new Date(Date.now() + 10 * dayInMilliseconds);
futureBaseDate.setUTCHours(12, 0, 0, 0);

let token: string;

beforeEach(async () => {
  await resetDb();

  const user = await createUser();
  token = jwt.sign({ sub: user.id, role: user.role }, config.jwtSecret, {
    expiresIn: "24h",
  });
});

afterAll(async () => {
  await prisma.$disconnect();
});

function futureDate(daysFromNow: number): Date {
  return new Date(futureBaseDate.getTime() + daysFromNow * dayInMilliseconds);
}

function dateParam(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function search(query: Record<string, string> = {}) {
  return request(createApp())
    .get(searchUrl)
    .set("Authorization", `Bearer ${token}`)
    .query(query);
}

async function expectEventIds(
  query: Record<string, string>,
  expectedIds: string[],
): Promise<void> {
  const response = await search(query);

  expect(response.status).toBe(200);
  expect(
    response.body.events
      .map((event: { id: string }) => event.id)
      .sort(),
  ).toEqual([...expectedIds].sort());
}

describe("GET /api/events/search", () => {
  it("matches event names case-insensitively and resolves the search path", async () => {
    const matchingEvent = await createEvent({ name: "Jazz Night" });
    await createEvent({ name: "Rock Night" });

    await expectEventIds({ name: "jAzZ" }, [matchingEvent.id]);
  });

  it("matches venues by case-insensitive substring", async () => {
    const matchingEvent = await createEvent({ venue: "North Arena" });
    await createEvent({ venue: "South Hall" });

    await expectEventIds({ venue: "aReNa" }, [matchingEvent.id]);
  });

  it("matches categories by case-insensitive exact value", async () => {
    const matchingEvent = await createEvent({ category: "music" });
    await createEvent({ category: "musical" });

    await expectEventIds({ category: "MUSIC" }, [matchingEvent.id]);
  });

  it("filters events from the requested date", async () => {
    const matchingEvent = await createEvent({
      dateTime: futureDate(1),
    });
    await createEvent({ dateTime: futureDate(-1) });

    await expectEventIds({ from: dateParam(futureDate(0)) }, [matchingEvent.id]);
  });

  it("filters events through the requested date", async () => {
    const matchingEvent = await createEvent({
      dateTime: futureDate(-1),
    });
    await createEvent({ dateTime: futureDate(1) });

    await expectEventIds({ to: dateParam(futureDate(0)) }, [matchingEvent.id]);
  });

  it("filters events at or above the minimum price", async () => {
    const minimumPriceEvent = await createEvent({ priceCents: 3_000 });
    const higherPriceEvent = await createEvent({ priceCents: 4_000 });
    await createEvent({ priceCents: 2_000 });

    await expectEventIds(
      { minPrice: "3000" },
      [minimumPriceEvent.id, higherPriceEvent.id],
    );
  });

  it("filters events at or below the maximum price", async () => {
    const lowerPriceEvent = await createEvent({ priceCents: 2_000 });
    const maximumPriceEvent = await createEvent({ priceCents: 3_000 });
    await createEvent({ priceCents: 4_000 });

    await expectEventIds(
      { maxPrice: "3000" },
      [lowerPriceEvent.id, maximumPriceEvent.id],
    );
  });

  it("applies combined filters together", async () => {
    const matchingEvent = await createEvent({
      name: "Music Night",
      venue: "Main Arena",
      category: "MUSIC",
      dateTime: futureDate(0),
      priceCents: 2_000,
    });
    await createEvent({
      name: "Rock Night",
      venue: "Main Arena",
      category: "MUSIC",
      dateTime: futureDate(0),
      priceCents: 2_000,
    });
    await createEvent({
      name: "Music Night",
      venue: "Main Arena",
      category: "MUSIC",
      dateTime: futureDate(0),
      priceCents: 4_000,
    });

    await expectEventIds(
      {
        name: "night",
        venue: "arena",
        category: "music",
        from: dateParam(futureDate(-1)),
        to: dateParam(futureDate(1)),
        minPrice: "1000",
        maxPrice: "3000",
      },
      [matchingEvent.id],
    );
  });

  it("returns an empty list when no event matches", async () => {
    const response = await search({ name: "no such event" });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ events: [] });
  });

  it("rejects a minimum price greater than the maximum", async () => {
    const response = await search({ minPrice: "5000", maxPrice: "1000" });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects an invalid date", async () => {
    const response = await search({ from: "not-a-date" });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects a from date after the to date", async () => {
    const response = await search({
      from: dateParam(futureDate(2)),
      to: dateParam(futureDate(1)),
    });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects a request without a token", async () => {
    const response = await request(createApp()).get(searchUrl);

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
  });

  it("never returns past events", async () => {
    const pastEvent = await createEvent({
      name: "Past Event",
      dateTime: new Date(Date.now() - dayInMilliseconds),
    });

    await expectEventIds({ name: pastEvent.name }, []);
  });
});
