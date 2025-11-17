import { Module } from "@nestjs/common";
import { RectificationsService } from "./rectifications.service";
import { RectificationsController } from "./rectifications.controller";
import { LogsModule } from "../logs/logs.module";

@Module({
  imports: [LogsModule],
  controllers: [RectificationsController],
  providers: [RectificationsService]
})
export class RectificationsModule {}
