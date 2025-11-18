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
exports.QueryArchiveRunDto = exports.RecordArchiveRunDto = exports.UpdateArchivePolicyDto = exports.CreateArchivePolicyDto = exports.QueryArchivePolicyDto = void 0;
const mapped_types_1 = require("@nestjs/mapped-types");
const client_1 = require("@prisma/client");
const class_validator_1 = require("class-validator");
const pagination_query_dto_1 = require("../../common/dto/pagination-query.dto");
class QueryArchivePolicyDto extends pagination_query_dto_1.PaginationQueryDto {
}
exports.QueryArchivePolicyDto = QueryArchivePolicyDto;
__decorate([
    (0, class_validator_1.IsEnum)(client_1.MaintenancePlanStatus),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], QueryArchivePolicyDto.prototype, "status", void 0);
__decorate([
    (0, class_validator_1.IsEnum)(client_1.ArchiveStrategy),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], QueryArchivePolicyDto.prototype, "strategy", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], QueryArchivePolicyDto.prototype, "keyword", void 0);
class CreateArchivePolicyDto {
}
exports.CreateArchivePolicyDto = CreateArchivePolicyDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], CreateArchivePolicyDto.prototype, "name", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateArchivePolicyDto.prototype, "tableName", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], CreateArchivePolicyDto.prototype, "partitionField", void 0);
__decorate([
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(7),
    __metadata("design:type", Number)
], CreateArchivePolicyDto.prototype, "retentionDays", void 0);
__decorate([
    (0, class_validator_1.IsEnum)(client_1.ArchiveStrategy),
    __metadata("design:type", String)
], CreateArchivePolicyDto.prototype, "strategy", void 0);
__decorate([
    (0, class_validator_1.IsObject)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", Object)
], CreateArchivePolicyDto.prototype, "scope", void 0);
__decorate([
    (0, class_validator_1.IsEnum)(client_1.MaintenancePlanStatus),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], CreateArchivePolicyDto.prototype, "status", void 0);
class UpdateArchivePolicyDto extends (0, mapped_types_1.PartialType)(CreateArchivePolicyDto) {
}
exports.UpdateArchivePolicyDto = UpdateArchivePolicyDto;
class RecordArchiveRunDto {
}
exports.RecordArchiveRunDto = RecordArchiveRunDto;
__decorate([
    (0, class_validator_1.IsEnum)(client_1.MaintenanceRunStatus),
    __metadata("design:type", String)
], RecordArchiveRunDto.prototype, "status", void 0);
__decorate([
    (0, class_validator_1.IsDateString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], RecordArchiveRunDto.prototype, "startedAt", void 0);
__decorate([
    (0, class_validator_1.IsDateString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], RecordArchiveRunDto.prototype, "completedAt", void 0);
__decorate([
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], RecordArchiveRunDto.prototype, "processedRows", void 0);
__decorate([
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], RecordArchiveRunDto.prototype, "transferredBytes", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], RecordArchiveRunDto.prototype, "notes", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], RecordArchiveRunDto.prototype, "errorMessage", void 0);
class QueryArchiveRunDto extends pagination_query_dto_1.PaginationQueryDto {
}
exports.QueryArchiveRunDto = QueryArchiveRunDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], QueryArchiveRunDto.prototype, "policyId", void 0);
__decorate([
    (0, class_validator_1.IsEnum)(client_1.MaintenanceRunStatus),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], QueryArchiveRunDto.prototype, "status", void 0);
