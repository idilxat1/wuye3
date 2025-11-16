import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { CreateCommunityDto } from "./dto/create-community.dto";
import { UpdateCommunityDto } from "./dto/update-community.dto";
import { QueryCommunityDto } from "./dto/query-community.dto";
import * as ExcelJS from "exceljs";
import { Buffer } from "buffer";

@Injectable()
export class CommunitiesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateCommunityDto, currentCompanyId?: string) {
    const companyId = currentCompanyId ?? dto.companyId;
    if (!companyId) {
      throw new BadRequestException("Company context is required");
    }
    await this.ensureCompanyExists(companyId);
    const hasOwnersCommittee = dto.hasOwnersCommittee ?? false;
    const ownersCommitteeHasParty = hasOwnersCommittee ? dto.ownersCommitteeHasParty ?? false : false;
    return this.prisma.community.create({
      data: {
        name: dto.name,
        companyId,
        totalHouses: dto.totalHouses,
        actualHouses: dto.actualHouses,
        parkingSpots: dto.parkingSpots ?? 0,
        elevators: dto.elevators ?? 0,
        buildingCount: dto.buildingCount ?? 0,
        ebikeCharging: dto.ebikeCharging ?? 0,
        carCharging: dto.carCharging ?? 0,
        ebikeCount: dto.ebikeCount ?? 0,
        landArea: dto.landArea ?? null,
        buildingArea: dto.buildingArea ?? null,
        residentialArea: dto.residentialArea ?? null,
        commercialArea: dto.commercialArea ?? null,
        hasSecondaryWaterSupply: dto.hasSecondaryWaterSupply ?? false,
        isTransferElectricity: dto.isTransferElectricity ?? false,
        hasOwnersCommittee,
        ownersCommitteeMembers: hasOwnersCommittee ? dto.ownersCommitteeMembers ?? 0 : 0,
        ownersCommitteeHasParty,
        ownersCommitteePartyMembers: ownersCommitteeHasParty ? dto.ownersCommitteePartyMembers ?? 0 : 0,
        address: dto.address,
        latitude: dto.latitude ? Number(dto.latitude) : null,
        longitude: dto.longitude ? Number(dto.longitude) : null
      }
    });
  }

  async findAll(query: QueryCommunityDto, currentCompanyId?: string) {
    const { page, size, keyword, companyId } = query;
    const targetCompanyId = currentCompanyId ?? companyId;
    const where: Prisma.CommunityWhereInput = {
      ...(keyword
        ? {
            name: { contains: keyword, mode: "insensitive" }
          }
        : {}),
      ...(targetCompanyId ? { companyId: targetCompanyId } : {})
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.community.findMany({
        where,
        include: {
          company: true
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * size,
        take: size
      }),
      this.prisma.community.count({ where })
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

  async findOne(id: string, currentCompanyId?: string) {
    const community = await this.prisma.community.findUnique({
      where: { id },
      include: { company: true }
    });
    if (!community) {
      throw new NotFoundException("Community not found");
    }
    if (currentCompanyId && community.companyId !== currentCompanyId) {
      throw new BadRequestException("Access denied");
    }
    return community;
  }

  async update(id: string, dto: UpdateCommunityDto, currentCompanyId?: string) {
    const community = await this.findOne(id, currentCompanyId);
    const targetCompanyId = currentCompanyId ?? dto.companyId ?? community.companyId;
    if (!targetCompanyId) {
      throw new BadRequestException("Company context is required");
    }
    await this.ensureCompanyExists(targetCompanyId);
    const hasOwnersCommittee =
      dto.hasOwnersCommittee !== undefined ? dto.hasOwnersCommittee : community.hasOwnersCommittee;
    const ownersCommitteeHasParty = hasOwnersCommittee
      ? dto.ownersCommitteeHasParty !== undefined
        ? dto.ownersCommitteeHasParty
        : community.ownersCommitteeHasParty
      : false;

    return this.prisma.community.update({
      where: { id },
      data: {
        name: dto.name ?? community.name,
        companyId: targetCompanyId,
        totalHouses: dto.totalHouses ?? community.totalHouses,
        actualHouses: dto.actualHouses ?? community.actualHouses,
        parkingSpots: dto.parkingSpots ?? community.parkingSpots,
        elevators: dto.elevators ?? community.elevators,
        buildingCount: dto.buildingCount ?? community.buildingCount,
        ebikeCharging: dto.ebikeCharging ?? community.ebikeCharging,
        carCharging: dto.carCharging ?? community.carCharging,
        ebikeCount: dto.ebikeCount ?? community.ebikeCount,
        landArea: dto.landArea ?? community.landArea,
        buildingArea: dto.buildingArea ?? community.buildingArea,
        residentialArea: dto.residentialArea ?? community.residentialArea,
        commercialArea: dto.commercialArea ?? community.commercialArea,
        hasSecondaryWaterSupply:
          dto.hasSecondaryWaterSupply !== undefined ? dto.hasSecondaryWaterSupply : community.hasSecondaryWaterSupply,
        isTransferElectricity:
          dto.isTransferElectricity !== undefined ? dto.isTransferElectricity : community.isTransferElectricity,
        hasOwnersCommittee,
        ownersCommitteeMembers: hasOwnersCommittee
          ? dto.ownersCommitteeMembers ?? community.ownersCommitteeMembers
          : 0,
        ownersCommitteeHasParty,
        ownersCommitteePartyMembers: ownersCommitteeHasParty
          ? dto.ownersCommitteePartyMembers ?? community.ownersCommitteePartyMembers
          : 0,
        address: dto.address ?? community.address,
        latitude: dto.latitude ? Number(dto.latitude) : community.latitude,
        longitude: dto.longitude ? Number(dto.longitude) : community.longitude
      }
    });
  }

  async remove(id: string, currentCompanyId?: string) {
    await this.findOne(id, currentCompanyId);
    await this.prisma.community.delete({ where: { id } });
    return { success: true };
  }

  async exportCommunities(query: QueryCommunityDto, currentCompanyId?: string) {
    const { keyword, companyId } = query;
    const targetCompanyId = currentCompanyId ?? companyId;
    const where: Prisma.CommunityWhereInput = {
      ...(keyword
        ? {
            name: { contains: keyword, mode: "insensitive" }
          }
        : {}),
      ...(targetCompanyId ? { companyId: targetCompanyId } : {})
    };

    const communities = await this.prisma.community.findMany({
      where,
      include: { company: true },
      orderBy: { createdAt: "desc" }
    });

    const workbook = new ExcelJS.Workbook();
    workbook.creator = "Property Management Platform";
    workbook.created = new Date();
    const sheet = workbook.addWorksheet("小区清单", { views: [{ state: "frozen", ySplit: 1 }] });

    sheet.columns = [
      { header: "序号", key: "index", width: 8 },
      { header: "小区名称", key: "name", width: 24 },
      { header: "所属企业", key: "company", width: 24 },
      { header: "总户数", key: "totalHouses", width: 12 },
      { header: "实际户数", key: "actualHouses", width: 12 },
      { header: "停车位", key: "parkingSpots", width: 12 },
      { header: "电梯数", key: "elevators", width: 10 },
      { header: "楼栋数", key: "buildingCount", width: 10 },
      { header: "电瓶车桩", key: "ebikeCharging", width: 12 },
      { header: "汽车桩", key: "carCharging", width: 10 },
      { header: "电瓶车保有量", key: "ebikeCount", width: 16 },
      { header: "二次供水", key: "hasSecondaryWaterSupply", width: 12 },
      { header: "转供电", key: "isTransferElectricity", width: 10 },
      { header: "有业委会", key: "hasOwnersCommittee", width: 12 },
      { header: "业委会人数", key: "ownersCommitteeMembers", width: 12 },
      { header: "业委会党支部", key: "ownersCommitteeHasParty", width: 12 },
      { header: "业委会党员数", key: "ownersCommitteePartyMembers", width: 14 },
      { header: "用地面积(㎡)", key: "landArea", width: 16 },
      { header: "建筑面积(㎡)", key: "buildingArea", width: 16 },
      { header: "住宅面积(㎡)", key: "residentialArea", width: 16 },
      { header: "商业面积(㎡)", key: "commercialArea", width: 16 },
      { header: "纬度", key: "latitude", width: 14 },
      { header: "经度", key: "longitude", width: 14 },
      { header: "地址", key: "address", width: 40 }
    ];

    communities.forEach((community, index) => {
      sheet.addRow({
        index: index + 1,
        name: community.name,
        company: community.company?.name ?? "--",
        totalHouses: community.totalHouses,
        actualHouses: community.actualHouses,
        parkingSpots: community.parkingSpots ?? 0,
        elevators: community.elevators ?? 0,
        buildingCount: community.buildingCount ?? 0,
        ebikeCharging: community.ebikeCharging ?? 0,
        carCharging: community.carCharging ?? 0,
        ebikeCount: community.ebikeCount ?? 0,
        hasSecondaryWaterSupply: this.formatBoolean(community.hasSecondaryWaterSupply),
        isTransferElectricity: this.formatBoolean(community.isTransferElectricity),
        hasOwnersCommittee: this.formatBoolean(community.hasOwnersCommittee),
        ownersCommitteeMembers: community.ownersCommitteeMembers ?? 0,
        ownersCommitteeHasParty: this.formatBoolean(community.ownersCommitteeHasParty),
        ownersCommitteePartyMembers: community.ownersCommitteePartyMembers ?? 0,
        landArea: community.landArea ?? "",
        buildingArea: community.buildingArea ?? "",
        residentialArea: community.residentialArea ?? "",
        commercialArea: community.commercialArea ?? "",
        latitude: community.latitude ?? "",
        longitude: community.longitude ?? "",
        address: community.address ?? ""
      });
    });

    this.applySheetStyles(sheet);
    const arrayBuffer = await workbook.xlsx.writeBuffer();
    const buffer = Buffer.from(arrayBuffer);

    return {
      filename: `communities-${Date.now()}.xlsx`,
      mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      buffer
    };
  }

  private async ensureCompanyExists(companyId?: string) {
    if (!companyId) return;
    const exists = await this.prisma.company.findUnique({ where: { id: companyId } });
    if (!exists) {
      throw new BadRequestException("Referenced company does not exist");
    }
  }

  private formatBoolean(value?: boolean | null) {
    return value ? "是" : "否";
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
}
