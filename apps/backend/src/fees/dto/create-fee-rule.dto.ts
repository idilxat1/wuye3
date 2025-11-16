import { IsEnum, IsInt, IsNumber, IsOptional, IsString, MaxLength, Min } from "class-validator";

export enum BillingCycle {
  MONTHLY = "MONTHLY",
  QUARTERLY = "QUARTERLY",
  YEARLY = "YEARLY"
}

export class CreateFeeRuleDto {
  @IsString()
  communityId!: string;

  @IsString()
  @MaxLength(100)
  name!: string;

  @IsNumber()
  @Min(0)
  unitPrice!: number;

  @IsEnum(BillingCycle)
  cycle!: BillingCycle;

  @IsInt()
  @Min(0)
  graceDays = 0;

  @IsString()
  @IsOptional()
  description?: string;
}
