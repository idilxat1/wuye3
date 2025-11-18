import { CompaniesService } from "./companies.service";
import { CreateCompanyDto } from "./dto/create-company.dto";
import { UpdateCompanyDto } from "./dto/update-company.dto";
import { QueryCompanyDto } from "./dto/query-company.dto";
import { AuthUser } from "../auth/interfaces/auth-user.interface";
import { LogsService } from "../logs/logs.service";
export declare class CompaniesController {
    private readonly companiesService;
    private readonly logsService;
    constructor(companiesService: CompaniesService, logsService: LogsService);
    create(user: AuthUser, dto: CreateCompanyDto): Promise<{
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
    update(user: AuthUser, id: string, dto: UpdateCompanyDto): Promise<{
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
}
