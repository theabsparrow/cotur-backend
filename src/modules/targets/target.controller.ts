import { Request, Response } from "express";
import catchAsync from "../../utils/catchAsync";
import sendResponse from "../../utils/sendResponse";
import { TargetService } from "./target.service";
import { logActivity } from "../../middlewares/audit.middleware";

const createTarget = catchAsync(async (req: Request, res: Response) => {
  const result = await TargetService.createTarget(req.body);

  // Log audit
  await logActivity(req, {
    action: "TARGET_CREATED",
    module: "TARGET",
    metadata: { targetId: result.id, type: result.type, count: result.targetCount, period: result.period },
  });

  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: "Target configured successfully",
    data: result,
  });
});

const getTargets = catchAsync(async (req: Request, res: Response) => {
  const filters = {
    type: req.query.type as any,
    agentId: req.query.agentId as string,
    period: req.query.period as any,
  };
  const options = {
    page: Number(req.query.page || 1),
    limit: Number(req.query.limit || 10),
    sortBy: req.query.sortBy as string,
    sortOrder: req.query.sortOrder as any,
  };

  const result = await TargetService.getTargets(filters, options);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Targets retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});

const getTargetById = catchAsync(async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const result = await TargetService.getTargetById(id);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Target retrieved successfully",
    data: result,
  });
});

const updateTarget = catchAsync(async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const result = await TargetService.updateTarget(id, req.body);

  // Log update activity
  await logActivity(req, {
    action: "TARGET_UPDATED",
    module: "TARGET",
    metadata: { targetId: id, updatedFields: Object.keys(req.body) },
  });

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Target updated successfully",
    data: result,
  });
});

const deleteTarget = catchAsync(async (req: Request, res: Response) => {
  const id = req.params.id as string;
  await TargetService.deleteTarget(id);

  // Log deletion activity
  await logActivity(req, {
    action: "TARGET_DELETED",
    module: "TARGET",
    metadata: { targetId: id },
  });

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Target deleted successfully",
  });
});

export const TargetController = {
  createTarget,
  getTargets,
  getTargetById,
  updateTarget,
  deleteTarget,
};
