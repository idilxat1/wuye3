import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import configuration from "./config/app.config";
import validate from "./config/validation";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { PrismaModule } from "./prisma/prisma.module";
import { CompaniesModule } from "./companies/companies.module";
import { UsersModule } from "./users/users.module";
import { CommunitiesModule } from "./communities/communities.module";
import { AuthModule } from "./auth/auth.module";
import { RectificationsModule } from "./rectifications/rectifications.module";
import { ElectricityModule } from "./electricity/electricity.module";
import { FeesModule } from "./fees/fees.module";
import { StatsModule } from "./stats/stats.module";
import { LogsModule } from "./logs/logs.module";
import { DatabaseMaintenanceModule } from "./database-maintenance/database-maintenance.module";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ".env",
      load: [configuration],
      validate
    }),
    PrismaModule,
    AuthModule,
    CompaniesModule,
    UsersModule,
    CommunitiesModule,
    RectificationsModule,
    ElectricityModule,
    FeesModule,
    StatsModule,
    LogsModule,
    DatabaseMaintenanceModule
  ],
  controllers: [AppController],
  providers: [AppService]
})
export class AppModule {}
