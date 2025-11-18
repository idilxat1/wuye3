"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UpdateCommunityDto = void 0;
const mapped_types_1 = require("@nestjs/mapped-types");
const create_community_dto_1 = require("./create-community.dto");
class UpdateCommunityDto extends (0, mapped_types_1.PartialType)(create_community_dto_1.CreateCommunityDto) {
}
exports.UpdateCommunityDto = UpdateCommunityDto;
