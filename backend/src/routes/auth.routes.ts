import { Router, type Request } from "express";
import { registerUser } from "../services/auth.service";
import { registerSchema, type RegisterInput } from "../schemas/auth.schema";
import { validate } from "../middleware/validate";

const authRoutes = Router();

authRoutes.post(
  "/register",
  validate(registerSchema),
  async (
    request: Request<Record<string, string>, unknown, RegisterInput>,
    response,
  ) => {
    const user = await registerUser(request.body);

    response.status(201).json({ user });
  },
);

export default authRoutes;
