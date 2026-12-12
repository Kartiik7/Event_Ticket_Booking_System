import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import bcrypt from "bcryptjs";

for (const envFile of [
  resolve(process.cwd(), ".env"),
  resolve(process.cwd(), "..", ".env"),
]) {
  if (existsSync(envFile)) {
    process.loadEnvFile(envFile);
  }
}

const { prisma } = await import("../src/db");

export async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD must be set");
  }

  const passwordHash = await bcrypt.hash(password, 10);

  return prisma.user.upsert({
    where: { email },
    create: {
      name: "Admin",
      email,
      passwordHash,
      role: "ADMIN",
    },
    update: {
      name: "Admin",
      passwordHash,
      role: "ADMIN",
    },
  });
}

async function runSeed() {
  try {
    await seedAdmin();
    console.log("Admin seed complete");
  } finally {
    await prisma.$disconnect();
  }
}

const entryPath = process.argv[1];
if (entryPath && import.meta.url === pathToFileURL(resolve(entryPath)).href) {
  runSeed().catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  });
}
