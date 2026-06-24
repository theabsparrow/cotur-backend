import { Router } from "express";
import auth from "../../middlewares/auth.middleware";
import { validateRequest } from "../../middlewares/validateRequest";
import { CustomerValidator } from "./customer.validator";
import { CustomerController } from "./customer.controller";

const router = Router();

// Protect all routes
router.use(auth());

router.post(
  "/send-otp",
  validateRequest(CustomerValidator.sendOtpSchema),
  CustomerController.sendOtp
);

router.post(
  "/verify-create",
  validateRequest(CustomerValidator.verifyAndCreateSchema),
  CustomerController.verifyAndCreateCustomer
);

router.get(
  "/",
  CustomerController.getCustomers
);

router.get(
  "/:id",
  CustomerController.getCustomerById
);

router.patch(
  "/:id",
  validateRequest(CustomerValidator.updateCustomerSchema),
  CustomerController.updateCustomer
);

router.delete(
  "/:id",
  CustomerController.deleteCustomer
);

export const CustomerRoutes = router;
