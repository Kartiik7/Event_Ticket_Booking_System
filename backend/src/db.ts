import { PrismaClient } from "@prisma/client";

const isTest = process.env.NODE_ENV === "test";
const databaseUrl = isTest
  ? process.env.TEST_DATABASE_URL
  : process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error(
    `Missing ${isTest ? "TEST_DATABASE_URL" : "DATABASE_URL"} environment variable`,
  );
}

export const prisma = new PrismaClient({
  datasources: {
    db: {
      url: databaseUrl,
    },
  },
});
