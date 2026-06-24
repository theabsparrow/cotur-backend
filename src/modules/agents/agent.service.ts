import bcrypt from "bcryptjs";
import { Prisma, Role, User, UserStatus, VerificationStatus } from "@prisma/client";
import { prisma } from "../../config/prisma";
import ApiError from "../../utils/ApiError";
import { calculatePagination, IPaginationOptions } from "../../utils/pagination";
import { IAgentStats } from "./agent.interface";

export class AgentService {
  /**
   * Creates a new agent (user with AGENT role).
   */
  public static async createAgent(data: Omit<Prisma.UserCreateInput, "role">): Promise<Omit<User, "password">> {
    const existingEmail = await prisma.user.findUnique({
      where: { email: data.email },
    });
    if (existingEmail) {
      throw new ApiError(400, "Email already in use");
    }

    const existingPhone = await prisma.user.findUnique({
      where: { phoneNumber: data.phoneNumber },
    });
    if (existingPhone) {
      throw new ApiError(400, "Phone number already in use");
    }

    const hashedPassword = await bcrypt.hash(data.password, 12);

    const user = await prisma.user.create({
      data: {
        ...data,
        password: hashedPassword,
        role: Role.AGENT,
      },
    });

    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  /**
   * Retrieves a paginated list of agents.
   */
  public static async getAgents(searchTerm: string | undefined, options: IPaginationOptions) {
    const { page, limit, skip, sortBy, sortOrder } = calculatePagination(options);

    const andConditions: Prisma.UserWhereInput[] = [{ role: Role.AGENT }];

    if (searchTerm) {
      andConditions.push({
        OR: [
          { fullName: { contains: searchTerm, mode: "insensitive" } },
          { email: { contains: searchTerm, mode: "insensitive" } },
          { phoneNumber: { contains: searchTerm, mode: "insensitive" } },
        ],
      });
    }

    const whereConditions: Prisma.UserWhereInput = { AND: andConditions };

    const agents = await prisma.user.findMany({
      where: whereConditions,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      select: {
        id: true,
        fullName: true,
        email: true,
        phoneNumber: true,
        status: true,
        createdAt: true,
      },
    });

    const total = await prisma.user.count({ where: whereConditions });
    const totalPages = Math.ceil(total / limit);

    return {
      meta: {
        page,
        limit,
        total,
        totalPages,
      },
      data: agents,
    };
  }

  /**
   * Retrieves single agent profile details.
   */
  public static async getAgentById(id: string): Promise<Omit<User, "password">> {
    const agent = await prisma.user.findFirst({
      where: { id, role: Role.AGENT },
    });

    if (!agent) {
      throw new ApiError(404, "Agent not found");
    }

    const { password, ...agentWithoutPassword } = agent;
    return agentWithoutPassword;
  }

  /**
   * Updates an agent.
   */
  public static async updateAgent(id: string, payload: Partial<User>): Promise<Omit<User, "password">> {
    const agent = await prisma.user.findFirst({
      where: { id, role: Role.AGENT },
    });

    if (!agent) {
      throw new ApiError(404, "Agent not found");
    }

    if (payload.email && payload.email !== agent.email) {
      const existingEmail = await prisma.user.findUnique({ where: { email: payload.email } });
      if (existingEmail) throw new ApiError(400, "Email already in use");
    }

    if (payload.phoneNumber && payload.phoneNumber !== agent.phoneNumber) {
      const existingPhone = await prisma.user.findUnique({ where: { phoneNumber: payload.phoneNumber } });
      if (existingPhone) throw new ApiError(400, "Phone number already in use");
    }

    const updatedUser = await prisma.$transaction(async (tx) => {
      const u = await tx.user.update({
        where: { id },
        data: payload,
      });

      // Invalidate tokens if disabled
      if (payload.status === UserStatus.DISABLED) {
        await tx.refreshToken.updateMany({
          where: { userId: id },
          data: { isRevoked: true },
        });
      }

      return u;
    });

    const { password, ...userWithoutPassword } = updatedUser;
    return userWithoutPassword;
  }

  /**
   * Admin resets agent's password.
   */
  public static async resetAgentPassword(id: string, newPassword: string): Promise<void> {
    const agent = await prisma.user.findFirst({
      where: { id, role: Role.AGENT },
    });

    if (!agent) {
      throw new ApiError(404, "Agent not found");
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id },
        data: { password: hashedPassword },
      });

      await tx.refreshToken.updateMany({
        where: { userId: id },
        data: { isRevoked: true },
      });
    });
  }

  /**
   * Computes statistics for a specific agent.
   */
  public static async getAgentStats(agentId: string): Promise<IAgentStats> {
    const agent = await prisma.user.findFirst({
      where: { id: agentId, role: Role.AGENT },
    });

    if (!agent) {
      throw new ApiError(404, "Agent not found");
    }

    // Get collection stats
    const totalCollected = await prisma.customer.count({
      where: { collectedById: agentId, isDeleted: false },
    });

    const totalVerified = await prisma.customer.count({
      where: { collectedById: agentId, verificationStatus: VerificationStatus.VERIFIED, isDeleted: false },
    });

    const totalPending = totalCollected - totalVerified;

    // Get active targets for this agent (or global targets)
    const targets = await prisma.target.findMany({
      where: {
        OR: [
          { type: "GLOBAL" },
          { type: "INDIVIDUAL", agentId: agentId },
        ],
      },
    });

    // Calculate achievement for each target
    const targetStats = await Promise.all(
      targets.map(async (target) => {
        let startDate = new Date();
        let endDate = new Date();

        const now = new Date();

        if (target.period === "DAILY") {
          startDate.setHours(0, 0, 0, 0);
          endDate.setHours(23, 59, 59, 999);
        } else if (target.period === "WEEKLY") {
          // Get start of current week (Monday)
          const day = now.getDay();
          const diff = now.getDate() - day + (day === 0 ? -6 : 1);
          startDate = new Date(now.setDate(diff));
          startDate.setHours(0, 0, 0, 0);
          
          endDate = new Date(startDate);
          endDate.setDate(endDate.getDate() + 6);
          endDate.setHours(23, 59, 59, 999);
        } else if (target.period === "MONTHLY") {
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
          endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
        } else if (target.period === "SPECIFIC_DATE" && target.specificDate) {
          startDate = new Date(target.specificDate);
          startDate.setHours(0, 0, 0, 0);
          endDate = new Date(target.specificDate);
          endDate.setHours(23, 59, 59, 999);
        }

        // Count verified collections in this window
        const achievedCount = await prisma.customer.count({
          where: {
            collectedById: agentId,
            verificationStatus: VerificationStatus.VERIFIED,
            isDeleted: false,
            collectionDate: {
              gte: startDate,
              lte: endDate,
            },
          },
        });

        const remainingCount = Math.max(0, target.targetCount - achievedCount);
        const achievementPercentage = target.targetCount > 0 
          ? Math.min(100, Number(((achievedCount / target.targetCount) * 100).toFixed(2)))
          : 0;

        return {
          period: target.period,
          targetCount: target.targetCount,
          achievedCount,
          remainingCount,
          achievementPercentage,
        };
      })
    );

    return {
      agentId: agent.id,
      fullName: agent.fullName,
      email: agent.email,
      phoneNumber: agent.phoneNumber,
      status: agent.status,
      totalCollected,
      totalVerified,
      totalPending,
      targets: targetStats,
    };
  }
}
