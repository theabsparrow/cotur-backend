import { z } from "zod";

const loginSchema = z.object({
  body: z.object({
    email: z.string().email("Invalid email address"),
    password: z.string().min(6, "Password must be at least 6 characters long"),
  }),
});

const changePasswordSchema = z.object({
  body: z.object({
    oldPassword: z.string().min(1, "Old password is required"),
    newPassword: z.string().min(6, "New password must be at least 6 characters long"),
  }),
});

const forgotPasswordSchema = z.object({
  body: z.object({
    method: z.enum(["EMAIL", "PHONE"]),
    target: z.string().min(1, "Target email or phone number is required"),
  }).refine(
    (data) => {
      if (data.method === "EMAIL") {
        return z.string().email().safeParse(data.target).success;
      } else {
        // Simple validation for phone numbers (e.g. at least 10 digits)
        return /^\+?[0-9]{10,15}$/.test(data.target);
      }
    },
    {
      message: "Target format does not match the chosen method",
      path: ["target"],
    }
  ),
});

const verifyResetOtpSchema = z.object({
  body: z.object({
    method: z.enum(["EMAIL", "PHONE"]),
    target: z.string().min(1, "Target is required"),
    code: z.string().length(6, "OTP must be exactly 6 digits"),
  }),
});

const resetPasswordSchema = z.object({
  body: z.object({
    target: z.string().min(1, "Target is required"),
    code: z.string().length(6, "OTP code is required"),
    newPassword: z.string().min(6, "New password must be at least 6 characters long"),
  }),
});

export const AuthValidator = {
  loginSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  verifyResetOtpSchema,
  resetPasswordSchema,
};
