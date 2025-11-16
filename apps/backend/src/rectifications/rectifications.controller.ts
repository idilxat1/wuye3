import { Body, Controller, Get, Param, Patch, Post, Query, Res } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { UserRole } from "@prisma/client";
import { RectificationsService } from "./rectifications.service";
import { CreateRectificationDto } from "./dto/create-rectification.dto";
import { UpdateRectificationStatusDto } from "./dto/update-rectification-status.dto";
import { ReportRectificationDto } from "./dto/report-rectification.dto";
import { QueryRectificationDto } from "./dto/query-rectification.dto";
import { Roles } from "../auth/decorators/roles.decorator";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { AuthUser } from "../auth/interfaces/auth-user.interface";
import { LogsService } from "../logs/logs.service";
import { Response } from "express";

@ApiTags("rectifications")
@Controller("rectifications")
export class RectificationsController {
  constructor(
    private readonly rectificationsService: RectificationsService,
    private readonly logsService: LogsService
  ) {}

  @Roles(UserRole.SYS_ADMIN)
  @Post()
  async create(@CurrentUser() user: AuthUser, @Body() dto: CreateRectificationDto) {
    const result = await this.rectificationsService.create(dto);
    await this.logsService.record(user, "Create Rectification Notice", "rectification", { noticeId: result.id });
    return result;
  }

  @Roles(UserRole.SYS_ADMIN, UserRole.PROPERTY_ADMIN)
  @Get()
  findAll(@CurrentUser() user: AuthUser, @Query() query: QueryRectificationDto) {
    return this.rectificationsService.findAll(query, user.role, user.companyId ?? undefined);
  }

  @Roles(UserRole.SYS_ADMIN, UserRole.PROPERTY_ADMIN)
  @Get(":id")
  findOne(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.rectificationsService.findOne(id, user.role, user.companyId ?? undefined);
  }

  @Roles(UserRole.PROPERTY_ADMIN)
  @Patch(":id/accept")
  async accept(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    const result = await this.rectificationsService.accept(id, user.role, user.companyId ?? undefined);
    await this.logsService.record(user, "Accept Rectification", "rectification", { noticeId: id });
    return result;
  }

  @Roles(UserRole.PROPERTY_ADMIN)
  @Patch(":id/report")
  async report(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() dto: ReportRectificationDto
  ) {
    const result = await this.rectificationsService.report(id, dto, user.role, user.companyId ?? undefined);
    await this.logsService.record(user, "Report Rectification Measures", "rectification", { noticeId: id });
    return result;
  }

  @Roles(UserRole.SYS_ADMIN)
  @Patch(":id/review")
  async review(@Param("id") id: string, @Body() dto: UpdateRectificationStatusDto, @CurrentUser() user: AuthUser) {
    const result = await this.rectificationsService.review(id, dto, user.role);
    await this.logsService.record(user, "Review Rectification", "rectification", {
      noticeId: id,
      status: dto.status
    });
    return result;
  }

  @Roles(UserRole.SYS_ADMIN, UserRole.PROPERTY_ADMIN)
  @Get(":id/export")
  async export(@CurrentUser() user: AuthUser, @Param("id") id: string, @Res() res: Response) {
    const file = await this.rectificationsService.export(id, user.role, user.companyId ?? undefined);
    await this.logsService.record(user, "Export Rectification", "rectification", { noticeId: id });
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    res.setHeader("Content-Disposition", `attachment; filename="${encodeURIComponent(file.filename)}"`);
    return res.send(file.buffer);
  }
}
