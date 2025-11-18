import { IndexInsightStatus, IndexIssueType } from "@prisma/client";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
export declare class QueryIndexInsightDto extends PaginationQueryDto {
    issueType?: IndexIssueType;
    status?: IndexInsightStatus;
    tableName?: string;
}
export declare class CreateIndexInsightDto {
    tableName: string;
    indexName?: string;
    issueType: IndexIssueType;
    impactScore: number;
    recommendation: string;
    status?: IndexInsightStatus;
    notes?: string;
}
declare const UpdateIndexInsightDto_base: import("@nestjs/mapped-types").MappedType<Partial<CreateIndexInsightDto>>;
export declare class UpdateIndexInsightDto extends UpdateIndexInsightDto_base {
}
export {};
