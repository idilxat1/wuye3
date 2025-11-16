import { Module } from "@nestjs/common";
import { FeesService } from "./fees.service";
import { FeeRulesController } from "./fee-rules.controller";
import { PropertyBillsController } from "./bills.controller";

@Module({
  controllers: [FeeRulesController, PropertyBillsController],
  providers: [FeesService]
})
export class FeesModule {}
