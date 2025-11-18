import { UserRole } from "@prisma/client";
import ExcelJS from "exceljs";
import { Buffer } from "buffer";
import { PrismaService } from "../prisma/prisma.service";
import { CreateFeeRuleDto } from "./dto/create-fee-rule.dto";
import { UpdateFeeRuleDto } from "./dto/update-fee-rule.dto";
import { QueryFeeRuleDto } from "./dto/query-fee-rule.dto";
import { CreateBillDto } from "./dto/create-bill.dto";
import { UpdateBillDto } from "./dto/update-bill.dto";
import { QueryBillDto } from "./dto/query-bill.dto";
import { UpdateBillStatusDto } from "./dto/update-bill-status.dto";
export declare class FeesService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    createRule(dto: CreateFeeRuleDto, role: UserRole, companyId?: string): Promise<{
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
    listRules(query: QueryFeeRuleDto, role: UserRole, companyId?: string): Promise<{
        data: unknown;
        meta: {
            total: number;
            page: number;
            size: number;
            totalPages: number;
        };
    }>;
    updateRule(id: string, dto: UpdateFeeRuleDto, role: UserRole, companyId?: string): Promise<{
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
    deleteRule(id: string, role: UserRole, companyId?: string): Promise<{
        success: boolean;
    }>;
    createBill(dto: CreateBillDto, role: UserRole, companyId?: string): Promise<{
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
    updateBill(id: string, dto: UpdateBillDto, role: UserRole, companyId?: string): Promise<{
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
    updateBillStatus(id: string, dto: UpdateBillStatusDto, role: UserRole, companyId?: string): Promise<{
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
    listBills(query: QueryBillDto, role: UserRole, companyId?: string): Promise<{
        data: unknown;
        meta: {
            total: number;
            page: number;
            size: number;
            totalPages: number;
        };
    }>;
    exportBills(query: QueryBillDto, role: UserRole, companyId?: string): Promise<{
        filename: string;
        mimeType: string;
        buffer: Buffer<ExcelJS.Buffer>;
    }>;
    private ensureRuleAccessible;
    private ensureBillAccessible;
    private calculateAmount;
    private ensureCommunityOwnedByCompany;
    private getCompanyByCommunity;
    private findRuleIdsByCompany;
    private requireCompany;
    private paginatedResult;
    private formatDate;
    private applySheetStyles;
    private composeHouseNumber;
    private cycleToMonths;
}
