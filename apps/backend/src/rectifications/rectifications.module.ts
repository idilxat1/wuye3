import { Module } from "@nestjs/common";
import { RectificationsService } from "./rectifications.service";
import { RectificationsController } from "./rectifications.controller";

@Module({
  controllers: [RectificationsController],
  providers: [RectificationsService]
})
export class RectificationsModule {}
