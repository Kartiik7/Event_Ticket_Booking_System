import { Router, type Request } from "express";
import { loginUser, registerUser } from "../services/auth.service";
import {
  loginSchema,
  registerSchema,
  type LoginInput,
  type RegisterInput,
} from "../schemas/auth.schema";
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

authRoutes.post(
  "/login",
  validate(loginSchema),
  async (
    request: Request<Record<string, string>, unknown, LoginInput>,
    response,
  ) => {
    const result = await loginUser(request.body);

    response.status(200).json(result);
  },
);

export default authRoutes;
