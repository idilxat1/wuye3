import { Module } from "@nestjs/common";
import { ElectricityService } from "./electricity.service";
import { ElectricityMerchantsController } from "./merchants.controller";
import { ElectricityRecordsController } from "./records.controller";

@Module({
  controllers: [ElectricityMerchantsController, ElectricityRecordsController],
  providers: [ElectricityService]
})
export class ElectricityModule {}
