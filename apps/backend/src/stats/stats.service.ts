import { Injectable } from "@nestjs/common";
import { Prisma, PropertyBillStatus, RectificationStatus } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";

const ACTIVE_RECTIFICATION_STATUSES: RectificationStatus[] = [
  RectificationStatus.PENDING,
  RectificationStatus.ACCEPTED,
  RectificationStatus.REPORTED
];

type DateRange = {
  start?: Date;
  end?: Date;
};

type AlertSample = {
  id: string;
  name: string;
  dueDate?: string;
};

type AlertItem = {
  id: string;
  category: "RECTIFICATION" | "FEE";
  severity: "critical" | "warning";
  title: string;
  description: string;
  count: number;
  actionPath: string;
  samples: AlertSample[];
};

@Injectable()
export class StatsService {
  constructor(private readonly prisma: PrismaService) {}

  async adminOverview() {
    const [companyStats, communityStats, rectificationTotals, electricityTotals, feeTotals, chartData] =
      await Promise.all([
        this.computeCompanyStats(),
        this.computeCommunityStats(),
        this.prisma.rectificationNotice.groupBy({
          by: ["status"],
          _count: true
        }),
        this.prisma.electricityRecord.aggregate({
          _sum: { amount: true, electricityUsed: true }
        }),
        this.prisma.propertyBill.groupBy({
          by: ["status"],
          _count: true,
          _sum: { amount: true }
        }),
        this.computeChartData()
      ]);

    return {
      companies: companyStats,
      communities: communityStats,
      rectifications: this.extractStatusMap(rectificationTotals),
      electricity: {
        amount: electricityTotals._sum.amount ?? 0,
        electricityUsed: electricityTotals._sum.electricityUsed ?? 0
      },
      propertyFees: this.extractStatusMap(feeTotals),
      charts: chartData
    };
  }

  async propertyOverview(companyId: string) {
    const companyWhere: Prisma.CompanyWhereInput | undefined = companyId ? { id: companyId } : undefined;
    const [companyStats, communityStats, rectificationTotals, electricityTotals, feeTotals, chartData] =
      await Promise.all([
        this.computeCompanyStats(companyWhere),
        this.computeCommunityStats({ companyId }),
        this.prisma.rectificationNotice.groupBy({
          by: ["status"],
          where: { companyId },
          _count: true
        }),
        this.prisma.electricityRecord.aggregate({
          where: {
            merchant: { community: { companyId } }
          },
          _sum: { amount: true, electricityUsed: true }
        }),
        this.prisma.propertyBill.groupBy({
          by: ["status"],
          where: {
            rule: { community: { companyId } }
          },
          _count: true,
          _sum: { amount: true }
        }),
        this.computeChartData(companyId)
      ]);

    return {
      companies: companyStats,
      communities: communityStats,
      rectifications: this.extractStatusMap(rectificationTotals),
      electricity: {
        amount: electricityTotals._sum.amount ?? 0,
        electricityUsed: electricityTotals._sum.electricityUsed ?? 0
      },
      propertyFees: this.extractStatusMap(feeTotals),
      charts: chartData
    };
  }

  async rectificationTrend(companyId?: string, range?: DateRange) {
    const dateFilter = this.buildDateFilter(range);
    const where: Prisma.RectificationNoticeWhereInput | undefined =
      companyId || dateFilter
        ? {
            ...(companyId ? { companyId } : {}),
            ...(dateFilter ? { createdAt: dateFilter } : {})
          }
        : undefined;
    const records = await this.prisma.rectificationNotice.groupBy({
      by: ["status"],
      _count: true,
      where
    });
    return this.extractStatusMap(records);
  }

  async rectificationOverview(companyId?: string, range?: DateRange) {
    const [rectifications, charts] = await Promise.all([
      this.rectificationTrend(companyId, range),
      this.computeChartData(companyId, range)
    ]);
    return { rectifications, charts };
  }

  async feeCollectionTrend(companyId?: string) {
    const records = await this.prisma.propertyBill.groupBy({
      by: ["status"],
      _count: true,
      _sum: { amount: true },
      where: companyId ? { rule: { community: { companyId } } } : undefined
    });
    return this.extractStatusMap(records);
  }

