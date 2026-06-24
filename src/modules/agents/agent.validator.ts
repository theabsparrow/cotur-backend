import { z } from "zod";
import { UserStatus } from "@prisma/client";

const createAgentSchema = z.object({
  body: z.object({
    fullName: z.string().min(2, "Full name must be at least 2 characters long"),
    email: z.string().email("Invalid email address"),
    phoneNumber: z.string().regex(/^\+?[0-9]{10,15}$/, "Invalid phone number format"),
    password: z.string().min(6, "Password must be at least 6 characters long"),
  }),
});

const updateAgentSchema = z.object({
  body: z.object({
    fullName: z.string().min(2).optional(),
    email: z.string().email().optional(),
    phoneNumber: z.string().regex(/^\+?[0-9]{10,15}$/).optional(),
    status: z.nativeEnum(UserStatus).optional(),
  }),
});

const resetAgentPasswordSchema = z.object({
  body: z.object({
    password: z.string().min(6, "Password must be at least 6 characters long"),
  }),
});

export const AgentValidator = {
  createAgentSchema,
  updateAgentSchema,
  resetAgentPasswordSchema,
};
