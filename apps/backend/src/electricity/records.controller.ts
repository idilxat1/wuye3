import { Body, Controller, Delete, Get, Param, Post, Put, Query, Res } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { UserRole } from "@prisma/client";
import { ElectricityService } from "./electricity.service";
import { CreateRecordDto } from "./dto/create-record.dto";
import { UpdateRecordDto } from "./dto/update-record.dto";
import { QueryRecordDto } from "./dto/query-record.dto";
import { ImportRecordsDto } from "./dto/import-records.dto";
import { Roles } from "../auth/decorators/roles.decorator";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { AuthUser } from "../auth/interfaces/auth-user.interface";
import { LogsService } from "../logs/logs.service";
import { Response } from "express";

@ApiTags("electricity-records")
@Controller("electricity/records")
export class ElectricityRecordsController {
  constructor(
    private readonly electricityService: ElectricityService,
    private readonly logsService: LogsService
  ) {}

  @Roles(UserRole.PROPERTY_ADMIN, UserRole.SYS_ADMIN)
  @Post()
  async create(@CurrentUser() user: AuthUser, @Body() dto: CreateRecordDto) {
    const result = await this.electricityService.createRecord(dto, user.role, user.companyId ?? undefined);
    await this.logsService.record(user, "Create Electricity Record", "electricity-record", { recordId: result.id });
    return result;
  }

  @Roles(UserRole.PROPERTY_ADMIN, UserRole.SYS_ADMIN)
  @Get()
  findAll(@CurrentUser() user: AuthUser, @Query() query: QueryRecordDto) {
    return this.electricityService.listRecords(query, user.role, user.companyId ?? undefined);
  }

  @Roles(UserRole.PROPERTY_ADMIN, UserRole.SYS_ADMIN)
  @Put(":id")
  async update(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() dto: UpdateRecordDto) {
    const result = await this.electricityService.updateRecord(id, dto, user.role, user.companyId ?? undefined);
    await this.logsService.record(user, "Update Electricity Record", "electricity-record", { recordId: id });
    return result;
  }

  @Roles(UserRole.PROPERTY_ADMIN, UserRole.SYS_ADMIN)
  @Delete(":id")
  async remove(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    const result = await this.electricityService.deleteRecord(id, user.role, user.companyId ?? undefined);
    await this.logsService.record(user, "Delete Electricity Record", "electricity-record", { recordId: id });
    return result;
  }

  @Roles(UserRole.PROPERTY_ADMIN, UserRole.SYS_ADMIN)
  @Post("import")
  async import(@CurrentUser() user: AuthUser, @Body() dto: ImportRecordsDto) {
    const result = await this.electricityService.importRecords(dto, user.role, user.companyId ?? undefined);
    await this.logsService.record(user, "Import Electricity Records", "electricity-record", { count: result.count });
    return result;
  }

  @Roles(UserRole.PROPERTY_ADMIN, UserRole.SYS_ADMIN)
  @Get("export/excel")
  async export(
    @CurrentUser() user: AuthUser,
    @Query() query: QueryRecordDto,
    @Res() res: Response
  ) {
    const file = await this.electricityService.exportRecords(query, user.role, user.companyId ?? undefined);
    await this.logsService.record(user, "Export Electricity Records", "electricity-record", { filename: file.filename });
    res.setHeader("Content-Type", file.mimeType);
    res.setHeader("Content-Disposition", `attachment; filename="${encodeURIComponent(file.filename)}"`);
    return res.send(file.buffer);
  }
}
