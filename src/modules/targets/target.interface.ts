import { TargetPeriod, TargetType } from "@prisma/client";

export interface ITargetFilters {
  type?: TargetType;
  agentId?: string;
  period?: TargetPeriod;
}
