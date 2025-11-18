import { IsOptional, IsString } from "class-validator";

export class UpdateSystemSettingDto {
  @IsOptional()
  @IsString()
  governmentLocation?: string;

  @IsOptional()
  @IsString()
  governmentName?: string;

  @IsOptional()
  @IsString()
  amapApiKey?: string;
}

