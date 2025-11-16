import { IsDateString, IsEnum, IsNumber, IsOptional, IsString, Min } from "class-validator";
import { BillingCycle } from "./create-fee-rule.dto";

export class CreateBillDto {
  @IsString()
  ruleId!: string;

  @IsString()
  houseNumber!: string;

  @IsOptional()
  @IsString()
  buildingNo?: string;

  @IsOptional()
  @IsString()
  unitNo?: string;

  @IsOptional()
  @IsString()
  roomNo?: string;

  @IsNumber()
  @Min(0)
  area!: number;

  @IsEnum(BillingCycle)
  cycle!: BillingCycle;

  @IsDateString()
  startDate!: string;

  @IsDateString()
  endDate!: string;

  @IsNumber()
  @Min(0)
  amount!: number;

  @IsOptional()
  @IsString()
  remark?: string;
}
