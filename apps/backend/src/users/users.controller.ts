import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { UserRole } from "@prisma/client";
import { UsersService } from "./users.service";
import { CreateUserDto } from "./dto/create-user.dto";
import { UpdateUserDto } from "./dto/update-user.dto";
import { QueryUserDto } from "./dto/query-user.dto";
import { UpdateUserStatusDto } from "./dto/update-user-status.dto";
import { Roles } from "../auth/decorators/roles.decorator";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { AuthUser } from "../auth/interfaces/auth-user.interface";
import { LogsService } from "../logs/logs.service";

@ApiTags("users")
@Roles(UserRole.SYS_ADMIN)
@Controller("users")
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly logsService: LogsService
  ) {}

  @Post()
  async create(@CurrentUser() user: AuthUser, @Body() dto: CreateUserDto) {
    const result = await this.usersService.create(dto);
    await this.logsService.record(user, "Create User", "user", { userId: result.id });
    return result;
  }

  @Get()
  findAll(@Query() query: QueryUserDto) {
    return this.usersService.findAll(query);
  }

  @Get(":id")
  findOne(@Param("id") id: string) {
    return this.usersService.findOne(id);
  }

  @Put(":id")
  async update(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() dto: UpdateUserDto) {
    const result = await this.usersService.update(id, dto);
    await this.logsService.record(user, "Update User", "user", { userId: id });
    return result;
  }

  @Delete(":id")
  async remove(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    const result = await this.usersService.remove(id);
    await this.logsService.record(user, "Delete User", "user", { userId: id });
    return result;
  }

  @Patch(":id/reset-password")
  async resetPassword(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    const result = await this.usersService.resetPassword(id);
    await this.logsService.record(user, "Reset User Password", "user", { userId: id });
    return result;
  }

  @Patch(":id/status")
  async updateStatus(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() dto: UpdateUserStatusDto) {
    const result = await this.usersService.updateStatus(id, dto);
    await this.logsService.record(user, "Update User Status", "user", { userId: id, status: dto.status });
    return result;
  }
}
