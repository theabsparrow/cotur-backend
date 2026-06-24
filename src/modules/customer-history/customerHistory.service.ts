import { Role } from "@prisma/client";
import { prisma } from "../../config/prisma";
import ApiError from "../../utils/ApiError";

export class CustomerHistoryService {
  /**
   * Retrieves the modification log for a customer, enforcing agent security boundaries.
   */
  public static async getCustomerHistory(
    user: { userId: string; role: Role },
    customerId: string
  ) {
    // 1. Fetch customer to check existence and verify permissions
    const customer = await prisma.customer.findUnique({
      where: { id: customerId },
    });

    if (!customer || customer.isDeleted) {
      throw new ApiError(404, "Customer not found");
    }

    // Role check
    if (user.role === Role.AGENT && customer.collectedById !== user.userId) {
      throw new ApiError(403, "Forbidden: You cannot access history for other agents' customer records");
    }

    // 2. Fetch history records sorted by date descending (latest changes first)
    const histories = await prisma.customerHistory.findMany({
      where: { customerId },
      orderBy: { updatedAt: "desc" },
      include: {
        updatedBy: {
          select: {
            id: true,
            fullName: true,
            email: true,
            role: true,
          },
        },
      },
    });

    return histories;
  }
}
