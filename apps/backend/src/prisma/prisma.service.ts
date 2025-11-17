import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    const normalizedUrl = PrismaService.normalizeDatabaseUrl(process.env.DATABASE_URL);
    if (normalizedUrl && normalizedUrl !== process.env.DATABASE_URL) {
      process.env.DATABASE_URL = normalizedUrl;
    }
    super({
      datasources: normalizedUrl
        ? {
            db: {
              url: normalizedUrl
            }
          }
        : undefined
    });
    if (!process.env.DATABASE_URL) {
      this.logger.warn("DATABASE_URL 未配置，Prisma 将无法访问数据库");
    }
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  private static normalizeDatabaseUrl(rawUrl?: string) {
    if (!rawUrl) return rawUrl;
    try {
      const parsed = new URL(rawUrl);
      const host = parsed.hostname;
      if (host.includes("supabase.co") || host.includes("supabase.com")) {
        if (!parsed.searchParams.has("sslmode")) {
          parsed.searchParams.append("sslmode", "require");
        }
        if (!parsed.searchParams.has("pgbouncer")) {
          parsed.searchParams.append("pgbouncer", "true");
        }
        if (!parsed.searchParams.has("connection_limit")) {
          parsed.searchParams.append("connection_limit", "1");
        }
        return parsed.toString();
      }
      return rawUrl;
    } catch {
      return rawUrl;
    }
  }
}
