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
Object.defineProperty(exports, "__esModule", { value: true });
exports.DatabaseMaintenanceService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const prisma_service_1 = require("../prisma/prisma.service");
let DatabaseMaintenanceService = class DatabaseMaintenanceService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async overview() {
        const now = new Date();
        const startRange = new Date(now);
        startRange.setDate(now.getDate() - 6);
        const [backupPlans, backupRunsByStatus, lastBackupRun, schemaChangeStats, lastAppliedSchemaChange, activeRuleCount, dqOpenViolations, lastViolation, archivePolicies, archiveRunAggregates, lastArchiveRun, indexOpenIssues, lastIndexInsight, auditEventsLast7Days, latestAuditEvent] = await Promise.all([
            this.prisma.databaseBackupPlan.count(),
            this.prisma.databaseBackupRun.groupBy({
                by: ["status"],
                _count: true
            }),
            this.prisma.databaseBackupRun.findFirst({
                orderBy: { startedAt: "desc" },
                include: {
                    plan: {
                        select: { id: true, name: true }
                    }
                }
            }),
            this.prisma.schemaChange.groupBy({
                by: ["status"],
                _count: true
            }),
            this.prisma.schemaChange.findFirst({
                where: { status: client_1.SchemaChangeStatus.APPLIED },
                orderBy: { appliedAt: "desc" }
            }),
            this.prisma.dataQualityRule.count({
                where: { state: client_1.DataQualityRuleState.ACTIVE }
            }),
            this.prisma.dataQualityViolation.count({
                where: { status: { in: [client_1.DataQualityViolationStatus.OPEN, client_1.DataQualityViolationStatus.ACKNOWLEDGED] } }
            }),
            this.prisma.dataQualityViolation.findFirst({
                orderBy: { detectedAt: "desc" }
            }),
            this.prisma.archivePolicy.count({
                where: { status: { not: client_1.MaintenancePlanStatus.DRAFT } }
            }),
            this.prisma.archiveRun.aggregate({
                _sum: {
                    processedRows: true,
                    transferredBytes: true
                }
            }),
            this.prisma.archiveRun.findFirst({
                orderBy: { startedAt: "desc" },
                include: { policy: { select: { id: true, name: true } } }
            }),
            this.prisma.indexInsight.count({
                where: { status: { in: [client_1.IndexInsightStatus.OPEN, client_1.IndexInsightStatus.PLANNED] } }
            }),
            this.prisma.indexInsight.findFirst({
                orderBy: { detectedAt: "desc" }
            }),
            this.prisma.auditEvent.count({
                where: {
                    createdAt: {
                        gte: startRange
                    }
                }
            }),
            this.prisma.auditEvent.findFirst({
                orderBy: { createdAt: "desc" }
            })
        ]);
        const successCount = backupRunsByStatus.find((item) => item.status === client_1.MaintenanceRunStatus.SUCCESS)?._count ?? 0;
        const totalRuns = backupRunsByStatus.reduce((sum, item) => sum + item._count, 0);
        return {
            backups: {
                plans: backupPlans,
                successRate: totalRuns ? successCount / totalRuns : 0,
                lastRun: lastBackupRun
            },
            schemaChanges: {
                total: schemaChangeStats.reduce((sum, item) => sum + item._count, 0),
                statusBreakdown: schemaChangeStats.reduce((acc, item) => {
                    acc[item.status] = item._count;
                    return acc;
                }, {}),
                lastAppliedAt: lastAppliedSchemaChange?.appliedAt
            },
            dataQuality: {
                activeRules: activeRuleCount,
                openViolations: dqOpenViolations,
                lastViolationAt: lastViolation?.detectedAt
            },
            archiving: {
                activePolicies: archivePolicies,
                totalRows: archiveRunAggregates._sum.processedRows ?? 0,
                totalBytes: archiveRunAggregates._sum.transferredBytes ?? 0,
                lastRun: lastArchiveRun
            },
            indexes: {
                openIssues: indexOpenIssues,
                lastDetectedAt: lastIndexInsight?.detectedAt
            },
            audit: {
                lastSevenDays: auditEventsLast7Days,
                latestEvent: latestAuditEvent
            }
        };
    }
    async listBackupPlans(query) {
        const { page, size, status, type, keyword } = query;
        const where = {
            ...(status ? { status } : {}),
            ...(type ? { type } : {}),
            ...(keyword
                ? {
                    OR: [
                        { name: { contains: keyword, mode: "insensitive" } },
                        { storageEndpoint: { contains: keyword, mode: "insensitive" } }
                    ]
                }
                : {})
        };
        const [data, total] = await this.prisma.$transaction([
            this.prisma.databaseBackupPlan.findMany({
                where,
                orderBy: { createdAt: "desc" },
                skip: (page - 1) * size,
                take: size
            }),
            this.prisma.databaseBackupPlan.count({ where })
        ]);
        return {
            data,
            meta: this.buildMeta(total, page, size)
        };
    }
    createBackupPlan(dto) {
        const { nextRunAt, ...rest } = dto;
        return this.prisma.databaseBackupPlan.create({
            data: {
                ...rest,
                nextRunAt: nextRunAt ? new Date(nextRunAt) : undefined
            }
        });
    }
    updateBackupPlan(id, dto) {
        const { nextRunAt, ...rest } = dto;
        return this.prisma.databaseBackupPlan.update({
            where: { id },
            data: {
                ...rest,
                nextRunAt: nextRunAt ? new Date(nextRunAt) : undefined
            }
        });
    }
    async recordBackupRun(planId, dto) {
        const { nextRunAt, startedAt, completedAt, ...rest } = dto;
        const run = await this.prisma.databaseBackupRun.create({
            data: {
                ...rest,
                planId,
                startedAt: startedAt ? new Date(startedAt) : undefined,
                completedAt: completedAt ? new Date(completedAt) : undefined
            }
        });
        await this.prisma.databaseBackupPlan.update({
            where: { id: planId },
            data: {
                lastRunAt: run.completedAt ?? run.startedAt ?? new Date(),
                lastOutcome: dto.status,
                nextRunAt: nextRunAt ? new Date(nextRunAt) : undefined
            }
        });
        return run;
    }
    async triggerBackupPlan(planId) {
        const plan = await this.prisma.databaseBackupPlan.findUnique({ where: { id: planId } });
        if (!plan) {
            throw new common_1.NotFoundException("备份计划不存在");
        }
        const startedAt = new Date();
        const completedAt = new Date(startedAt.getTime() + 1000 * 60 * 5);
        const run = await this.prisma.databaseBackupRun.create({
            data: {
                planId,
                status: client_1.MaintenanceRunStatus.SUCCESS,
                startedAt,
                completedAt,
                durationMs: completedAt.getTime() - startedAt.getTime(),
                sizeBytes: Math.floor(50 + Math.random() * 50) * 1024 * 1024,
                checksum: Math.random().toString(36).slice(2, 10),
                artifactUri: `s3://backups/${plan.name}/${startedAt.getTime()}.sql`
            }
        });
        await this.prisma.databaseBackupPlan.update({
            where: { id: planId },
            data: {
                lastRunAt: completedAt,
                lastOutcome: client_1.MaintenanceRunStatus.SUCCESS,
                nextRunAt: plan.nextRunAt ?? new Date(completedAt.getTime() + 1000 * 60 * 60 * 24)
            }
        });
        return run;
    }
    async listBackupRuns(query) {
        const { page, size, planId, status } = query;
        const where = {
            ...(planId ? { planId } : {}),
            ...(status ? { status } : {})
        };
        const [data, total] = await this.prisma.$transaction([
            this.prisma.databaseBackupRun.findMany({
                where,
                include: {
                    plan: {
                        select: { id: true, name: true }
                    }
                },
                orderBy: { startedAt: "desc" },
                skip: (page - 1) * size,
                take: size
            }),
            this.prisma.databaseBackupRun.count({ where })
        ]);
        return {
            data,
            meta: this.buildMeta(total, page, size)
        };
    }
    async listSchemaChanges(query) {
        const { page, size, status, breaking } = query;
        const where = {
            ...(status ? { status } : {}),
            ...(breaking === undefined ? {} : { breaking })
        };
        const [data, total] = await this.prisma.$transaction([
            this.prisma.schemaChange.findMany({
                where,
                orderBy: { createdAt: "desc" },
                skip: (page - 1) * size,
                take: size
            }),
            this.prisma.schemaChange.count({ where })
        ]);
        return { data, meta: this.buildMeta(total, page, size) };
    }
    createSchemaChange(dto) {
        const { appliedAt, ...rest } = dto;
        return this.prisma.schemaChange.create({
            data: {
                ...rest,
                appliedAt: appliedAt ? new Date(appliedAt) : undefined
            }
        });
    }
    updateSchemaChange(id, dto) {
        const { appliedAt, ...rest } = dto;
        return this.prisma.schemaChange.update({
            where: { id },
            data: {
                ...rest,
                appliedAt: appliedAt ? new Date(appliedAt) : undefined
            }
        });
    }
    updateSchemaChangeStatus(id, dto) {
        const { appliedAt, ...rest } = dto;
        return this.prisma.schemaChange.update({
            where: { id },
            data: {
                ...rest,
                appliedAt: appliedAt ? new Date(appliedAt) : undefined
            }
        });
    }
    async listDataQualityRules(query) {
        const { page, size, severity, state, keyword } = query;
        const where = {
            ...(severity ? { severity } : {}),
            ...(state ? { state } : {}),
            ...(keyword
                ? {
                    OR: [
                        { name: { contains: keyword, mode: "insensitive" } },
                        { category: { contains: keyword, mode: "insensitive" } },
                        { owner: { contains: keyword, mode: "insensitive" } }
                    ]
                }
                : {})
        };
        const [data, total] = await this.prisma.$transaction([
            this.prisma.dataQualityRule.findMany({
                where,
                orderBy: { createdAt: "desc" },
                skip: (page - 1) * size,
                take: size
            }),
            this.prisma.dataQualityRule.count({ where })
        ]);
        return { data, meta: this.buildMeta(total, page, size) };
    }
    createDataQualityRule(dto) {
        return this.prisma.dataQualityRule.create({
            data: {
                ...dto,
                tags: dto.tags ?? []
            }
        });
    }
    updateDataQualityRule(id, dto) {
        return this.prisma.dataQualityRule.update({
            where: { id },
            data: {
                ...dto,
                tags: dto.tags ?? undefined
            }
        });
    }
    async listDataQualityViolations(query) {
        const { page, size, ruleId, status } = query;
        const where = {
            ...(ruleId ? { ruleId } : {}),
            ...(status ? { status } : {})
        };
        const [data, total] = await this.prisma.$transaction([
            this.prisma.dataQualityViolation.findMany({
                where,
                include: {
                    rule: {
                        select: { id: true, name: true, severity: true }
                    }
                },
                orderBy: { detectedAt: "desc" },
                skip: (page - 1) * size,
                take: size
            }),
            this.prisma.dataQualityViolation.count({ where })
        ]);
        return { data, meta: this.buildMeta(total, page, size) };
    }
    async recordDataQualityViolation(ruleId, dto) {
        const { sample, ...rest } = dto;
        const violation = await this.prisma.dataQualityViolation.create({
            data: {
                ...rest,
                ruleId,
                ...(sample !== undefined ? { sample: this.toJsonValue(sample) } : {})
            }
        });
        await this.prisma.dataQualityRule.update({
            where: { id: ruleId },
            data: {
                lastRunAt: new Date(),
                lastStatus: client_1.MaintenanceRunStatus.FAILED
            }
        });
        return violation;
    }
    resolveDataQualityViolation(id, dto) {
        return this.prisma.dataQualityViolation.update({
            where: { id },
            data: {
                ...dto,
                resolvedAt: dto.status === client_1.DataQualityViolationStatus.RESOLVED ? new Date() : null
            }
        });
    }
    async listArchivePolicies(query) {
        const { page, size, status, strategy, keyword } = query;
        const where = {
            ...(status ? { status } : {}),
            ...(strategy ? { strategy } : {}),
            ...(keyword
                ? {
                    OR: [
                        { name: { contains: keyword, mode: "insensitive" } },
                        { tableName: { contains: keyword, mode: "insensitive" } }
                    ]
                }
                : {})
        };
        const [data, total] = await this.prisma.$transaction([
            this.prisma.archivePolicy.findMany({
                where,
                orderBy: { createdAt: "desc" },
                skip: (page - 1) * size,
                take: size
            }),
            this.prisma.archivePolicy.count({ where })
        ]);
        return { data, meta: this.buildMeta(total, page, size) };
    }
    createArchivePolicy(dto) {
        const { scope, ...rest } = dto;
        return this.prisma.archivePolicy.create({
            data: {
                ...rest,
                ...(scope !== undefined ? { scope: this.toJsonValue(scope) } : {})
            }
        });
    }
    updateArchivePolicy(id, dto) {
        const { scope, ...rest } = dto;
        return this.prisma.archivePolicy.update({
            where: { id },
            data: {
                ...rest,
                ...(scope !== undefined ? { scope: this.toJsonValue(scope) } : {})
            }
        });
    }
    async recordArchiveRun(policyId, dto) {
        const { startedAt, completedAt, ...rest } = dto;
        const run = await this.prisma.archiveRun.create({
            data: {
                ...rest,
                policyId,
                startedAt: startedAt ? new Date(startedAt) : undefined,
                completedAt: completedAt ? new Date(completedAt) : undefined
            }
        });
        await this.prisma.archivePolicy.update({
            where: { id: policyId },
            data: {
                lastRunAt: run.completedAt ?? run.startedAt ?? new Date()
            }
        });
        return run;
    }
    async triggerArchivePolicy(policyId) {
        const policy = await this.prisma.archivePolicy.findUnique({ where: { id: policyId } });
        if (!policy) {
            throw new common_1.NotFoundException("归档策略不存在");
        }
        const startedAt = new Date();
        const completedAt = new Date(startedAt.getTime() + 1000 * 60 * 10);
        const run = await this.prisma.archiveRun.create({
            data: {
                policyId,
                status: client_1.MaintenanceRunStatus.SUCCESS,
                startedAt,
                completedAt,
                processedRows: Math.floor(1000 + Math.random() * 5000),
                transferredBytes: Math.floor(200 + Math.random() * 800) * 1024,
                notes: `自动触发归档 ${policy.tableName}`
            }
        });
        await this.prisma.archivePolicy.update({
            where: { id: policyId },
            data: {
                lastRunAt: completedAt
            }
        });
        return run;
    }
    async listArchiveRuns(query) {
        const { page, size, policyId, status } = query;
        const where = {
            ...(policyId ? { policyId } : {}),
            ...(status ? { status } : {})
        };
        const [data, total] = await this.prisma.$transaction([
            this.prisma.archiveRun.findMany({
                where,
                include: {
                    policy: { select: { id: true, name: true } }
                },
                orderBy: { startedAt: "desc" },
                skip: (page - 1) * size,
                take: size
            }),
            this.prisma.archiveRun.count({ where })
        ]);
        return { data, meta: this.buildMeta(total, page, size) };
    }
    async listIndexInsights(query) {
        const { page, size, issueType, status, tableName } = query;
        const where = {
            ...(issueType ? { issueType } : {}),
            ...(status ? { status } : {}),
            ...(tableName ? { tableName: { contains: tableName, mode: "insensitive" } } : {})
        };
        const [data, total] = await this.prisma.$transaction([
            this.prisma.indexInsight.findMany({
                where,
                orderBy: { detectedAt: "desc" },
                skip: (page - 1) * size,
                take: size
            }),
            this.prisma.indexInsight.count({ where })
        ]);
        return { data, meta: this.buildMeta(total, page, size) };
    }
    createIndexInsight(dto) {
        return this.prisma.indexInsight.create({ data: dto });
    }
    updateIndexInsight(id, dto) {
        return this.prisma.indexInsight.update({
            where: { id },
            data: dto
        });
    }
    async listAuditEvents(query) {
        const { page, size, action, resource, actorId, start, end } = query;
        const where = {
            ...(action ? { action: { contains: action, mode: "insensitive" } } : {}),
            ...(resource ? { resource: { contains: resource, mode: "insensitive" } } : {}),
            ...(actorId ? { actorId } : {}),
            ...(start || end
                ? {
                    createdAt: {
                        gte: start ? new Date(start) : undefined,
                        lte: end ? new Date(end) : undefined
                    }
                }
                : {})
        };
        const [data, total] = await this.prisma.$transaction([
            this.prisma.auditEvent.findMany({
                where,
                orderBy: { createdAt: "desc" },
                skip: (page - 1) * size,
                take: size
            }),
            this.prisma.auditEvent.count({ where })
        ]);
        return { data, meta: this.buildMeta(total, page, size) };
    }
    recordAuditEvent(dto) {
        const { beforeData, afterData, ...rest } = dto;
        return this.prisma.auditEvent.create({
            data: {
                ...rest,
                ...(beforeData !== undefined ? { beforeData: this.toJsonValue(beforeData) } : {}),
                ...(afterData !== undefined ? { afterData: this.toJsonValue(afterData) } : {})
            }
        });
    }
    buildMeta(total, page, size) {
        return {
            total,
            page,
            size,
            totalPages: Math.ceil(total / size) || 1
        };
    }
    toJsonValue(value) {
        return value;
    }
};
exports.DatabaseMaintenanceService = DatabaseMaintenanceService;
exports.DatabaseMaintenanceService = DatabaseMaintenanceService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], DatabaseMaintenanceService);
