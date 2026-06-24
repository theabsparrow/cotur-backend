import { ErrorRequestHandler, NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";
import { env } from "../config/env";
import ApiError from "../utils/ApiError";

const globalErrorHandler: ErrorRequestHandler = (
  error: any,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  // Log the error to the console in development or if it's an internal server error (500)
  if (env.NODE_ENV === "development" || !error.statusCode || error.statusCode === 500) {
    console.error("💥 Error captured by Global Error Handler:", error);
  }

  let statusCode = 500;
  let message = "Internal Server Error";
  let errorSources: Array<{ path: string | number; message: string }> = [];

  // 1. Handle Zod validation errors
  if (error instanceof ZodError) {
    statusCode = 400;
    message = "Validation Error";
    errorSources = error.issues.map((issue) => {
      // Clean path: remove first segment if it is "body", "query", or "params"
      let pathSegments = issue.path.map((p) => String(p));
      if (pathSegments.length > 0 && ["body", "query", "params"].includes(pathSegments[0])) {
        pathSegments = pathSegments.slice(1);
      }
      const cleanPath = pathSegments.join(".");

      let issueMessage = issue.message;
      // Format default Zod "expected type, received undefined" or "required" errors to be user-friendly
      const issueAny = issue as any;
      if (issue.code === "invalid_type" && issueAny.received === "undefined") {
        if (issue.message.includes("expected") && issue.message.includes("received")) {
          const fieldName = cleanPath || "Request body";
          const capitalizedField = fieldName.charAt(0).toUpperCase() + fieldName.slice(1);
          issueMessage = `${capitalizedField} is required`;
        } else if (issue.message.toLowerCase() === "required") {
          const fieldName = cleanPath || "Request body";
          const capitalizedField = fieldName.charAt(0).toUpperCase() + fieldName.slice(1);
          issueMessage = `${capitalizedField} is required`;
        }
      }

      return {
        path: cleanPath,
        message: issueMessage,
      };
    });
  }
  // 2. Handle Custom ApiError
  else if (error instanceof ApiError) {
    statusCode = error.statusCode;
    message = error.message;
    errorSources = [
      {
        path: "",
        message: error.message,
      },
    ];
  }
  // 3. Handle JSON Parsing Syntax Errors (e.g. malformed JSON in request body)
  else if (error instanceof SyntaxError && "status" in error && "body" in error) {
    statusCode = 400;
    message = "Invalid JSON payload in request body";
    errorSources = [
      {
        path: "body",
        message: error.message || "Failed to parse JSON body",
      },
    ];
  }
  // 4. Handle JWT Token errors
  else if (error.name === "JsonWebTokenError") {
    statusCode = 401;
    message = "Invalid Token";
    errorSources = [
      {
        path: "authorization",
        message: error.message || "The provided authorization token is invalid",
      },
    ];
  } else if (error.name === "TokenExpiredError") {
    statusCode = 401;
    message = "Token Expired";
    errorSources = [
      {
        path: "authorization",
        message: "The authorization token has expired. Please log in again.",
      },
    ];
  }
  // 5. Handle Prisma Known Request Errors
  else if (error instanceof Prisma.PrismaClientKnownRequestError) {
    statusCode = 400;
    if (error.code === "P2002") {
      const target = (error.meta?.target as string[]) || [];
      message = `Duplicate key error: ${target.join(", ")} already exists`;
      errorSources = target.map((field) => ({
        path: field,
        message: `${field} must be unique`,
      }));
    } else if (error.code === "P2003") {
      const field = (error.meta?.field_name as string) || "";
      message = "Foreign key constraint violation";
      errorSources = [
        {
          path: field,
          message: `The referenced record for field '${field}' does not exist`,
        },
      ];
    } else if (error.code === "P2025") {
      statusCode = 404;
      message = "Record not found";
      errorSources = [
        {
          path: "",
          message: error.message || "The requested record could not be found",
        },
      ];
    } else {
      message = `Database Request Error (${error.code})`;
      errorSources = [
        {
          path: "",
          message: error.message,
        },
      ];
    }
  }
  // 6. Handle Prisma Validation Errors
  else if (error instanceof Prisma.PrismaClientValidationError) {
    statusCode = 400;
    message = "Database Validation Error";
    errorSources = [
      {
        path: "",
        message: "The request data does not match the database schema requirements",
      },
    ];
  }
  // 7. Handle Prisma Connection/Initialization Errors
  else if (error instanceof Prisma.PrismaClientInitializationError) {
    statusCode = 500;
    message = "Database Service Unavailable";
    errorSources = [
      {
        path: "",
        message: "Unable to establish connection to the database service",
      },
    ];
  }
  // 8. Handle generic JavaScript Error
  else if (error instanceof Error) {
    message = error.message;
    errorSources = [
      {
        path: "",
        message: error.message,
      },
    ];
  }

  // Send uniform error response structure
  res.status(statusCode).json({
    success: false,
    message,
    errorSources,
    stack: env.NODE_ENV === "development" ? error?.stack : undefined,
  });
};

export default globalErrorHandler;
