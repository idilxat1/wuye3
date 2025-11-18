"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UpdateSchemaChangeStatusDto = exports.UpdateSchemaChangeDto = exports.CreateSchemaChangeDto = exports.QuerySchemaChangeDto = void 0;
const mapped_types_1 = require("@nestjs/mapped-types");
const client_1 = require("@prisma/client");
const class_validator_1 = require("class-validator");
const pagination_query_dto_1 = require("../../common/dto/pagination-query.dto");
class QuerySchemaChangeDto extends pagination_query_dto_1.PaginationQueryDto {
}
exports.QuerySchemaChangeDto = QuerySchemaChangeDto;
__decorate([
    (0, class_validator_1.IsEnum)(client_1.SchemaChangeStatus),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], QuerySchemaChangeDto.prototype, "status", void 0);
__decorate([
    (0, class_validator_1.IsBoolean)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", Boolean)
], QuerySchemaChangeDto.prototype, "breaking", void 0);
class CreateSchemaChangeDto {
}
exports.CreateSchemaChangeDto = CreateSchemaChangeDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], CreateSchemaChangeDto.prototype, "version", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateSchemaChangeDto.prototype, "description", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], CreateSchemaChangeDto.prototype, "scriptPath", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], CreateSchemaChangeDto.prototype, "checksum", void 0);
__decorate([
    (0, class_validator_1.IsEnum)(client_1.SchemaChangeStatus),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], CreateSchemaChangeDto.prototype, "status", void 0);
__decorate([
    (0, class_validator_1.IsBoolean)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", Boolean)
], CreateSchemaChangeDto.prototype, "breaking", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], CreateSchemaChangeDto.prototype, "appliedBy", void 0);
__decorate([
    (0, class_validator_1.IsDateString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], CreateSchemaChangeDto.prototype, "appliedAt", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], CreateSchemaChangeDto.prototype, "reviewNotes", void 0);
class UpdateSchemaChangeDto extends (0, mapped_types_1.PartialType)(CreateSchemaChangeDto) {
}
exports.UpdateSchemaChangeDto = UpdateSchemaChangeDto;
class UpdateSchemaChangeStatusDto {
}
exports.UpdateSchemaChangeStatusDto = UpdateSchemaChangeStatusDto;
__decorate([
    (0, class_validator_1.IsEnum)(client_1.SchemaChangeStatus),
    __metadata("design:type", String)
], UpdateSchemaChangeStatusDto.prototype, "status", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], UpdateSchemaChangeStatusDto.prototype, "appliedBy", void 0);
__decorate([
    (0, class_validator_1.IsDateString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], UpdateSchemaChangeStatusDto.prototype, "appliedAt", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], UpdateSchemaChangeStatusDto.prototype, "reviewNotes", void 0);
