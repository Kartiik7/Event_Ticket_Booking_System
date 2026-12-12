import { Router } from "express";
import { AppError } from "../errors";
import { authenticate } from "../middleware/authenticate";
import { cancelBooking, listUserBookings } from "../services/bookings.service";

const bookingsRoutes = Router();

bookingsRoutes.get("/me", authenticate, async (request, response, next) => {
  const userId = request.user?.id;
  if (!userId) {
    next(new AppError(401, "UNAUTHORIZED", "Authentication required"));
    return;
  }

  const bookings = await listUserBookings(userId);

  response.status(200).json({ bookings });
});

bookingsRoutes.post(
  "/:id/cancel",
  authenticate,
  async (request, response, next) => {
    const userId = request.user?.id;
    if (!userId) {
      next(new AppError(401, "UNAUTHORIZED", "Authentication required"));
      return;
    }

    const booking = await cancelBooking(userId, request.params.id);

    response.status(200).json({ booking });
  },
);

export default bookingsRoutes;
