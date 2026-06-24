import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { calculatePagination, IPaginationOptions } from "../../utils/pagination";
import { IAuditLogFilters } from "./auditLog.interface";

export class AuditLogService {
  /**
   * Retrieves a paginated list of audit logs with extensive filters.
   * Logs are immutable: no update/delete routes exist in the module.
   */
  public static async getAuditLogs(filters: IAuditLogFilters, options: IPaginationOptions) {
    const { page, limit, skip, sortBy, sortOrder } = calculatePagination(options);
    const { userId, role, action, module: mod, startDate, endDate, customerName, phoneNumber, searchTerm } = filters;

    const andConditions: Prisma.AuditLogWhereInput[] = [];

    if (userId) {
      andConditions.push({ userId });
    }

    if (role) {
      andConditions.push({ role: { equals: role, mode: "insensitive" } });
    }

    if (action) {
      andConditions.push({ action: { equals: action, mode: "insensitive" } });
    }

    if (mod) {
      andConditions.push({ module: { equals: mod, mode: "insensitive" } });
    }

    if (startDate || endDate) {
      const dateFilter: Prisma.DateTimeFilter = {};
      if (startDate) {
        dateFilter.gte = new Date(startDate);
      }
      if (endDate) {
        dateFilter.lte = new Date(endDate);
      }
      andConditions.push({ createdAt: dateFilter });
    }

    // JSON queries on metadata for customer details
    if (customerName) {
      andConditions.push({
        metadata: {
          path: ["name"],
          string_contains: customerName,
        },
      });
    }

    if (phoneNumber) {
      andConditions.push({
        metadata: {
          path: ["phoneNumber"],
          string_contains: phoneNumber,
        },
      });
    }

    if (searchTerm) {
      andConditions.push({
        OR: [
          { userName: { contains: searchTerm, mode: "insensitive" } },
          { action: { contains: searchTerm, mode: "insensitive" } },
          { module: { contains: searchTerm, mode: "insensitive" } },
        ],
      });
    }

    const whereConditions: Prisma.AuditLogWhereInput = andConditions.length > 0 ? { AND: andConditions } : {};

    const logs = await prisma.auditLog.findMany({
      where: whereConditions,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            role: true,
          },
        },
      },
    });

    const total = await prisma.auditLog.count({ where: whereConditions });
    const totalPages = Math.ceil(total / limit);

    return {
      meta: {
        page,
        limit,
        total,
        totalPages,
      },
      data: logs,
    };
  }
}
