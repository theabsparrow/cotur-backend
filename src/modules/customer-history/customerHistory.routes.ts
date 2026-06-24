import { Router } from "express";
import auth from "../../middlewares/auth.middleware";
import { validateRequest } from "../../middlewares/validateRequest";
import { CustomerHistoryValidator } from "./customerHistory.validator";
import { CustomerHistoryController } from "./customerHistory.controller";

const router = Router();

// Protect all routes
router.use(auth());

router.get(
  "/:customerId",
  validateRequest(CustomerHistoryValidator.getCustomerHistorySchema),
  CustomerHistoryController.getCustomerHistory
);

export const CustomerHistoryRoutes = router;
