import express, { type Express, type RequestHandler } from "express";
import { AppError } from "./errors";
import { errorHandler } from "./middleware/errorHandler";
import { createFrontendCorsMiddleware } from "./middleware/frontendCors";
import authRoutes from "./routes/auth.routes";
import bookingsRoutes from "./routes/bookings.routes";
import eventsRoutes from "./routes/events.routes";

const healthHandler: RequestHandler = (_request, response) => {
  response.status(200).json({ status: "ok" });
};

export function createApp(): Express {
  const app = express();

  app.use(createFrontendCorsMiddleware(process.env.FRONTEND_ORIGIN));
  app.use(express.json());

  app.get("/api/health", healthHandler);
  app.get("/health", healthHandler);

  app.use("/api/auth", authRoutes);
  app.use("/api/bookings", bookingsRoutes);
  app.use("/api/events", eventsRoutes);
  app.use((_request, _response, next) => {
    next(new AppError(404, "NOT_FOUND", "Route not found"));
  });
  app.use(errorHandler);

  return app;
}
