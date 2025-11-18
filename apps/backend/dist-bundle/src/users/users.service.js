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
exports.UsersService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const bcrypt = __importStar(require("bcryptjs"));
const prisma_service_1 = require("../prisma/prisma.service");
const constants_1 = require("../auth/constants");
let UsersService = class UsersService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async create(dto) {
        await this.ensureCompanyConstraint(dto.role, dto.companyId);
        const password = await this.hashPassword(dto.password ?? constants_1.DEFAULT_USER_PASSWORD);
        return this.prisma.user
            .create({
            data: {
                username: dto.username,
                name: dto.name,
                phone: dto.phone,
                role: dto.role,
                companyId: dto.role === client_1.UserRole.PROPERTY_ADMIN ? dto.companyId ?? null : null,
                password
            },
            select: this.userSelect()
        })
            .catch((error) => this.handlePrismaError(error));
    }
    async findAll(query) {
        const { page, size, keyword, role, companyId } = query;
        const where = {
            ...(keyword
                ? {
                    OR: [
                        { username: { contains: keyword, mode: "insensitive" } },
                        { name: { contains: keyword, mode: "insensitive" } },
                        { phone: { contains: keyword, mode: "insensitive" } }
                    ]
                }
                : {}),
            ...(role ? { role } : {}),
            ...(companyId ? { companyId } : {})
        };
        const [data, total] = await this.prisma.$transaction([
            this.prisma.user.findMany({
                where,
                include: { company: true },
                orderBy: { createdAt: "desc" },
                skip: (page - 1) * size,
                take: size
            }),
            this.prisma.user.count({ where })
        ]);
        return {
            data,
            meta: {
                total,
                page,
                size,
                totalPages: Math.ceil(total / size) || 1
            }
        };
    }
    async findOne(id) {
        const user = await this.prisma.user.findUnique({
            where: { id },
            include: { company: true }
        });
        if (!user) {
            throw new common_1.NotFoundException("User not found");
        }
        return user;
    }
    async update(id, dto) {
        const existing = await this.findOne(id);
        const role = dto.role ?? existing.role;
        const companyId = dto.companyId ?? existing.companyId ?? undefined;
        await this.ensureCompanyConstraint(role, companyId);
        return this.prisma.user
            .update({
            where: { id },
            data: {
                username: dto.username,
                name: dto.name,
                phone: dto.phone,
                role,
                companyId: role === client_1.UserRole.PROPERTY_ADMIN ? companyId ?? null : null
            },
            select: this.userSelect()
        })
            .catch((error) => this.handlePrismaError(error));
    }
    async remove(id) {
        await this.ensureUserExists(id);
        await this.prisma.user.delete({ where: { id } });
        return { success: true };
    }
    async resetPassword(id) {
        await this.ensureUserExists(id);
        const password = await this.hashPassword(constants_1.DEFAULT_USER_PASSWORD);
        await this.prisma.user.update({
            where: { id },
            data: { password }
        });
        return { success: true };
    }
    async updateStatus(id, dto) {
        await this.ensureUserExists(id);
        return this.prisma.user.update({
            where: { id },
            data: { status: dto.status },
            select: this.userSelect()
        });
    }
    async ensureCompanyConstraint(role, companyId) {
        if (role === client_1.UserRole.PROPERTY_ADMIN) {
            if (!companyId) {
                throw new common_1.BadRequestException("Property administrator must be linked to a company");
            }
            const companyExists = await this.prisma.company.findUnique({ where: { id: companyId } });
            if (!companyExists) {
                throw new common_1.BadRequestException("Linked company does not exist");
            }
        }
    }
    async ensureUserExists(id) {
        const exists = await this.prisma.user.findUnique({ where: { id } });
        if (!exists) {
            throw new common_1.NotFoundException("User not found");
        }
    }
    async hashPassword(password) {
        return bcrypt.hash(password, constants_1.PASSWORD_SALT_ROUNDS);
    }
    userSelect() {
        return {
            id: true,
            username: true,
            name: true,
            phone: true,
            role: true,
            status: true,
            companyId: true,
            createdAt: true,
            updatedAt: true
        };
    }
    handlePrismaError(error) {
        if (error instanceof client_1.Prisma.PrismaClientKnownRequestError) {
            if (error.code === "P2002") {
                throw new common_1.BadRequestException("Username already exists");
            }
        }
        throw error;
    }
};
exports.UsersService = UsersService;
exports.UsersService = UsersService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], UsersService);
