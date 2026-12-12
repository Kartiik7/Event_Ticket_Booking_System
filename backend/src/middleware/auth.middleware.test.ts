import { describe, expect, it, vi } from "vitest";
import type { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config";
import { authenticate } from "./authenticate";
import { requireAdmin } from "./requireAdmin";

function createRequest(authorization?: string): Request {
  return {
    headers: authorization === undefined ? {} : { authorization },
    user: undefined,
  } as unknown as Request;
}

function createResponse() {
  const response = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  };

  return {
    middlewareResponse: response as unknown as Response,
    response,
  };
}

function tokenFor(payload: { sub: string; role: string }, secret = config.jwtSecret) {
  return jwt.sign(payload, secret);
}

describe("authenticate", () => {
  it("rejects a request without an authorization header", () => {
    const request = createRequest();
    const { middlewareResponse } = createResponse();
    const next = vi.fn();

    authenticate(request, middlewareResponse, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 401, code: "UNAUTHORIZED" }),
    );
  });

  it("rejects a malformed authorization header", () => {
    const request = createRequest("Basic token");
    const { middlewareResponse } = createResponse();
    const next = vi.fn();

    authenticate(request, middlewareResponse, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 401, code: "UNAUTHORIZED" }),
    );
  });

  it("rejects a token with an invalid signature", () => {
    const token = tokenFor(
      { sub: "user-id", role: "USER" },
      "different-secret",
    );
    const request = createRequest(`Bearer ${token}`);
    const { middlewareResponse } = createResponse();
    const next = vi.fn();

    authenticate(request, middlewareResponse, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 401, code: "UNAUTHORIZED" }),
    );
  });

  it("rejects an expired token", () => {
    const token = jwt.sign(
      { sub: "user-id", role: "USER" },
      config.jwtSecret,
      { expiresIn: -1 },
    );
    const request = createRequest(`Bearer ${token}`);
    const { middlewareResponse } = createResponse();
    const next = vi.fn();

    authenticate(request, middlewareResponse, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 401, code: "UNAUTHORIZED" }),
    );
  });

  it("sets req.user and calls next for a valid token", () => {
    const token = tokenFor({ sub: "user-id", role: "USER" });
    const request = createRequest(`Bearer ${token}`);
    const { middlewareResponse } = createResponse();
    const next = vi.fn();

    authenticate(request, middlewareResponse, next);

    expect(request.user).toEqual({ id: "user-id", role: "USER" });
    expect(next).toHaveBeenCalledOnce();
    expect(next).toHaveBeenCalledWith();
  });
});

describe("requireAdmin", () => {
  it("rejects a USER", () => {
    const request = createRequest();
    request.user = { id: "user-id", role: "USER" };
    const { middlewareResponse } = createResponse();
    const next = vi.fn();

    requireAdmin(request, middlewareResponse, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 403, code: "FORBIDDEN" }),
    );
  });

  it("calls next for an ADMIN", () => {
    const request = createRequest();
    request.user = { id: "admin-id", role: "ADMIN" };
    const { middlewareResponse } = createResponse();
    const next = vi.fn();

    requireAdmin(request, middlewareResponse, next);

    expect(next).toHaveBeenCalledOnce();
    expect(next).toHaveBeenCalledWith();
  });
});
