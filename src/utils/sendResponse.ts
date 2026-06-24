import { Response } from "express";

interface IResponseData<T> {
  statusCode: number;
  success: boolean;
  message?: string;
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  data?: T;
}

const sendResponse = <T>(res: Response, data: IResponseData<T>): void => {
  res.status(data.statusCode).json({
    success: data.success,
    message: data.message || "Request completed successfully",
    meta: data.meta,
    data: data.data,
  });
};

export default sendResponse;
