import express from "express";
import { afterEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { createApp } from "./app";
import { errorHandler } from "./middleware/errorHandler";

describe("GET /api/health", () => {
  it("returns the health status", async () => {
    const response = await request(createApp()).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ok" });
  });

  it("returns the health status from the root-level path", async () => {
    const response = await request(createApp()).get("/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ok" });
  });
});

describe("application error handling", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns the JSON error envelope for unknown routes", async () => {
    const response = await request(createApp()).get("/api/unknown");

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: {
        code: "NOT_FOUND",
        message: "Route not found",
      },
    });
  });

  it("does not expose unexpected error details", async () => {
    const app = express();
    const internalError = "database password must not be exposed";
    const errorLog = vi.spyOn(console, "error").mockImplementation(() => {});

    app.get("/unexpected", () => {
      throw new Error(internalError);
    });
    app.use(errorHandler);

    const response = await request(app).get("/unexpected");

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Internal server error",
      },
    });
    expect(JSON.stringify(response.body)).not.toContain(internalError);
    expect(errorLog).toHaveBeenCalled();
  });
});
