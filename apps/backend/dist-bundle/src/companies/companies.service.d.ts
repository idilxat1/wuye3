import { PrismaService } from "../prisma/prisma.service";
import { CreateCompanyDto } from "./dto/create-company.dto";
import { UpdateCompanyDto } from "./dto/update-company.dto";
import { QueryCompanyDto } from "./dto/query-company.dto";
export declare class CompaniesService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    create(dto: CreateCompanyDto): Promise<{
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
    }>;
    findAll(query: QueryCompanyDto): Promise<{
        data: {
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
        }[];
        meta: {
            total: number;
            page: number;
            size: number;
            totalPages: number;
        };
    }>;
    findOne(id: string): Promise<{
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
    }>;
    update(id: string, dto: UpdateCompanyDto): Promise<{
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
    }>;
    private ensureExists;
    private buildCreateData;
    private buildUpdateData;
    private handlePrismaError;
}
