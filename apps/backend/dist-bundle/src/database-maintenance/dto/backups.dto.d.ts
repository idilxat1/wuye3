import { BackupType, MaintenancePlanStatus, MaintenanceRunStatus } from "@prisma/client";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
export declare class QueryBackupPlanDto extends PaginationQueryDto {
    type?: BackupType;
    status?: MaintenancePlanStatus;
    keyword?: string;
}
export declare class CreateBackupPlanDto {
    name: string;
    type: BackupType;
    scheduleCron: string;
    retentionDays: number;
    storageEndpoint: string;
    storageRegion?: string;
    status?: MaintenancePlanStatus;
    nextRunAt?: string;
}
declare const UpdateBackupPlanDto_base: import("@nestjs/mapped-types").MappedType<Partial<CreateBackupPlanDto>>;
export declare class UpdateBackupPlanDto extends UpdateBackupPlanDto_base {
}
export declare class RecordBackupRunDto {
    status: MaintenanceRunStatus;
    startedAt?: string;
    completedAt?: string;
    durationMs?: number;
    sizeBytes?: number;
    artifactUri?: string;
    checksum?: string;
    failureReason?: string;
    nextRunAt?: string;
}
export declare class QueryBackupRunDto extends PaginationQueryDto {
    planId?: string;
    status?: MaintenanceRunStatus;
}
export {};
