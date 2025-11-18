import { Body, Controller, Get, Put } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { UserRole } from "@prisma/client";
import { Roles } from "../auth/decorators/roles.decorator";
import { SystemSettingsService } from "./system-settings.service";
import { UpdateSystemSettingDto } from "./dto/update-system-setting.dto";

@ApiTags("system-settings")
@Controller("system-settings")
export class SystemSettingsController {
  constructor(private readonly systemSettingsService: SystemSettingsService) {}

  @Roles(UserRole.SYS_ADMIN)
  @Get()
  findOne() {
    return this.systemSettingsService.getSettings();
  }

  @Roles(UserRole.SYS_ADMIN)
  @Put()
  update(@Body() dto: UpdateSystemSettingDto) {
    return this.systemSettingsService.updateSettings(dto);
  }
}

