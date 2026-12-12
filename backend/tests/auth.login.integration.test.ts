import { afterAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { createApp } from "../src/app";
import { config } from "../src/config";
import { prisma } from "../src/db";
import { resetDb } from "./helpers/db";
import { createUser } from "./helpers/factories";

const loginUrl = "/api/auth/login";
const password = "correct-horse";

beforeEach(async () => {
  await resetDb();
});

afterAll(async () => {
  await prisma.$disconnect();
});

async function createLoginUser(email: string) {
  const passwordHash = await bcrypt.hash(password, 10);

  return createUser({
    email,
    passwordHash,
  });
}

function verifyTokenPayload(token: string): {
  sub: string;
  role: string;
  iat: number;
  exp: number;
} {
  const payload = jwt.verify(token, config.jwtSecret);
  if (
    typeof payload === "string" ||
    typeof payload.sub !== "string" ||
    typeof payload.role !== "string" ||
    typeof payload.iat !== "number" ||
    typeof payload.exp !== "number"
  ) {
    throw new Error("JWT payload is missing required claims");
  }

  return {
    sub: payload.sub,
    role: payload.role,
    iat: payload.iat,
    exp: payload.exp,
  };
}

describe("POST /api/auth/login", () => {
  it("returns a signed token with the user subject and role", async () => {
    const user = await createLoginUser("login@example.com");

    const response = await request(createApp())
      .post(loginUrl)
      .send({ email: user.email, password });

    expect(response.status).toBe(200);
    expect(response.body.user).toMatchObject({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    });
    expect(response.body.user).not.toHaveProperty("passwordHash");

    const payload = verifyTokenPayload(response.body.token);
    expect(payload).toMatchObject({ sub: user.id, role: user.role });
    expect(payload.exp - payload.iat).toBe(24 * 60 * 60);
  });

  it("returns identical invalid-credentials errors for wrong password and unknown email", async () => {
    const user = await createLoginUser("login@example.com");

    const wrongPasswordResponse = await request(createApp())
      .post(loginUrl)
      .send({ email: user.email, password: "wrong-password" });
    const unknownEmailResponse = await request(createApp())
      .post(loginUrl)
      .send({ email: "unknown@example.com", password });

    expect(wrongPasswordResponse.status).toBe(401);
    expect(unknownEmailResponse.status).toBe(401);
    expect(wrongPasswordResponse.body).toEqual(unknownEmailResponse.body);
    expect(wrongPasswordResponse.body.error.code).toBe("INVALID_CREDENTIALS");
  });

  it.each([
    {
      scenario: "missing email",
      body: { password },
    },
    {
      scenario: "missing password",
      body: { email: "login@example.com" },
    },
    {
      scenario: "invalid email",
      body: { email: "not-an-email", password },
    },
  ])("rejects a request with $scenario", async ({ body }) => {
    const response = await request(createApp()).post(loginUrl).send(body);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("allows case-insensitive email login", async () => {
    const user = await createLoginUser("login@example.com");

    const response = await request(createApp())
      .post(loginUrl)
      .send({ email: user.email.toUpperCase(), password });

    expect(response.status).toBe(200);
    expect(response.body.user.email).toBe(user.email);
  });
});
