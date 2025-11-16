import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma, PartyType as PrismaPartyType } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { CreateCompanyDto } from "./dto/create-company.dto";
import { UpdateCompanyDto } from "./dto/update-company.dto";
import { QueryCompanyDto } from "./dto/query-company.dto";

@Injectable()
export class CompaniesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateCompanyDto) {
    return this.prisma.company
      .create({
        data: this.buildCreateData(dto)
      })
      .catch((error) => {
        this.handlePrismaError(error);
      });
  }

  async findAll(query: QueryCompanyDto) {
    const { page, size, keyword } = query;
    const where: Prisma.CompanyWhereInput | undefined = keyword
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

  async findOne(id: string) {
    const company = await this.prisma.company.findUnique({
      where: { id }
    });

    if (!company) {
      throw new NotFoundException("Company not found");
    }

    return company;
  }

  async update(id: string, dto: UpdateCompanyDto) {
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

  private async ensureExists(id: string) {
    const exists = await this.prisma.company.findUnique({ where: { id } });
    if (!exists) {
      throw new NotFoundException("Company not found");
    }
  }

  private buildCreateData(dto: CreateCompanyDto): Prisma.CompanyCreateInput {
    return {
      name: dto.name,
      legalPerson: dto.legalPerson,
      legalPhone: dto.legalPhone,
      leader: dto.leader,
      leaderPhone: dto.leaderPhone,
      unifiedCode: dto.unifiedCode,
      hasParty: dto.hasParty,
      partyType: dto.hasParty ? (dto.partyType as PrismaPartyType) : null,
      partyMemberCount: dto.hasParty ? dto.partyMemberCount ?? 0 : 0
    };
  }

  private buildUpdateData(dto: UpdateCompanyDto): Prisma.CompanyUpdateInput {
    const data: Prisma.CompanyUpdateInput = {};

    if (dto.name !== undefined) data.name = dto.name;
    if (dto.legalPerson !== undefined) data.legalPerson = dto.legalPerson;
    if (dto.legalPhone !== undefined) data.legalPhone = dto.legalPhone;
    if (dto.leader !== undefined) data.leader = dto.leader;
    if (dto.leaderPhone !== undefined) data.leaderPhone = dto.leaderPhone;
    if (dto.unifiedCode !== undefined) data.unifiedCode = dto.unifiedCode;

    if (dto.hasParty !== undefined) {
      data.hasParty = dto.hasParty;
      if (dto.hasParty) {
        data.partyType = dto.partyType as PrismaPartyType;
        data.partyMemberCount = dto.partyMemberCount ?? 0;
      } else {
        data.partyType = null;
        data.partyMemberCount = 0;
      }
    } else {
      if (dto.partyType !== undefined) data.partyType = dto.partyType as PrismaPartyType;
      if (dto.partyMemberCount !== undefined) data.partyMemberCount = dto.partyMemberCount;
    }

    return data;
  }

  private handlePrismaError(error: unknown): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        throw new BadRequestException("Unified social credit code already exists");
      }
    }

    throw error;
  }
}



