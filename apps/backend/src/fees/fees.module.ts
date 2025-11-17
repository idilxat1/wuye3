import { Module } from "@nestjs/common";
import { FeesService } from "./fees.service";
import { FeeRulesController } from "./fee-rules.controller";
import { PropertyBillsController } from "./bills.controller";
import { LogsModule } from "../logs/logs.module";

@Module({
  imports: [LogsModule],
  controllers: [FeeRulesController, PropertyBillsController],
  providers: [FeesService]
})
export class FeesModule {}
