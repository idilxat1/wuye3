import { UserRole } from "@prisma/client";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";
export declare class QueryAuditEventDto extends PaginationQueryDto {
    resource?: string;
    action?: string;
    actorId?: string;
    start?: string;
    end?: string;
}
export declare class RecordAuditEventDto {
    resource: string;
    resourceId?: string;
    action: string;
    actorId?: string;
    actorName?: string;
    actorRole?: UserRole;
    beforeData?: Record<string, unknown>;
    afterData?: Record<string, unknown>;
    ipAddress?: string;
    userAgent?: string;
}