  async getAlerts(companyId?: string) {
    const now = new Date();
    const dueSoonThreshold = this.addDays(now, 3);

    const [activeRectifications, feeBills] = await Promise.all([
      this.prisma.rectificationNotice.findMany({
        where: {
          ...(companyId ? { companyId } : {}),
          status: { in: ACTIVE_RECTIFICATION_STATUSES }
        },
        select: {
          id: true,
          issueDate: true,
          deadlineDays: true,
          community: { select: { name: true } }
        }
      }),
      this.prisma.propertyBill.findMany({
        where: {
          status: { in: [PropertyBillStatus.PENDING, PropertyBillStatus.OVERDUE] },
          ...(companyId ? { rule: { community: { companyId } } } : {})
        },
        select: {
          id: true,
          status: true,
          endDate: true,
          houseNumber: true,
          rule: { select: { community: { select: { name: true } } } }
        }
      })
    ]);

    const overdueRectifications: AlertSample[] = [];
    const upcomingRectifications: AlertSample[] = [];
    activeRectifications.forEach((notice) => {
      const dueDate = this.addDays(notice.issueDate, notice.deadlineDays ?? 0);
      const item: AlertSample = {
        id: notice.id,
        name: notice.community?.name ?? "未命名小区",
        dueDate: dueDate.toISOString()
      };
      if (dueDate.getTime() < now.getTime()) {
        overdueRectifications.push(item);
      } else if (dueDate.getTime() <= dueSoonThreshold.getTime()) {
        upcomingRectifications.push(item);
      }
    });

    const overdueBills: AlertSample[] = [];
    const upcomingBills: AlertSample[] = [];
    feeBills.forEach((bill) => {
      if (!bill.endDate) return;
      const dueDate = new Date(bill.endDate);
      const item: AlertSample = {
        id: bill.id,
        name: `${bill.rule.community.name ?? "未命名小区"} · ${bill.houseNumber}`,
        dueDate: dueDate.toISOString()
      };
      if (bill.status === PropertyBillStatus.OVERDUE || dueDate.getTime() < now.getTime()) {
        overdueBills.push(item);
      } else if (bill.status === PropertyBillStatus.PENDING && dueDate.getTime() <= dueSoonThreshold.getTime()) {
        upcomingBills.push(item);
      }
    });

    const alerts: AlertItem[] = [];
    if (overdueRectifications.length) {
      alerts.push(
        this.buildAlert({
          id: "rectification-overdue",
          category: "RECTIFICATION",
          severity: "critical",
          count: overdueRectifications.length,
          title: `${overdueRectifications.length} 个整改通知已逾期`,
          description: "请尽快督促物业完成整改并更新处理结果。",
          samples: overdueRectifications,
          actionPath: "/rectifications"
        })
      );
    }
    if (upcomingRectifications.length) {
      alerts.push(
        this.buildAlert({
          id: "rectification-due-soon",
          category: "RECTIFICATION",
          severity: "warning",
          count: upcomingRectifications.length,
          title: `${upcomingRectifications.length} 个整改即将到期`,
          description: "关注这些整改单，避免超期导致考核扣分。",
          samples: upcomingRectifications,
          actionPath: "/rectifications"
        })
      );
    }
    if (overdueBills.length) {
      alerts.push(
        this.buildAlert({
          id: "fee-overdue",
          category: "FEE",
          severity: "critical",
          count: overdueBills.length,
          title: `${overdueBills.length} 笔物业费已逾期`,
          description: "存在已逾期未缴的物业费账单，请尽快催缴或处理。",
          samples: overdueBills,
          actionPath: "/fees"
        })
      );
    }
    if (upcomingBills.length) {
      alerts.push(
        this.buildAlert({
          id: "fee-due-soon",
          category: "FEE",
          severity: "warning",
          count: upcomingBills.length,
          title: `${upcomingBills.length} 笔物业费即将到期`,
          description: "提前沟通业主，避免形成新的逾期账单。",
          samples: upcomingBills,
          actionPath: "/fees"
        })
      );
    }

    return {
      total: alerts.reduce((sum, item) => sum + item.count, 0),
      alerts
    };
  }

