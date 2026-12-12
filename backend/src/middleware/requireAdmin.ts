import type { NextFunction, Request, Response } from "express";
import { AppError } from "../errors";

export function requireAdmin(
  request: Request,
  _response: Response,
  next: NextFunction,
): void {
  if (request.user?.role !== "ADMIN") {
    next(new AppError(403, "FORBIDDEN", "Administrator access required"));
    return;
  }

  next();
}
