import { Router, type Request } from "express";
import { authenticate } from "../middleware/authenticate";
import { requireAdmin } from "../middleware/requireAdmin";
import { validate } from "../middleware/validate";
import {
  createEventSchema,
  type CreateEventInput,
} from "../schemas/events.schema";
import {
  createEvent,
  listUpcomingEvents,
} from "../services/events.service";

const eventsRoutes = Router();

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