  private extractStatusMap<T extends { status: string; _count: number; _sum?: { amount?: number | null } }>(items: T[]) {
    const map: Record<string, { count: number; amount?: number }> = {};
    items.forEach((item) => {
      const amount = item._sum?.amount;
      map[item.status] = {
        count: item._count,
        ...(amount !== undefined && amount !== null ? { amount } : {})
      };
    });
    return map;
  }

  private async computeCompanyStats(where?: Prisma.CompanyWhereInput) {
    const [grouped, total] = await Promise.all([
      this.prisma.company.groupBy({
        by: ["hasParty", "partyType"],
        where,
        _count: true,
        _sum: { partyMemberCount: true }
      }),
      this.prisma.company.count({ where })
    ]);

    const countBy = (predicate: (item: typeof grouped[number]) => boolean) =>
      grouped.filter(predicate).reduce((sum, item) => sum + item._count, 0);
    const sumMembersBy = (predicate: (item: typeof grouped[number]) => boolean) =>
      grouped.filter(predicate).reduce((sum, item) => sum + (item._sum?.partyMemberCount ?? 0), 0);

    const withParty = countBy((item) => item.hasParty);
    const singleParty = countBy((item) => item.partyType === "SINGLE");
    const jointParty = countBy((item) => item.partyType === "JOINT");

    const singlePartyMembers = sumMembersBy((item) => item.partyType === "SINGLE");
    const jointPartyMembers = sumMembersBy((item) => item.partyType === "JOINT");
    const partyMembers = sumMembersBy((item) => item.hasParty);

    return {
      total,
      withParty,
      withoutParty: Math.max(total - withParty, 0),
      singleParty,
      jointParty,
      singlePartyMembers,
      jointPartyMembers,
      partyMembers
    };
  }

  private async computeCommunityStats(where?: Prisma.CommunityWhereInput) {
    const [aggregates, secondaryWaterCount, transferElectricityCount, ownersCommitteeCount, ownersCommitteePartyCount] =
      await Promise.all([
        this.prisma.community.aggregate({
          where,
          _count: true,
          _sum: {
            totalHouses: true,
            actualHouses: true,
            parkingSpots: true,
            elevators: true,
            ebikeCharging: true,
            carCharging: true,
            ebikeCount: true,
            ownersCommitteePartyMembers: true
          }
        }),
        this.prisma.community.count({
          where: this.mergeWhere(where, { hasSecondaryWaterSupply: true })
        }),
        this.prisma.community.count({
          where: this.mergeWhere(where, { isTransferElectricity: true })
        }),
        this.prisma.community.count({
          where: this.mergeWhere(where, { hasOwnersCommittee: true })
        }),
        this.prisma.community.count({
          where: this.mergeWhere(where, { ownersCommitteeHasParty: true })
        })
      ]);

    return {
      total: aggregates._count,
      totalHouses: aggregates._sum.totalHouses ?? 0,
      actualHouses: aggregates._sum.actualHouses ?? 0,
      parkingSpots: aggregates._sum.parkingSpots ?? 0,
      elevators: aggregates._sum.elevators ?? 0,
      ebikeCharging: aggregates._sum.ebikeCharging ?? 0,
      carCharging: aggregates._sum.carCharging ?? 0,
      ebikeCount: aggregates._sum.ebikeCount ?? 0,
      secondaryWaterCommunities: secondaryWaterCount,
      transferElectricityCommunities: transferElectricityCount,
      ownersCommitteeCommunities: ownersCommitteeCount,
      ownersCommitteePartyCommunities: ownersCommitteePartyCount,
      ownersCommitteePartyMembers: aggregates._sum.ownersCommitteePartyMembers ?? 0
    };
  }

  private mergeWhere(
    base?: Prisma.CommunityWhereInput,
    extra?: Prisma.CommunityWhereInput
  ): Prisma.CommunityWhereInput | undefined {
    if (base && extra) {
      return { AND: [base, extra] };
    }
    return base ?? extra ?? undefined;
  }

