import { PartialType } from "@nestjs/mapped-types";
import { CreateFeeRuleDto } from "./create-fee-rule.dto";

export class UpdateFeeRuleDto extends PartialType(CreateFeeRuleDto) {}
