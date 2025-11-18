"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UpdateFeeRuleDto = void 0;
const mapped_types_1 = require("@nestjs/mapped-types");
const create_fee_rule_dto_1 = require("./create-fee-rule.dto");
class UpdateFeeRuleDto extends (0, mapped_types_1.PartialType)(create_fee_rule_dto_1.CreateFeeRuleDto) {
}
exports.UpdateFeeRuleDto = UpdateFeeRuleDto;
