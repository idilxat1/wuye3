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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DatabaseMaintenanceController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const client_1 = require("@prisma/client");
const roles_decorator_1 = require("../auth/decorators/roles.decorator");
const current_user_decorator_1 = require("../auth/decorators/current-user.decorator");
const logs_service_1 = require("../logs/logs.service");
const database_maintenance_service_1 = require("./database-maintenance.service");
const backups_dto_1 = require("./dto/backups.dto");
const schema_changes_dto_1 = require("./dto/schema-changes.dto");
const data_quality_dto_1 = require("./dto/data-quality.dto");
const archive_dto_1 = require("./dto/archive.dto");
const index_insights_dto_1 = require("./dto/index-insights.dto");
const audit_dto_1 = require("./dto/audit.dto");
let DatabaseMaintenanceController = class DatabaseMaintenanceController {
    constructor(maintenanceService, logsService) {
        this.maintenanceService = maintenanceService;
        this.logsService = logsService;
    }
    overview() {
        return this.maintenanceService.overview();
    }
    listBackupPlans(query) {
        return this.maintenanceService.listBackupPlans(query);
    }
    async createBackupPlan(user, dto) {
        const plan = await this.maintenanceService.createBackupPlan(dto);
        await this.logsService.record(user, "Create Backup Plan", "maintenance:backup-plan", {
            planId: plan.id
        });
        return plan;
    }
    async updateBackupPlan(user, id, dto) {
        const plan = await this.maintenanceService.updateBackupPlan(id, dto);
        await this.logsService.record(user, "Update Backup Plan", "maintenance:backup-plan", {
            planId: id
        });
        return plan;
    }
    async recordBackupRun(user, id, dto) {
        const run = await this.maintenanceService.recordBackupRun(id, dto);
        await this.logsService.record(user, "Record Backup Run", "maintenance:backup-run", {
            planId: id,
            runId: run.id
        });
        return run;
    }
    async triggerBackupPlan(user, id) {
        const run = await this.maintenanceService.triggerBackupPlan(id);
        await this.logsService.record(user, "Trigger Backup Plan", "maintenance:backup-run", {
            planId: id,
            runId: run.id
        });
        return run;
    }
    listBackupRuns(query) {
        return this.maintenanceService.listBackupRuns(query);
    }
    listSchemaChanges(query) {
        return this.maintenanceService.listSchemaChanges(query);
    }
    async createSchemaChange(user, dto) {
        const change = await this.maintenanceService.createSchemaChange(dto);
        await this.logsService.record(user, "Create Schema Change", "maintenance:schema", {
            schemaChangeId: change.id
        });
        return change;
    }
    async updateSchemaChange(user, id, dto) {
        const change = await this.maintenanceService.updateSchemaChange(id, dto);
        await this.logsService.record(user, "Update Schema Change", "maintenance:schema", {
            schemaChangeId: id
        });
        return change;
    }
    async updateSchemaChangeStatus(user, id, dto) {
        const change = await this.maintenanceService.updateSchemaChangeStatus(id, dto);
        await this.logsService.record(user, "Update Schema Change Status", "maintenance:schema", {
            schemaChangeId: id,
            status: dto.status
        });
        return change;
    }
    listDataQualityRules(query) {
        return this.maintenanceService.listDataQualityRules(query);
    }
    async createDataQualityRule(user, dto) {
        const rule = await this.maintenanceService.createDataQualityRule(dto);
        await this.logsService.record(user, "Create Data Quality Rule", "maintenance:data-quality", {
            ruleId: rule.id
        });
        return rule;
    }
    async updateDataQualityRule(user, id, dto) {
        const rule = await this.maintenanceService.updateDataQualityRule(id, dto);
        await this.logsService.record(user, "Update Data Quality Rule", "maintenance:data-quality", {
            ruleId: id
        });
        return rule;
    }
    listDataQualityViolations(query) {
        return this.maintenanceService.listDataQualityViolations(query);
    }
    async recordDataQualityViolation(user, id, dto) {
        const violation = await this.maintenanceService.recordDataQualityViolation(id, dto);
        await this.logsService.record(user, "Record Data Quality Violation", "maintenance:data-quality", {
            ruleId: id,
            violationId: violation.id
        });
        return violation;
    }
    async resolveDataQualityViolation(user, id, dto) {
        const violation = await this.maintenanceService.resolveDataQualityViolation(id, dto);
        await this.logsService.record(user, "Resolve Data Quality Violation", "maintenance:data-quality", {
            violationId: id,
            status: dto.status
        });
        return violation;
    }
    listArchivePolicies(query) {
        return this.maintenanceService.listArchivePolicies(query);
    }
    async createArchivePolicy(user, dto) {
        const policy = await this.maintenanceService.createArchivePolicy(dto);
        await this.logsService.record(user, "Create Archive Policy", "maintenance:archive", {
            policyId: policy.id
        });
        return policy;
    }
    async updateArchivePolicy(user, id, dto) {
        const policy = await this.maintenanceService.updateArchivePolicy(id, dto);
        await this.logsService.record(user, "Update Archive Policy", "maintenance:archive", {
            policyId: id
        });
        return policy;
    }
    async recordArchiveRun(user, id, dto) {
        const run = await this.maintenanceService.recordArchiveRun(id, dto);
        await this.logsService.record(user, "Record Archive Run", "maintenance:archive-run", {
            policyId: id,
            runId: run.id
        });
        return run;
    }
    async triggerArchivePolicy(user, id) {
        const run = await this.maintenanceService.triggerArchivePolicy(id);
        await this.logsService.record(user, "Trigger Archive Policy", "maintenance:archive-run", {
            policyId: id,
            runId: run.id
        });
        return run;
    }
    listArchiveRuns(query) {
        return this.maintenanceService.listArchiveRuns(query);
    }
    listIndexInsights(query) {
        return this.maintenanceService.listIndexInsights(query);
    }
    async createIndexInsight(user, dto) {
        const insight = await this.maintenanceService.createIndexInsight(dto);
        await this.logsService.record(user, "Create Index Insight", "maintenance:index", {
            insightId: insight.id
        });
        return insight;
    }
    async updateIndexInsight(user, id, dto) {
        const insight = await this.maintenanceService.updateIndexInsight(id, dto);
        await this.logsService.record(user, "Update Index Insight", "maintenance:index", {
            insightId: id
        });
        return insight;
    }
    listAuditEvents(query) {
        return this.maintenanceService.listAuditEvents(query);
    }
    async recordAuditEvent(user, dto) {
        const event = await this.maintenanceService.recordAuditEvent(dto);
        await this.logsService.record(user, "Record Audit Event", "maintenance:audit", {
            eventId: event.id,
            resource: dto.resource
        });
        return event;
    }
};
exports.DatabaseMaintenanceController = DatabaseMaintenanceController;
__decorate([
    (0, common_1.Get)("overview"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], DatabaseMaintenanceController.prototype, "overview", null);
__decorate([
    (0, common_1.Get)("backups/plans"),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [backups_dto_1.QueryBackupPlanDto]),
    __metadata("design:returntype", void 0)
], DatabaseMaintenanceController.prototype, "listBackupPlans", null);
__decorate([
    (0, common_1.Post)("backups/plans"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, backups_dto_1.CreateBackupPlanDto]),
    __metadata("design:returntype", Promise)
], DatabaseMaintenanceController.prototype, "createBackupPlan", null);
__decorate([
    (0, common_1.Put)("backups/plans/:id"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("id")),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, backups_dto_1.UpdateBackupPlanDto]),
    __metadata("design:returntype", Promise)
], DatabaseMaintenanceController.prototype, "updateBackupPlan", null);
__decorate([
    (0, common_1.Post)("backups/plans/:id/run"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("id")),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, backups_dto_1.RecordBackupRunDto]),
    __metadata("design:returntype", Promise)
], DatabaseMaintenanceController.prototype, "recordBackupRun", null);
__decorate([
    (0, common_1.Post)("backups/plans/:id/trigger"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], DatabaseMaintenanceController.prototype, "triggerBackupPlan", null);
__decorate([
    (0, common_1.Get)("backups/runs"),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [backups_dto_1.QueryBackupRunDto]),
    __metadata("design:returntype", void 0)
], DatabaseMaintenanceController.prototype, "listBackupRuns", null);
__decorate([
    (0, common_1.Get)("schema-changes"),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [schema_changes_dto_1.QuerySchemaChangeDto]),
    __metadata("design:returntype", void 0)
], DatabaseMaintenanceController.prototype, "listSchemaChanges", null);
__decorate([
    (0, common_1.Post)("schema-changes"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, schema_changes_dto_1.CreateSchemaChangeDto]),
    __metadata("design:returntype", Promise)
], DatabaseMaintenanceController.prototype, "createSchemaChange", null);
__decorate([
    (0, common_1.Put)("schema-changes/:id"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("id")),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, schema_changes_dto_1.UpdateSchemaChangeDto]),
    __metadata("design:returntype", Promise)
], DatabaseMaintenanceController.prototype, "updateSchemaChange", null);
__decorate([
    (0, common_1.Put)("schema-changes/:id/status"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("id")),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, schema_changes_dto_1.UpdateSchemaChangeStatusDto]),
    __metadata("design:returntype", Promise)
], DatabaseMaintenanceController.prototype, "updateSchemaChangeStatus", null);
__decorate([
    (0, common_1.Get)("data-quality/rules"),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [data_quality_dto_1.QueryDataQualityRuleDto]),
    __metadata("design:returntype", void 0)
], DatabaseMaintenanceController.prototype, "listDataQualityRules", null);
__decorate([
    (0, common_1.Post)("data-quality/rules"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, data_quality_dto_1.CreateDataQualityRuleDto]),
    __metadata("design:returntype", Promise)
], DatabaseMaintenanceController.prototype, "createDataQualityRule", null);
__decorate([
    (0, common_1.Put)("data-quality/rules/:id"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("id")),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, data_quality_dto_1.UpdateDataQualityRuleDto]),
    __metadata("design:returntype", Promise)
], DatabaseMaintenanceController.prototype, "updateDataQualityRule", null);
__decorate([
    (0, common_1.Get)("data-quality/violations"),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [data_quality_dto_1.QueryDataQualityViolationDto]),
    __metadata("design:returntype", void 0)
], DatabaseMaintenanceController.prototype, "listDataQualityViolations", null);
__decorate([
    (0, common_1.Post)("data-quality/rules/:id/violations"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("id")),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, data_quality_dto_1.RecordDataQualityViolationDto]),
    __metadata("design:returntype", Promise)
], DatabaseMaintenanceController.prototype, "recordDataQualityViolation", null);
__decorate([
    (0, common_1.Put)("data-quality/violations/:id/resolve"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("id")),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, data_quality_dto_1.ResolveDataQualityViolationDto]),
    __metadata("design:returntype", Promise)
], DatabaseMaintenanceController.prototype, "resolveDataQualityViolation", null);
__decorate([
    (0, common_1.Get)("archive/policies"),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [archive_dto_1.QueryArchivePolicyDto]),
    __metadata("design:returntype", void 0)
], DatabaseMaintenanceController.prototype, "listArchivePolicies", null);
__decorate([
    (0, common_1.Post)("archive/policies"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, archive_dto_1.CreateArchivePolicyDto]),
    __metadata("design:returntype", Promise)
], DatabaseMaintenanceController.prototype, "createArchivePolicy", null);
__decorate([
    (0, common_1.Put)("archive/policies/:id"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("id")),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, archive_dto_1.UpdateArchivePolicyDto]),
    __metadata("design:returntype", Promise)
], DatabaseMaintenanceController.prototype, "updateArchivePolicy", null);
__decorate([
    (0, common_1.Post)("archive/policies/:id/run"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("id")),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, archive_dto_1.RecordArchiveRunDto]),
    __metadata("design:returntype", Promise)
], DatabaseMaintenanceController.prototype, "recordArchiveRun", null);
__decorate([
    (0, common_1.Post)("archive/policies/:id/trigger"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], DatabaseMaintenanceController.prototype, "triggerArchivePolicy", null);
__decorate([
    (0, common_1.Get)("archive/runs"),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [archive_dto_1.QueryArchiveRunDto]),
    __metadata("design:returntype", void 0)
], DatabaseMaintenanceController.prototype, "listArchiveRuns", null);
__decorate([
    (0, common_1.Get)("index-insights"),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [index_insights_dto_1.QueryIndexInsightDto]),
    __metadata("design:returntype", void 0)
], DatabaseMaintenanceController.prototype, "listIndexInsights", null);
__decorate([
    (0, common_1.Post)("index-insights"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, index_insights_dto_1.CreateIndexInsightDto]),
    __metadata("design:returntype", Promise)
], DatabaseMaintenanceController.prototype, "createIndexInsight", null);
__decorate([
    (0, common_1.Put)("index-insights/:id"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)("id")),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, index_insights_dto_1.UpdateIndexInsightDto]),
    __metadata("design:returntype", Promise)
], DatabaseMaintenanceController.prototype, "updateIndexInsight", null);
__decorate([
    (0, common_1.Get)("audit/events"),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [audit_dto_1.QueryAuditEventDto]),
    __metadata("design:returntype", void 0)
], DatabaseMaintenanceController.prototype, "listAuditEvents", null);
__decorate([
    (0, common_1.Post)("audit/events"),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, audit_dto_1.RecordAuditEventDto]),
    __metadata("design:returntype", Promise)
], DatabaseMaintenanceController.prototype, "recordAuditEvent", null);
exports.DatabaseMaintenanceController = DatabaseMaintenanceController = __decorate([
    (0, swagger_1.ApiTags)("database-maintenance"),
    (0, roles_decorator_1.Roles)(client_1.UserRole.SYS_ADMIN),
    (0, common_1.Controller)("maintenance"),
    __metadata("design:paramtypes", [database_maintenance_service_1.DatabaseMaintenanceService,
        logs_service_1.LogsService])
], DatabaseMaintenanceController);
