import express, { type Express } from "express";
import { errorHandler } from "./middleware/errorHandler";
import authRoutes from "./routes/auth.routes";
import eventsRoutes from "./routes/events.routes";

export function createApp(): Express {
  const app = express();

  app.use(express.json());

  app.get("/api/health", (_request, response) => {
    response.status(200).json({ status: "ok" });
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/events", eventsRoutes);
  app.use(errorHandler);

  return app;
}
