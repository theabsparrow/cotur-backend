import { Request, Response } from "express";
import catchAsync from "../../utils/catchAsync";
import sendResponse from "../../utils/sendResponse";
import { DashboardService } from "./dashboard.service";
import ApiError from "../../utils/ApiError";

const getAdminDashboard = catchAsync(async (req: Request, res: Response) => {
  const result = await DashboardService.getAdminDashboard();

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Admin dashboard metrics retrieved successfully",
    data: result,
  });
});

const getAgentDashboard = catchAsync(async (req: Request, res: Response) => {
  const agentId = req.user!.userId;
  const result = await DashboardService.getAgentDashboard(agentId);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Agent dashboard metrics retrieved successfully",
    data: result,
  });
});

export const DashboardController = {
  getAdminDashboard,
  getAgentDashboard,
};
