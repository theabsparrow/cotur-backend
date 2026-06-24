import { Router } from "express";
import auth from "../../middlewares/auth.middleware";
import role from "../../middlewares/role.middleware";
import { Role } from "@prisma/client";
import { validateRequest } from "../../middlewares/validateRequest";
import { AgentValidator } from "./agent.validator";
import { AgentController } from "./agent.controller";

const router = Router();

// Secure all routes under ADMIN or SUPER_ADMIN access
router.use(auth(), role(Role.SUPER_ADMIN, Role.ADMIN));

router.post(
  "/",
  validateRequest(AgentValidator.createAgentSchema),
  AgentController.createAgent
);

router.get(
  "/",
  AgentController.getAgents
);

router.get(
  "/:id",
  AgentController.getAgentById
);

router.patch(
  "/:id",
  validateRequest(AgentValidator.updateAgentSchema),
  AgentController.updateAgent
);

router.post(
  "/:id/reset-password",
  validateRequest(AgentValidator.resetAgentPasswordSchema),
  AgentController.resetAgentPassword
);

router.get(
  "/:id/stats",
  AgentController.getAgentStats
);

export const AgentRoutes = router;
