import { PartialType } from "@nestjs/mapped-types";
import {
  DataQualityRuleState,
  DataQualitySeverity,
  DataQualityViolationStatus,
  MaintenanceRunStatus
} from "@prisma/client";
import {
  IsArray,
  IsEnum,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  Min
} from "class-validator";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";

export class QueryDataQualityRuleDto extends PaginationQueryDto {
  @IsEnum(DataQualityRuleState)
  @IsOptional()
  state?: DataQualityRuleState;

  @IsEnum(DataQualitySeverity)
  @IsOptional()
  severity?: DataQualitySeverity;

  @IsString()
  @IsOptional()
  keyword?: string;
}

export class CreateDataQualityRuleDto {
  @IsString()
  @MaxLength(150)
  name!: string;

  @IsString()
  category!: string;

  @IsEnum(DataQualitySeverity)
  severity: DataQualitySeverity = DataQualitySeverity.MEDIUM;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  sqlSnippet!: string;

  @IsString()
  @IsOptional()
  owner?: string;

  @IsEnum(DataQualityRuleState)
  @IsOptional()
  state?: DataQualityRuleState;

  @IsEnum(MaintenanceRunStatus)
  @IsOptional()
  lastStatus?: MaintenanceRunStatus;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  tags?: string[];
}

export class UpdateDataQualityRuleDto extends PartialType(CreateDataQualityRuleDto) {}

export class QueryDataQualityViolationDto extends PaginationQueryDto {
  @IsString()
  @IsOptional()
  ruleId?: string;

  @IsEnum(DataQualityViolationStatus)
  @IsOptional()
  status?: DataQualityViolationStatus;
}

export class RecordDataQualityViolationDto {
  @IsInt()
  @Min(0)
  rowCount = 0;

  @IsObject()
  @IsOptional()
  sample?: Record<string, unknown>;

  @IsString()
  @IsOptional()
  notes?: string;
}

export class ResolveDataQualityViolationDto {
  @IsEnum(DataQualityViolationStatus)
  status!: DataQualityViolationStatus;

  @IsString()
  @IsOptional()
  resolvedBy?: string;

  @IsString()
  @IsOptional()
  notes?: string;
}
