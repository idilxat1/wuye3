import { PartialType } from "@nestjs/mapped-types";
import { ArchiveStrategy, MaintenancePlanStatus, MaintenanceRunStatus } from "@prisma/client";
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  Min
} from "class-validator";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";

export class QueryArchivePolicyDto extends PaginationQueryDto {
  @IsEnum(MaintenancePlanStatus)
  @IsOptional()
  status?: MaintenancePlanStatus;

  @IsEnum(ArchiveStrategy)
  @IsOptional()
  strategy?: ArchiveStrategy;

  @IsString()
  @IsOptional()
  keyword?: string;
}

export class CreateArchivePolicyDto {
  @IsString()
  @MaxLength(120)
  name!: string;

  @IsString()
  tableName!: string;

  @IsString()
  @IsOptional()
  partitionField?: string;

  @IsInt()
  @Min(7)
  retentionDays!: number;

  @IsEnum(ArchiveStrategy)
  strategy!: ArchiveStrategy;

  @IsObject()
  @IsOptional()
  scope?: Record<string, unknown>;

  @IsEnum(MaintenancePlanStatus)
  @IsOptional()
  status?: MaintenancePlanStatus;
}

export class UpdateArchivePolicyDto extends PartialType(CreateArchivePolicyDto) {}

export class RecordArchiveRunDto {
  @IsEnum(MaintenanceRunStatus)
  status!: MaintenanceRunStatus;

  @IsDateString()
  @IsOptional()
  startedAt?: string;

  @IsDateString()
  @IsOptional()
  completedAt?: string;

  @IsInt()
  @IsOptional()
  @Min(0)
  processedRows?: number;

  @IsInt()
  @IsOptional()
  @Min(0)
  transferredBytes?: number;

  @IsString()
  @IsOptional()
  notes?: string;

  @IsString()
  @IsOptional()
  errorMessage?: string;
}

export class QueryArchiveRunDto extends PaginationQueryDto {
  @IsString()
  @IsOptional()
  policyId?: string;

  @IsEnum(MaintenanceRunStatus)
  @IsOptional()
  status?: MaintenanceRunStatus;
}
