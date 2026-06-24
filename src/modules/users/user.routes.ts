import { Router } from "express";
import auth from "../../middlewares/auth.middleware";
import role from "../../middlewares/role.middleware";
import { Role } from "@prisma/client";
import { validateRequest } from "../../middlewares/validateRequest";
import { UserValidator } from "./user.validator";
import { UserController } from "./user.controller";

const router = Router();

// Protect all routes to SUPER_ADMIN and ADMIN roles
router.use(auth(), role(Role.SUPER_ADMIN, Role.ADMIN));

router.post(
  "/",
  validateRequest(UserValidator.createUserSchema),
  UserController.createUser
);

router.get(
  "/",
  UserController.getUsers
);

router.get(
  "/:id",
  UserController.getUserById
);

router.patch(
  "/:id",
  validateRequest(UserValidator.updateUserSchema),
  UserController.updateUser
);

router.post(
  "/:id/reset-password",
  validateRequest(UserValidator.resetUserPasswordSchema),
  UserController.resetUserPassword
);

export const UserRoutes = router;
