import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma, UserRole } from "@prisma/client";
import ExcelJS from "exceljs";
import { Buffer } from "buffer";
import { PrismaService } from "../prisma/prisma.service";
import { CreateMerchantDto } from "./dto/create-merchant.dto";
import { UpdateMerchantDto } from "./dto/update-merchant.dto";
import { QueryMerchantDto } from "./dto/query-merchant.dto";
import { CreateRecordDto } from "./dto/create-record.dto";
import { UpdateRecordDto } from "./dto/update-record.dto";
import { QueryRecordDto } from "./dto/query-record.dto";
import { ImportRecordsDto } from "./dto/import-records.dto";

@Injectable()
export class ElectricityService {
  constructor(private readonly prisma: PrismaService) {}

  async createMerchant(dto: CreateMerchantDto, role: UserRole, companyId?: string) {
    const targetCompanyId = role === UserRole.PROPERTY_ADMIN ? this.requireCompany(companyId) : await this.getCompanyByCommunity(dto.communityId);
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

  async updateMerchant(id: string, dto: UpdateMerchantDto, role: UserRole, companyId?: string) {
    const merchant = await this.ensureMerchantAccessible(id, role, companyId);
    if (dto.communityId) {
      const targetCompanyId =
        role === UserRole.PROPERTY_ADMIN ? this.requireCompany(companyId) : await this.getCompanyByCommunity(dto.communityId);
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

  async deleteMerchant(id: string, role: UserRole, companyId?: string) {
    await this.ensureMerchantAccessible(id, role, companyId);
    await this.prisma.electricityMerchant.delete({ where: { id } });
    return { success: true };
  }

  async listMerchants(query: QueryMerchantDto, role: UserRole, companyId?: string) {
    const { page, size, keyword, communityId } = query;
    const where: Prisma.ElectricityMerchantWhereInput = {
      ...(keyword ? { name: { contains: keyword, mode: "insensitive" } } : {}),
      ...(communityId ? { communityId } : {})
    };

    if (role === UserRole.PROPERTY_ADMIN) {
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

  async createRecord(dto: CreateRecordDto, role: UserRole, companyId?: string) {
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

  async updateRecord(id: string, dto: UpdateRecordDto, role: UserRole, companyId?: string) {
    const record = await this.ensureRecordAccessible(id, role, companyId);
    const targetMerchant =
      dto.merchantId && dto.merchantId !== record.merchantId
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

  async deleteRecord(id: string, role: UserRole, companyId?: string) {
    await this.ensureRecordAccessible(id, role, companyId);
    await this.prisma.electricityRecord.delete({ where: { id } });
    return { success: true };
  }

  async listRecords(query: QueryRecordDto, role: UserRole, companyId?: string) {
    const { page, size, merchantId, startDate, endDate } = query;
    const where: Prisma.ElectricityRecordWhereInput = {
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

    if (role === UserRole.PROPERTY_ADMIN) {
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

  async importRecords(dto: ImportRecordsDto, role: UserRole, companyId?: string) {
    const created: string[] = [];
    for (const record of dto.records) {
      const createdRecord = await this.createRecord(record, role, companyId);
      created.push(createdRecord.id);
    }
    return {
      success: true,
      count: created.length
    };
  }

  async exportRecords(query: QueryRecordDto, role: UserRole, companyId?: string) {
    const records = await this.listRecords({ ...query, page: 1, size: 1000 }, role, companyId);
    const typedRecords = records.data as Array<{
      merchant: { name: string; price: number; community: { name: string; company: { name: string } } };
      recordDate: Date;
      meterReading: number;
      electricityUsed: number;
      amount: number;
    }>;

    const workbook = new ExcelJS.Workbook();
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
    const buffer = Buffer.from(arrayBuffer);

    return {
      filename: `electricity-records-${Date.now()}.xlsx`,
      mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      buffer
    };
  }

  private async ensureMerchantAccessible(id: string, role: UserRole, companyId?: string) {
    const merchant = await this.prisma.electricityMerchant.findUnique({
      where: { id },
      include: { community: true }
    });
    if (!merchant) {
      throw new NotFoundException("Electricity merchant not found");
    }
    if (role === UserRole.PROPERTY_ADMIN) {
      if (merchant.community.companyId !== this.requireCompany(companyId)) {
        throw new BadRequestException("Access denied");
      }
    }
    return merchant;
  }

  private async ensureRecordAccessible(id: string, role: UserRole, companyId?: string) {
    const record = await this.prisma.electricityRecord.findUnique({
      where: { id },
      include: {
        merchant: {
          include: { community: true }
        }
      }
    });
    if (!record) {
      throw new NotFoundException("Electricity record not found");
    }
    if (role === UserRole.PROPERTY_ADMIN) {
      if (record.merchant.community.companyId !== this.requireCompany(companyId)) {
        throw new BadRequestException("Access denied");
      }
    }
    return record;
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

  private async findMerchantIdsByCompany(companyId: string) {
    const merchants = await this.prisma.electricityMerchant.findMany({
      where: {
        community: { companyId }
      },
      select: { id: true }
    });
    return merchants.map((m) => m.id);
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
        row.fill = { type: "pattern", pattern: "solid", fgColor: { argb: rowNumber % 2 === 0 ? "FF0B1120" : "FF111827" } };
      }
    });
  }
}
