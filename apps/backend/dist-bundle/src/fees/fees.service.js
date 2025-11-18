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
exports.FeesService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const exceljs_1 = __importDefault(require("exceljs"));
const buffer_1 = require("buffer");
const prisma_service_1 = require("../prisma/prisma.service");
let FeesService = class FeesService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async createRule(dto, role, companyId) {
        const targetCompanyId = role === client_1.UserRole.PROPERTY_ADMIN ? this.requireCompany(companyId) : await this.getCompanyByCommunity(dto.communityId);
        await this.ensureCommunityOwnedByCompany(dto.communityId, targetCompanyId);
        return this.prisma.propertyFeeRule.create({
            data: {
                communityId: dto.communityId,
                name: dto.name,
                unitPrice: dto.unitPrice,
                cycle: dto.cycle,
                graceDays: dto.graceDays,
                description: dto.description
            }
        });
    }
    async listRules(query, role, companyId) {
        const { page, size, communityId, keyword } = query;
        const where = {
            ...(communityId ? { communityId } : {}),
            ...(keyword ? { name: { contains: keyword, mode: "insensitive" } } : {})
        };
        if (role === client_1.UserRole.PROPERTY_ADMIN) {
            const communities = await this.prisma.community.findMany({
                where: { companyId: this.requireCompany(companyId) },
                select: { id: true }
            });
            where.communityId = { in: communities.map((c) => c.id) };
        }
        const [data, total] = await this.prisma.$transaction([
            this.prisma.propertyFeeRule.findMany({
                where,
                include: { community: true },
                orderBy: { createdAt: "desc" },
                skip: (page - 1) * size,
                take: size
            }),
            this.prisma.propertyFeeRule.count({ where })
        ]);
        return this.paginatedResult(data, total, page, size);
    }
    async updateRule(id, dto, role, companyId) {
        const rule = await this.ensureRuleAccessible(id, role, companyId);
        if (dto.communityId && dto.communityId !== rule.communityId) {
            const targetCompanyId = role === client_1.UserRole.PROPERTY_ADMIN ? this.requireCompany(companyId) : await this.getCompanyByCommunity(dto.communityId);
            await this.ensureCommunityOwnedByCompany(dto.communityId, targetCompanyId);
        }
        return this.prisma.propertyFeeRule.update({
            where: { id },
            data: {
                communityId: dto.communityId ?? rule.communityId,
                name: dto.name ?? rule.name,
                unitPrice: dto.unitPrice ?? rule.unitPrice,
                cycle: dto.cycle ?? rule.cycle,
                graceDays: dto.graceDays ?? rule.graceDays,
                description: dto.description ?? rule.description
            }
        });
    }
    async deleteRule(id, role, companyId) {
        await this.ensureRuleAccessible(id, role, companyId);
        await this.prisma.propertyFeeRule.delete({ where: { id } });
        return { success: true };
    }
    async createBill(dto, role, companyId) {
        const rule = await this.ensureRuleAccessible(dto.ruleId, role, companyId);
        const amount = dto.amount ?? this.calculateAmount(dto.area, rule.unitPrice, dto.startDate, dto.endDate, rule.cycle);
        const houseNumber = this.composeHouseNumber(dto.houseNumber, dto.buildingNo, dto.unitNo, dto.roomNo);
        return this.prisma.propertyBill.create({
            data: {
                ruleId: rule.id,
                buildingNo: dto.buildingNo,
                unitNo: dto.unitNo,
                roomNo: dto.roomNo,
                houseNumber,
                area: dto.area,
                cycle: dto.cycle,
                startDate: new Date(dto.startDate),
                endDate: new Date(dto.endDate),
                amount,
                remark: dto.remark
            }
        });
    }
    async updateBill(id, dto, role, companyId) {
        const bill = await this.ensureBillAccessible(id, role, companyId);
        const rule = dto.ruleId ? await this.ensureRuleAccessible(dto.ruleId, role, companyId) : bill.rule;
        const amount = dto.amount ??
            (dto.area || dto.startDate || dto.endDate
                ? this.calculateAmount(dto.area ?? bill.area, rule.unitPrice, dto.startDate ?? bill.startDate.toISOString(), dto.endDate ?? bill.endDate.toISOString(), rule.cycle)
                : undefined);
        const buildingNo = dto.buildingNo !== undefined ? dto.buildingNo : bill.buildingNo;
        const unitNo = dto.unitNo !== undefined ? dto.unitNo : bill.unitNo;
        const roomNo = dto.roomNo !== undefined ? dto.roomNo : bill.roomNo;
        const houseNumber = dto.houseNumber ??
            this.composeHouseNumber(bill.houseNumber, buildingNo ?? undefined, unitNo ?? undefined, roomNo ?? undefined);
        return this.prisma.propertyBill.update({
            where: { id },
            data: {
                ruleId: rule.id,
                buildingNo,
                unitNo,
                roomNo,
                houseNumber,
                area: dto.area ?? bill.area,
                cycle: dto.cycle ?? bill.cycle,
                startDate: dto.startDate ? new Date(dto.startDate) : bill.startDate,
                endDate: dto.endDate ? new Date(dto.endDate) : bill.endDate,
                amount: amount ?? bill.amount,
                remark: dto.remark ?? bill.remark
            }
        });
    }
    async updateBillStatus(id, dto, role, companyId) {
        await this.ensureBillAccessible(id, role, companyId);
        return this.prisma.propertyBill.update({
            where: { id },
            data: {
                status: dto.status
            }
        });
    }
    async listBills(query, role, companyId) {
        const { page, size, ruleId, houseNumber, buildingNo, unitNo, roomNo, communityId, cycle, startDate, endDate } = query;
        const where = {
            ...(ruleId ? { ruleId } : {}),
            ...(houseNumber ? { houseNumber: { contains: houseNumber, mode: "insensitive" } } : {}),
            ...(buildingNo ? { buildingNo: { contains: buildingNo, mode: "insensitive" } } : {}),
            ...(unitNo ? { unitNo: { contains: unitNo, mode: "insensitive" } } : {}),
            ...(roomNo ? { roomNo: { contains: roomNo, mode: "insensitive" } } : {}),
            ...(communityId ? { rule: { communityId } } : {}),
            ...(cycle ? { cycle } : {}),
            ...(startDate || endDate
                ? {
                    startDate: {
                        gte: startDate ? new Date(startDate) : undefined
                    },
                    endDate: {
                        lte: endDate ? new Date(endDate) : undefined
                    }
                }
                : {})
        };
        if (role === client_1.UserRole.PROPERTY_ADMIN) {
            const ruleIds = await this.findRuleIdsByCompany(this.requireCompany(companyId));
            where.ruleId = where.ruleId
                ? where.ruleId
                : {
                    in: ruleIds
                };
            if (typeof where.ruleId === "object" && "in" in where.ruleId) {
                where.ruleId.in = ruleIds;
            }
        }
        const [data, total] = await this.prisma.$transaction([
            this.prisma.propertyBill.findMany({
                where,
                include: {
                    rule: {
                        include: { community: { include: { company: true } } }
                    }
                },
                orderBy: { createdAt: "desc" },
                skip: (page - 1) * size,
                take: size
            }),
            this.prisma.propertyBill.count({ where })
        ]);
        return this.paginatedResult(data, total, page, size);
    }
    async exportBills(query, role, companyId) {
        const bills = await this.listBills({ ...query, page: 1, size: 1000 }, role, companyId);
        const typedBills = bills.data;
        const workbook = new exceljs_1.default.Workbook();
        workbook.creator = "Property Management Platform";
        workbook.created = new Date();
        const sheet = workbook.addWorksheet("物业费账单", {
            views: [{ state: "frozen", ySplit: 1 }]
        });
        sheet.columns = [
            { header: "所属企业", key: "company", width: 20 },
            { header: "小区", key: "community", width: 20 },
            { header: "收费标准", key: "ruleName", width: 18 },
            { header: "楼栋号", key: "buildingNo", width: 12 },
            { header: "单元号", key: "unitNo", width: 12 },
            { header: "房号", key: "roomNo", width: 12 },
            { header: "户号", key: "houseNumber", width: 16 },
            { header: "面积(㎡)", key: "area", width: 12 },
            { header: "计费周期", key: "cycle", width: 14 },
            { header: "开始日期", key: "startDate", width: 14 },
            { header: "结束日期", key: "endDate", width: 14 },
            { header: "单价(元/㎡·周期)", key: "unitPrice", width: 18 },
            { header: "金额(元)", key: "amount", width: 12 },
            { header: "状态", key: "status", width: 12 }
        ];
        typedBills.forEach((bill) => {
            sheet.addRow({
                company: bill.rule.community.company.name,
                community: bill.rule.community.name,
                ruleName: bill.rule.name,
                buildingNo: bill.buildingNo,
                unitNo: bill.unitNo,
                roomNo: bill.roomNo,
                houseNumber: bill.houseNumber,
                area: bill.area,
                cycle: bill.cycle,
                startDate: this.formatDate(bill.startDate),
                endDate: this.formatDate(bill.endDate),
                unitPrice: bill.rule.unitPrice,
                amount: bill.amount,
                status: bill.status
            });
        });
        this.applySheetStyles(sheet);
        const arrayBuffer = await workbook.xlsx.writeBuffer();
        const buffer = buffer_1.Buffer.from(arrayBuffer);
        return {
            filename: `property-bills-${Date.now()}.xlsx`,
            mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            buffer
        };
    }
    async ensureRuleAccessible(id, role, companyId) {
        const rule = await this.prisma.propertyFeeRule.findUnique({
            where: { id },
            include: { community: true }
        });
        if (!rule) {
            throw new common_1.NotFoundException("Property fee rule not found");
        }
        if (role === client_1.UserRole.PROPERTY_ADMIN && rule.community.companyId !== this.requireCompany(companyId)) {
            throw new common_1.BadRequestException("Access denied");
        }
        return rule;
    }
    async ensureBillAccessible(id, role, companyId) {
        const bill = await this.prisma.propertyBill.findUnique({
            where: { id },
            include: {
                rule: { include: { community: true } }
            }
        });
        if (!bill) {
            throw new common_1.NotFoundException("Property bill not found");
        }
        if (role === client_1.UserRole.PROPERTY_ADMIN && bill.rule.community.companyId !== this.requireCompany(companyId)) {
            throw new common_1.BadRequestException("Access denied");
        }
        return bill;
    }
    calculateAmount(area, unitPrice, startDate, endDate, cycle) {
        const start = typeof startDate === "string" ? new Date(startDate) : startDate;
        const end = typeof endDate === "string" ? new Date(endDate) : endDate;
        const base = this.cycleToMonths(cycle);
        const duration = Math.max(1, (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth()) + 1);
        const months = duration <= 1 ? base : duration;
        return Number((area * unitPrice * months).toFixed(2));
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
    async findRuleIdsByCompany(companyId) {
        const rules = await this.prisma.propertyFeeRule.findMany({
            where: {
                community: { companyId }
            },
            select: { id: true }
        });
        return rules.map((rule) => rule.id);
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
                row.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFFFFF" } };
                row.font = { color: { argb: "FF111827" } };
            }
        });
    }
    composeHouseNumber(houseNumber, buildingNo, unitNo, roomNo) {
        if (houseNumber?.trim()) {
            return houseNumber.trim();
        }
        const segments = [buildingNo, unitNo, roomNo].filter((segment) => !!segment && segment.trim().length > 0);
        return segments.join("-");
    }
    cycleToMonths(cycle) {
        switch (cycle) {
            case "QUARTERLY":
                return 3;
            case "YEARLY":
                return 12;
            default:
                return 1;
        }
    }
};
exports.FeesService = FeesService;
exports.FeesService = FeesService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], FeesService);
