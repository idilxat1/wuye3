import { UserRole } from "@prisma/client";
import {
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateIf
} from "class-validator";

export class CreateUserDto {
  @IsString()
  @MaxLength(50)
  username!: string;

  @IsString()
  @MaxLength(50)
  name!: string;

  @IsEnum(UserRole)
  role!: UserRole;

  @ValidateIf((o) => o.role === UserRole.PROPERTY_ADMIN)
  @IsString()
  companyId?: string;

  @Matches(/^1[3-9]\d{9}$/, { message: "phone must be a valid 11-digit mobile number" })
  @IsOptional()
  phone?: string;

  @IsString()
  @IsOptional()
  password?: string;
}
