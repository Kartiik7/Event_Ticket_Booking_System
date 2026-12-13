import type { RequestHandler } from "express";

const allowedMethods = "GET,POST,PUT,DELETE,OPTIONS";
const allowedHeaders = "Authorization, Content-Type";

export function createFrontendCorsMiddleware(
  frontendOrigin: string | undefined,
): RequestHandler {
  return (request, response, next) => {
    if (!frontendOrigin) {
      return next();
    }

    response.vary("Origin");
    if (request.get("Origin") !== frontendOrigin) {
      return next();
    }

    response.setHeader("Access-Control-Allow-Origin", frontendOrigin);
    if (request.method === "OPTIONS") {
      response.setHeader("Access-Control-Allow-Methods", allowedMethods);
      response.setHeader("Access-Control-Allow-Headers", allowedHeaders);
      return response.status(204).end();
    }

    next();
  };
}
