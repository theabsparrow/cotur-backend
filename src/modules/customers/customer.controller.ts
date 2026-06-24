import { Request, Response } from "express";
import catchAsync from "../../utils/catchAsync";
import sendResponse from "../../utils/sendResponse";
import { CustomerService } from "./customer.service";
import { logActivity } from "../../middlewares/audit.middleware";

const sendOtp = catchAsync(async (req: Request, res: Response) => {
  const { phoneNumber } = req.body;

  await CustomerService.sendOtp(phoneNumber);

  // Log OTP Sent activity
  await logActivity(req, {
    action: "OTP_SENT",
    module: "CUSTOMER",
    metadata: { phoneNumber, purpose: "Customer Verification" },
  });

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Verification OTP sent successfully via SMS",
  });
});

const verifyAndCreateCustomer = catchAsync(async (req: Request, res: Response) => {
  const { name, phoneNumber, location, interestedProduct, code } = req.body;
  const agentId = req.user!.userId;

  const result = await CustomerService.verifyAndCreateCustomer(
    agentId,
    { name, phoneNumber, location, interestedProduct },
    code
  );

  // Log OTP Verified & Customer Created
  await logActivity(req, {
    action: "OTP_VERIFIED",
    module: "CUSTOMER",
    metadata: { phoneNumber, purpose: "Customer Verification" },
  });

  await logActivity(req, {
    action: "CUSTOMER_CREATED",
    module: "CUSTOMER",
    metadata: { customerId: result.id, name, phoneNumber },
  });

  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: "Customer verified and created successfully",
    data: result,
  });
});

const getCustomers = catchAsync(async (req: Request, res: Response) => {
  const user = req.user!;
  
  const filters = {
    name: req.query.name as string,
    phoneNumber: req.query.phoneNumber as string,
    interestedProduct: req.query.interestedProduct as string,
    collectedById: req.query.collectedById as string,
    location: req.query.location as string,
    verificationStatus: req.query.verificationStatus as any,
    startDate: req.query.startDate ? new Date(req.query.startDate as string) : undefined,
    endDate: req.query.endDate ? new Date(req.query.endDate as string) : undefined,
    searchTerm: req.query.searchTerm as string,
  };

  const options = {
    page: Number(req.query.page || 1),
    limit: Number(req.query.limit || 10),
    sortBy: req.query.sortBy as string,
    sortOrder: req.query.sortOrder as any,
  };

  const result = await CustomerService.getCustomers(user, filters, options);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Customers retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});

const getCustomerById = catchAsync(async (req: Request, res: Response) => {
  const user = req.user!;
  const id = req.params.id as string;

  const result = await CustomerService.getCustomerById(user, id);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Customer retrieved successfully",
    data: result,
  });
});

const updateCustomer = catchAsync(async (req: Request, res: Response) => {
  const user = req.user!;
  const id = req.params.id as string;

  const result = await CustomerService.updateCustomer(user.userId, user, id, req.body);

  // Log Update Activity
  await logActivity(req, {
    action: "CUSTOMER_UPDATED",
    module: "CUSTOMER",
    metadata: { customerId: id, updatedFields: Object.keys(req.body) },
  });

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Customer updated successfully",
    data: result,
  });
});

const deleteCustomer = catchAsync(async (req: Request, res: Response) => {
  const user = req.user!;
  const id = req.params.id as string;

  await CustomerService.deleteCustomer(user, id);

  // Log Delete Activity
  await logActivity(req, {
    action: "CUSTOMER_DELETED",
    module: "CUSTOMER",
    metadata: { customerId: id },
  });

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Customer deleted successfully (soft-delete)",
  });
});

export const CustomerController = {
  sendOtp,
  verifyAndCreateCustomer,
  getCustomers,
  getCustomerById,
  updateCustomer,
  deleteCustomer,
};
