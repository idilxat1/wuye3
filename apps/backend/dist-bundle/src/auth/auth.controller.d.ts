import { AuthService } from "./auth.service";
import { LoginDto } from "./dto/login.dto";
import { RefreshTokenDto } from "./dto/refresh.dto";
import { AuthUser } from "./interfaces/auth-user.interface";
import { ChangePasswordDto } from "./dto/change-password.dto";
export declare class AuthController {
    private readonly authService;
    constructor(authService: AuthService);
    login(dto: LoginDto): Promise<import("./dto/token-response.dto").TokenResponseDto>;
    refresh(dto: RefreshTokenDto): Promise<import("./dto/token-response.dto").TokenResponseDto>;
    logout(dto: RefreshTokenDto): Promise<{
        success: boolean;
    }>;
    sessions(user: AuthUser): Promise<{
        createdAt: Date;
        tokenId: string;
        expiresAt: Date;
        revokedAt: Date | null;
    }[]>;
    revokeSession(user: AuthUser, tokenId: string): Promise<{
        success: boolean;
    }>;
    changePassword(user: AuthUser, dto: ChangePasswordDto): Promise<{
        success: boolean;
    }>;
}
