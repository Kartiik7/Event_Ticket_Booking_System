import type { RequestHandler } from "express";
import { z } from "zod";
import { AppError } from "../errors";

export function createValidationError(error: z.ZodError): AppError {
  const details = error.issues.map(({ path, message }) => ({
    path,
    message,
  }));

  return new AppError(
    400,
    "VALIDATION_ERROR",
    "Request validation failed",
    details,
  );
}

export function validate(schema: z.ZodTypeAny): RequestHandler {
  return (request, _response, next) => {
    const result = schema.safeParse(request.body);

    if (!result.success) {
      next(createValidationError(result.error));
      return;
    }

    request.body = result.data;
    next();
  };
}
