import { UserRole } from "@prisma/client";
import ExcelJS from "exceljs";
import { Buffer } from "buffer";
import { PrismaService } from "../prisma/prisma.service";
import { CreateMerchantDto } from "./dto/create-merchant.dto";
import { UpdateMerchantDto } from "./dto/update-merchant.dto";
import { QueryMerchantDto } from "./dto/query-merchant.dto";
import { CreateRecordDto } from "./dto/create-record.dto";
import { UpdateRecordDto } from "./dto/update-record.dto";
import { QueryRecordDto } from "./dto/query-record.dto";
import { ImportRecordsDto } from "./dto/import-records.dto";
export declare class ElectricityService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    createMerchant(dto: CreateMerchantDto, role: UserRole, companyId?: string): Promise<{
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
    updateMerchant(id: string, dto: UpdateMerchantDto, role: UserRole, companyId?: string): Promise<{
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
    deleteMerchant(id: string, role: UserRole, companyId?: string): Promise<{
        success: boolean;
    }>;
    listMerchants(query: QueryMerchantDto, role: UserRole, companyId?: string): Promise<{
        data: unknown;
        meta: {
            total: number;
            page: number;
            size: number;
            totalPages: number;
        };
    }>;
    createRecord(dto: CreateRecordDto, role: UserRole, companyId?: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        merchantId: string;
        recordDate: Date;
        meterReading: number;
        electricityUsed: number;
        amount: number;
        evidenceFile: string | null;
    }>;
    updateRecord(id: string, dto: UpdateRecordDto, role: UserRole, companyId?: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        merchantId: string;
        recordDate: Date;
        meterReading: number;
        electricityUsed: number;
        amount: number;
        evidenceFile: string | null;
    }>;
    deleteRecord(id: string, role: UserRole, companyId?: string): Promise<{
        success: boolean;
    }>;
    listRecords(query: QueryRecordDto, role: UserRole, companyId?: string): Promise<{
        data: unknown;
        meta: {
            total: number;
            page: number;
            size: number;
            totalPages: number;
        };
    }>;
    importRecords(dto: ImportRecordsDto, role: UserRole, companyId?: string): Promise<{
        success: boolean;
        count: number;
    }>;
    exportRecords(query: QueryRecordDto, role: UserRole, companyId?: string): Promise<{
        filename: string;
        mimeType: string;
        buffer: Buffer<ExcelJS.Buffer>;
    }>;
    private ensureMerchantAccessible;
    private ensureRecordAccessible;
    private ensureCommunityOwnedByCompany;
    private getCompanyByCommunity;
    private findMerchantIdsByCompany;
    private requireCompany;
    private paginatedResult;
    private formatDate;
    private applySheetStyles;
}
