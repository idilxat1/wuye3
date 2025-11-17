import { Module } from "@nestjs/common";
import { ElectricityService } from "./electricity.service";
import { ElectricityMerchantsController } from "./merchants.controller";
import { ElectricityRecordsController } from "./records.controller";
import { LogsModule } from "../logs/logs.module";

@Module({
  imports: [LogsModule],
  controllers: [ElectricityMerchantsController, ElectricityRecordsController],
  providers: [ElectricityService]
})
export class ElectricityModule {}
