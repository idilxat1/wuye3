import { AuthUser } from "../auth/interfaces/auth-user.interface";
import { LogsService } from "../logs/logs.service";
import { DatabaseMaintenanceService } from "./database-maintenance.service";
import { CreateBackupPlanDto, QueryBackupPlanDto, QueryBackupRunDto, RecordBackupRunDto, UpdateBackupPlanDto } from "./dto/backups.dto";
import { CreateSchemaChangeDto, QuerySchemaChangeDto, UpdateSchemaChangeDto, UpdateSchemaChangeStatusDto } from "./dto/schema-changes.dto";
import { CreateDataQualityRuleDto, QueryDataQualityRuleDto, QueryDataQualityViolationDto, RecordDataQualityViolationDto, ResolveDataQualityViolationDto, UpdateDataQualityRuleDto } from "./dto/data-quality.dto";
import { CreateArchivePolicyDto, QueryArchivePolicyDto, QueryArchiveRunDto, RecordArchiveRunDto, UpdateArchivePolicyDto } from "./dto/archive.dto";
import { CreateIndexInsightDto, QueryIndexInsightDto, UpdateIndexInsightDto } from "./dto/index-insights.dto";
import { QueryAuditEventDto, RecordAuditEventDto } from "./dto/audit.dto";
export declare class DatabaseMaintenanceController {
    private readonly maintenanceService;
    private readonly logsService;
    constructor(maintenanceService: DatabaseMaintenanceService, logsService: LogsService);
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
                beforeData: import("@prisma/client/runtime/library").JsonValue | null;
                afterData: import("@prisma/client/runtime/library").JsonValue | null;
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
    createBackupPlan(user: AuthUser, dto: CreateBackupPlanDto): Promise<{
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
    }>;
    updateBackupPlan(user: AuthUser, id: string, dto: UpdateBackupPlanDto): Promise<{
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
    }>;
    recordBackupRun(user: AuthUser, id: string, dto: RecordBackupRunDto): Promise<{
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
    triggerBackupPlan(user: AuthUser, id: string): Promise<{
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
    createSchemaChange(user: AuthUser, dto: CreateSchemaChangeDto): Promise<{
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
    }>;
    updateSchemaChange(user: AuthUser, id: string, dto: UpdateSchemaChangeDto): Promise<{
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
    }>;
    updateSchemaChangeStatus(user: AuthUser, id: string, dto: UpdateSchemaChangeStatusDto): Promise<{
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
    }>;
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
    createDataQualityRule(user: AuthUser, dto: CreateDataQualityRuleDto): Promise<{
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
    }>;
    updateDataQualityRule(user: AuthUser, id: string, dto: UpdateDataQualityRuleDto): Promise<{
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
    }>;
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
            sample: import("@prisma/client/runtime/library").JsonValue | null;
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
    recordDataQualityViolation(user: AuthUser, id: string, dto: RecordDataQualityViolationDto): Promise<{
        id: string;
        status: import("@prisma/client").$Enums.DataQualityViolationStatus;
        ruleId: string;
        rowCount: number;
        sample: import("@prisma/client/runtime/library").JsonValue | null;
        notes: string | null;
        resolvedBy: string | null;
        detectedAt: Date;
        resolvedAt: Date | null;
    }>;
    resolveDataQualityViolation(user: AuthUser, id: string, dto: ResolveDataQualityViolationDto): Promise<{
        id: string;
        status: import("@prisma/client").$Enums.DataQualityViolationStatus;
        ruleId: string;
        rowCount: number;
        sample: import("@prisma/client/runtime/library").JsonValue | null;
        notes: string | null;
        resolvedBy: string | null;
        detectedAt: Date;
        resolvedAt: Date | null;
    }>;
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
            scope: import("@prisma/client/runtime/library").JsonValue | null;
            lastRunAt: Date | null;
        }[];
        meta: {
            total: number;
            page: number;
            size: number;
            totalPages: number;
        };
    }>;
    createArchivePolicy(user: AuthUser, dto: CreateArchivePolicyDto): Promise<{
        name: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: import("@prisma/client").$Enums.MaintenancePlanStatus;
        retentionDays: number;
        strategy: import("@prisma/client").$Enums.ArchiveStrategy;
        tableName: string;
        partitionField: string | null;
        scope: import("@prisma/client/runtime/library").JsonValue | null;
        lastRunAt: Date | null;
    }>;
    updateArchivePolicy(user: AuthUser, id: string, dto: UpdateArchivePolicyDto): Promise<{
        name: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: import("@prisma/client").$Enums.MaintenancePlanStatus;
        retentionDays: number;
        strategy: import("@prisma/client").$Enums.ArchiveStrategy;
        tableName: string;
        partitionField: string | null;
        scope: import("@prisma/client/runtime/library").JsonValue | null;
        lastRunAt: Date | null;
    }>;
    recordArchiveRun(user: AuthUser, id: string, dto: RecordArchiveRunDto): Promise<{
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
    triggerArchivePolicy(user: AuthUser, id: string): Promise<{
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
    createIndexInsight(user: AuthUser, dto: CreateIndexInsightDto): Promise<{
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
    }>;
    updateIndexInsight(user: AuthUser, id: string, dto: UpdateIndexInsightDto): Promise<{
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
    }>;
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
            beforeData: import("@prisma/client/runtime/library").JsonValue | null;
            afterData: import("@prisma/client/runtime/library").JsonValue | null;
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
    recordAuditEvent(user: AuthUser, dto: RecordAuditEventDto): Promise<{
        id: string;
        createdAt: Date;
        resource: string;
        action: string;
        actorId: string | null;
        resourceId: string | null;
        actorName: string | null;
        actorRole: import("@prisma/client").$Enums.UserRole | null;
        beforeData: import("@prisma/client/runtime/library").JsonValue | null;
        afterData: import("@prisma/client/runtime/library").JsonValue | null;
        ipAddress: string | null;
        userAgent: string | null;
    }>;
}
