import { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { prisma } from "../db";
import { AppError } from "../errors";
import type { RegisterInput } from "../schemas/auth.schema";

export async function registerUser(input: RegisterInput) {
  const email = input.email.toLowerCase();
  const passwordHash = await bcrypt.hash(input.password, 10);

  try {
    return await prisma.user.create({
      data: {
        name: input.name,
        email,
        passwordHash,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new AppError(409, "EMAIL_TAKEN", "Email address is already in use");
    }

    throw error;
  }
}
