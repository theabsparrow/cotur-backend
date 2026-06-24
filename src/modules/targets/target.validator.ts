import { z } from "zod";
import { TargetPeriod, TargetType } from "@prisma/client";

const createTargetSchema = z.object({
  body: z.object({
    type: z.nativeEnum(TargetType),
    agentId: z.string().uuid("Invalid agent ID format").optional(),
    targetCount: z.number().int().positive("Target count must be a positive integer"),
    period: z.nativeEnum(TargetPeriod),
    specificDate: z.string().datetime({ message: "Invalid date format, must be ISO-8601 string" }).optional(),
  }).refine(
    (data) => {
      if (data.type === "INDIVIDUAL" && !data.agentId) {
        return false;
      }
      return true;
    },
    {
      message: "Agent ID is required when target type is INDIVIDUAL",
      path: ["agentId"],
    }
  ).refine(
    (data) => {
      if (data.period === "SPECIFIC_DATE" && !data.specificDate) {
        return false;
      }
      return true;
    },
    {
      message: "Specific date is required when period is SPECIFIC_DATE",
      path: ["specificDate"],
    }
  ),
});

const updateTargetSchema = z.object({
  body: z.object({
    type: z.nativeEnum(TargetType).optional(),
    agentId: z.string().uuid().optional(),
    targetCount: z.number().int().positive().optional(),
    period: z.nativeEnum(TargetPeriod).optional(),
    specificDate: z.string().datetime().optional(),
  }),
});

export const TargetValidator = {
  createTargetSchema,
  updateTargetSchema,
};
