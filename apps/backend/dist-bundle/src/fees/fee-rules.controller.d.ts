import { FeesService } from "./fees.service";
import { CreateFeeRuleDto } from "./dto/create-fee-rule.dto";
import { UpdateFeeRuleDto } from "./dto/update-fee-rule.dto";
import { QueryFeeRuleDto } from "./dto/query-fee-rule.dto";
import { AuthUser } from "../auth/interfaces/auth-user.interface";
import { LogsService } from "../logs/logs.service";
export declare class FeeRulesController {
    private readonly feesService;
    private readonly logsService;
    constructor(feesService: FeesService, logsService: LogsService);
    create(user: AuthUser, dto: CreateFeeRuleDto): Promise<{
        description: string | null;
        name: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        communityId: string;
        unitPrice: number;
        cycle: import("@prisma/client").$Enums.BillingCycle;
        graceDays: number;
    }>;
    findAll(user: AuthUser, query: QueryFeeRuleDto): Promise<{
        data: unknown;
        meta: {
            total: number;
            page: number;
            size: number;
            totalPages: number;
        };
    }>;
    update(user: AuthUser, id: string, dto: UpdateFeeRuleDto): Promise<{
        description: string | null;
        name: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        communityId: string;
        unitPrice: number;
        cycle: import("@prisma/client").$Enums.BillingCycle;
        graceDays: number;
    }>;
    remove(user: AuthUser, id: string): Promise<{
        success: boolean;
    }>;
}
