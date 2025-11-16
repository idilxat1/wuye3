import { UserRole } from "@prisma/client";
import { IsDateString, IsEnum, IsObject, IsOptional, IsString } from "class-validator";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";

export class QueryAuditEventDto extends PaginationQueryDto {
  @IsString()
  @IsOptional()
  resource?: string;

  @IsString()
  @IsOptional()
  action?: string;

  @IsString()
  @IsOptional()
  actorId?: string;

  @IsDateString()
  @IsOptional()
  start?: string;

  @IsDateString()
  @IsOptional()
  end?: string;
}

export class RecordAuditEventDto {
  @IsString()
  resource!: string;

  @IsString()
  @IsOptional()
  resourceId?: string;

  @IsString()
  action!: string;

  @IsString()
  @IsOptional()
  actorId?: string;

  @IsString()
  @IsOptional()
  actorName?: string;

  @IsEnum(UserRole)
  @IsOptional()
  actorRole?: UserRole;

  @IsObject()
  @IsOptional()
  beforeData?: Record<string, unknown>;

  @IsObject()
  @IsOptional()
  afterData?: Record<string, unknown>;

  @IsString()
  @IsOptional()
  ipAddress?: string;

  @IsString()
  @IsOptional()
  userAgent?: string;
}
