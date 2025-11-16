import { Transform } from "class-transformer";
import { IsEnum, IsInt, IsOptional, IsString, Max, Min } from "class-validator";
import { RectificationStatus } from "@prisma/client";

export class QueryRectificationDto {
  @Transform(({ value }) => Number(value) || 1)
  @IsInt()
  @Min(1)
  page = 1;

  @Transform(({ value }) => Number(value) || 20)
  @IsInt()
  @Min(1)
  @Max(100)
  size = 20;

  @IsString()
  @IsOptional()
  companyId?: string;

  @IsString()
  @IsOptional()
  communityId?: string;

  @IsEnum(RectificationStatus)
  @IsOptional()
  status?: RectificationStatus;
}
