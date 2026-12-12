import { afterAll, beforeEach, describe, expect, it } from "vitest";
import bcrypt from "bcryptjs";
import { prisma } from "../src/db";
import { resetDb } from "./helpers/db";

const adminEmail = "seed-admin@example.com";
const adminPassword = "seed-admin-password";

const originalAdminEmail = process.env.ADMIN_EMAIL;
const originalAdminPassword = process.env.ADMIN_PASSWORD;

beforeEach(async () => {
  await resetDb();
  process.env.ADMIN_EMAIL = adminEmail.toUpperCase();
  process.env.ADMIN_PASSWORD = adminPassword;
});

afterAll(async () => {
  if (originalAdminEmail === undefined) {
    delete process.env.ADMIN_EMAIL;
  } else {
    process.env.ADMIN_EMAIL = originalAdminEmail;
  }

  if (originalAdminPassword === undefined) {
    delete process.env.ADMIN_PASSWORD;
  } else {
    process.env.ADMIN_PASSWORD = originalAdminPassword;
  }

  await resetDb();
  await prisma.$disconnect();
});

describe("admin seed", () => {
  it("creates only one admin when run repeatedly", async () => {
    const { seedAdmin } = await import("../prisma/seed");

    await seedAdmin();
    await seedAdmin();

    const admins = await prisma.user.findMany({
      where: { email: adminEmail, role: "ADMIN" },
    });

    expect(admins).toHaveLength(1);
    await expect(
      bcrypt.compare(adminPassword, admins[0].passwordHash),
    ).resolves.toBe(true);
  });
});
