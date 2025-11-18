import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { CreateBackupPlanDto, QueryBackupPlanDto, QueryBackupRunDto, RecordBackupRunDto, UpdateBackupPlanDto } from "./dto/backups.dto";
import { CreateSchemaChangeDto, QuerySchemaChangeDto, UpdateSchemaChangeDto, UpdateSchemaChangeStatusDto } from "./dto/schema-changes.dto";
import { CreateDataQualityRuleDto, QueryDataQualityRuleDto, QueryDataQualityViolationDto, RecordDataQualityViolationDto, ResolveDataQualityViolationDto, UpdateDataQualityRuleDto } from "./dto/data-quality.dto";
import { CreateArchivePolicyDto, QueryArchivePolicyDto, QueryArchiveRunDto, RecordArchiveRunDto, UpdateArchivePolicyDto } from "./dto/archive.dto";
import { CreateIndexInsightDto, QueryIndexInsightDto, UpdateIndexInsightDto } from "./dto/index-insights.dto";
import { QueryAuditEventDto, RecordAuditEventDto } from "./dto/audit.dto";
export declare class DatabaseMaintenanceService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    overview(): Promise<{
        backups: {
            plans: number;
            successRate: number;
            lastRun: ({
                plan: {
                    name: string;
                    id: string;
                };
            } & {
                id: string;
                createdAt: Date;
                status: import("@prisma/client").$Enums.MaintenanceRunStatus;
                startedAt: Date;
                completedAt: Date | null;
                durationMs: number | null;
                sizeBytes: number | null;
                artifactUri: string | null;
                checksum: string | null;
                failureReason: string | null;
                planId: string;
            }) | null;
        };
        schemaChanges: {
            total: number;
            statusBreakdown: Record<string, number>;
            lastAppliedAt: Date | null | undefined;
        };
        dataQuality: {
            activeRules: number;
            openViolations: number;
            lastViolationAt: Date | undefined;
        };
        archiving: {
            activePolicies: number;
            totalRows: number;
            totalBytes: number;
            lastRun: ({
                policy: {
                    name: string;
                    id: string;
                };
            } & {
                id: string;
                status: import("@prisma/client").$Enums.MaintenanceRunStatus;
                startedAt: Date;
                completedAt: Date | null;
                notes: string | null;
                processedRows: number | null;
                transferredBytes: number | null;
                errorMessage: string | null;
                policyId: string;
            }) | null;
        };
        indexes: {
            openIssues: number;
            lastDetectedAt: Date | undefined;
        };
        audit: {
            lastSevenDays: number;
            latestEvent: {
                id: string;
                createdAt: Date;
                resource: string;
                action: string;
                actorId: string | null;
                resourceId: string | null;
                actorName: string | null;
                actorRole: import("@prisma/client").$Enums.UserRole | null;
                beforeData: Prisma.JsonValue | null;
                afterData: Prisma.JsonValue | null;
                ipAddress: string | null;
                userAgent: string | null;
            } | null;
        };
    }>;
    listBackupPlans(query: QueryBackupPlanDto): Promise<{
        data: {
            name: string;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import("@prisma/client").$Enums.MaintenancePlanStatus;
            type: import("@prisma/client").$Enums.BackupType;
            scheduleCron: string;
            retentionDays: number;
            storageEndpoint: string;
            storageRegion: string | null;
            nextRunAt: Date | null;
            lastRunAt: Date | null;
            lastOutcome: import("@prisma/client").$Enums.MaintenanceRunStatus | null;
        }[];
        meta: {
            total: number;
            page: number;
            size: number;
            totalPages: number;
        };
    }>;
    createBackupPlan(dto: CreateBackupPlanDto): Prisma.Prisma__DatabaseBackupPlanClient<{
        name: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: import("@prisma/client").$Enums.MaintenancePlanStatus;
        type: import("@prisma/client").$Enums.BackupType;
        scheduleCron: string;
        retentionDays: number;
        storageEndpoint: string;
        storageRegion: string | null;
        nextRunAt: Date | null;
        lastRunAt: Date | null;
        lastOutcome: import("@prisma/client").$Enums.MaintenanceRunStatus | null;
    }, never, import("@prisma/client/runtime/library").DefaultArgs>;
    updateBackupPlan(id: string, dto: UpdateBackupPlanDto): Prisma.Prisma__DatabaseBackupPlanClient<{
        name: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: import("@prisma/client").$Enums.MaintenancePlanStatus;
        type: import("@prisma/client").$Enums.BackupType;
        scheduleCron: string;
        retentionDays: number;
        storageEndpoint: string;
        storageRegion: string | null;
        nextRunAt: Date | null;
        lastRunAt: Date | null;
        lastOutcome: import("@prisma/client").$Enums.MaintenanceRunStatus | null;
    }, never, import("@prisma/client/runtime/library").DefaultArgs>;
    recordBackupRun(planId: string, dto: RecordBackupRunDto): Promise<{
        id: string;
        createdAt: Date;
        status: import("@prisma/client").$Enums.MaintenanceRunStatus;
        startedAt: Date;
        completedAt: Date | null;
        durationMs: number | null;
        sizeBytes: number | null;
        artifactUri: string | null;
        checksum: string | null;
        failureReason: string | null;
        planId: string;
    }>;
    triggerBackupPlan(planId: string): Promise<{
        id: string;
        createdAt: Date;
        status: import("@prisma/client").$Enums.MaintenanceRunStatus;
        startedAt: Date;
        completedAt: Date | null;
        durationMs: number | null;
        sizeBytes: number | null;
        artifactUri: string | null;
        checksum: string | null;
        failureReason: string | null;
        planId: string;
    }>;
    listBackupRuns(query: QueryBackupRunDto): Promise<{
        data: ({
            plan: {
                name: string;
                id: string;
            };
        } & {
            id: string;
            createdAt: Date;
            status: import("@prisma/client").$Enums.MaintenanceRunStatus;
            startedAt: Date;
            completedAt: Date | null;
            durationMs: number | null;
            sizeBytes: number | null;
            artifactUri: string | null;
            checksum: string | null;
            failureReason: string | null;
            planId: string;
        })[];
        meta: {
            total: number;
            page: number;
            size: number;
            totalPages: number;
        };
    }>;
    listSchemaChanges(query: QuerySchemaChangeDto): Promise<{
        data: {
            description: string;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import("@prisma/client").$Enums.SchemaChangeStatus;
            checksum: string | null;
            breaking: boolean;
            version: string;
            scriptPath: string | null;
            appliedBy: string | null;
            appliedAt: Date | null;
            reviewNotes: string | null;
        }[];
        meta: {
            total: number;
            page: number;
            size: number;
            totalPages: number;
        };
    }>;
    createSchemaChange(dto: CreateSchemaChangeDto): Prisma.Prisma__SchemaChangeClient<{
        description: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: import("@prisma/client").$Enums.SchemaChangeStatus;
        checksum: string | null;
        breaking: boolean;
        version: string;
        scriptPath: string | null;
        appliedBy: string | null;
        appliedAt: Date | null;
        reviewNotes: string | null;
    }, never, import("@prisma/client/runtime/library").DefaultArgs>;
    updateSchemaChange(id: string, dto: UpdateSchemaChangeDto): Prisma.Prisma__SchemaChangeClient<{
        description: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: import("@prisma/client").$Enums.SchemaChangeStatus;
        checksum: string | null;
        breaking: boolean;
        version: string;
        scriptPath: string | null;
        appliedBy: string | null;
        appliedAt: Date | null;
        reviewNotes: string | null;
    }, never, import("@prisma/client/runtime/library").DefaultArgs>;
    updateSchemaChangeStatus(id: string, dto: UpdateSchemaChangeStatusDto): Prisma.Prisma__SchemaChangeClient<{
        description: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: import("@prisma/client").$Enums.SchemaChangeStatus;
        checksum: string | null;
        breaking: boolean;
        version: string;
        scriptPath: string | null;
        appliedBy: string | null;
        appliedAt: Date | null;
        reviewNotes: string | null;
    }, never, import("@prisma/client/runtime/library").DefaultArgs>;
    listDataQualityRules(query: QueryDataQualityRuleDto): Promise<{
        data: {
            description: string | null;
            name: string;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            state: import("@prisma/client").$Enums.DataQualityRuleState;
            severity: import("@prisma/client").$Enums.DataQualitySeverity;
            category: string;
            sqlSnippet: string;
            owner: string | null;
            lastStatus: import("@prisma/client").$Enums.MaintenanceRunStatus | null;
            tags: string[];
            lastRunAt: Date | null;
        }[];
        meta: {
            total: number;
            page: number;
            size: number;
            totalPages: number;
        };
    }>;
    createDataQualityRule(dto: CreateDataQualityRuleDto): Prisma.Prisma__DataQualityRuleClient<{
        description: string | null;
        name: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        state: import("@prisma/client").$Enums.DataQualityRuleState;
        severity: import("@prisma/client").$Enums.DataQualitySeverity;
        category: string;
        sqlSnippet: string;
        owner: string | null;
        lastStatus: import("@prisma/client").$Enums.MaintenanceRunStatus | null;
        tags: string[];
        lastRunAt: Date | null;
    }, never, import("@prisma/client/runtime/library").DefaultArgs>;
    updateDataQualityRule(id: string, dto: UpdateDataQualityRuleDto): Prisma.Prisma__DataQualityRuleClient<{
        description: string | null;
        name: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        state: import("@prisma/client").$Enums.DataQualityRuleState;
        severity: import("@prisma/client").$Enums.DataQualitySeverity;
        category: string;
        sqlSnippet: string;
        owner: string | null;
        lastStatus: import("@prisma/client").$Enums.MaintenanceRunStatus | null;
        tags: string[];
        lastRunAt: Date | null;
    }, never, import("@prisma/client/runtime/library").DefaultArgs>;
    listDataQualityViolations(query: QueryDataQualityViolationDto): Promise<{
        data: ({
            rule: {
                name: string;
                id: string;
                severity: import("@prisma/client").$Enums.DataQualitySeverity;
            };
        } & {
            id: string;
            status: import("@prisma/client").$Enums.DataQualityViolationStatus;
            ruleId: string;
            rowCount: number;
            sample: Prisma.JsonValue | null;
            notes: string | null;
            resolvedBy: string | null;
            detectedAt: Date;
            resolvedAt: Date | null;
        })[];
        meta: {
            total: number;
            page: number;
            size: number;
            totalPages: number;
        };
    }>;
    recordDataQualityViolation(ruleId: string, dto: RecordDataQualityViolationDto): Promise<{
        id: string;
        status: import("@prisma/client").$Enums.DataQualityViolationStatus;
        ruleId: string;
        rowCount: number;
        sample: Prisma.JsonValue | null;
        notes: string | null;
        resolvedBy: string | null;
        detectedAt: Date;
        resolvedAt: Date | null;
    }>;
    resolveDataQualityViolation(id: string, dto: ResolveDataQualityViolationDto): Prisma.Prisma__DataQualityViolationClient<{
        id: string;
        status: import("@prisma/client").$Enums.DataQualityViolationStatus;
        ruleId: string;
        rowCount: number;
        sample: Prisma.JsonValue | null;
        notes: string | null;
        resolvedBy: string | null;
        detectedAt: Date;
        resolvedAt: Date | null;
    }, never, import("@prisma/client/runtime/library").DefaultArgs>;
    listArchivePolicies(query: QueryArchivePolicyDto): Promise<{
        data: {
            name: string;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: import("@prisma/client").$Enums.MaintenancePlanStatus;
            retentionDays: number;
            strategy: import("@prisma/client").$Enums.ArchiveStrategy;
            tableName: string;
            partitionField: string | null;
            scope: Prisma.JsonValue | null;
            lastRunAt: Date | null;
        }[];
        meta: {
            total: number;
            page: number;
            size: number;
            totalPages: number;
        };
    }>;
    createArchivePolicy(dto: CreateArchivePolicyDto): Prisma.Prisma__ArchivePolicyClient<{
        name: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: import("@prisma/client").$Enums.MaintenancePlanStatus;
        retentionDays: number;
        strategy: import("@prisma/client").$Enums.ArchiveStrategy;
        tableName: string;
        partitionField: string | null;
        scope: Prisma.JsonValue | null;
        lastRunAt: Date | null;
    }, never, import("@prisma/client/runtime/library").DefaultArgs>;
    updateArchivePolicy(id: string, dto: UpdateArchivePolicyDto): Prisma.Prisma__ArchivePolicyClient<{
        name: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: import("@prisma/client").$Enums.MaintenancePlanStatus;
        retentionDays: number;
        strategy: import("@prisma/client").$Enums.ArchiveStrategy;
        tableName: string;
        partitionField: string | null;
        scope: Prisma.JsonValue | null;
        lastRunAt: Date | null;
    }, never, import("@prisma/client/runtime/library").DefaultArgs>;
    recordArchiveRun(policyId: string, dto: RecordArchiveRunDto): Promise<{
        id: string;
        status: import("@prisma/client").$Enums.MaintenanceRunStatus;
        startedAt: Date;
        completedAt: Date | null;
        notes: string | null;
        processedRows: number | null;
        transferredBytes: number | null;
        errorMessage: string | null;
        policyId: string;
    }>;
    triggerArchivePolicy(policyId: string): Promise<{
        id: string;
        status: import("@prisma/client").$Enums.MaintenanceRunStatus;
        startedAt: Date;
        completedAt: Date | null;
        notes: string | null;
        processedRows: number | null;
        transferredBytes: number | null;
        errorMessage: string | null;
        policyId: string;
    }>;
    listArchiveRuns(query: QueryArchiveRunDto): Promise<{
        data: ({
            policy: {
                name: string;
                id: string;
            };
        } & {
            id: string;
            status: import("@prisma/client").$Enums.MaintenanceRunStatus;
            startedAt: Date;
            completedAt: Date | null;
            notes: string | null;
            processedRows: number | null;
            transferredBytes: number | null;
            errorMessage: string | null;
            policyId: string;
        })[];
        meta: {
            total: number;
            page: number;
            size: number;
            totalPages: number;
        };
    }>;
    listIndexInsights(query: QueryIndexInsightDto): Promise<{
        data: {
            id: string;
            status: import("@prisma/client").$Enums.IndexInsightStatus;
            issueType: import("@prisma/client").$Enums.IndexIssueType;
            notes: string | null;
            tableName: string;
            indexName: string | null;
            impactScore: number;
            recommendation: string;
            detectedAt: Date;
            resolvedAt: Date | null;
        }[];
        meta: {
            total: number;
            page: number;
            size: number;
            totalPages: number;
        };
    }>;
    createIndexInsight(dto: CreateIndexInsightDto): Prisma.Prisma__IndexInsightClient<{
        id: string;
        status: import("@prisma/client").$Enums.IndexInsightStatus;
        issueType: import("@prisma/client").$Enums.IndexIssueType;
        notes: string | null;
        tableName: string;
        indexName: string | null;
        impactScore: number;
        recommendation: string;
        detectedAt: Date;
        resolvedAt: Date | null;
    }, never, import("@prisma/client/runtime/library").DefaultArgs>;
    updateIndexInsight(id: string, dto: UpdateIndexInsightDto): Prisma.Prisma__IndexInsightClient<{
        id: string;
        status: import("@prisma/client").$Enums.IndexInsightStatus;
        issueType: import("@prisma/client").$Enums.IndexIssueType;
        notes: string | null;
        tableName: string;
        indexName: string | null;
        impactScore: number;
        recommendation: string;
        detectedAt: Date;
        resolvedAt: Date | null;
    }, never, import("@prisma/client/runtime/library").DefaultArgs>;
    listAuditEvents(query: QueryAuditEventDto): Promise<{
        data: {
            id: string;
            createdAt: Date;
            resource: string;
            action: string;
            actorId: string | null;
            resourceId: string | null;
            actorName: string | null;
            actorRole: import("@prisma/client").$Enums.UserRole | null;
            beforeData: Prisma.JsonValue | null;
            afterData: Prisma.JsonValue | null;
            ipAddress: string | null;
            userAgent: string | null;
        }[];
        meta: {
            total: number;
            page: number;
            size: number;
            totalPages: number;
        };
    }>;
    recordAuditEvent(dto: RecordAuditEventDto): Prisma.Prisma__AuditEventClient<{
        id: string;
        createdAt: Date;
        resource: string;
        action: string;
        actorId: string | null;
        resourceId: string | null;
        actorName: string | null;
        actorRole: import("@prisma/client").$Enums.UserRole | null;
        beforeData: Prisma.JsonValue | null;
        afterData: Prisma.JsonValue | null;
        ipAddress: string | null;
        userAgent: string | null;
    }, never, import("@prisma/client/runtime/library").DefaultArgs>;
    private buildMeta;
    private toJsonValue;
}
