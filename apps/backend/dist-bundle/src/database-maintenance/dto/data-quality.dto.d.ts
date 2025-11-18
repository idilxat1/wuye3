import { DataQualityRuleState, DataQualitySeverity, DataQualityViolationStatus, MaintenanceRunStatus } from "@prisma/client";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
export declare class QueryDataQualityRuleDto extends PaginationQueryDto {
    state?: DataQualityRuleState;
    severity?: DataQualitySeverity;
    keyword?: string;
}
export declare class CreateDataQualityRuleDto {
    name: string;
    category: string;
    severity: DataQualitySeverity;
    description?: string;
    sqlSnippet: string;
    owner?: string;
    state?: DataQualityRuleState;
    lastStatus?: MaintenanceRunStatus;
    tags?: string[];
}
declare const UpdateDataQualityRuleDto_base: import("@nestjs/mapped-types").MappedType<Partial<CreateDataQualityRuleDto>>;
export declare class UpdateDataQualityRuleDto extends UpdateDataQualityRuleDto_base {
}
export declare class QueryDataQualityViolationDto extends PaginationQueryDto {
    ruleId?: string;
    status?: DataQualityViolationStatus;
}
export declare class RecordDataQualityViolationDto {
    rowCount: number;
    sample?: Record<string, unknown>;
    notes?: string;
}
export declare class ResolveDataQualityViolationDto {
    status: DataQualityViolationStatus;
    resolvedBy?: string;
    notes?: string;
}
export {};
