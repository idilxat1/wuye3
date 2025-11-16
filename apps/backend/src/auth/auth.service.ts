import { Injectable, UnauthorizedException, NotFoundException, BadRequestException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import * as bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
import { User, UserRole } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { LoginDto } from "./dto/login.dto";
import { TokenResponseDto } from "./dto/token-response.dto";
import { RefreshTokenDto } from "./dto/refresh.dto";
import { PASSWORD_SALT_ROUNDS } from "./constants";
import { ChangePasswordDto } from "./dto/change-password.dto";
import { AuthUser } from "./interfaces/auth-user.interface";

const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService
  ) {}

  async validateUser({ username, password }: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { username }
    });
    if (!user) {
      throw new UnauthorizedException("Invalid credentials");
    }
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      throw new UnauthorizedException("Invalid credentials");
    }
    return user;
  }

  private async generateTokenResponse(user: User): Promise<TokenResponseDto> {
    const tokenId = randomUUID();
    const payload = {
      sub: user.id,
      username: user.username,
      role: user.role,
      companyId: user.companyId,
      jti: tokenId
    };

    const accessToken = await this.jwtService.signAsync(payload, { expiresIn: "2h" });
    const refreshToken = await this.jwtService.signAsync(payload, { expiresIn: "7d" });
    await this.saveRefreshToken(user.id, tokenId, refreshToken);

    return {
      accessToken,
      refreshToken,
      expiresIn: 7200,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        companyId: user.companyId
      }
    };
  }

  private async saveRefreshToken(userId: string, tokenId: string, refreshToken: string) {
    const hash = await bcrypt.hash(refreshToken, PASSWORD_SALT_ROUNDS);
    await this.prisma.refreshToken.create({
      data: {
        userId,
        tokenId,
        tokenHash: hash,
        expiresAt: new Date(Date.now() + REFRESH_TTL_MS)
      }
    });
  }

  private async revokeTokenById(tokenId: string) {
    await this.prisma.refreshToken.updateMany({
      where: { tokenId, revokedAt: null },
      data: { revokedAt: new Date() }
    });
  }

  private async revokeAllTokensForUser(userId: string) {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() }
    });
  }

  async login(dto: LoginDto): Promise<TokenResponseDto> {
    const user = await this.validateUser(dto);
    return this.generateTokenResponse(user);
  }

  async refresh(dto: RefreshTokenDto): Promise<TokenResponseDto> {
    const payload = await this.verifyRefreshToken(dto.refreshToken);
    await this.revokeTokenById(payload.jti);
    const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user) {
      throw new UnauthorizedException("User not found");
    }
    return this.generateTokenResponse(user);
  }

  async logout(dto: RefreshTokenDto) {
    const payload = await this.verifyRefreshToken(dto.refreshToken);
    await this.revokeTokenById(payload.jti);
    return { success: true };
  }

  async listSessions(user: AuthUser) {
    const tokens = await this.prisma.refreshToken.findMany({
      where: {
        userId: user.id,
        revokedAt: null,
        expiresAt: { gt: new Date() }
      },
      orderBy: { createdAt: "desc" },
      select: {
        tokenId: true,
        createdAt: true,
        expiresAt: true,
        revokedAt: true
      }
    });
    return tokens;
  }

  async revokeSession(tokenId: string, requester: AuthUser) {
    const token = await this.prisma.refreshToken.findUnique({
      where: { tokenId }
    });
    if (!token || token.revokedAt) {
      throw new NotFoundException("Session not found");
    }
    if (requester.role !== UserRole.SYS_ADMIN && token.userId !== requester.id) {
      throw new UnauthorizedException("Cannot revoke other user's session");
    }
    await this.revokeTokenById(token.tokenId);
    return { success: true };
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    if (dto.newPassword !== dto.confirmPassword) {
      throw new BadRequestException("两次输入的新密码不一致");
    }
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException("User not found");
    }
    const isMatch = await bcrypt.compare(dto.oldPassword, user.password);
    if (!isMatch) {
      throw new BadRequestException("原密码错误");
    }
    if (dto.oldPassword === dto.newPassword) {
      throw new BadRequestException("新密码不能与旧密码相同");
    }
    const hashed = await bcrypt.hash(dto.newPassword, PASSWORD_SALT_ROUNDS);
    await this.prisma.user.update({
      where: { id: userId },
      data: { password: hashed }
    });
    await this.revokeAllTokensForUser(userId);
    return { success: true };
  }

  private async verifyRefreshToken(token: string) {
    try {
      const payload = await this.jwtService.verifyAsync<{ sub: string; jti: string }>(token);
      const tokenRecord = await this.prisma.refreshToken.findUnique({ where: { tokenId: payload.jti } });
      if (!tokenRecord || tokenRecord.revokedAt || tokenRecord.expiresAt < new Date()) {
        throw new UnauthorizedException("Invalid refresh token");
      }
      const isMatch = await bcrypt.compare(token, tokenRecord.tokenHash);
      if (!isMatch) {
        throw new UnauthorizedException("Invalid refresh token");
      }
      return payload;
    } catch {
      throw new UnauthorizedException("Invalid refresh token");
    }
  }
}
