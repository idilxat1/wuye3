import { IsDateString, IsNumber, IsOptional, IsString, Min } from "class-validator";

export class CreateRecordDto {
  @IsString()
  merchantId!: string;

  @IsDateString()
  recordDate!: string;

  @IsNumber()
  @Min(0)
  meterReading!: number;

  @IsNumber()
  @Min(0)
  electricityUsed!: number;

  @IsNumber()
  @Min(0)
  amount!: number;

  @IsString()
  @IsOptional()
  evidenceFile?: string;
}
