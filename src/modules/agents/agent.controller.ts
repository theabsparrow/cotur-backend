import { Request, Response } from "express";
import catchAsync from "../../utils/catchAsync";
import sendResponse from "../../utils/sendResponse";
import { AgentService } from "./agent.service";
import { logActivity } from "../../middlewares/audit.middleware";

const createAgent = catchAsync(async (req: Request, res: Response) => {
  const result = await AgentService.createAgent(req.body);

  // Log audit activity
  await logActivity(req, {
    action: "AGENT_CREATED",
    module: "AGENT",
    metadata: { agentId: result.id, email: result.email },
  });

  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: "Agent created successfully",
    data: result,
  });
});

const getAgents = catchAsync(async (req: Request, res: Response) => {
  const searchTerm = req.query.searchTerm as string;
  const options = {
    page: Number(req.query.page || 1),
    limit: Number(req.query.limit || 10),
    sortBy: req.query.sortBy as string,
    sortOrder: req.query.sortOrder as any,
  };

  const result = await AgentService.getAgents(searchTerm, options);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Agents retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});

const getAgentById = catchAsync(async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const result = await AgentService.getAgentById(id);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Agent retrieved successfully",
    data: result,
  });
});

const updateAgent = catchAsync(async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const oldAgent = await AgentService.getAgentById(id);
  const result = await AgentService.updateAgent(id, req.body);

  // Determine audit log action
  let action = "AGENT_UPDATED";
  if (req.body.status && req.body.status !== oldAgent.status) {
    action = req.body.status === "DISABLED" ? "AGENT_DISABLED" : "AGENT_ACTIVATED";
  }

  await logActivity(req, {
    action,
    module: "AGENT",
    metadata: { agentId: id, previousStatus: oldAgent.status, newStatus: result.status },
  });

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Agent updated successfully",
    data: result,
  });
});

const resetAgentPassword = catchAsync(async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const { password } = req.body;

  await AgentService.resetAgentPassword(id, password);

  await logActivity(req, {
    action: "AGENT_UPDATED",
    module: "AGENT",
    metadata: { agentId: id, note: "Password reset by Admin" },
  });

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Agent password reset successfully",
  });
});

const getAgentStats = catchAsync(async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const result = await AgentService.getAgentStats(id);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Agent statistics retrieved successfully",
    data: result,
  });
});

export const AgentController = {
  createAgent,
  getAgents,
  getAgentById,
  updateAgent,
  resetAgentPassword,
  getAgentStats,
};
