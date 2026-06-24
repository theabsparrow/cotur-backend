import { Request, Response } from "express";
import catchAsync from "../../utils/catchAsync";
import sendResponse from "../../utils/sendResponse";
import { UserService } from "./user.service";
import { logActivity } from "../../middlewares/audit.middleware";

const createUser = catchAsync(async (req: Request, res: Response) => {
  const result = await UserService.createUser(req.body);

  // Map audit action based on user role
  const action = result.role === "AGENT" ? "AGENT_CREATED" : "USER_CREATED";
  await logActivity(req, {
    action,
    module: "USER",
    metadata: { createdUserId: result.id, email: result.email, role: result.role },
  });

  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: `${result.role.replace("_", " ")} created successfully`,
    data: result,
  });
});

const getUsers = catchAsync(async (req: Request, res: Response) => {
  const filters = {
    searchTerm: req.query.searchTerm as string,
    role: req.query.role as any,
    status: req.query.status as any,
  };
  const options = {
    page: Number(req.query.page || 1),
    limit: Number(req.query.limit || 10),
    sortBy: req.query.sortBy as string,
    sortOrder: req.query.sortOrder as any,
  };

  const result = await UserService.getUsers(filters, options);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Users retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});

const getUserById = catchAsync(async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const result = await UserService.getUserById(id);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "User retrieved successfully",
    data: result,
  });
});

const updateUser = catchAsync(async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const oldUser = await UserService.getUserById(id);
  const result = await UserService.updateUser(id, req.body);

  // Determine audit log action
  let action = result.role === "AGENT" ? "AGENT_UPDATED" : "USER_UPDATED";
  if (req.body.status && req.body.status !== oldUser.status) {
    if (result.role === "AGENT") {
      action = req.body.status === "DISABLED" ? "AGENT_DISABLED" : "AGENT_ACTIVATED";
    } else {
      action = req.body.status === "DISABLED" ? "USER_DISABLED" : "USER_ACTIVATED";
    }
  }

  await logActivity(req, {
    action,
    module: "USER",
    metadata: { updatedUserId: id, previousStatus: oldUser.status, newStatus: result.status },
  });

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "User updated successfully",
    data: result,
  });
});

const resetUserPassword = catchAsync(async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const { password } = req.body;
  
  const targetUser = await UserService.getUserById(id);
  await UserService.resetUserPassword(id, password);

  const action = targetUser.role === "AGENT" ? "AGENT_UPDATED" : "USER_UPDATED"; // For audit action tracking
  await logActivity(req, {
    action,
    module: "USER",
    metadata: { targetUserId: id, note: "Password reset by Admin" },
  });

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "User password reset successfully",
  });
});

export const UserController = {
  createUser,
  getUsers,
  getUserById,
  updateUser,
  resetUserPassword,
};
