import { NextFunction, Request, Response } from "express";
import ApiError from "../utils/ApiError";
import { verifyAccessToken } from "../utils/jwt";
import { prisma } from "../config/prisma";
import catchAsync from "../utils/catchAsync";

export const auth = () => {
  return catchAsync(async (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new ApiError(401, "Authorization token is missing or malformed");
    }

    const token = authHeader.split(" ")[1];
    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch (err) {
      throw new ApiError(401, "Invalid or expired access token");
    }

    // Verify user exists and is not disabled
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
    });

    if (!user) {
      throw new ApiError(404, "Authenticated user does not exist");
    }

    if (user.status === "DISABLED") {
      throw new ApiError(403, "Your account has been deactivated. Please contact support.");
    }

    req.user = {
      userId: user.id,
      role: user.role,
    };

    next();
  });
};
export default auth;
