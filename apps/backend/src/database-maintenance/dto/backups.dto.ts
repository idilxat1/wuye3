import { PartialType } from "@nestjs/mapped-types";
import { BackupType, MaintenancePlanStatus, MaintenanceRunStatus } from "@prisma/client";
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
  Min
} from "class-validator";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";

export class QueryBackupPlanDto extends PaginationQueryDto {
  @IsEnum(BackupType)
  @IsOptional()
  type?: BackupType;

  @IsEnum(MaintenancePlanStatus)
  @IsOptional()
  status?: MaintenancePlanStatus;

  @IsString()
  @IsOptional()
  keyword?: string;
}

export class CreateBackupPlanDto {
  @IsString()
  @MaxLength(120)
  name!: string;

  @IsEnum(BackupType)
  type!: BackupType;

  @IsString()
  @IsNotEmpty()
  scheduleCron!: string;

  @IsInt()
  @Min(1)
  retentionDays = 30;

  @IsString()
  @IsNotEmpty()
  storageEndpoint!: string;

  @IsString()
  @IsOptional()
  storageRegion?: string;

  @IsEnum(MaintenancePlanStatus)
  @IsOptional()
  status?: MaintenancePlanStatus;

  @IsDateString()
  @IsOptional()
  nextRunAt?: string;
}

export class UpdateBackupPlanDto extends PartialType(CreateBackupPlanDto) {}

export class RecordBackupRunDto {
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
  @IsPositive()
  durationMs?: number;

  @IsInt()
  @IsOptional()
  @IsPositive()
  sizeBytes?: number;

  @IsString()
  @IsOptional()
  artifactUri?: string;

  @IsString()
  @IsOptional()
  checksum?: string;

  @IsString()
  @IsOptional()
  failureReason?: string;

  @IsDateString()
  @IsOptional()
  nextRunAt?: string;
}

export class QueryBackupRunDto extends PaginationQueryDto {
  @IsString()
  @IsOptional()
  planId?: string;

  @IsEnum(MaintenanceRunStatus)
  @IsOptional()
  status?: MaintenanceRunStatus;
}
