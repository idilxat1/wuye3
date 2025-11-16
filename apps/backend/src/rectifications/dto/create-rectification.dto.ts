import { IsArray, IsDateString, IsEnum, IsInt, IsNotEmpty, IsString, Min, ValidateNested } from "class-validator";
import { Type } from "class-transformer";
import { IssueType } from "@prisma/client";

class RectificationIssueDto {
  @IsString()
  @IsNotEmpty()
  content!: string;

  @IsEnum(IssueType)
  type!: IssueType;
}

export class CreateRectificationDto {
  @IsString()
  companyId!: string;

  @IsString()
  communityId!: string;

  @IsDateString()
  issueDate!: string;

  @IsInt()
  @Min(1)
  deadlineDays!: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RectificationIssueDto)
  issues!: RectificationIssueDto[];
}
