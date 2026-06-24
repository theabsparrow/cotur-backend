import { Router } from "express";
import { validateRequest } from "../../middlewares/validateRequest";
import { AuthValidator } from "./auth.validator";
import { AuthController } from "./auth.controller";
import auth from "../../middlewares/auth.middleware";

const router = Router();

router.post(
  "/login",
  validateRequest(AuthValidator.loginSchema),
  AuthController.login
);

router.post(
  "/logout",
  AuthController.logout
);

router.post(
  "/refresh",
  AuthController.refreshToken
);

router.post(
  "/change-password",
  auth(),
  validateRequest(AuthValidator.changePasswordSchema),
  AuthController.changePassword
);

router.post(
  "/forgot-password",
  validateRequest(AuthValidator.forgotPasswordSchema),
  AuthController.forgotPassword
);

router.post(
  "/verify-otp",
  validateRequest(AuthValidator.verifyResetOtpSchema),
  AuthController.verifyResetOtp
);

router.post(
  "/reset-password",
  validateRequest(AuthValidator.resetPasswordSchema),
  AuthController.resetPassword
);

export const AuthRoutes = router;
