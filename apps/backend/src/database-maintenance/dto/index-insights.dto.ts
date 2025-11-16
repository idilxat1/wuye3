import { PartialType } from "@nestjs/mapped-types";
import { IndexInsightStatus, IndexIssueType } from "@prisma/client";
import { IsEnum, IsNumber, IsOptional, IsString, MaxLength, Min } from "class-validator";
import { PaginationQueryDto } from "../../common/dto/pagination-query.dto";

export class QueryIndexInsightDto extends PaginationQueryDto {
  @IsEnum(IndexIssueType)
  @IsOptional()
  issueType?: IndexIssueType;

  @IsEnum(IndexInsightStatus)
  @IsOptional()
  status?: IndexInsightStatus;

  @IsString()
  @IsOptional()
  tableName?: string;
}

export class CreateIndexInsightDto {
  @IsString()
  tableName!: string;

  @IsString()
  @IsOptional()
  indexName?: string;

  @IsEnum(IndexIssueType)
  issueType!: IndexIssueType;

  @IsNumber()
  @Min(0)
  impactScore!: number;

  @IsString()
  @MaxLength(500)
  recommendation!: string;

  @IsEnum(IndexInsightStatus)
  @IsOptional()
  status?: IndexInsightStatus;

  @IsString()
  @IsOptional()
  notes?: string;
}

export class UpdateIndexInsightDto extends PartialType(CreateIndexInsightDto) {}
