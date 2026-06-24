import { Router } from "express";
import auth from "../../middlewares/auth.middleware";
import role from "../../middlewares/role.middleware";
import { Role } from "@prisma/client";
import { AuditLogController } from "./auditLog.controller";

const router = Router();

// Protect all routes to only Admin or Super Admin
router.use(auth(), role(Role.SUPER_ADMIN, Role.ADMIN));

router.get(
  "/",
  AuditLogController.getAuditLogs
);

export const AuditLogRoutes = router;
