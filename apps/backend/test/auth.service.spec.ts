import { beforeEach, describe, expect, it, vi } from "vitest";
import { JwtService } from "@nestjs/jwt";
import { AuthService } from "../src/auth/auth.service";
import { PrismaService } from "../src/prisma/prisma.service";
import { LoginDto } from "../src/auth/dto/login.dto";
import { RefreshTokenDto } from "../src/auth/dto/refresh.dto";
import { UnauthorizedException } from "@nestjs/common";
vi.mock("bcryptjs", () => ({
  compare: vi.fn().mockResolvedValue(true),
  hash: vi.fn().mockResolvedValue("hashed-refresh")
}));
import * as bcrypt from "bcryptjs";
describe("AuthService", () => {
  let service: AuthService;
  let prisma: PrismaService;
  let jwtService: JwtService;

  beforeEach(() => {
    prisma = {
      user: {
        findUnique: vi.fn()
      },
      refreshToken: {
        create: vi.fn(),
        findUnique: vi.fn(),
        updateMany: vi.fn()
      }
    } as unknown as PrismaService;
    jwtService = {
      signAsync: vi.fn(),
      verifyAsync: vi.fn()
    } as unknown as JwtService;
    service = new AuthService(prisma, jwtService);
    vi.spyOn(AuthService.prototype as any, "validateUser").mockResolvedValue({
      id: "u1",
      username: "admin",
      role: "SYS_ADMIN",
      companyId: null
    });
    vi.spyOn(jwtService, "signAsync").mockResolvedValue("token");
  });

  it("logs in user when credentials valid", async () => {
    const result = await service.login({ username: "admin", password: "123456" } as LoginDto);
    expect(result.accessToken).toBe("token");
    expect(prisma.refreshToken.create).toHaveBeenCalled();
  });

  it("throws if user not found", async () => {
    vi.spyOn(AuthService.prototype as any, "validateUser").mockRejectedValueOnce(new UnauthorizedException());
    await expect(service.login({ username: "none", password: "pwd" } as LoginDto)).rejects.toThrow(
      UnauthorizedException
    );
  });

  it("refreshes token if refresh token valid", async () => {
    vi.spyOn(jwtService, "verifyAsync").mockResolvedValue({ sub: "u1", jti: "token-1" });
    vi.spyOn(prisma.refreshToken, "findUnique").mockResolvedValue({
      tokenId: "token-1",
      tokenHash: "hashed-refresh",
      revokedAt: null,
      expiresAt: new Date(Date.now() + 10000)
    });
    vi.spyOn(bcrypt, "compare").mockResolvedValue(true);
    vi.spyOn(prisma.user, "findUnique").mockResolvedValue({
      id: "u1",
      username: "admin",
      password: "hashed",
      role: "SYS_ADMIN",
      companyId: null
    });

    const response = await service.refresh({ refreshToken: "old" } as RefreshTokenDto);
    expect(response.refreshToken).toBe("token");
    expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { tokenId: "token-1", revokedAt: null },
      data: { revokedAt: expect.any(Date) }
    });
  });

  it("rejects invalid refresh token", async () => {
    vi.spyOn(jwtService, "verifyAsync").mockRejectedValue(new Error("bad"));
    await expect(service.refresh({ refreshToken: "bad" } as RefreshTokenDto)).rejects.toThrow(
      UnauthorizedException
    );
  });
});
