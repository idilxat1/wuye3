import { StatsService } from "./stats.service";
import { AuthUser } from "../auth/interfaces/auth-user.interface";
import { RectificationFilterDto } from "./dto/rectification-filter.dto";
export declare class StatsController {
    private readonly statsService;
    constructor(statsService: StatsService);
    admin(): Promise<{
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
    property(user: AuthUser): Promise<{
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
    rectifications(user: AuthUser): Promise<Record<string, {
        count: number;
        amount?: number;
    }>>;
    rectificationOverview(user: AuthUser, query: RectificationFilterDto): Promise<{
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
    fees(user: AuthUser): Promise<Record<string, {
        count: number;
        amount?: number;
    }>>;
    alerts(user: AuthUser): Promise<{
        total: number;
        alerts: {
            id: string;
            category: "RECTIFICATION" | "FEE";
            severity: "critical" | "warning";
            title: string;
            description: string;
            count: number;
            actionPath: string;
            samples: {
                id: string;
                name: string;
                dueDate?: string;
            }[];
        }[];
    }>;
    private ensureCompanyContext;
    private resolveDateRange;
}
