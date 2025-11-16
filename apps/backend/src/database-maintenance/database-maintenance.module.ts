import { Module } from "@nestjs/common";
import { DatabaseMaintenanceService } from "./database-maintenance.service";
import { DatabaseMaintenanceController } from "./database-maintenance.controller";
import { LogsModule } from "../logs/logs.module";

@Module({
  imports: [LogsModule],
  controllers: [DatabaseMaintenanceController],
  providers: [DatabaseMaintenanceService]
})
export class DatabaseMaintenanceModule {}
