import { Transform } from "class-transformer";
import { IsInt, IsOptional, IsString, Max, Min } from "class-validator";

export class QueryMerchantDto {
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
  keyword?: string;

  @IsString()
  @IsOptional()
  communityId?: string;
}
