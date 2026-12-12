import { Router, type Request } from "express";
import { authenticate } from "../middleware/authenticate";
import { requireAdmin } from "../middleware/requireAdmin";
import { createValidationError, validate } from "../middleware/validate";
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
    next(createValidationError(result.error));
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
