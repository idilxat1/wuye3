import { Prisma, UserRole } from "@prisma/client";
import ExcelJS from "exceljs";
import { PrismaService } from "../prisma/prisma.service";
import { CreateRectificationDto } from "./dto/create-rectification.dto";
import { UpdateRectificationStatusDto } from "./dto/update-rectification-status.dto";
import { ReportRectificationDto } from "./dto/report-rectification.dto";
import { QueryRectificationDto } from "./dto/query-rectification.dto";
export declare class RectificationsService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    create(dto: CreateRectificationDto): Promise<{
        issues: {
            content: string;
            id: string;
            type: import("@prisma/client").$Enums.IssueType;
            attachments: Prisma.JsonValue | null;
            rectificationMeasure: string | null;
            noticeId: string;
        }[];
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        companyId: string;
        status: import("@prisma/client").$Enums.RectificationStatus;
        issueDate: Date;
        deadlineDays: number;
        rejectReason: string | null;
        acceptedAt: Date | null;
        reportedAt: Date | null;
        reviewedAt: Date | null;
        communityId: string;
    }>;
    findAll(query: QueryRectificationDto, role: UserRole, currentCompanyId?: string): Promise<{
        data: ({
            company: {
                name: string;
                legalPerson: string;
                legalPhone: string;
                leader: string;
                leaderPhone: string;
                unifiedCode: string;
                hasParty: boolean;
                partyType: import("@prisma/client").$Enums.PartyType | null;
                partyMemberCount: number;
                id: string;
                createdAt: Date;
                updatedAt: Date;
            };
            community: {
                name: string;
                id: string;
                createdAt: Date;
                updatedAt: Date;
                totalHouses: number;
                actualHouses: number;
                parkingSpots: number;
                buildingCount: number;
                elevators: number;
                ebikeCharging: number;
                carCharging: number;
                ebikeCount: number;
                landArea: number | null;
                buildingArea: number | null;
                residentialArea: number | null;
                commercialArea: number | null;
                hasSecondaryWaterSupply: boolean;
                isTransferElectricity: boolean;
                hasOwnersCommittee: boolean;
                ownersCommitteeMembers: number;
                ownersCommitteeHasParty: boolean;
                ownersCommitteePartyMembers: number;
                address: string | null;
                latitude: number | null;
                longitude: number | null;
                companyId: string;
            };
            issues: {
                content: string;
                id: string;
                type: import("@prisma/client").$Enums.IssueType;
                attachments: Prisma.JsonValue | null;
                rectificationMeasure: string | null;
                noticeId: string;
            }[];
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            companyId: string;
            status: import("@prisma/client").$Enums.RectificationStatus;
            issueDate: Date;
            deadlineDays: number;
            rejectReason: string | null;
            acceptedAt: Date | null;
            reportedAt: Date | null;
            reviewedAt: Date | null;
            communityId: string;
        })[];
        meta: {
            total: number;
            page: number;
            size: number;
            totalPages: number;
        };
    }>;
    exportList(query: QueryRectificationDto, role: UserRole, currentCompanyId?: string): Promise<{
        buffer: ExcelJS.Buffer;
        filename: string;
    }>;
    findOne(id: string, role: UserRole, currentCompanyId?: string): Promise<{
        company: {
            name: string;
            legalPerson: string;
            legalPhone: string;
            leader: string;
            leaderPhone: string;
            unifiedCode: string;
            hasParty: boolean;
            partyType: import("@prisma/client").$Enums.PartyType | null;
            partyMemberCount: number;
            id: string;
            createdAt: Date;
            updatedAt: Date;
        };
        community: {
            name: string;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            totalHouses: number;
            actualHouses: number;
            parkingSpots: number;
            buildingCount: number;
            elevators: number;
            ebikeCharging: number;
            carCharging: number;
            ebikeCount: number;
            landArea: number | null;
            buildingArea: number | null;
            residentialArea: number | null;
            commercialArea: number | null;
            hasSecondaryWaterSupply: boolean;
            isTransferElectricity: boolean;
            hasOwnersCommittee: boolean;
            ownersCommitteeMembers: number;
            ownersCommitteeHasParty: boolean;
            ownersCommitteePartyMembers: number;
            address: string | null;
            latitude: number | null;
            longitude: number | null;
            companyId: string;
        };
        issues: {
            content: string;
            id: string;
            type: import("@prisma/client").$Enums.IssueType;
            attachments: Prisma.JsonValue | null;
            rectificationMeasure: string | null;
            noticeId: string;
        }[];
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        companyId: string;
        status: import("@prisma/client").$Enums.RectificationStatus;
        issueDate: Date;
        deadlineDays: number;
        rejectReason: string | null;
        acceptedAt: Date | null;
        reportedAt: Date | null;
        reviewedAt: Date | null;
        communityId: string;
    }>;
    accept(id: string, role: UserRole, currentCompanyId?: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        companyId: string;
        status: import("@prisma/client").$Enums.RectificationStatus;
        issueDate: Date;
        deadlineDays: number;
        rejectReason: string | null;
        acceptedAt: Date | null;
        reportedAt: Date | null;
        reviewedAt: Date | null;
        communityId: string;
    }>;
    report(id: string, dto: ReportRectificationDto, role: UserRole, currentCompanyId?: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        companyId: string;
        status: import("@prisma/client").$Enums.RectificationStatus;
        issueDate: Date;
        deadlineDays: number;
        rejectReason: string | null;
        acceptedAt: Date | null;
        reportedAt: Date | null;
        reviewedAt: Date | null;
        communityId: string;
    }>;
    review(id: string, dto: UpdateRectificationStatusDto, role: UserRole): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        companyId: string;
        status: import("@prisma/client").$Enums.RectificationStatus;
        issueDate: Date;
        deadlineDays: number;
        rejectReason: string | null;
        acceptedAt: Date | null;
        reportedAt: Date | null;
        reviewedAt: Date | null;
        communityId: string;
    }>;
    export(id: string, role: UserRole, currentCompanyId?: string): Promise<{
        filename: string;
        buffer: Buffer<ArrayBufferLike>;
    }>;
    private ensureNoticeOwnedByCompany;
    private ensureCompanyCommunityRelation;
    private buildDocument;
    private mapIssueType;
    private buildRectificationWhere;
}
