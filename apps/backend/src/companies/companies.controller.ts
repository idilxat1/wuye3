import { Body, Controller, Get, Param, Post, Put, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { UserRole } from "@prisma/client";
import { CompaniesService } from "./companies.service";
import { CreateCompanyDto } from "./dto/create-company.dto";
import { UpdateCompanyDto } from "./dto/update-company.dto";
import { QueryCompanyDto } from "./dto/query-company.dto";
import { Roles } from "../auth/decorators/roles.decorator";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { AuthUser } from "../auth/interfaces/auth-user.interface";
import { LogsService } from "../logs/logs.service";

@ApiTags("companies")
@Roles(UserRole.SYS_ADMIN)
@Controller("companies")
export class CompaniesController {
  constructor(
    private readonly companiesService: CompaniesService,
    private readonly logsService: LogsService
  ) {}

  @Post()
  async create(@CurrentUser() user: AuthUser, @Body() dto: CreateCompanyDto) {
    const result = await this.companiesService.create(dto);
    await this.logsService.record(user, "Create Company", "company", { companyId: result.id });
    return result;
  }

  @Get()
  findAll(@Query() query: QueryCompanyDto) {
    return this.companiesService.findAll(query);
  }

  @Get(":id")
  findOne(@Param("id") id: string) {
    return this.companiesService.findOne(id);
  }

  @Put(":id")
  async update(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() dto: UpdateCompanyDto) {
    const result = await this.companiesService.update(id, dto);
    await this.logsService.record(user, "Update Company", "company", { companyId: id });
    return result;
  }
}
