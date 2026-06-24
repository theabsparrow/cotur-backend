import { z } from "zod";

const queryAuditLogsSchema = z.object({
  query: z.object({
    userId: z.string().uuid().optional(),
    role: z.string().optional(),
    action: z.string().optional(),
    module: z.string().optional(),
    startDate: z.string().datetime().optional(),
    endDate: z.string().datetime().optional(),
    customerName: z.string().optional(),
    phoneNumber: z.string().optional(),
    searchTerm: z.string().optional(),
    page: z.string().transform(Number).optional(),
    limit: z.string().transform(Number).optional(),
    sortBy: z.string().optional(),
    sortOrder: z.enum(["asc", "desc"]).optional(),
  }),
});

export const AuditLogValidator = {
  queryAuditLogsSchema,
};
