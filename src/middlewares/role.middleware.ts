import { NextFunction, Request, Response } from "express";
import ApiError from "../utils/ApiError";
import { Role } from "@prisma/client";

export const role = (...roles: Role[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new ApiError(401, "Authentication session is missing"));
    }

    if (!roles.includes(req.user.role)) {
      return next(new ApiError(403, "Forbidden: You do not have permission to access this resource"));
    }

    next();
  };
};

export default role;
