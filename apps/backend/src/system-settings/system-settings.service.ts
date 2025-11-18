import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { UpdateSystemSettingDto } from "./dto/update-system-setting.dto";

const DEFAULT_SETTING_ID = "global";

@Injectable()
export class SystemSettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async getSettings() {
    return this.prisma.systemSetting.upsert({
      where: { id: DEFAULT_SETTING_ID },
      update: {},
      create: { id: DEFAULT_SETTING_ID }
    });
  }

  async updateSettings(dto: UpdateSystemSettingDto) {
    return this.prisma.systemSetting.upsert({
      where: { id: DEFAULT_SETTING_ID },
      update: { ...dto },
      create: {
        id: DEFAULT_SETTING_ID,
        ...dto
      }
    });
  }
}

