import { ElectricityService } from "./electricity.service";
import { CreateRecordDto } from "./dto/create-record.dto";
import { UpdateRecordDto } from "./dto/update-record.dto";
import { QueryRecordDto } from "./dto/query-record.dto";
import { ImportRecordsDto } from "./dto/import-records.dto";
import { AuthUser } from "../auth/interfaces/auth-user.interface";
import { LogsService } from "../logs/logs.service";
import { Response } from "express";
export declare class ElectricityRecordsController {
    private readonly electricityService;
    private readonly logsService;
    constructor(electricityService: ElectricityService, logsService: LogsService);
    create(user: AuthUser, dto: CreateRecordDto): Promise<{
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
    findAll(user: AuthUser, query: QueryRecordDto): Promise<{
        data: unknown;
        meta: {
            total: number;
            page: number;
            size: number;
            totalPages: number;
        };
    }>;
    update(user: AuthUser, id: string, dto: UpdateRecordDto): Promise<{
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
    remove(user: AuthUser, id: string): Promise<{
        success: boolean;
    }>;
    import(user: AuthUser, dto: ImportRecordsDto): Promise<{
        success: boolean;
        count: number;
    }>;
    export(user: AuthUser, query: QueryRecordDto, res: Response): Promise<Response<any, Record<string, any>>>;
}
