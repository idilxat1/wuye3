import { PartialType } from "@nestjs/mapped-types";
import { SchemaChangeStatus } from "@prisma/client";
import { IsBoolean, IsDateString, IsEnum, IsOptional, IsString, MaxLength } from "class-validator";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";

export class QuerySchemaChangeDto extends PaginationQueryDto {
  @IsEnum(SchemaChangeStatus)
  @IsOptional()
  status?: SchemaChangeStatus;

  @IsBoolean()
  @IsOptional()
  breaking?: boolean;
}

export class CreateSchemaChangeDto {
  @IsString()
  @MaxLength(120)
  version!: string;

  @IsString()
  description!: string;

  @IsString()
  @IsOptional()
  scriptPath?: string;

  @IsString()
  @IsOptional()
  checksum?: string;

  @IsEnum(SchemaChangeStatus)
  @IsOptional()
  status?: SchemaChangeStatus;

  @IsBoolean()
  @IsOptional()
  breaking?: boolean;

  @IsString()
  @IsOptional()
  appliedBy?: string;

  @IsDateString()
  @IsOptional()
  appliedAt?: string;

  @IsString()
  @IsOptional()
  reviewNotes?: string;
}

export class UpdateSchemaChangeDto extends PartialType(CreateSchemaChangeDto) {}

export class UpdateSchemaChangeStatusDto {
  @IsEnum(SchemaChangeStatus)
  status!: SchemaChangeStatus;

  @IsString()
  @IsOptional()
  appliedBy?: string;

  @IsDateString()
  @IsOptional()
  appliedAt?: string;

  @IsString()
  @IsOptional()
  reviewNotes?: string;
}
