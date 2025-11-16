import { Body, Controller, Get, Param, Patch, Post, Put, Query, Res } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { UserRole } from "@prisma/client";
import { FeesService } from "./fees.service";
import { CreateBillDto } from "./dto/create-bill.dto";
import { UpdateBillDto } from "./dto/update-bill.dto";
import { QueryBillDto } from "./dto/query-bill.dto";
import { UpdateBillStatusDto } from "./dto/update-bill-status.dto";
import { Roles } from "../auth/decorators/roles.decorator";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { AuthUser } from "../auth/interfaces/auth-user.interface";
import { LogsService } from "../logs/logs.service";
import { Response } from "express";

@ApiTags("property-bills")
@Controller("fees/bills")
export class PropertyBillsController {
  constructor(
    private readonly feesService: FeesService,
    private readonly logsService: LogsService
  ) {}

  @Roles(UserRole.SYS_ADMIN, UserRole.PROPERTY_ADMIN)
  @Post()
  async create(@CurrentUser() user: AuthUser, @Body() dto: CreateBillDto) {
    const result = await this.feesService.createBill(dto, user.role, user.companyId ?? undefined);
    await this.logsService.record(user, "Create Property Bill", "property-bill", { billId: result.id });
    return result;
  }

  @Roles(UserRole.SYS_ADMIN, UserRole.PROPERTY_ADMIN)
  @Get()
  findAll(@CurrentUser() user: AuthUser, @Query() query: QueryBillDto) {
    return this.feesService.listBills(query, user.role, user.companyId ?? undefined);
  }

  @Roles(UserRole.SYS_ADMIN, UserRole.PROPERTY_ADMIN)
  @Put(":id")
  async update(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() dto: UpdateBillDto) {
    const result = await this.feesService.updateBill(id, dto, user.role, user.companyId ?? undefined);
    await this.logsService.record(user, "Update Property Bill", "property-bill", { billId: id });
    return result;
  }

  @Roles(UserRole.SYS_ADMIN, UserRole.PROPERTY_ADMIN)
  @Patch(":id/status")
  async updateStatus(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() dto: UpdateBillStatusDto) {
    const result = await this.feesService.updateBillStatus(id, dto, user.role, user.companyId ?? undefined);
    await this.logsService.record(user, "Update Property Bill Status", "property-bill", {
      billId: id,
      status: dto.status
    });
    return result;
  }

  @Roles(UserRole.SYS_ADMIN, UserRole.PROPERTY_ADMIN)
  @Get("export/excel")
  async export(
    @CurrentUser() user: AuthUser,
    @Query() query: QueryBillDto,
    @Res() res: Response
  ) {
    const file = await this.feesService.exportBills(query, user.role, user.companyId ?? undefined);
    await this.logsService.record(user, "Export Property Bills", "property-bill", { filename: file.filename });
    res.setHeader("Content-Type", file.mimeType);
    res.setHeader("Content-Disposition", `attachment; filename="${encodeURIComponent(file.filename)}"`);
    return res.send(file.buffer);
  }
}
