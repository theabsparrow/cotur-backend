export interface IAgentStats {
  agentId: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  status: string;
  totalCollected: number;
  totalVerified: number;
  totalPending: number;
  targets: {
    period: string;
    targetCount: number;
    achievedCount: number;
    remainingCount: number;
    achievementPercentage: number;
  }[];
}
