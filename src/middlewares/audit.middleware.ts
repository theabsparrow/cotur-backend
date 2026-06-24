import { Request } from "express";
import { prisma } from "../config/prisma";

export interface IAuditLogInput {
  userId?: string;
  userName?: string;
  role?: string;
  action: string;
  module: string;
  metadata?: Record<string, any>;
}

/**
 * Creates an audit log entry in the database.
 * Automatically extracts IP and User-Agent from the request, 
 * and merges request session user details if not explicitly provided.
 */
export const logActivity = async (req: Request, data: IAuditLogInput): Promise<void> => {
  try {
    const ipAddress = (req.headers["x-forwarded-for"] as string) || req.socket.remoteAddress || "0.0.0.0";
    const userAgent = req.headers["user-agent"] || "unknown";

    const finalUserId = data.userId || req.user?.userId || null;
    let finalUserName = data.userName || null;
    let finalRole = data.role || req.user?.role || null;

    // Fetch user details if not provided to save full audit state
    if (finalUserId && (!finalUserName || !finalRole)) {
      const user = await prisma.user.findUnique({
        where: { id: finalUserId },
        select: { fullName: true, role: true },
      });
      if (user) {
        finalUserName = finalUserName || user.fullName;
        finalRole = finalRole || user.role;
      }
    }

    // Write to audit log database (Immutable - no updates or deletes)
    await prisma.auditLog.create({
      data: {
        userId: finalUserId,
        userName: finalUserName,
        role: finalRole,
        action: data.action,
        module: data.module,
        ipAddress,
        userAgent,
        metadata: data.metadata || {},
      },
    });
  } catch (error) {
    // Avoid crashing primary requests if audit logging fails, but log the error
    console.error("[Audit Log Error] Failed to create audit log:", error);
  }
};
