import { Request, Response } from "express";
import catchAsync from "../../utils/catchAsync";
import sendResponse from "../../utils/sendResponse";
import { CustomerHistoryService } from "./customerHistory.service";

const getCustomerHistory = catchAsync(async (req: Request, res: Response) => {
  const user = req.user!;
  const customerId = req.params.customerId as string;

  const result = await CustomerHistoryService.getCustomerHistory(user, customerId);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Customer modification history retrieved successfully",
    data: result,
  });
});

export const CustomerHistoryController = {
  getCustomerHistory,
};
