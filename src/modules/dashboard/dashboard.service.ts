import { Role, UserStatus, VerificationStatus } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { AgentService } from "../agents/agent.service";

export class DashboardService {
  /**
   * Generates admin dashboard metrics and aggregate charts.
   */
  public static async getAdminDashboard() {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);

    // 1. Core Counts
    const totalCustomers = await prisma.customer.count({
      where: { isDeleted: false },
    });

    const totalVerifiedCustomers = await prisma.customer.count({
      where: { verificationStatus: VerificationStatus.VERIFIED, isDeleted: false },
    });

    const totalAgents = await prisma.user.count({
      where: { role: Role.AGENT },
    });

    const activeAgents = await prisma.user.count({
      where: { role: Role.AGENT, status: UserStatus.ACTIVE },
    });

    const todayCollection = await prisma.customer.count({
      where: {
        isDeleted: false,
        verificationStatus: VerificationStatus.VERIFIED,
        collectionDate: { gte: todayStart },
      },
    });

    const monthlyCollection = await prisma.customer.count({
      where: {
        isDeleted: false,
        verificationStatus: VerificationStatus.VERIFIED,
        collectionDate: { gte: monthStart },
      },
    });

    // 2. Collections by Location
    const collectionsByLocationRaw = await prisma.customer.groupBy({
      by: ["location"],
      where: { isDeleted: false, verificationStatus: VerificationStatus.VERIFIED },
      _count: { id: true },
    });
    const collectionsByLocation = collectionsByLocationRaw.map((item) => ({
      location: item.location,
      count: item._count.id,
    }));

    // 3. Collections by Interested Product
    const collectionsByProductRaw = await prisma.customer.groupBy({
      by: ["interestedProduct"],
      where: { isDeleted: false, verificationStatus: VerificationStatus.VERIFIED },
      _count: { id: true },
    });
    const collectionsByInterestedProduct = collectionsByProductRaw.map((item) => ({
      product: item.interestedProduct,
      count: item._count.id,
    }));

    // 4. Collections by Agent
    const collectionsByAgentRaw = await prisma.customer.groupBy({
      by: ["collectedById"],
      where: { isDeleted: false, verificationStatus: VerificationStatus.VERIFIED },
      _count: { id: true },
    });

    // Resolve Agent Names
    const agentsList = await prisma.user.findMany({
      where: { role: Role.AGENT },
      select: { id: true, fullName: true },
    });
    const agentMap = new Map(agentsList.map((a) => [a.id, a.fullName]));

    const collectionsByAgent = collectionsByAgentRaw.map((item) => ({
      agentId: item.collectedById,
      agentName: agentMap.get(item.collectedById) || "Unknown Agent",
      count: item._count.id,
    }));

    // 5. Top Performing Agents
    const topPerformingAgents = [...collectionsByAgent]
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // 6. Daily Collection Trend (Past 7 Days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const dailyTrendRaw = await prisma.customer.findMany({
      where: {
        isDeleted: false,
        verificationStatus: VerificationStatus.VERIFIED,
        collectionDate: { gte: sevenDaysAgo },
      },
      select: { collectionDate: true },
    });

    // Group daily trend in JS for clean date keys
    const dailyMap: Record<string, number> = {};
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateString = d.toISOString().split("T")[0];
      dailyMap[dateString] = 0;
    }

    dailyTrendRaw.forEach((c) => {
      const dateString = c.collectionDate.toISOString().split("T")[0];
      if (dailyMap[dateString] !== undefined) {
        dailyMap[dateString]++;
      }
    });

    const dailyCollectionTrend = Object.keys(dailyMap)
      .map((date) => ({ date, count: dailyMap[date] }))
      .sort((a, b) => a.date.localeCompare(b.date));

    // 7. Monthly Collection Trend (Past 6 Months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);

    const monthlyTrendRaw = await prisma.customer.findMany({
      where: {
        isDeleted: false,
        verificationStatus: VerificationStatus.VERIFIED,
        collectionDate: { gte: sixMonthsAgo },
      },
      select: { collectionDate: true },
    });

    const monthlyMap: Record<string, number> = {};
    for (let i = 0; i < 6; i++) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      monthlyMap[key] = 0;
    }

    monthlyTrendRaw.forEach((c) => {
      const d = c.collectionDate;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      if (monthlyMap[key] !== undefined) {
        monthlyMap[key]++;
      }
    });

    const monthlyCollectionTrend = Object.keys(monthlyMap)
      .map((month) => ({ month, count: monthlyMap[month] }))
      .sort((a, b) => a.month.localeCompare(b.month));

    return {
      overview: {
        totalCustomers,
        totalVerifiedCustomers,
        totalAgents,
        activeAgents,
        todayCollection,
        monthlyCollection,
      },
      analytics: {
        collectionsByLocation,
        collectionsByInterestedProduct,
        collectionsByAgent,
        topPerformingAgents,
        dailyCollectionTrend,
        monthlyCollectionTrend,
      },
    };
  }

  /**
   * Generates agent dashboard metrics.
   */
  public static async getAgentDashboard(agentId: string) {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);

    // 1. Collections today and this month
    const todayCollection = await prisma.customer.count({
      where: {
        collectedById: agentId,
        verificationStatus: VerificationStatus.VERIFIED,
        isDeleted: false,
        collectionDate: { gte: todayStart },
      },
    });

    const monthlyCollection = await prisma.customer.count({
      where: {
        collectedById: agentId,
        verificationStatus: VerificationStatus.VERIFIED,
        isDeleted: false,
        collectionDate: { gte: monthStart },
      },
    });

    // 2. Targets & achievement rates
    const stats = await AgentService.getAgentStats(agentId);

    // 3. Recent Collections (last 5 records)
    const recentCollections = await prisma.customer.findMany({
      where: { collectedById: agentId, isDeleted: false },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        name: true,
        phoneNumber: true,
        location: true,
        interestedProduct: true,
        verificationStatus: true,
        collectionDate: true,
      },
    });

    return {
      todayCollection,
      monthlyCollection,
      targets: stats.targets,
      recentCollections,
    };
  }
}
