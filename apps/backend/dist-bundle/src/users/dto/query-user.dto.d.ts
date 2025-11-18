import { UserRole } from "@prisma/client";
export declare class QueryUserDto {
    page: number;
    size: number;
    keyword?: string;
    role?: UserRole;
    companyId?: string;
}
