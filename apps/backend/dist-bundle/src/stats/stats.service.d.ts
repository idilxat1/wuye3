import { PrismaService } from "../prisma/prisma.service";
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
export declare class StatsService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    adminOverview(): Promise<{
        companies: {
            total: number;
            withParty: number;
            withoutParty: number;
            singleParty: number;
            jointParty: number;
            singlePartyMembers: number;
            jointPartyMembers: number;
            partyMembers: number;
        };
        communities: {
            total: number;
            totalHouses: number;
            actualHouses: number;
            parkingSpots: number;
            elevators: number;
            ebikeCharging: number;
            carCharging: number;
            ebikeCount: number;
            secondaryWaterCommunities: number;
            transferElectricityCommunities: number;
            ownersCommitteeCommunities: number;
            ownersCommitteePartyCommunities: number;
            ownersCommitteePartyMembers: number;
        };
        rectifications: Record<string, {
            count: number;
            amount?: number;
        }>;
        electricity: {
            amount: number;
            electricityUsed: number;
        };
        propertyFees: Record<string, {
            count: number;
            amount?: number;
        }>;
        charts: {
            communityIssueRanking: {
                communityId: string;
                name: string;
                issueCount: number;
            }[];
            issueTypeShare: {
                type: import("@prisma/client").$Enums.IssueType;
                count: number;
            }[];
            companyEfficiency: {
                companyId: string;
                name: string;
                passed: number;
                total: number;
                efficiency: number;
            }[];
        };
    }>;
    propertyOverview(companyId: string): Promise<{
        companies: {
            total: number;
            withParty: number;
            withoutParty: number;
            singleParty: number;
            jointParty: number;
            singlePartyMembers: number;
            jointPartyMembers: number;
            partyMembers: number;
        };
        communities: {
            total: number;
            totalHouses: number;
            actualHouses: number;
            parkingSpots: number;
            elevators: number;
            ebikeCharging: number;
            carCharging: number;
            ebikeCount: number;
            secondaryWaterCommunities: number;
            transferElectricityCommunities: number;
            ownersCommitteeCommunities: number;
            ownersCommitteePartyCommunities: number;
            ownersCommitteePartyMembers: number;
        };
        rectifications: Record<string, {
            count: number;
            amount?: number;
        }>;
        electricity: {
            amount: number;
            electricityUsed: number;
        };
        propertyFees: Record<string, {
            count: number;
            amount?: number;
        }>;
        charts: {
            communityIssueRanking: {
                communityId: string;
                name: string;
                issueCount: number;
            }[];
            issueTypeShare: {
                type: import("@prisma/client").$Enums.IssueType;
                count: number;
            }[];
            companyEfficiency: {
                companyId: string;
                name: string;
                passed: number;
                total: number;
                efficiency: number;
            }[];
        };
    }>;
    rectificationTrend(companyId?: string, range?: DateRange): Promise<Record<string, {
        count: number;
        amount?: number;
    }>>;
    rectificationOverview(companyId?: string, range?: DateRange): Promise<{
        rectifications: Record<string, {
            count: number;
            amount?: number;
        }>;
        charts: {
            communityIssueRanking: {
                communityId: string;
                name: string;
                issueCount: number;
            }[];
            issueTypeShare: {
                type: import("@prisma/client").$Enums.IssueType;
                count: number;
            }[];
            companyEfficiency: {
                companyId: string;
                name: string;
                passed: number;
                total: number;
                efficiency: number;
            }[];
        };
    }>;
    feeCollectionTrend(companyId?: string): Promise<Record<string, {
        count: number;
        amount?: number;
    }>>;
    getAlerts(companyId?: string): Promise<{
        total: number;
        alerts: AlertItem[];
    }>;
    private extractStatusMap;
    private computeCompanyStats;
    private computeCommunityStats;
    private mergeWhere;
    private addDays;
    private buildAlert;
    private computeChartData;
    private buildDateFilter;
}
export {};
