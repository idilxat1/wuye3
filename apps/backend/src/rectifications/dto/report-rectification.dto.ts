import { IsArray, IsOptional, IsString, ValidateNested } from "class-validator";
import { Type } from "class-transformer";

class RectificationMeasureDto {
  @IsString()
  issueId!: string;

  @IsString()
  measure!: string;

  @IsOptional()
  attachments?: string[];
}

export class ReportRectificationDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RectificationMeasureDto)
  measures!: RectificationMeasureDto[];
}
