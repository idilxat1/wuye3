import { FeesService } from "./fees.service";
import { CreateBillDto } from "./dto/create-bill.dto";
import { UpdateBillDto } from "./dto/update-bill.dto";
import { QueryBillDto } from "./dto/query-bill.dto";
import { UpdateBillStatusDto } from "./dto/update-bill-status.dto";
import { AuthUser } from "../auth/interfaces/auth-user.interface";
import { LogsService } from "../logs/logs.service";
import { Response } from "express";
export declare class PropertyBillsController {
    private readonly feesService;
    private readonly logsService;
    constructor(feesService: FeesService, logsService: LogsService);
    create(user: AuthUser, dto: CreateBillDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: import("@prisma/client").$Enums.PropertyBillStatus;
        startDate: Date;
        endDate: Date;
        amount: number;
        cycle: import("@prisma/client").$Enums.BillingCycle;
        ruleId: string;
        houseNumber: string;
        buildingNo: string | null;
        unitNo: string | null;
        roomNo: string | null;
        area: number;
        remark: string | null;
    }>;
    findAll(user: AuthUser, query: QueryBillDto): Promise<{
        data: unknown;
        meta: {
            total: number;
            page: number;
            size: number;
            totalPages: number;
        };
    }>;
    update(user: AuthUser, id: string, dto: UpdateBillDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: import("@prisma/client").$Enums.PropertyBillStatus;
        startDate: Date;
        endDate: Date;
        amount: number;
        cycle: import("@prisma/client").$Enums.BillingCycle;
        ruleId: string;
        houseNumber: string;
        buildingNo: string | null;
        unitNo: string | null;
        roomNo: string | null;
        area: number;
        remark: string | null;
    }>;
    updateStatus(user: AuthUser, id: string, dto: UpdateBillStatusDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: import("@prisma/client").$Enums.PropertyBillStatus;
        startDate: Date;
        endDate: Date;
        amount: number;
        cycle: import("@prisma/client").$Enums.BillingCycle;
        ruleId: string;
        houseNumber: string;
        buildingNo: string | null;
        unitNo: string | null;
        roomNo: string | null;
        area: number;
        remark: string | null;
    }>;
    export(user: AuthUser, query: QueryBillDto, res: Response): Promise<Response<any, Record<string, any>>>;
}
