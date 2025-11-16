import { Injectable, NotFoundException } from "@nestjs/common";
import {
  DataQualityRuleState,
  DataQualityViolationStatus,
  IndexInsightStatus,
  MaintenancePlanStatus,
  MaintenanceRunStatus,
  Prisma,
  SchemaChangeStatus
} from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import {
  CreateBackupPlanDto,
  QueryBackupPlanDto,
  QueryBackupRunDto,
  RecordBackupRunDto,
  UpdateBackupPlanDto
} from "./dto/backups.dto";
import {
  CreateSchemaChangeDto,
  QuerySchemaChangeDto,
  UpdateSchemaChangeDto,
  UpdateSchemaChangeStatusDto
} from "./dto/schema-changes.dto";
import {
  CreateDataQualityRuleDto,
  QueryDataQualityRuleDto,
  QueryDataQualityViolationDto,
  RecordDataQualityViolationDto,
  ResolveDataQualityViolationDto,
  UpdateDataQualityRuleDto
} from "./dto/data-quality.dto";
import {
  CreateArchivePolicyDto,
  QueryArchivePolicyDto,
  QueryArchiveRunDto,
  RecordArchiveRunDto,
  UpdateArchivePolicyDto
} from "./dto/archive.dto";
import {
  CreateIndexInsightDto,
  QueryIndexInsightDto,
  UpdateIndexInsightDto
} from "./dto/index-insights.dto";
import { QueryAuditEventDto, RecordAuditEventDto } from "./dto/audit.dto";

@Injectable()
export class DatabaseMaintenanceService {
  constructor(private readonly prisma: PrismaService) {}

