import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { BillingCycle, Prisma, PropertyBillStatus, UserRole } from "@prisma/client";
import ExcelJS from "exceljs";
import { Buffer } from "buffer";
import { PrismaService } from "../prisma/prisma.service";
import { CreateFeeRuleDto } from "./dto/create-fee-rule.dto";
import { UpdateFeeRuleDto } from "./dto/update-fee-rule.dto";
import { QueryFeeRuleDto } from "./dto/query-fee-rule.dto";
import { CreateBillDto } from "./dto/create-bill.dto";
import { UpdateBillDto } from "./dto/update-bill.dto";
import { QueryBillDto } from "./dto/query-bill.dto";
import { UpdateBillStatusDto } from "./dto/update-bill-status.dto";

@Injectable()
export class FeesService {
  constructor(private readonly prisma: PrismaService) {}

  async createRule(dto: CreateFeeRuleDto, role: UserRole, companyId?: string) {
    const targetCompanyId =
      role === UserRole.PROPERTY_ADMIN ? this.requireCompany(companyId) : await this.getCompanyByCommunity(dto.communityId);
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

  async listRules(query: QueryFeeRuleDto, role: UserRole, companyId?: string) {
    const { page, size, communityId, keyword } = query;
    const where: Prisma.PropertyFeeRuleWhereInput = {
      ...(communityId ? { communityId } : {}),
      ...(keyword ? { name: { contains: keyword, mode: "insensitive" } } : {})
    };

    if (role === UserRole.PROPERTY_ADMIN) {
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

  async updateRule(id: string, dto: UpdateFeeRuleDto, role: UserRole, companyId?: string) {
    const rule = await this.ensureRuleAccessible(id, role, companyId);
    if (dto.communityId && dto.communityId !== rule.communityId) {
      const targetCompanyId =
        role === UserRole.PROPERTY_ADMIN ? this.requireCompany(companyId) : await this.getCompanyByCommunity(dto.communityId);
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

  async deleteRule(id: string, role: UserRole, companyId?: string) {
    await this.ensureRuleAccessible(id, role, companyId);
    await this.prisma.propertyFeeRule.delete({ where: { id } });
    return { success: true };
  }

  async createBill(dto: CreateBillDto, role: UserRole, companyId?: string) {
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

  async updateBill(id: string, dto: UpdateBillDto, role: UserRole, companyId?: string) {
    const bill = await this.ensureBillAccessible(id, role, companyId);
    const rule = dto.ruleId ? await this.ensureRuleAccessible(dto.ruleId, role, companyId) : bill.rule;
    const amount =
      dto.amount ??
      (dto.area || dto.startDate || dto.endDate
        ? this.calculateAmount(
            dto.area ?? bill.area,
            rule.unitPrice,
            dto.startDate ?? bill.startDate.toISOString(),
            dto.endDate ?? bill.endDate.toISOString(),
            rule.cycle
          )
        : undefined);
    const buildingNo = dto.buildingNo !== undefined ? dto.buildingNo : bill.buildingNo;
    const unitNo = dto.unitNo !== undefined ? dto.unitNo : bill.unitNo;
    const roomNo = dto.roomNo !== undefined ? dto.roomNo : bill.roomNo;
    const houseNumber =
      dto.houseNumber ??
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

  async updateBillStatus(id: string, dto: UpdateBillStatusDto, role: UserRole, companyId?: string) {
    await this.ensureBillAccessible(id, role, companyId);
    return this.prisma.propertyBill.update({
      where: { id },
      data: {
        status: dto.status
      }
    });
  }

  async listBills(query: QueryBillDto, role: UserRole, companyId?: string) {
    const { page, size, ruleId, houseNumber, buildingNo, unitNo, roomNo, communityId, cycle, startDate, endDate } = query;
    const where: Prisma.PropertyBillWhereInput = {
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

    if (role === UserRole.PROPERTY_ADMIN) {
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

  async exportBills(query: QueryBillDto, role: UserRole, companyId?: string) {
    const bills = await this.listBills({ ...query, page: 1, size: 1000 }, role, companyId);
    const typedBills = bills.data as Array<{
      rule: { name: string; unitPrice: number; community: { name: string; company: { name: string } } };
      buildingNo?: string | null;
      unitNo?: string | null;
      roomNo?: string | null;
      houseNumber: string;
      cycle: string;
      startDate: Date;
      endDate: Date;
      area: number;
      amount: number;
      status: PropertyBillStatus;
    }>;

    const workbook = new ExcelJS.Workbook();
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
    const buffer = Buffer.from(arrayBuffer);

    return {
      filename: `property-bills-${Date.now()}.xlsx`,
      mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      buffer
    };
  }

  private async ensureRuleAccessible(id: string, role: UserRole, companyId?: string) {
    const rule = await this.prisma.propertyFeeRule.findUnique({
      where: { id },
      include: { community: true }
    });
    if (!rule) {
      throw new NotFoundException("Property fee rule not found");
    }
    if (role === UserRole.PROPERTY_ADMIN && rule.community.companyId !== this.requireCompany(companyId)) {
      throw new BadRequestException("Access denied");
    }
    return rule;
  }

  private async ensureBillAccessible(id: string, role: UserRole, companyId?: string) {
    const bill = await this.prisma.propertyBill.findUnique({
      where: { id },
      include: {
        rule: { include: { community: true } }
      }
    });
    if (!bill) {
      throw new NotFoundException("Property bill not found");
    }
    if (role === UserRole.PROPERTY_ADMIN && bill.rule.community.companyId !== this.requireCompany(companyId)) {
      throw new BadRequestException("Access denied");
    }
    return bill;
  }

  private calculateAmount(
    area: number,
    unitPrice: number,
    startDate: string | Date,
    endDate: string | Date,
    cycle: BillingCycle
  ) {
    const start = typeof startDate === "string" ? new Date(startDate) : startDate;
    const end = typeof endDate === "string" ? new Date(endDate) : endDate;
    const base = this.cycleToMonths(cycle);
    const duration = Math.max(
      1,
      (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth()) + 1
    );
    const months = duration <= 1 ? base : duration;
    return Number((area * unitPrice * months).toFixed(2));
  }

  private async ensureCommunityOwnedByCompany(communityId: string, companyId: string) {
    const community = await this.prisma.community.findUnique({
      where: { id: communityId }
    });
    if (!community || community.companyId !== companyId) {
      throw new BadRequestException("Community does not belong to current company");
    }
  }

  private async getCompanyByCommunity(communityId: string) {
    const community = await this.prisma.community.findUnique({
      where: { id: communityId }
    });
    if (!community) {
      throw new BadRequestException("Community not found");
    }
    return community.companyId;
  }

  private async findRuleIdsByCompany(companyId: string) {
    const rules = await this.prisma.propertyFeeRule.findMany({
      where: {
        community: { companyId }
      },
      select: { id: true }
    });
    return rules.map((rule) => rule.id);
  }

  private requireCompany(companyId?: string | null) {
    if (!companyId) {
      throw new BadRequestException("Company context is required");
    }
    return companyId;
  }

  private paginatedResult(data: unknown, total: number, page: number, size: number) {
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

  private formatDate(value: Date) {
    return value.toISOString().split("T")[0];
  }

  private applySheetStyles(sheet: ExcelJS.Worksheet) {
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

  private composeHouseNumber(
    houseNumber?: string,
    buildingNo?: string,
    unitNo?: string,
    roomNo?: string
  ): string {
    if (houseNumber?.trim()) {
      return houseNumber.trim();
    }
    const segments = [buildingNo, unitNo, roomNo].filter((segment) => !!segment && segment.trim().length > 0);
    return segments.join("-");
  }

  private cycleToMonths(cycle: BillingCycle) {
    switch (cycle) {
      case "QUARTERLY":
        return 3;
      case "YEARLY":
        return 12;
      default:
        return 1;
    }
  }
}
