import { BadRequestException, Controller, Get, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { UserRole } from "@prisma/client";
import { StatsService } from "./stats.service";
import { Roles } from "../auth/decorators/roles.decorator";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { AuthUser } from "../auth/interfaces/auth-user.interface";
import { RectificationFilterDto } from "./dto/rectification-filter.dto";

@ApiTags("stats")
@Controller("stats")
export class StatsController {
  constructor(private readonly statsService: StatsService) {}

  @Roles(UserRole.SYS_ADMIN)
  @Get("admin")
  admin() {
    return this.statsService.adminOverview();
  }

  @Roles(UserRole.PROPERTY_ADMIN)
  @Get("property")
  property(@CurrentUser() user: AuthUser) {
    const companyId = this.ensureCompanyContext(user);
    return this.statsService.propertyOverview(companyId);
  }

  @Roles(UserRole.SYS_ADMIN, UserRole.PROPERTY_ADMIN)
  @Get("rectifications")
  rectifications(@CurrentUser() user: AuthUser) {
    const companyId = user.role === UserRole.PROPERTY_ADMIN ? user.companyId ?? undefined : undefined;
    return this.statsService.rectificationTrend(companyId);
  }

  @Roles(UserRole.SYS_ADMIN, UserRole.PROPERTY_ADMIN)
  @Get("rectifications/overview")
  rectificationOverview(@CurrentUser() user: AuthUser, @Query() query: RectificationFilterDto) {
    const companyId = user.role === UserRole.PROPERTY_ADMIN ? this.ensureCompanyContext(user) : undefined;
    const range = this.resolveDateRange(query);
    return this.statsService.rectificationOverview(companyId, range);
  }

  @Roles(UserRole.SYS_ADMIN, UserRole.PROPERTY_ADMIN)
  @Get("fees")
  fees(@CurrentUser() user: AuthUser) {
    const companyId = user.role === UserRole.PROPERTY_ADMIN ? user.companyId ?? undefined : undefined;
    return this.statsService.feeCollectionTrend(companyId);
  }

  @Roles(UserRole.SYS_ADMIN, UserRole.PROPERTY_ADMIN)
  @Get("alerts")
  alerts(@CurrentUser() user: AuthUser) {
    const companyId = user.role === UserRole.PROPERTY_ADMIN ? this.ensureCompanyContext(user) : undefined;
    return this.statsService.getAlerts(companyId);
  }

  private ensureCompanyContext(user: AuthUser) {
    if (!user.companyId) {
      throw new BadRequestException("当前账号未绑定所属企业，无法查看数据统计");
    }
    return user.companyId;
  }

  private resolveDateRange(query: RectificationFilterDto) {
    const start = query.start ? new Date(query.start) : undefined;
    const end = query.end ? new Date(query.end) : undefined;
    if (start && Number.isNaN(start.getTime())) {
      throw new BadRequestException("开始时间格式不正确");
    }
    if (end && Number.isNaN(end.getTime())) {
      throw new BadRequestException("结束时间格式不正确");
    }
    if (start && end && start > end) {
      throw new BadRequestException("开始时间不能大于结束时间");
    }
    return start || end ? { start, end } : undefined;
  }
}
