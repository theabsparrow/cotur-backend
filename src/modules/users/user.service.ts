import bcrypt from "bcryptjs";
import { Prisma, Role, User, UserStatus } from "@prisma/client";
import { prisma } from "../../config/prisma";
import ApiError from "../../utils/ApiError";
import { calculatePagination, IPaginationOptions } from "../../utils/pagination";

export class UserService {
  /**
   * Creates a new user with hashed password.
   */
  public static async createUser(data: Prisma.UserCreateInput): Promise<Omit<User, "password">> {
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
      },
    });

    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  /**
   * Retrieves a paginated list of users with search and filter queries.
   */
  public static async getUsers(
    filters: { searchTerm?: string; role?: Role; status?: UserStatus },
    options: IPaginationOptions
  ) {
    const { page, limit, skip, sortBy, sortOrder } = calculatePagination(options);
    const { searchTerm, role, status } = filters;

    const andConditions: Prisma.UserWhereInput[] = [];

    if (searchTerm) {
      andConditions.push({
        OR: [
          { fullName: { contains: searchTerm, mode: "insensitive" } },
          { email: { contains: searchTerm, mode: "insensitive" } },
          { phoneNumber: { contains: searchTerm, mode: "insensitive" } },
        ],
      });
    }

    if (role) {
      andConditions.push({ role });
    }

    if (status) {
      andConditions.push({ status });
    }

    const whereConditions: Prisma.UserWhereInput = andConditions.length > 0 ? { AND: andConditions } : {};

    const users = await prisma.user.findMany({
      where: whereConditions,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      select: {
        id: true,
        fullName: true,
        email: true,
        phoneNumber: true,
        role: true,
        status: true,
        createdAt: true,
        updatedAt: true,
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
      data: users,
    };
  }

  /**
   * Retrieves a single user profile.
   */
  public static async getUserById(id: string): Promise<Omit<User, "password">> {
    const user = await prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new ApiError(404, "User not found");
    }

    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  /**
   * Updates an existing user's details.
   */
  public static async updateUser(id: string, payload: Partial<User>): Promise<Omit<User, "password">> {
    const user = await prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new ApiError(404, "User not found");
    }

    // Check unique constraints if fields are updated
    if (payload.email && payload.email !== user.email) {
      const existingEmail = await prisma.user.findUnique({ where: { email: payload.email } });
      if (existingEmail) throw new ApiError(400, "Email already in use");
    }

    if (payload.phoneNumber && payload.phoneNumber !== user.phoneNumber) {
      const existingPhone = await prisma.user.findUnique({ where: { phoneNumber: payload.phoneNumber } });
      if (existingPhone) throw new ApiError(400, "Phone number already in use");
    }

    const updatedUser = await prisma.$transaction(async (tx) => {
      const u = await tx.user.update({
        where: { id },
        data: payload,
      });

      // If disabling the user, revoke their sessions instantly
      if (payload.status === "DISABLED") {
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
   * Resets another user's password (by Administrator).
   */
  public static async resetUserPassword(id: string, newPassword: string): Promise<void> {
    const user = await prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new ApiError(404, "User not found");
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);

    await prisma.$transaction(async (tx) => {
      // Update password
      await tx.user.update({
        where: { id },
        data: { password: hashedPassword },
      });

      // Revoke all sessions (forces re-login)
      await tx.refreshToken.updateMany({
        where: { userId: id },
        data: { isRevoked: true },
      });
    });
  }
}
