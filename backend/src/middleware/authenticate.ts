import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config";
import { AppError } from "../errors";

export type AuthUser = {
  id: string;
  role: "USER" | "ADMIN";
};

/* eslint-disable @typescript-eslint/no-namespace */
declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}
/* eslint-enable @typescript-eslint/no-namespace */

export function authenticate(
  request: Request,
  _response: Response,
  next: NextFunction,
): void {
  const authorization = request.headers.authorization;
  if (typeof authorization !== "string") {
    next(new AppError(401, "UNAUTHORIZED", "Authentication required"));
    return;
  }

  const match = /^Bearer\s+(\S+)$/i.exec(authorization);
  if (!match) {
    next(new AppError(401, "UNAUTHORIZED", "Authentication required"));
    return;
  }

  let payload: string | jwt.JwtPayload;
  try {
    payload = jwt.verify(match[1], config.jwtSecret);
  } catch {
    next(new AppError(401, "UNAUTHORIZED", "Authentication required"));
    return;
  }

  if (
    typeof payload === "string" ||
    typeof payload.sub !== "string" ||
    (payload.role !== "USER" && payload.role !== "ADMIN")
  ) {
    next(new AppError(401, "UNAUTHORIZED", "Authentication required"));
    return;
  }

  request.user = {
    id: payload.sub,
    role: payload.role,
  };
  next();
}
