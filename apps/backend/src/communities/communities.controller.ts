import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  Res
} from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { UserRole } from "@prisma/client";
import { CommunitiesService } from "./communities.service";
import { CreateCommunityDto } from "./dto/create-community.dto";
import { UpdateCommunityDto } from "./dto/update-community.dto";
import { QueryCommunityDto } from "./dto/query-community.dto";
import { Roles } from "../auth/decorators/roles.decorator";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { AuthUser } from "../auth/interfaces/auth-user.interface";
import { LogsService } from "../logs/logs.service";
import { Response } from "express";

@ApiTags("communities")
@Controller("communities")
export class CommunitiesController {
  constructor(
    private readonly communitiesService: CommunitiesService,
    private readonly logsService: LogsService
  ) {}

  @Roles(UserRole.PROPERTY_ADMIN)
  @Post()
  async create(@CurrentUser() user: AuthUser, @Body() dto: CreateCommunityDto) {
    const companyId = this.ensureCompanyContext(user);
    const result = await this.communitiesService.create(dto, companyId);
    await this.logsService.record(user, "Create Community", "community", { communityId: result.id });
    return result;
  }

  @Roles(UserRole.SYS_ADMIN, UserRole.PROPERTY_ADMIN)
  @Get()
  findAll(@CurrentUser() user: AuthUser, @Query() query: QueryCommunityDto) {
    const companyId = user.role === UserRole.PROPERTY_ADMIN ? this.ensureCompanyContext(user) : undefined;
    return this.communitiesService.findAll(query, companyId);
  }

  @Roles(UserRole.SYS_ADMIN, UserRole.PROPERTY_ADMIN)
  @Get(":id")
  findOne(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    const companyId = user.role === UserRole.PROPERTY_ADMIN ? this.ensureCompanyContext(user) : undefined;
    return this.communitiesService.findOne(id, companyId);
  }

  @Roles(UserRole.SYS_ADMIN, UserRole.PROPERTY_ADMIN)
  @Put(":id")
  async update(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() dto: UpdateCommunityDto) {
    const companyId = user.role === UserRole.PROPERTY_ADMIN ? this.ensureCompanyContext(user) : undefined;
    const result = await this.communitiesService.update(id, dto, companyId);
    await this.logsService.record(user, "Update Community", "community", { communityId: id });
    return result;
  }

  @Roles(UserRole.PROPERTY_ADMIN)
  @Delete(":id")
  async remove(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    const companyId = this.ensureCompanyContext(user);
    const result = await this.communitiesService.remove(id, companyId);
    await this.logsService.record(user, "Delete Community", "community", { communityId: id });
    return result;
  }

  @Roles(UserRole.SYS_ADMIN, UserRole.PROPERTY_ADMIN)
  @Get("export/excel")
  async exportExcel(
    @CurrentUser() user: AuthUser,
    @Query() query: QueryCommunityDto,
    @Res() res: Response
  ) {
    const companyId = user.role === UserRole.PROPERTY_ADMIN ? this.ensureCompanyContext(user) : undefined;
    const file = await this.communitiesService.exportCommunities(query, companyId);
    await this.logsService.record(user, "Export Communities", "community", { filename: file.filename });
    res.setHeader("Content-Type", file.mimeType);
    res.setHeader("Content-Disposition", `attachment; filename="${encodeURIComponent(file.filename)}"`);
    return res.send(file.buffer);
  }

  private ensureCompanyContext(user: AuthUser): string {
    if (!user.companyId) {
      throw new BadRequestException("Current user is not linked to a company");
    }
    return user.companyId;
  }
}
