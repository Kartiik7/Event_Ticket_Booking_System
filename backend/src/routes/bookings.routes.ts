import { Router } from "express";
import { AppError } from "../errors";
import { authenticate } from "../middleware/authenticate";
import { listUserBookings } from "../services/bookings.service";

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

export default bookingsRoutes;
