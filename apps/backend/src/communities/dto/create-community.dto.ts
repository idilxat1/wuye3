import { IsBoolean, IsInt, IsNumber, IsOptional, IsString, MaxLength, Min } from "class-validator";

export class CreateCommunityDto {
  @IsString()
  @MaxLength(100)
  name!: string;

  @IsString()
  @IsOptional()
  companyId?: string;

  @IsInt()
  @Min(0)
  totalHouses!: number;

  @IsInt()
  @Min(0)
  actualHouses!: number;

  @IsInt()
  @Min(0)
  @IsOptional()
  parkingSpots?: number;

  @IsInt()
  @Min(0)
  @IsOptional()
  elevators?: number;

  @IsInt()
  @Min(0)
  @IsOptional()
  buildingCount?: number;

  @IsInt()
  @Min(0)
  @IsOptional()
  ebikeCharging?: number;

  @IsInt()
  @Min(0)
  @IsOptional()
  carCharging?: number;

  @IsInt()
  @Min(0)
  @IsOptional()
  ebikeCount?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  landArea?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  buildingArea?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  residentialArea?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  commercialArea?: number;

  @IsBoolean()
  @IsOptional()
  hasSecondaryWaterSupply?: boolean;

  @IsBoolean()
  @IsOptional()
  isTransferElectricity?: boolean;

  @IsBoolean()
  @IsOptional()
  hasOwnersCommittee?: boolean;

  @IsInt()
  @Min(0)
  @IsOptional()
  ownersCommitteeMembers?: number;

  @IsBoolean()
  @IsOptional()
  ownersCommitteeHasParty?: boolean;

  @IsInt()
  @Min(0)
  @IsOptional()
  ownersCommitteePartyMembers?: number;

  @IsString()
  @IsOptional()
  address?: string;

  @IsString()
  @IsOptional()
  latitude?: string;

  @IsString()
  @IsOptional()
  longitude?: string;
}
