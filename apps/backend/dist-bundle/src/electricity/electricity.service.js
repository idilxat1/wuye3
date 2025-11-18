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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ElectricityService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const exceljs_1 = __importDefault(require("exceljs"));
const buffer_1 = require("buffer");
const prisma_service_1 = require("../prisma/prisma.service");
let ElectricityService = class ElectricityService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async createMerchant(dto, role, companyId) {
        const targetCompanyId = role === client_1.UserRole.PROPERTY_ADMIN ? this.requireCompany(companyId) : await this.getCompanyByCommunity(dto.communityId);
        await this.ensureCommunityOwnedByCompany(dto.communityId, targetCompanyId);
        return this.prisma.electricityMerchant.create({
            data: {
                communityId: dto.communityId,
                name: dto.name,
                price: dto.price,
                contact: dto.contact,
                phone: dto.phone,
                billingCycle: dto.billingCycle
            }
        });
    }
    async updateMerchant(id, dto, role, companyId) {
        const merchant = await this.ensureMerchantAccessible(id, role, companyId);
        if (dto.communityId) {
            const targetCompanyId = role === client_1.UserRole.PROPERTY_ADMIN ? this.requireCompany(companyId) : await this.getCompanyByCommunity(dto.communityId);
            await this.ensureCommunityOwnedByCompany(dto.communityId, targetCompanyId);
        }
        return this.prisma.electricityMerchant.update({
            where: { id },
            data: {
                communityId: dto.communityId ?? merchant.communityId,
                name: dto.name ?? merchant.name,
                price: dto.price ?? merchant.price,
                contact: dto.contact ?? merchant.contact,
                phone: dto.phone ?? merchant.phone,
                billingCycle: dto.billingCycle ?? merchant.billingCycle
            }
        });
    }
    async deleteMerchant(id, role, companyId) {
        await this.ensureMerchantAccessible(id, role, companyId);
        await this.prisma.electricityMerchant.delete({ where: { id } });
        return { success: true };
    }
    async listMerchants(query, role, companyId) {
        const { page, size, keyword, communityId } = query;
        const where = {
            ...(keyword ? { name: { contains: keyword, mode: "insensitive" } } : {}),
            ...(communityId ? { communityId } : {})
        };
        if (role === client_1.UserRole.PROPERTY_ADMIN) {
            const companyCommunities = await this.prisma.community.findMany({
                where: { companyId: this.requireCompany(companyId) },
                select: { id: true }
            });
            where.communityId = { in: companyCommunities.map((c) => c.id) };
        }
        const [data, total] = await this.prisma.$transaction([
            this.prisma.electricityMerchant.findMany({
                where,
                include: {
                    community: {
                        include: { company: true }
                    }
                },
                orderBy: { createdAt: "desc" },
                skip: (page - 1) * size,
                take: size
            }),
            this.prisma.electricityMerchant.count({ where })
        ]);
        return this.paginatedResult(data, total, page, size);
    }
    async createRecord(dto, role, companyId) {
        const merchant = await this.ensureMerchantAccessible(dto.merchantId, role, companyId);
        return this.prisma.electricityRecord.create({
            data: {
                merchantId: merchant.id,
                recordDate: new Date(dto.recordDate),
                meterReading: dto.meterReading,
                electricityUsed: dto.electricityUsed,
                amount: dto.amount,
                evidenceFile: dto.evidenceFile
            }
        });
    }
    async updateRecord(id, dto, role, companyId) {
        const record = await this.ensureRecordAccessible(id, role, companyId);
        const targetMerchant = dto.merchantId && dto.merchantId !== record.merchantId
            ? await this.ensureMerchantAccessible(dto.merchantId, role, companyId)
            : record.merchant;
        return this.prisma.electricityRecord.update({
            where: { id },
            data: {
                merchantId: targetMerchant.id,
                recordDate: dto.recordDate ? new Date(dto.recordDate) : record.recordDate,
                meterReading: dto.meterReading ?? record.meterReading,
                electricityUsed: dto.electricityUsed ?? record.electricityUsed,
                amount: dto.amount ?? record.amount,
                evidenceFile: dto.evidenceFile ?? record.evidenceFile
            }
        });
    }
    async deleteRecord(id, role, companyId) {
        await this.ensureRecordAccessible(id, role, companyId);
        await this.prisma.electricityRecord.delete({ where: { id } });
        return { success: true };
    }
    async listRecords(query, role, companyId) {
        const { page, size, merchantId, startDate, endDate } = query;
        const where = {
            ...(merchantId ? { merchantId } : {}),
            ...(startDate || endDate
                ? {
                    recordDate: {
                        gte: startDate ? new Date(startDate) : undefined,
                        lte: endDate ? new Date(endDate) : undefined
                    }
                }
                : {})
        };
        if (role === client_1.UserRole.PROPERTY_ADMIN) {
            const merchantIds = await this.findMerchantIdsByCompany(this.requireCompany(companyId));
            where.merchantId = where.merchantId ? where.merchantId : { in: merchantIds };
            if (typeof where.merchantId === "object" && "in" in where.merchantId) {
                where.merchantId.in = merchantIds;
            }
        }
        const [data, total] = await this.prisma.$transaction([
            this.prisma.electricityRecord.findMany({
                where,
                include: {
                    merchant: {
                        include: { community: { include: { company: true } } }
                    }
                },
                orderBy: { recordDate: "desc" },
                skip: (page - 1) * size,
                take: size
            }),
            this.prisma.electricityRecord.count({ where })
        ]);
        return this.paginatedResult(data, total, page, size);
    }
    async importRecords(dto, role, companyId) {
        const created = [];
        for (const record of dto.records) {
            const createdRecord = await this.createRecord(record, role, companyId);
            created.push(createdRecord.id);
        }
        return {
            success: true,
            count: created.length
        };
    }
    async exportRecords(query, role, companyId) {
        const records = await this.listRecords({ ...query, page: 1, size: 1000 }, role, companyId);
        const typedRecords = records.data;
        const workbook = new exceljs_1.default.Workbook();
        workbook.creator = "Property Management Platform";
        workbook.created = new Date();
        const sheet = workbook.addWorksheet("用电记录", {
            views: [{ state: "frozen", ySplit: 1 }]
        });
        sheet.columns = [
            { header: "所属企业", key: "company", width: 20 },
            { header: "小区", key: "community", width: 20 },
            { header: "商户", key: "merchant", width: 18 },
            { header: "记录日期", key: "recordDate", width: 14 },
            { header: "电表读数", key: "meterReading", width: 16 },
            { header: "用电量（度）", key: "electricityUsed", width: 16 },
            { header: "电价（元/度）", key: "price", width: 16 },
            { header: "本期电费（元）", key: "amount", width: 18 }
        ];
        typedRecords.forEach((item) => {
            sheet.addRow({
                company: item.merchant.community.company.name,
                community: item.merchant.community.name,
                merchant: item.merchant.name,
                recordDate: this.formatDate(item.recordDate),
                meterReading: item.meterReading,
                electricityUsed: item.electricityUsed,
                price: item.merchant.price,
                amount: item.amount
            });
        });
        this.applySheetStyles(sheet);
        const arrayBuffer = await workbook.xlsx.writeBuffer();
        const buffer = buffer_1.Buffer.from(arrayBuffer);
        return {
            filename: `electricity-records-${Date.now()}.xlsx`,
            mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            buffer
        };
    }
    async ensureMerchantAccessible(id, role, companyId) {
        const merchant = await this.prisma.electricityMerchant.findUnique({
            where: { id },
            include: { community: true }
        });
        if (!merchant) {
            throw new common_1.NotFoundException("Electricity merchant not found");
        }
        if (role === client_1.UserRole.PROPERTY_ADMIN) {
            if (merchant.community.companyId !== this.requireCompany(companyId)) {
                throw new common_1.BadRequestException("Access denied");
            }
        }
        return merchant;
    }
    async ensureRecordAccessible(id, role, companyId) {
        const record = await this.prisma.electricityRecord.findUnique({
            where: { id },
            include: {
                merchant: {
                    include: { community: true }
                }
            }
        });
        if (!record) {
            throw new common_1.NotFoundException("Electricity record not found");
        }
        if (role === client_1.UserRole.PROPERTY_ADMIN) {
            if (record.merchant.community.companyId !== this.requireCompany(companyId)) {
                throw new common_1.BadRequestException("Access denied");
            }
        }
        return record;
    }
    async ensureCommunityOwnedByCompany(communityId, companyId) {
        const community = await this.prisma.community.findUnique({
            where: { id: communityId }
        });
        if (!community || community.companyId !== companyId) {
            throw new common_1.BadRequestException("Community does not belong to current company");
        }
    }
    async getCompanyByCommunity(communityId) {
        const community = await this.prisma.community.findUnique({
            where: { id: communityId }
        });
        if (!community) {
            throw new common_1.BadRequestException("Community not found");
        }
        return community.companyId;
    }
    async findMerchantIdsByCompany(companyId) {
        const merchants = await this.prisma.electricityMerchant.findMany({
            where: {
                community: { companyId }
            },
            select: { id: true }
        });
        return merchants.map((m) => m.id);
    }
    requireCompany(companyId) {
        if (!companyId) {
            throw new common_1.BadRequestException("Company context is required");
        }
        return companyId;
    }
    paginatedResult(data, total, page, size) {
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
    formatDate(value) {
        return value.toISOString().split("T")[0];
    }
    applySheetStyles(sheet) {
        const headerRow = sheet.getRow(1);
        headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
        headerRow.alignment = { horizontal: "center", vertical: "middle" };
        headerRow.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F172A" } };
        headerRow.height = 22;
        sheet.eachRow((row, rowNumber) => {
            row.alignment = { vertical: "middle" };
            row.border = {
                top: { style: "thin", color: { argb: "FF1F2937" } },
                bottom: { style: "thin", color: { argb: "FF1F2937" } },
                left: { style: "thin", color: { argb: "FF1F2937" } },
                right: { style: "thin", color: { argb: "FF1F2937" } }
            };
            if (rowNumber > 1) {
                row.fill = { type: "pattern", pattern: "solid", fgColor: { argb: rowNumber % 2 === 0 ? "FF0B1120" : "FF111827" } };
            }
        });
    }
};
exports.ElectricityService = ElectricityService;
exports.ElectricityService = ElectricityService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], ElectricityService);
