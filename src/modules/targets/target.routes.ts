import { Router } from "express";
import auth from "../../middlewares/auth.middleware";
import role from "../../middlewares/role.middleware";
import { Role } from "@prisma/client";
import { validateRequest } from "../../middlewares/validateRequest";
import { TargetValidator } from "./target.validator";
import { TargetController } from "./target.controller";

const router = Router();

// Protect all routes to only Admin or Super Admin
router.use(auth(), role(Role.SUPER_ADMIN, Role.ADMIN));

router.post(
  "/",
  validateRequest(TargetValidator.createTargetSchema),
  TargetController.createTarget
);

router.get(
  "/",
  TargetController.getTargets
);

router.get(
  "/:id",
  TargetController.getTargetById
);

router.patch(
  "/:id",
  validateRequest(TargetValidator.updateTargetSchema),
  TargetController.updateTarget
);

router.delete(
  "/:id",
  TargetController.deleteTarget
);

export const TargetRoutes = router;
