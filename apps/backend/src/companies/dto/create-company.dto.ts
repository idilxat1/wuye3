import { IsBoolean, IsEnum, IsInt, IsString, Matches, MaxLength, Min, ValidateIf } from "class-validator";

export enum PartyType {
  SINGLE = "SINGLE",
  JOINT = "JOINT"
}

export class CreateCompanyDto {
  @IsString()
  @MaxLength(100)
  name!: string;

  @IsString()
  @MaxLength(50)
  legalPerson!: string;

  @Matches(/^1[3-9]\d{9}$/, { message: "legalPhone must be a valid 11-digit mobile number" })
  legalPhone!: string;

  @IsString()
  @MaxLength(50)
  leader!: string;

  @Matches(/^1[3-9]\d{9}$/, { message: "leaderPhone must be a valid 11-digit mobile number" })
  leaderPhone!: string;

  @IsString()
  @MaxLength(32)
  unifiedCode!: string;

  @IsBoolean()
  hasParty!: boolean;

  @ValidateIf((o) => o.hasParty === true)
  @IsEnum(PartyType)
  partyType?: PartyType;

  @ValidateIf((o) => o.hasParty === true)
  @IsInt()
  @Min(0)
  partyMemberCount?: number;
}
