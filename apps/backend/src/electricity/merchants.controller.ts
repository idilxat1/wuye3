import { Body, Controller, Delete, Get, Param, Post, Put, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { UserRole } from "@prisma/client";
import { ElectricityService } from "./electricity.service";
import { CreateMerchantDto } from "./dto/create-merchant.dto";
import { UpdateMerchantDto } from "./dto/update-merchant.dto";
import { QueryMerchantDto } from "./dto/query-merchant.dto";
import { Roles } from "../auth/decorators/roles.decorator";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { AuthUser } from "../auth/interfaces/auth-user.interface";
import { LogsService } from "../logs/logs.service";

@ApiTags("electricity-merchants")
@Controller("electricity/merchants")
export class ElectricityMerchantsController {
  constructor(
    private readonly electricityService: ElectricityService,
    private readonly logsService: LogsService
  ) {}

  @Roles(UserRole.PROPERTY_ADMIN, UserRole.SYS_ADMIN)
  @Post()
  async create(@CurrentUser() user: AuthUser, @Body() dto: CreateMerchantDto) {
    const result = await this.electricityService.createMerchant(dto, user.role, user.companyId ?? undefined);
    await this.logsService.record(user, "Create Electricity Merchant", "electricity-merchant", { merchantId: result.id });
    return result;
  }

  @Roles(UserRole.PROPERTY_ADMIN, UserRole.SYS_ADMIN)
  @Get()
  findAll(@CurrentUser() user: AuthUser, @Query() query: QueryMerchantDto) {
    return this.electricityService.listMerchants(query, user.role, user.companyId ?? undefined);
  }

  @Roles(UserRole.PROPERTY_ADMIN, UserRole.SYS_ADMIN)
  @Put(":id")
  async update(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() dto: UpdateMerchantDto) {
    const result = await this.electricityService.updateMerchant(id, dto, user.role, user.companyId ?? undefined);
    await this.logsService.record(user, "Update Electricity Merchant", "electricity-merchant", { merchantId: id });
    return result;
  }

  @Roles(UserRole.PROPERTY_ADMIN, UserRole.SYS_ADMIN)
  @Delete(":id")
  async remove(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    const result = await this.electricityService.deleteMerchant(id, user.role, user.companyId ?? undefined);
    await this.logsService.record(user, "Delete Electricity Merchant", "electricity-merchant", { merchantId: id });
    return result;
  }
}
