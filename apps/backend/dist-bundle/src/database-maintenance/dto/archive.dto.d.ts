import { ArchiveStrategy, MaintenancePlanStatus, MaintenanceRunStatus } from "@prisma/client";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
export declare class QueryArchivePolicyDto extends PaginationQueryDto {
    status?: MaintenancePlanStatus;
    strategy?: ArchiveStrategy;
    keyword?: string;
}
export declare class CreateArchivePolicyDto {
    name: string;
    tableName: string;
    partitionField?: string;
    retentionDays: number;
    strategy: ArchiveStrategy;
    scope?: Record<string, unknown>;
    status?: MaintenancePlanStatus;
}
declare const UpdateArchivePolicyDto_base: import("@nestjs/mapped-types").MappedType<Partial<CreateArchivePolicyDto>>;
export declare class UpdateArchivePolicyDto extends UpdateArchivePolicyDto_base {
}
export declare class RecordArchiveRunDto {
    status: MaintenanceRunStatus;
    startedAt?: string;
    completedAt?: string;
    processedRows?: number;
    transferredBytes?: number;
    notes?: string;
    errorMessage?: string;
}
export declare class QueryArchiveRunDto extends PaginationQueryDto {
    policyId?: string;
    status?: MaintenanceRunStatus;
}
export {};
