import { afterAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app";
import { prisma } from "../src/db";
import { resetDb } from "./helpers/db";

const registerUrl = "/api/auth/register";

beforeEach(async () => {
  await resetDb();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("POST /api/auth/register", () => {
  it("returns a user without the password hash and stores a hashed password", async () => {
    const registration = {
      name: "Test User",
      email: "register@example.com",
      password: "correct-horse",
    };

    const response = await request(createApp())
      .post(registerUrl)
      .send(registration);

    expect(response.status).toBe(201);
    expect(response.body.user).toMatchObject({
      name: registration.name,
      email: registration.email,
      role: "USER",
    });
    expect(response.body.user).not.toHaveProperty("passwordHash");

    const storedUser = await prisma.user.findUnique({
      where: { email: registration.email },
    });
    expect(storedUser).not.toBeNull();
    expect(storedUser?.passwordHash).not.toBe(registration.password);
  });

  it("rejects a duplicate email with different casing", async () => {
    const registration = {
      name: "Test User",
      email: "register@example.com",
      password: "correct-horse",
    };

    const firstResponse = await request(createApp())
      .post(registerUrl)
      .send(registration);
    expect(firstResponse.status).toBe(201);

    const duplicateResponse = await request(createApp())
      .post(registerUrl)
      .send({ ...registration, email: registration.email.toUpperCase() });

    expect(duplicateResponse.status).toBe(409);
    expect(duplicateResponse.body.error.code).toBe("EMAIL_TAKEN");
  });

  it.each([
    {
      scenario: "invalid email",
      body: {
        name: "Test User",
        email: "not-an-email",
        password: "correct-horse",
      },
    },
    {
      scenario: "password shorter than eight characters",
      body: {
        name: "Test User",
        email: "register@example.com",
        password: "short",
      },
    },
    {
      scenario: "missing name",
      body: {
        email: "register@example.com",
        password: "correct-horse",
      },
    },
  ])("rejects $scenario", async ({ body }) => {
    const response = await request(createApp()).post(registerUrl).send(body);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("creates a USER when the request body specifies ADMIN", async () => {
    const registration = {
      name: "Test User",
      email: "register@example.com",
      password: "correct-horse",
      role: "ADMIN",
    };

    const response = await request(createApp())
      .post(registerUrl)
      .send(registration);

    expect(response.status).toBe(201);
    expect(response.body.user.role).toBe("USER");

    const storedUser = await prisma.user.findUnique({
      where: { email: registration.email },
    });
    expect(storedUser?.role).toBe("USER");
  });
});
