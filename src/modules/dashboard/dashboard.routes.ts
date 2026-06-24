import { Router } from "express";
import auth from "../../middlewares/auth.middleware";
import role from "../../middlewares/role.middleware";
import { Role } from "@prisma/client";
import { DashboardController } from "./dashboard.controller";

const router = Router();

// Protect all routes
router.use(auth());

router.get(
  "/admin",
  role(Role.SUPER_ADMIN, Role.ADMIN),
  DashboardController.getAdminDashboard
);

router.get(
  "/agent",
  role(Role.AGENT),
  DashboardController.getAgentDashboard
);

export const DashboardRoutes = router;
