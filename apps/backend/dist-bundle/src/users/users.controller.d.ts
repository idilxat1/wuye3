import { UsersService } from "./users.service";
import { CreateUserDto } from "./dto/create-user.dto";
import { UpdateUserDto } from "./dto/update-user.dto";
import { QueryUserDto } from "./dto/query-user.dto";
import { UpdateUserStatusDto } from "./dto/update-user-status.dto";
import { AuthUser } from "../auth/interfaces/auth-user.interface";
import { LogsService } from "../logs/logs.service";
export declare class UsersController {
    private readonly usersService;
    private readonly logsService;
    constructor(usersService: UsersService, logsService: LogsService);
    create(user: AuthUser, dto: CreateUserDto): Promise<{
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
        } | null;
        name: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        companyId: string | null;
        username: string;
        password: string;
        phone: string | null;
        role: import("@prisma/client").$Enums.UserRole;
        status: import("@prisma/client").$Enums.UserStatus;
        logs: {
            id: string;
            createdAt: Date;
            username: string | null;
            role: import("@prisma/client").$Enums.UserRole | null;
            resource: string;
            action: string;
            details: import("@prisma/client/runtime/library").JsonValue | null;
            userId: string | null;
        }[];
        refreshTokens: {
            id: string;
            createdAt: Date;
            userId: string;
            tokenId: string;
            tokenHash: string;
            expiresAt: Date;
            revokedAt: Date | null;
        }[];
        _count: {
            company: number;
            logs: number;
            refreshTokens: number;
        };
    }>;
    findAll(query: QueryUserDto): Promise<{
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
            } | null;
        } & {
            name: string;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            companyId: string | null;
            username: string;
            password: string;
            phone: string | null;
            role: import("@prisma/client").$Enums.UserRole;
            status: import("@prisma/client").$Enums.UserStatus;
        })[];
        meta: {
            total: number;
            page: number;
            size: number;
            totalPages: number;
        };
    }>;
    findOne(id: string): Promise<{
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
        } | null;
    } & {
        name: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        companyId: string | null;
        username: string;
        password: string;
        phone: string | null;
        role: import("@prisma/client").$Enums.UserRole;
        status: import("@prisma/client").$Enums.UserStatus;
    }>;
    update(user: AuthUser, id: string, dto: UpdateUserDto): Promise<{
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
        } | null;
        name: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        companyId: string | null;
        username: string;
        password: string;
        phone: string | null;
        role: import("@prisma/client").$Enums.UserRole;
        status: import("@prisma/client").$Enums.UserStatus;
        logs: {
            id: string;
            createdAt: Date;
            username: string | null;
            role: import("@prisma/client").$Enums.UserRole | null;
            resource: string;
            action: string;
            details: import("@prisma/client/runtime/library").JsonValue | null;
            userId: string | null;
        }[];
        refreshTokens: {
            id: string;
            createdAt: Date;
            userId: string;
            tokenId: string;
            tokenHash: string;
            expiresAt: Date;
            revokedAt: Date | null;
        }[];
        _count: {
            company: number;
            logs: number;
            refreshTokens: number;
        };
    }>;
    remove(user: AuthUser, id: string): Promise<{
        success: boolean;
    }>;
    resetPassword(user: AuthUser, id: string): Promise<{
        success: boolean;
    }>;
    updateStatus(user: AuthUser, id: string, dto: UpdateUserStatusDto): Promise<{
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
        } | null;
        name: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        companyId: string | null;
        username: string;
        password: string;
        phone: string | null;
        role: import("@prisma/client").$Enums.UserRole;
        status: import("@prisma/client").$Enums.UserStatus;
        logs: {
            id: string;
            createdAt: Date;
            username: string | null;
            role: import("@prisma/client").$Enums.UserRole | null;
            resource: string;
            action: string;
            details: import("@prisma/client/runtime/library").JsonValue | null;
            userId: string | null;
        }[];
        refreshTokens: {
            id: string;
            createdAt: Date;
            userId: string;
            tokenId: string;
            tokenHash: string;
            expiresAt: Date;
            revokedAt: Date | null;
        }[];
        _count: {
            company: number;
            logs: number;
            refreshTokens: number;
        };
    }>;
}
