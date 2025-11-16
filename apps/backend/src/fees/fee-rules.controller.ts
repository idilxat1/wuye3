import { Body, Controller, Delete, Get, Param, Post, Put, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { UserRole } from "@prisma/client";
import { FeesService } from "./fees.service";
import { CreateFeeRuleDto } from "./dto/create-fee-rule.dto";
import { UpdateFeeRuleDto } from "./dto/update-fee-rule.dto";
import { QueryFeeRuleDto } from "./dto/query-fee-rule.dto";
import { Roles } from "../auth/decorators/roles.decorator";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { AuthUser } from "../auth/interfaces/auth-user.interface";
import { LogsService } from "../logs/logs.service";

@ApiTags("property-fee-rules")
@Controller("fees/rules")
export class FeeRulesController {
  constructor(
    private readonly feesService: FeesService,
    private readonly logsService: LogsService
  ) {}

  @Roles(UserRole.SYS_ADMIN, UserRole.PROPERTY_ADMIN)
  @Post()
  async create(@CurrentUser() user: AuthUser, @Body() dto: CreateFeeRuleDto) {
    const result = await this.feesService.createRule(dto, user.role, user.companyId ?? undefined);
    await this.logsService.record(user, "Create Fee Rule", "property-fee-rule", { ruleId: result.id });
    return result;
  }

  @Roles(UserRole.SYS_ADMIN, UserRole.PROPERTY_ADMIN)
  @Get()
  findAll(@CurrentUser() user: AuthUser, @Query() query: QueryFeeRuleDto) {
    return this.feesService.listRules(query, user.role, user.companyId ?? undefined);
  }

  @Roles(UserRole.SYS_ADMIN, UserRole.PROPERTY_ADMIN)
  @Put(":id")
  async update(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() dto: UpdateFeeRuleDto) {
    const result = await this.feesService.updateRule(id, dto, user.role, user.companyId ?? undefined);
    await this.logsService.record(user, "Update Fee Rule", "property-fee-rule", { ruleId: id });
    return result;
  }

  @Roles(UserRole.SYS_ADMIN, UserRole.PROPERTY_ADMIN)
  @Delete(":id")
  async remove(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    const result = await this.feesService.deleteRule(id, user.role, user.companyId ?? undefined);
    await this.logsService.record(user, "Delete Fee Rule", "property-fee-rule", { ruleId: id });
    return result;
  }
}
