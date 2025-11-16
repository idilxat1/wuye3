import { IsEnum, IsOptional, IsString } from "class-validator";
import { RectificationStatus } from "@prisma/client";

export class UpdateRectificationStatusDto {
  @IsEnum(RectificationStatus)
  status!: RectificationStatus;

  @IsString()
  @IsOptional()
  rejectReason?: string;
}