  private addDays(date: Date, days: number) {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
  }

  private buildAlert(alert: AlertItem): AlertItem {
    return {
      ...alert,
      samples: alert.samples.slice(0, 5)
    };
  }

  private async computeChartData(companyId?: string, range?: DateRange) {
    const dateFilter = this.buildDateFilter(range);
    const noticeWhere: Prisma.RectificationNoticeWhereInput | undefined =
      companyId || dateFilter
        ? {
            ...(companyId ? { companyId } : {}),
            ...(dateFilter ? { createdAt: dateFilter } : {})
          }
        : undefined;
    const issueWhere: Prisma.RectificationIssueWhereInput | undefined =
      companyId || dateFilter
        ? {
            notice: {
              ...(companyId ? { companyId } : {}),
              ...(dateFilter ? { createdAt: dateFilter } : {})
            }
          }
        : undefined;

    const [notices, issueTypes, companyStatusCounts] = await Promise.all([
      this.prisma.rectificationNotice.findMany({
        where: noticeWhere,
        select: {
          communityId: true,
          community: { select: { name: true } },
          _count: { select: { issues: true } }
        }
      }),
      this.prisma.rectificationIssue.groupBy({
        by: ["type"],
        where: issueWhere,
        _count: { _all: true }
      }),
      this.prisma.rectificationNotice.groupBy({
        by: ["companyId", "status"],
        where: noticeWhere,
        _count: { _all: true }
      })
    ]);

    const communityIssueMap = new Map<
      string,
      { communityId: string; name: string; issueCount: number }
    >();
    notices.forEach((notice) => {
      if (!notice.communityId) return;
      const existing = communityIssueMap.get(notice.communityId);
      const issues = notice._count.issues;
      if (existing) {
        existing.issueCount += issues;
      } else {
        communityIssueMap.set(notice.communityId, {
          communityId: notice.communityId,
          name: notice.community?.name ?? "未命名小区",
          issueCount: issues
        });
      }
    });

    const communityIssueRanking = Array.from(communityIssueMap.values())
      .sort((a, b) => b.issueCount - a.issueCount)
      .slice(0, 5);

    const issueTypeShare = issueTypes
      .map((item) => ({
        type: item.type,
        count: item._count._all
      }))
      .sort((a, b) => b.count - a.count);

    const companyStatsMap = new Map<
      string,
      {
        companyId: string;
        total: number;
        passed: number;
        statusCounts: Record<string, number>;
      }
    >();

    companyStatusCounts.forEach((item) => {
      const record =
        companyStatsMap.get(item.companyId) ??
        companyStatsMap
          .set(item.companyId, { companyId: item.companyId, total: 0, passed: 0, statusCounts: {} })
          .get(item.companyId)!;
      record.total += item._count._all;
      record.statusCounts[item.status] = item._count._all;
      if (item.status === RectificationStatus.PASSED) {
        record.passed += item._count._all;
      }
    });

    const companyIds = Array.from(companyStatsMap.keys());
    const companies =
      companyIds.length > 0
        ? await this.prisma.company.findMany({
            where: { id: { in: companyIds } },
            select: { id: true, name: true }
          })
        : [];
    const companyNameMap = new Map(companies.map((c) => [c.id, c.name]));

    const companyEfficiency = Array.from(companyStatsMap.values())
      .map((item) => ({
        companyId: item.companyId,
        name: companyNameMap.get(item.companyId) ?? "未命名企业",
        passed: item.passed,
        total: item.total,
        efficiency: item.total > 0 ? item.passed / item.total : 0
      }))
      .sort((a, b) => b.efficiency - a.efficiency)
      .slice(0, companyId ? 1 : 5);

    return {
      communityIssueRanking,
      issueTypeShare,
      companyEfficiency
    };
  }

  private buildDateFilter(range?: DateRange): Prisma.DateTimeFilter | undefined {
    if (!range?.start && !range?.end) {
      return undefined;
    }
    return {
      ...(range.start ? { gte: range.start } : {}),
      ...(range.end ? { lte: range.end } : {})
    };
  }
}
