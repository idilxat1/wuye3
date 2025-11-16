import { Body, Controller, Get, Param, Post, Put, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { UserRole } from "@prisma/client";
import { Roles } from "../auth/decorators/roles.decorator";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { AuthUser } from "../auth/interfaces/auth-user.interface";
import { LogsService } from "../logs/logs.service";
import { DatabaseMaintenanceService } from "./database-maintenance.service";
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

@ApiTags("database-maintenance")
@Roles(UserRole.SYS_ADMIN)
@Controller("maintenance")
export class DatabaseMaintenanceController {
  constructor(
    private readonly maintenanceService: DatabaseMaintenanceService,
    private readonly logsService: LogsService
  ) {}

  @Get("overview")
  overview() {
    return this.maintenanceService.overview();
  }

  @Get("backups/plans")
  listBackupPlans(@Query() query: QueryBackupPlanDto) {
    return this.maintenanceService.listBackupPlans(query);
  }

  @Post("backups/plans")
  async createBackupPlan(@CurrentUser() user: AuthUser, @Body() dto: CreateBackupPlanDto) {
    const plan = await this.maintenanceService.createBackupPlan(dto);
    await this.logsService.record(user, "Create Backup Plan", "maintenance:backup-plan", {
      planId: plan.id
    });
    return plan;
  }

  @Put("backups/plans/:id")
  async updateBackupPlan(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() dto: UpdateBackupPlanDto
  ) {
    const plan = await this.maintenanceService.updateBackupPlan(id, dto);
    await this.logsService.record(user, "Update Backup Plan", "maintenance:backup-plan", {
      planId: id
    });
    return plan;
  }

  @Post("backups/plans/:id/run")
  async recordBackupRun(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() dto: RecordBackupRunDto
  ) {
    const run = await this.maintenanceService.recordBackupRun(id, dto);
    await this.logsService.record(user, "Record Backup Run", "maintenance:backup-run", {
      planId: id,
      runId: run.id
    });
    return run;
  }

  @Post("backups/plans/:id/trigger")
  async triggerBackupPlan(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    const run = await this.maintenanceService.triggerBackupPlan(id);
    await this.logsService.record(user, "Trigger Backup Plan", "maintenance:backup-run", {
      planId: id,
      runId: run.id
    });
    return run;
  }

  @Get("backups/runs")
  listBackupRuns(@Query() query: QueryBackupRunDto) {
    return this.maintenanceService.listBackupRuns(query);
  }

  @Get("schema-changes")
  listSchemaChanges(@Query() query: QuerySchemaChangeDto) {
    return this.maintenanceService.listSchemaChanges(query);
  }

  @Post("schema-changes")
  async createSchemaChange(@CurrentUser() user: AuthUser, @Body() dto: CreateSchemaChangeDto) {
    const change = await this.maintenanceService.createSchemaChange(dto);
    await this.logsService.record(user, "Create Schema Change", "maintenance:schema", {
      schemaChangeId: change.id
    });
    return change;
  }

  @Put("schema-changes/:id")
  async updateSchemaChange(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() dto: UpdateSchemaChangeDto
  ) {
    const change = await this.maintenanceService.updateSchemaChange(id, dto);
    await this.logsService.record(user, "Update Schema Change", "maintenance:schema", {
      schemaChangeId: id
    });
    return change;
  }

  @Put("schema-changes/:id/status")
  async updateSchemaChangeStatus(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() dto: UpdateSchemaChangeStatusDto
  ) {
    const change = await this.maintenanceService.updateSchemaChangeStatus(id, dto);
    await this.logsService.record(user, "Update Schema Change Status", "maintenance:schema", {
      schemaChangeId: id,
      status: dto.status
    });
    return change;
  }

  @Get("data-quality/rules")
  listDataQualityRules(@Query() query: QueryDataQualityRuleDto) {
    return this.maintenanceService.listDataQualityRules(query);
  }

  @Post("data-quality/rules")
  async createDataQualityRule(@CurrentUser() user: AuthUser, @Body() dto: CreateDataQualityRuleDto) {
    const rule = await this.maintenanceService.createDataQualityRule(dto);
    await this.logsService.record(user, "Create Data Quality Rule", "maintenance:data-quality", {
      ruleId: rule.id
    });
    return rule;
  }

  @Put("data-quality/rules/:id")
  async updateDataQualityRule(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() dto: UpdateDataQualityRuleDto
  ) {
    const rule = await this.maintenanceService.updateDataQualityRule(id, dto);
    await this.logsService.record(user, "Update Data Quality Rule", "maintenance:data-quality", {
      ruleId: id
    });
    return rule;
  }

  @Get("data-quality/violations")
  listDataQualityViolations(@Query() query: QueryDataQualityViolationDto) {
    return this.maintenanceService.listDataQualityViolations(query);
  }

  @Post("data-quality/rules/:id/violations")
  async recordDataQualityViolation(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() dto: RecordDataQualityViolationDto
  ) {
    const violation = await this.maintenanceService.recordDataQualityViolation(id, dto);
    await this.logsService.record(user, "Record Data Quality Violation", "maintenance:data-quality", {
      ruleId: id,
      violationId: violation.id
    });
    return violation;
  }

  @Put("data-quality/violations/:id/resolve")
  async resolveDataQualityViolation(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() dto: ResolveDataQualityViolationDto
  ) {
    const violation = await this.maintenanceService.resolveDataQualityViolation(id, dto);
    await this.logsService.record(user, "Resolve Data Quality Violation", "maintenance:data-quality", {
      violationId: id,
      status: dto.status
    });
    return violation;
  }

  @Get("archive/policies")
  listArchivePolicies(@Query() query: QueryArchivePolicyDto) {
    return this.maintenanceService.listArchivePolicies(query);
  }

  @Post("archive/policies")
  async createArchivePolicy(@CurrentUser() user: AuthUser, @Body() dto: CreateArchivePolicyDto) {
    const policy = await this.maintenanceService.createArchivePolicy(dto);
    await this.logsService.record(user, "Create Archive Policy", "maintenance:archive", {
      policyId: policy.id
    });
    return policy;
  }

  @Put("archive/policies/:id")
  async updateArchivePolicy(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() dto: UpdateArchivePolicyDto
  ) {
    const policy = await this.maintenanceService.updateArchivePolicy(id, dto);
    await this.logsService.record(user, "Update Archive Policy", "maintenance:archive", {
      policyId: id
    });
    return policy;
  }

  @Post("archive/policies/:id/run")
  async recordArchiveRun(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() dto: RecordArchiveRunDto
  ) {
    const run = await this.maintenanceService.recordArchiveRun(id, dto);
    await this.logsService.record(user, "Record Archive Run", "maintenance:archive-run", {
      policyId: id,
      runId: run.id
    });
    return run;
  }

  @Post("archive/policies/:id/trigger")
  async triggerArchivePolicy(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    const run = await this.maintenanceService.triggerArchivePolicy(id);
    await this.logsService.record(user, "Trigger Archive Policy", "maintenance:archive-run", {
      policyId: id,
      runId: run.id
    });
    return run;
  }

  @Get("archive/runs")
  listArchiveRuns(@Query() query: QueryArchiveRunDto) {
    return this.maintenanceService.listArchiveRuns(query);
  }

  @Get("index-insights")
  listIndexInsights(@Query() query: QueryIndexInsightDto) {
    return this.maintenanceService.listIndexInsights(query);
  }

  @Post("index-insights")
  async createIndexInsight(@CurrentUser() user: AuthUser, @Body() dto: CreateIndexInsightDto) {
    const insight = await this.maintenanceService.createIndexInsight(dto);
    await this.logsService.record(user, "Create Index Insight", "maintenance:index", {
      insightId: insight.id
    });
    return insight;
  }

  @Put("index-insights/:id")
  async updateIndexInsight(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() dto: UpdateIndexInsightDto
  ) {
    const insight = await this.maintenanceService.updateIndexInsight(id, dto);
    await this.logsService.record(user, "Update Index Insight", "maintenance:index", {
      insightId: id
    });
    return insight;
  }

  @Get("audit/events")
  listAuditEvents(@Query() query: QueryAuditEventDto) {
    return this.maintenanceService.listAuditEvents(query);
  }

  @Post("audit/events")
  async recordAuditEvent(@CurrentUser() user: AuthUser, @Body() dto: RecordAuditEventDto) {
    const event = await this.maintenanceService.recordAuditEvent(dto);
    await this.logsService.record(user, "Record Audit Event", "maintenance:audit", {
      eventId: event.id,
      resource: dto.resource
    });
    return event;
  }
}