  async overview() {
    const now = new Date();
    const startRange = new Date(now);
    startRange.setDate(now.getDate() - 6);

    const [
      backupPlans,
      backupRunsByStatus,
      lastBackupRun,
      schemaChangeStats,
      lastAppliedSchemaChange,
      activeRuleCount,
      dqOpenViolations,
      lastViolation,
      archivePolicies,
      archiveRunAggregates,
      lastArchiveRun,
      indexOpenIssues,
      lastIndexInsight,
      auditEventsLast7Days,
      latestAuditEvent
    ] = await Promise.all([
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
        where: { status: SchemaChangeStatus.APPLIED },
        orderBy: { appliedAt: "desc" }
      }),
      this.prisma.dataQualityRule.count({
        where: { state: DataQualityRuleState.ACTIVE }
      }),
      this.prisma.dataQualityViolation.count({
        where: { status: { in: [DataQualityViolationStatus.OPEN, DataQualityViolationStatus.ACKNOWLEDGED] } }
      }),
      this.prisma.dataQualityViolation.findFirst({
        orderBy: { detectedAt: "desc" }
      }),
      this.prisma.archivePolicy.count({
        where: { status: { not: MaintenancePlanStatus.DRAFT } }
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
        where: { status: { in: [IndexInsightStatus.OPEN, IndexInsightStatus.PLANNED] } }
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

    const successCount =
      backupRunsByStatus.find((item) => item.status === MaintenanceRunStatus.SUCCESS)?._count ?? 0;
    const totalRuns = backupRunsByStatus.reduce((sum, item) => sum + item._count, 0);

    return {
      backups: {
        plans: backupPlans,
        successRate: totalRuns ? successCount / totalRuns : 0,
        lastRun: lastBackupRun
      },
      schemaChanges: {
        total: schemaChangeStats.reduce((sum, item) => sum + item._count, 0),
        statusBreakdown: schemaChangeStats.reduce<Record<string, number>>((acc, item) => {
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

  async listBackupPlans(query: QueryBackupPlanDto) {
    const { page, size, status, type, keyword } = query;
    const where: Prisma.DatabaseBackupPlanWhereInput = {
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

  createBackupPlan(dto: CreateBackupPlanDto) {
    const { nextRunAt, ...rest } = dto;
    return this.prisma.databaseBackupPlan.create({
      data: {
        ...rest,
        nextRunAt: nextRunAt ? new Date(nextRunAt) : undefined
      }
    });
  }

  updateBackupPlan(id: string, dto: UpdateBackupPlanDto) {
    const { nextRunAt, ...rest } = dto;
    return this.prisma.databaseBackupPlan.update({
      where: { id },
      data: {
        ...rest,
        nextRunAt: nextRunAt ? new Date(nextRunAt) : undefined
      }
    });
  }

  async recordBackupRun(planId: string, dto: RecordBackupRunDto) {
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

  async triggerBackupPlan(planId: string) {
    const plan = await this.prisma.databaseBackupPlan.findUnique({ where: { id: planId } });
    if (!plan) {
      throw new NotFoundException("备份计划不存在");
    }
    const startedAt = new Date();
    const completedAt = new Date(startedAt.getTime() + 1000 * 60 * 5);
    const run = await this.prisma.databaseBackupRun.create({
      data: {
        planId,
        status: MaintenanceRunStatus.SUCCESS,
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
        lastOutcome: MaintenanceRunStatus.SUCCESS,
        nextRunAt: plan.nextRunAt ?? new Date(completedAt.getTime() + 1000 * 60 * 60 * 24)
      }
    });

    return run;
  }

  async listBackupRuns(query: QueryBackupRunDto) {
    const { page, size, planId, status } = query;
    const where: Prisma.DatabaseBackupRunWhereInput = {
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

  async listSchemaChanges(query: QuerySchemaChangeDto) {
    const { page, size, status, breaking } = query;
    const where: Prisma.SchemaChangeWhereInput = {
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

  createSchemaChange(dto: CreateSchemaChangeDto) {
    const { appliedAt, ...rest } = dto;
    return this.prisma.schemaChange.create({
      data: {
        ...rest,
        appliedAt: appliedAt ? new Date(appliedAt) : undefined
      }
    });
  }

  updateSchemaChange(id: string, dto: UpdateSchemaChangeDto) {
    const { appliedAt, ...rest } = dto;
    return this.prisma.schemaChange.update({
      where: { id },
      data: {
        ...rest,
        appliedAt: appliedAt ? new Date(appliedAt) : undefined
      }
    });
  }

  updateSchemaChangeStatus(id: string, dto: UpdateSchemaChangeStatusDto) {
    const { appliedAt, ...rest } = dto;
    return this.prisma.schemaChange.update({
      where: { id },
      data: {
        ...rest,
        appliedAt: appliedAt ? new Date(appliedAt) : undefined
      }
    });
  }

  async listDataQualityRules(query: QueryDataQualityRuleDto) {
    const { page, size, severity, state, keyword } = query;
    const where: Prisma.DataQualityRuleWhereInput = {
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

  createDataQualityRule(dto: CreateDataQualityRuleDto) {
    return this.prisma.dataQualityRule.create({
      data: {
        ...dto,
        tags: dto.tags ?? []
      }
    });
  }

  updateDataQualityRule(id: string, dto: UpdateDataQualityRuleDto) {
    return this.prisma.dataQualityRule.update({
      where: { id },
      data: {
        ...dto,
        tags: dto.tags ?? undefined
      }
    });
  }

  async listDataQualityViolations(query: QueryDataQualityViolationDto) {
    const { page, size, ruleId, status } = query;
    const where: Prisma.DataQualityViolationWhereInput = {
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

  async recordDataQualityViolation(ruleId: string, dto: RecordDataQualityViolationDto) {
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
        lastStatus: MaintenanceRunStatus.FAILED
      }
    });

    return violation;
  }

  resolveDataQualityViolation(id: string, dto: ResolveDataQualityViolationDto) {
    return this.prisma.dataQualityViolation.update({
      where: { id },
      data: {
        ...dto,
        resolvedAt: dto.status === DataQualityViolationStatus.RESOLVED ? new Date() : null
      }
    });
  }

  async listArchivePolicies(query: QueryArchivePolicyDto) {
    const { page, size, status, strategy, keyword } = query;
    const where: Prisma.ArchivePolicyWhereInput = {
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

  createArchivePolicy(dto: CreateArchivePolicyDto) {
    const { scope, ...rest } = dto;
    return this.prisma.archivePolicy.create({
      data: {
        ...rest,
        ...(scope !== undefined ? { scope: this.toJsonValue(scope) } : {})
      }
    });
  }

  updateArchivePolicy(id: string, dto: UpdateArchivePolicyDto) {
    const { scope, ...rest } = dto;
    return this.prisma.archivePolicy.update({
      where: { id },
      data: {
        ...rest,
        ...(scope !== undefined ? { scope: this.toJsonValue(scope) } : {})
      }
    });
  }

  async recordArchiveRun(policyId: string, dto: RecordArchiveRunDto) {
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

  async triggerArchivePolicy(policyId: string) {
    const policy = await this.prisma.archivePolicy.findUnique({ where: { id: policyId } });
    if (!policy) {
      throw new NotFoundException("归档策略不存在");
    }
    const startedAt = new Date();
    const completedAt = new Date(startedAt.getTime() + 1000 * 60 * 10);
    const run = await this.prisma.archiveRun.create({
      data: {
        policyId,
        status: MaintenanceRunStatus.SUCCESS,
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

  async listArchiveRuns(query: QueryArchiveRunDto) {
    const { page, size, policyId, status } = query;
    const where: Prisma.ArchiveRunWhereInput = {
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

  async listIndexInsights(query: QueryIndexInsightDto) {
    const { page, size, issueType, status, tableName } = query;
    const where: Prisma.IndexInsightWhereInput = {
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

  createIndexInsight(dto: CreateIndexInsightDto) {
    return this.prisma.indexInsight.create({ data: dto });
  }

  updateIndexInsight(id: string, dto: UpdateIndexInsightDto) {
    return this.prisma.indexInsight.update({
      where: { id },
      data: dto
    });
  }

  async listAuditEvents(query: QueryAuditEventDto) {
    const { page, size, action, resource, actorId, start, end } = query;
    const where: Prisma.AuditEventWhereInput = {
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

  recordAuditEvent(dto: RecordAuditEventDto) {
    const { beforeData, afterData, ...rest } = dto;
    return this.prisma.auditEvent.create({
      data: {
        ...rest,
        ...(beforeData !== undefined ? { beforeData: this.toJsonValue(beforeData) } : {}),
        ...(afterData !== undefined ? { afterData: this.toJsonValue(afterData) } : {})
      }
    });
  }

  private buildMeta(total: number, page: number, size: number) {
    return {
      total,
      page,
      size,
      totalPages: Math.ceil(total / size) || 1
    };
  }

  private toJsonValue(value: Record<string, unknown>) {
    return value as Prisma.InputJsonValue;
  }
}
