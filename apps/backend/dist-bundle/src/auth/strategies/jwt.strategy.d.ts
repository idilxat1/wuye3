import { Strategy } from "passport-jwt";
import { UserRole } from "@prisma/client";
import { AuthUser } from "../interfaces/auth-user.interface";
interface JwtPayload {
    sub: string;
    username: string;
    role: UserRole;
    companyId?: string | null;
}
declare const JwtStrategy_base: new (...args: any[]) => Strategy;
export declare class JwtStrategy extends JwtStrategy_base {
    constructor();
    validate(payload: JwtPayload): Promise<AuthUser>;
}
export {};
