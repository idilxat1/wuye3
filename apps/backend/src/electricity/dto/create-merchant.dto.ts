import { IsNumber, IsOptional, IsString, Matches, MaxLength, Min } from "class-validator";

export class CreateMerchantDto {
  @IsString()
  communityId!: string;

  @IsString()
  @MaxLength(100)
  name!: string;

  @IsNumber()
  @Min(0)
  price!: number;

  @IsString()
  @MaxLength(50)
  @IsOptional()
  contact?: string;

  @Matches(/^1[3-9]\d{9}$/, { message: "phone must be a valid 11-digit mobile number" })
  @IsOptional()
  phone?: string;

  @IsString()
  @IsOptional()
  billingCycle?: string;
}
