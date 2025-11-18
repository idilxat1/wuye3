import { UserRole } from "@prisma/client";
export declare class CreateUserDto {
    username: string;
    name: string;
    role: UserRole;
    companyId?: string;
    phone?: string;
    password?: string;
}
