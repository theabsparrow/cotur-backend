import { z } from "zod";

const getCustomerHistorySchema = z.object({
  params: z.object({
    customerId: z.string().uuid("Invalid customer ID format"),
  }),
});

export const CustomerHistoryValidator = {
  getCustomerHistorySchema,
};
