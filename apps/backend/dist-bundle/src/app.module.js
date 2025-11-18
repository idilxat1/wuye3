"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const app_config_1 = __importDefault(require("./config/app.config"));
const validation_1 = __importDefault(require("./config/validation"));
const app_controller_1 = require("./app.controller");
const app_service_1 = require("./app.service");
const prisma_module_1 = require("./prisma/prisma.module");
const companies_module_1 = require("./companies/companies.module");
const users_module_1 = require("./users/users.module");
const communities_module_1 = require("./communities/communities.module");
const auth_module_1 = require("./auth/auth.module");
const rectifications_module_1 = require("./rectifications/rectifications.module");
const electricity_module_1 = require("./electricity/electricity.module");
const fees_module_1 = require("./fees/fees.module");
const stats_module_1 = require("./stats/stats.module");
const logs_module_1 = require("./logs/logs.module");
const database_maintenance_module_1 = require("./database-maintenance/database-maintenance.module");
const system_settings_module_1 = require("./system-settings/system-settings.module");
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            config_1.ConfigModule.forRoot({
                isGlobal: true,
                envFilePath: ".env",
                load: [app_config_1.default],
                validate: validation_1.default
            }),
            prisma_module_1.PrismaModule,
            auth_module_1.AuthModule,
            companies_module_1.CompaniesModule,
            users_module_1.UsersModule,
            communities_module_1.CommunitiesModule,
            rectifications_module_1.RectificationsModule,
            electricity_module_1.ElectricityModule,
            fees_module_1.FeesModule,
            stats_module_1.StatsModule,
            logs_module_1.LogsModule,
            database_maintenance_module_1.DatabaseMaintenanceModule,
            system_settings_module_1.SystemSettingsModule
        ],
        controllers: [app_controller_1.AppController],
        providers: [app_service_1.AppService]
    })
], AppModule);
