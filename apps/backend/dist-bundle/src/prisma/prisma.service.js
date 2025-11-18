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
var PrismaService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PrismaService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
let PrismaService = PrismaService_1 = class PrismaService extends client_1.PrismaClient {
    constructor() {
        const normalizedUrl = PrismaService_1.normalizeDatabaseUrl(process.env.DATABASE_URL);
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
        this.logger = new common_1.Logger(PrismaService_1.name);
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
    static normalizeDatabaseUrl(rawUrl) {
        if (!rawUrl)
            return rawUrl;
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
        }
        catch {
            return rawUrl;
        }
    }
};
exports.PrismaService = PrismaService;
exports.PrismaService = PrismaService = PrismaService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [])
], PrismaService);
