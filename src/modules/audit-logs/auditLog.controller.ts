import { Request, Response } from "express";
import catchAsync from "../../utils/catchAsync";
import sendResponse from "../../utils/sendResponse";
import { AuditLogService } from "./auditLog.service";

const getAuditLogs = catchAsync(async (req: Request, res: Response) => {
  const filters = {
    userId: req.query.userId as string,
    role: req.query.role as string,
    action: req.query.action as string,
    module: req.query.module as string,
    startDate: req.query.startDate ? new Date(req.query.startDate as string) : undefined,
    endDate: req.query.endDate ? new Date(req.query.endDate as string) : undefined,
    customerName: req.query.customerName as string,
    phoneNumber: req.query.phoneNumber as string,
    searchTerm: req.query.searchTerm as string,
  };

  const options = {
    page: Number(req.query.page || 1),
    limit: Number(req.query.limit || 10),
    sortBy: req.query.sortBy as string,
    sortOrder: req.query.sortOrder as any,
  };

  const result = await AuditLogService.getAuditLogs(filters, options);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Audit logs retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});

export const AuditLogController = {
  getAuditLogs,
};
