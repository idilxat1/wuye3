import { IsEnum } from "class-validator";
import { PropertyBillStatus } from "@prisma/client";

export class UpdateBillStatusDto {
  @IsEnum(PropertyBillStatus)
  status!: PropertyBillStatus;
}
