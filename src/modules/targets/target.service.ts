import { Prisma, Role, Target, TargetPeriod, TargetType } from "@prisma/client";
import { prisma } from "../../config/prisma";
import ApiError from "../../utils/ApiError";
import { calculatePagination, IPaginationOptions } from "../../utils/pagination";
import { ITargetFilters } from "./target.interface";

export class TargetService {
  /**
   * Creates a target (Global or Individual).
   */
  public static async createTarget(data: Prisma.TargetCreateInput & { agentId?: string }): Promise<Target> {
    // If individual target, verify the agent exists and holds the AGENT role
    if (data.type === TargetType.INDIVIDUAL && data.agentId) {
      const agent = await prisma.user.findFirst({
        where: { id: data.agentId, role: Role.AGENT },
      });
      if (!agent) {
        throw new ApiError(400, "Invalid Agent ID: User does not exist or is not an agent");
      }
    }

    const target = await prisma.target.create({
      data: {
        type: data.type,
        targetCount: data.targetCount,
        period: data.period,
        specificDate: data.specificDate ? new Date(data.specificDate) : null,
        agentId: data.type === TargetType.INDIVIDUAL ? data.agentId : null,
      },
    });

    return target;
  }

  /**
   * Retrieves a paginated list of targets with filtering options.
   */
  public static async getTargets(filters: ITargetFilters, options: IPaginationOptions) {
    const { page, limit, skip, sortBy, sortOrder } = calculatePagination(options);
    const { type, agentId, period } = filters;

    const andConditions: Prisma.TargetWhereInput[] = [];

    if (type) {
      andConditions.push({ type });
    }

    if (agentId) {
      andConditions.push({ agentId });
    }

    if (period) {
      andConditions.push({ period });
    }

    const whereConditions: Prisma.TargetWhereInput = andConditions.length > 0 ? { AND: andConditions } : {};

    const targets = await prisma.target.findMany({
      where: whereConditions,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      include: {
        agent: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },
      },
    });

    const total = await prisma.target.count({ where: whereConditions });
    const totalPages = Math.ceil(total / limit);

    return {
      meta: {
        page,
        limit,
        total,
        totalPages,
      },
      data: targets,
    };
  }

  /**
   * Retrieves a target by ID.
   */
  public static async getTargetById(id: string): Promise<Target> {
    const target = await prisma.target.findUnique({
      where: { id },
      include: {
        agent: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },
      },
    });

    if (!target) {
      throw new ApiError(404, "Target not found");
    }

    return target;
  }

  /**
   * Updates an existing target.
   */
  public static async updateTarget(id: string, payload: Partial<Target>): Promise<Target> {
    const target = await prisma.target.findUnique({
      where: { id },
    });

    if (!target) {
      throw new ApiError(404, "Target not found");
    }

    const updateData: Prisma.TargetUpdateInput = { ...payload };

    if (payload.agentId) {
      const agent = await prisma.user.findFirst({
        where: { id: payload.agentId, role: Role.AGENT },
      });
      if (!agent) {
        throw new ApiError(400, "Invalid Agent ID: User does not exist or is not an agent");
      }
      updateData.agent = { connect: { id: payload.agentId } };
    }

    if (payload.specificDate) {
      updateData.specificDate = new Date(payload.specificDate);
    }

    const updatedTarget = await prisma.target.update({
      where: { id },
      data: updateData,
    });

    return updatedTarget;
  }

  /**
   * Deletes a target.
   */
  public static async deleteTarget(id: string): Promise<Target> {
    const target = await prisma.target.findUnique({
      where: { id },
    });

    if (!target) {
      throw new ApiError(404, "Target not found");
    }

    const deleted = await prisma.target.delete({
      where: { id },
    });

    return deleted;
  }
}
