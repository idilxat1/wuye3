import { SchemaChangeStatus } from "@prisma/client";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
export declare class QuerySchemaChangeDto extends PaginationQueryDto {
    status?: SchemaChangeStatus;
    breaking?: boolean;
}
export declare class CreateSchemaChangeDto {
    version: string;
    description: string;
    scriptPath?: string;
    checksum?: string;
    status?: SchemaChangeStatus;
    breaking?: boolean;
    appliedBy?: string;
    appliedAt?: string;
    reviewNotes?: string;
}
declare const UpdateSchemaChangeDto_base: import("@nestjs/mapped-types").MappedType<Partial<CreateSchemaChangeDto>>;
export declare class UpdateSchemaChangeDto extends UpdateSchemaChangeDto_base {
}
export declare class UpdateSchemaChangeStatusDto {
    status: SchemaChangeStatus;
    appliedBy?: string;
    appliedAt?: string;
    reviewNotes?: string;
}
export {};
