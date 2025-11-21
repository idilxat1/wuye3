import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { AuthUser } from "../auth/interfaces/auth-user.interface";

@Injectable()
export class LogsService {
  constructor(private readonly prisma: PrismaService) {}

  async record(
    user: AuthUser,
    action: string,
    resource: string,
    details?: Prisma.InputJsonObject
  ) {
    await this.prisma.operationLog.create({
      data: {
        userId: user.id,
        username: user.username,
        role: user.role,
        action,
        resource,
        details: details ?? undefined,
      },
    });
  }
}
