"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const jwt_1 = require("@nestjs/jwt");
const bcrypt = __importStar(require("bcryptjs"));
const node_crypto_1 = require("node:crypto");
const client_1 = require("@prisma/client");
const prisma_service_1 = require("../prisma/prisma.service");
const constants_1 = require("./constants");
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;
let AuthService = class AuthService {
    constructor(prisma, jwtService) {
        this.prisma = prisma;
        this.jwtService = jwtService;
    }
    async validateUser({ username, password }) {
        const user = await this.prisma.user.findUnique({
            where: { username }
        });
        if (!user) {
            throw new common_1.UnauthorizedException("Invalid credentials");
        }
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            throw new common_1.UnauthorizedException("Invalid credentials");
        }
        return user;
    }
    async generateTokenResponse(user) {
        const tokenId = (0, node_crypto_1.randomUUID)();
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
    async saveRefreshToken(userId, tokenId, refreshToken) {
        const hash = await bcrypt.hash(refreshToken, constants_1.PASSWORD_SALT_ROUNDS);
        await this.prisma.refreshToken.create({
            data: {
                userId,
                tokenId,
                tokenHash: hash,
                expiresAt: new Date(Date.now() + REFRESH_TTL_MS)
            }
        });
    }
    async revokeTokenById(tokenId) {
        await this.prisma.refreshToken.updateMany({
            where: { tokenId, revokedAt: null },
            data: { revokedAt: new Date() }
        });
    }
    async revokeAllTokensForUser(userId) {
        await this.prisma.refreshToken.updateMany({
            where: { userId, revokedAt: null },
            data: { revokedAt: new Date() }
        });
    }
    async login(dto) {
        const user = await this.validateUser(dto);
        return this.generateTokenResponse(user);
    }
    async refresh(dto) {
        const payload = await this.verifyRefreshToken(dto.refreshToken);
        await this.revokeTokenById(payload.jti);
        const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
        if (!user) {
            throw new common_1.UnauthorizedException("User not found");
        }
        return this.generateTokenResponse(user);
    }
    async logout(dto) {
        const payload = await this.verifyRefreshToken(dto.refreshToken);
        await this.revokeTokenById(payload.jti);
        return { success: true };
    }
    async listSessions(user) {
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
    async revokeSession(tokenId, requester) {
        const token = await this.prisma.refreshToken.findUnique({
            where: { tokenId }
        });
        if (!token || token.revokedAt) {
            throw new common_1.NotFoundException("Session not found");
        }
        if (requester.role !== client_1.UserRole.SYS_ADMIN && token.userId !== requester.id) {
            throw new common_1.UnauthorizedException("Cannot revoke other user's session");
        }
        await this.revokeTokenById(token.tokenId);
        return { success: true };
    }
    async changePassword(userId, dto) {
        if (dto.newPassword !== dto.confirmPassword) {
            throw new common_1.BadRequestException("两次输入的新密码不一致");
        }
        const user = await this.prisma.user.findUnique({ where: { id: userId } });
        if (!user) {
            throw new common_1.NotFoundException("User not found");
        }
        const isMatch = await bcrypt.compare(dto.oldPassword, user.password);
        if (!isMatch) {
            throw new common_1.BadRequestException("原密码错误");
        }
        if (dto.oldPassword === dto.newPassword) {
            throw new common_1.BadRequestException("新密码不能与旧密码相同");
        }
        const hashed = await bcrypt.hash(dto.newPassword, constants_1.PASSWORD_SALT_ROUNDS);
        await this.prisma.user.update({
            where: { id: userId },
            data: { password: hashed }
        });
        await this.revokeAllTokensForUser(userId);
        return { success: true };
    }
    async verifyRefreshToken(token) {
        try {
            const payload = await this.jwtService.verifyAsync(token);
            const tokenRecord = await this.prisma.refreshToken.findUnique({ where: { tokenId: payload.jti } });
            if (!tokenRecord || tokenRecord.revokedAt || tokenRecord.expiresAt < new Date()) {
                throw new common_1.UnauthorizedException("Invalid refresh token");
            }
            const isMatch = await bcrypt.compare(token, tokenRecord.tokenHash);
            if (!isMatch) {
                throw new common_1.UnauthorizedException("Invalid refresh token");
            }
            return payload;
        }
        catch {
            throw new common_1.UnauthorizedException("Invalid refresh token");
        }
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        jwt_1.JwtService])
], AuthService);
