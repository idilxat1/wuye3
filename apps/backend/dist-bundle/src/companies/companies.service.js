"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CompaniesService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const prisma_service_1 = require("../prisma/prisma.service");
let CompaniesService = class CompaniesService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async create(dto) {
        return this.prisma.company
            .create({
            data: this.buildCreateData(dto)
        })
            .catch((error) => {
            this.handlePrismaError(error);
        });
    }
    async findAll(query) {
        const { page, size, keyword } = query;
        const where = keyword
            ? {
                OR: [
                    { name: { contains: keyword, mode: "insensitive" } },
                    { unifiedCode: { contains: keyword, mode: "insensitive" } },
                    { leader: { contains: keyword, mode: "insensitive" } }
                ]
            }
            : undefined;
        const [data, total] = await this.prisma.$transaction([
            this.prisma.company.findMany({
                where,
                orderBy: { createdAt: "asc" },
                skip: (page - 1) * size,
                take: size
            }),
            this.prisma.company.count({ where })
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
        const company = await this.prisma.company.findUnique({
            where: { id }
        });
        if (!company) {
            throw new common_1.NotFoundException("Company not found");
        }
        return company;
    }
    async update(id, dto) {
        await this.ensureExists(id);
        return this.prisma.company
            .update({
            where: { id },
            data: this.buildUpdateData(dto)
        })
            .catch((error) => {
            this.handlePrismaError(error);
        });
    }
    async ensureExists(id) {
        const exists = await this.prisma.company.findUnique({ where: { id } });
        if (!exists) {
            throw new common_1.NotFoundException("Company not found");
        }
    }
    buildCreateData(dto) {
        return {
            name: dto.name,
            legalPerson: dto.legalPerson,
            legalPhone: dto.legalPhone,
            leader: dto.leader,
            leaderPhone: dto.leaderPhone,
            unifiedCode: dto.unifiedCode,
            hasParty: dto.hasParty,
            partyType: dto.hasParty ? dto.partyType : null,
            partyMemberCount: dto.hasParty ? dto.partyMemberCount ?? 0 : 0
        };
    }
    buildUpdateData(dto) {
        const data = {};
        if (dto.name !== undefined)
            data.name = dto.name;
        if (dto.legalPerson !== undefined)
            data.legalPerson = dto.legalPerson;
        if (dto.legalPhone !== undefined)
            data.legalPhone = dto.legalPhone;
        if (dto.leader !== undefined)
            data.leader = dto.leader;
        if (dto.leaderPhone !== undefined)
            data.leaderPhone = dto.leaderPhone;
        if (dto.unifiedCode !== undefined)
            data.unifiedCode = dto.unifiedCode;
        if (dto.hasParty !== undefined) {
            data.hasParty = dto.hasParty;
            if (dto.hasParty) {
                data.partyType = dto.partyType;
                data.partyMemberCount = dto.partyMemberCount ?? 0;
            }
            else {
                data.partyType = null;
                data.partyMemberCount = 0;
            }
        }
        else {
            if (dto.partyType !== undefined)
                data.partyType = dto.partyType;
            if (dto.partyMemberCount !== undefined)
                data.partyMemberCount = dto.partyMemberCount;
        }
        return data;
    }
    handlePrismaError(error) {
        if (error instanceof client_1.Prisma.PrismaClientKnownRequestError) {
            if (error.code === "P2002") {
                throw new common_1.BadRequestException("Unified social credit code already exists");
            }
        }
        throw error;
    }
};
exports.CompaniesService = CompaniesService;
exports.CompaniesService = CompaniesService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], CompaniesService);
