import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma, UserRole } from "@prisma/client";
import * as bcrypt from "bcryptjs";
import { PrismaService } from "../prisma/prisma.service";
import { CreateUserDto } from "./dto/create-user.dto";
import { UpdateUserDto } from "./dto/update-user.dto";
import { QueryUserDto } from "./dto/query-user.dto";
import { UpdateUserStatusDto } from "./dto/update-user-status.dto";
import { DEFAULT_USER_PASSWORD, PASSWORD_SALT_ROUNDS } from "../auth/constants";

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateUserDto) {
    await this.ensureCompanyConstraint(dto.role, dto.companyId);
    const password = await this.hashPassword(dto.password ?? DEFAULT_USER_PASSWORD);

    return this.prisma.user
      .create({
        data: {
          username: dto.username,
          name: dto.name,
          phone: dto.phone,
          role: dto.role,
          companyId: dto.role === UserRole.PROPERTY_ADMIN ? dto.companyId ?? null : null,
          password
        },
        select: this.userSelect()
      })
      .catch((error) => this.handlePrismaError(error));
  }

  async findAll(query: QueryUserDto) {
    const { page, size, keyword, role, companyId } = query;
    const where: Prisma.UserWhereInput = {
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

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: { company: true }
    });
    if (!user) {
      throw new NotFoundException("User not found");
    }
    return user;
  }

  async update(id: string, dto: UpdateUserDto) {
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
          companyId: role === UserRole.PROPERTY_ADMIN ? companyId ?? null : null
        },
        select: this.userSelect()
      })
      .catch((error) => this.handlePrismaError(error));
  }

  async remove(id: string) {
    await this.ensureUserExists(id);
    await this.prisma.user.delete({ where: { id } });
    return { success: true };
  }

  async resetPassword(id: string) {
    await this.ensureUserExists(id);
    const password = await this.hashPassword(DEFAULT_USER_PASSWORD);
    await this.prisma.user.update({
      where: { id },
      data: { password }
    });
    return { success: true };
  }

  async updateStatus(id: string, dto: UpdateUserStatusDto) {
    await this.ensureUserExists(id);
    return this.prisma.user.update({
      where: { id },
      data: { status: dto.status },
      select: this.userSelect()
    });
  }

  private async ensureCompanyConstraint(role: UserRole, companyId?: string) {
    if (role === UserRole.PROPERTY_ADMIN) {
      if (!companyId) {
        throw new BadRequestException("Property administrator must be linked to a company");
      }
      const companyExists = await this.prisma.company.findUnique({ where: { id: companyId } });
      if (!companyExists) {
        throw new BadRequestException("Linked company does not exist");
      }
    }
  }

  private async ensureUserExists(id: string) {
    const exists = await this.prisma.user.findUnique({ where: { id } });
    if (!exists) {
      throw new NotFoundException("User not found");
    }
  }

  private async hashPassword(password: string) {
    return bcrypt.hash(password, PASSWORD_SALT_ROUNDS);
  }

  private userSelect(): Prisma.UserSelect {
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

  private handlePrismaError(error: unknown): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        throw new BadRequestException("Username already exists");
      }
    }
    throw error;
  }
}
