import { SystemSettingsService } from "./system-settings.service";
import { UpdateSystemSettingDto } from "./dto/update-system-setting.dto";
export declare class SystemSettingsController {
    private readonly systemSettingsService;
    constructor(systemSettingsService: SystemSettingsService);
    findOne(): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        governmentLocation: string | null;
        governmentName: string | null;
        amapApiKey: string | null;
    }>;
    update(dto: UpdateSystemSettingDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        governmentLocation: string | null;
        governmentName: string | null;
        amapApiKey: string | null;
    }>;
}
