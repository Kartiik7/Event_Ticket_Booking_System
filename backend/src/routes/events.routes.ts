import { Router, type Request } from "express";
import { AppError } from "../errors";
import { authenticate } from "../middleware/authenticate";
import { requireAdmin } from "../middleware/requireAdmin";
import { createValidationError, validate } from "../middleware/validate";
import {
  createBookingSchema,
  type CreateBookingInput,
} from "../schemas/bookings.schema";
import {
  addSeatsSchema,
  createEventSchema,
  type AddSeatsInput,
  type CreateEventInput,
  searchEventsSchema,
  type UpdateEventInput,
  updateEventSchema,
} from "../schemas/events.schema";
import {
  addEventSeats,
  createEvent,
  deleteEvent,
  listUpcomingEvents,
  searchEvents,
  updateEvent,
} from "../services/events.service";
import { createBooking } from "../services/bookings.service";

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
  "/:id/book",
  authenticate,
  validate(createBookingSchema),
  async (
    request: Request<{ id: string }, unknown, CreateBookingInput>,
    response,
    next,
  ) => {
    const userId = request.user?.id;
    if (!userId) {
      next(new AppError(401, "UNAUTHORIZED", "Authentication required"));
      return;
    }

    const booking = await createBooking(
      userId,
      request.params.id,
      request.body,
    );

    response.status(201).json({ booking });
  },
);

eventsRoutes.post(
  "/:id/add-seats",
  authenticate,
  requireAdmin,
  validate(addSeatsSchema),
  async (
    request: Request<{ id: string }, unknown, AddSeatsInput>,
    response,
  ) => {
    const event = await addEventSeats(request.params.id, request.body);

    response.status(200).json({ event });
  },
);

eventsRoutes.delete(
  "/:id",
  authenticate,
  requireAdmin,
  async (request, response) => {
    await deleteEvent(request.params.id);

    response.status(204).send();
  },
);

eventsRoutes.put(
  "/:id",
  authenticate,
  requireAdmin,
  validate(updateEventSchema),
  async (
    request: Request<{ id: string }, unknown, UpdateEventInput>,
    response,
  ) => {
    const event = await updateEvent(request.params.id, request.body);

    response.status(200).json({ event });
  },
);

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
