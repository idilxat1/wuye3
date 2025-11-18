import { RectificationStatus } from "@prisma/client";
export declare class QueryRectificationDto {
    page: number;
    size: number;
    companyId?: string;
    communityId?: string;
    status?: RectificationStatus;
    startDate?: string;
    endDate?: string;
    keyword?: string;
}
