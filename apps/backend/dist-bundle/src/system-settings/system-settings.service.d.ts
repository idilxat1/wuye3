import { PrismaService } from "../prisma/prisma.service";
import { UpdateSystemSettingDto } from "./dto/update-system-setting.dto";
export declare class SystemSettingsService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    getSettings(): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        governmentLocation: string | null;
        governmentName: string | null;
        amapApiKey: string | null;
    }>;
    updateSettings(dto: UpdateSystemSettingDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        governmentLocation: string | null;
        governmentName: string | null;
        amapApiKey: string | null;
    }>;
}
