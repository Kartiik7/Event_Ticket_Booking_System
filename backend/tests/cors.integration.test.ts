import { afterEach, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app";

const originalFrontendOrigin = process.env.FRONTEND_ORIGIN;

afterEach(() => {
  if (originalFrontendOrigin === undefined) {
    delete process.env.FRONTEND_ORIGIN;
  } else {
    process.env.FRONTEND_ORIGIN = originalFrontendOrigin;
  }
});

describe("frontend CORS configuration", () => {
  it("allows the configured frontend origin", async () => {
    process.env.FRONTEND_ORIGIN = "https://tickets.example.com";

    const response = await request(createApp())
      .get("/api/health")
      .set("Origin", "https://tickets.example.com");

    expect(response.status).toBe(200);
    expect(response.headers["access-control-allow-origin"]).toBe(
      "https://tickets.example.com",
    );
    expect(response.headers.vary).toContain("Origin");
  });

  it("does not allow a different origin", async () => {
    process.env.FRONTEND_ORIGIN = "https://tickets.example.com";

    const response = await request(createApp())
      .get("/api/health")
      .set("Origin", "https://untrusted.example");

    expect(response.status).toBe(200);
    expect(response.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("answers allowed preflight requests with the required headers", async () => {
    process.env.FRONTEND_ORIGIN = "https://tickets.example.com";

    const response = await request(createApp())
      .options("/api/events")
      .set("Origin", "https://tickets.example.com")
      .set("Access-Control-Request-Method", "POST")
      .set("Access-Control-Request-Headers", "authorization,content-type");

    expect(response.status).toBe(204);
    expect(response.headers["access-control-allow-origin"]).toBe(
      "https://tickets.example.com",
    );
    expect(response.headers["access-control-allow-methods"]).toContain("POST");
    expect(response.headers["access-control-allow-headers"]).toContain(
      "Authorization",
    );
  });
});
