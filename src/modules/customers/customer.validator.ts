import { z } from "zod";

const sendOtpSchema = z.object({
  body: z.object({
    phoneNumber: z.string().regex(/^\+?[0-9]{10,15}$/, "Invalid phone number format"),
  }),
});

const verifyAndCreateSchema = z.object({
  body: z.object({
    name: z.string().min(2, "Customer name must be at least 2 characters long"),
    phoneNumber: z.string().regex(/^\+?[0-9]{10,15}$/, "Invalid phone number format"),
    location: z.string().min(2, "Location is required"),
    interestedProduct: z.string().min(2, "Interested product name is required"),
    code: z.string().length(6, "OTP must be exactly 6 digits"),
  }),
});

const updateCustomerSchema = z.object({
  body: z.object({
    name: z.string().min(2).optional(),
    phoneNumber: z.string().regex(/^\+?[0-9]{10,15}$/).optional(),
    location: z.string().min(2).optional(),
    interestedProduct: z.string().min(2).optional(),
  }),
});

export const CustomerValidator = {
  sendOtpSchema,
  verifyAndCreateSchema,
  updateCustomerSchema,
};
