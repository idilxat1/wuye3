import { ElectricityService } from "./electricity.service";
import { CreateMerchantDto } from "./dto/create-merchant.dto";
import { UpdateMerchantDto } from "./dto/update-merchant.dto";
import { QueryMerchantDto } from "./dto/query-merchant.dto";
import { AuthUser } from "../auth/interfaces/auth-user.interface";
import { LogsService } from "../logs/logs.service";
export declare class ElectricityMerchantsController {
    private readonly electricityService;
    private readonly logsService;
    constructor(electricityService: ElectricityService, logsService: LogsService);
    create(user: AuthUser, dto: CreateMerchantDto): Promise<{
        name: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        phone: string | null;
        communityId: string;
        price: number;
        contact: string | null;
        billingCycle: string | null;
    }>;
    findAll(user: AuthUser, query: QueryMerchantDto): Promise<{
        data: unknown;
        meta: {
            total: number;
            page: number;
            size: number;
            totalPages: number;
        };
    }>;
    update(user: AuthUser, id: string, dto: UpdateMerchantDto): Promise<{
        name: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        phone: string | null;
        communityId: string;
        price: number;
        contact: string | null;
        billingCycle: string | null;
    }>;
    remove(user: AuthUser, id: string): Promise<{
        success: boolean;
    }>;
}
