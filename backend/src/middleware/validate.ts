import type { RequestHandler } from "express";
import { z } from "zod";
import { AppError } from "../errors";

export function validate(schema: z.ZodTypeAny): RequestHandler {
  return (request, _response, next) => {
    const result = schema.safeParse(request.body);

    if (!result.success) {
      const details = result.error.issues.map(({ path, message }) => ({
        path,
        message,
      }));
      next(
        new AppError(
          400,
          "VALIDATION_ERROR",
          "Request validation failed",
          details,
        ),
      );
      return;
    }

    request.body = result.data;
    next();
  };
}
