import { JwtService } from "@nestjs/jwt";
import { PrismaService } from "../prisma/prisma.service";
import { LoginDto } from "./dto/login.dto";
import { TokenResponseDto } from "./dto/token-response.dto";
import { RefreshTokenDto } from "./dto/refresh.dto";
import { ChangePasswordDto } from "./dto/change-password.dto";
import { AuthUser } from "./interfaces/auth-user.interface";
export declare class AuthService {
    private readonly prisma;
    private readonly jwtService;
    constructor(prisma: PrismaService, jwtService: JwtService);
    validateUser({ username, password }: LoginDto): Promise<{
        name: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        companyId: string | null;
        username: string;
        password: string;
        phone: string | null;
        role: import("@prisma/client").$Enums.UserRole;
        status: import("@prisma/client").$Enums.UserStatus;
    }>;
    private generateTokenResponse;
    private saveRefreshToken;
    private revokeTokenById;
    private revokeAllTokensForUser;
    login(dto: LoginDto): Promise<TokenResponseDto>;
    refresh(dto: RefreshTokenDto): Promise<TokenResponseDto>;
    logout(dto: RefreshTokenDto): Promise<{
        success: boolean;
    }>;
    listSessions(user: AuthUser): Promise<{
        createdAt: Date;
        tokenId: string;
        expiresAt: Date;
        revokedAt: Date | null;
    }[]>;
    revokeSession(tokenId: string, requester: AuthUser): Promise<{
        success: boolean;
    }>;
    changePassword(userId: string, dto: ChangePasswordDto): Promise<{
        success: boolean;
    }>;
    private verifyRefreshToken;
}
