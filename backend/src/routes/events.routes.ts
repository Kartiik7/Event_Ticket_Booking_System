import { Router, type Request } from "express";
import { AppError } from "../errors";
import { authenticate } from "../middleware/authenticate";
import { requireAdmin } from "../middleware/requireAdmin";
import { validate } from "../middleware/validate";
import {
  createEventSchema,
  type CreateEventInput,
  searchEventsSchema,
} from "../schemas/events.schema";
import {
  createEvent,
  listUpcomingEvents,
  searchEvents,
} from "../services/events.service";

const eventsRoutes = Router();

eventsRoutes.get("/search", authenticate, async (request, response, next) => {
  const result = searchEventsSchema.safeParse(request.query);

  if (!result.success) {
    const details = result.error.issues.map(({ path, message }) => ({
      path,
      message,
    }));
    next(
      new AppError(400, "VALIDATION_ERROR", "Request validation failed", details),
    );
    return;
  }

  const events = await searchEvents(result.data);

  response.status(200).json({ events });
});

eventsRoutes.get("/", authenticate, async (_request, response) => {
  const events = await listUpcomingEvents();

  response.status(200).json({ events });
});

eventsRoutes.post(
  "/",
  authenticate,
  requireAdmin,
  validate(createEventSchema),
  async (
    request: Request<Record<string, string>, unknown, CreateEventInput>,
    response,
  ) => {
    const event = await createEvent(request.body);

    response.status(201).json({ event });
  },
);

export default eventsRoutes;
