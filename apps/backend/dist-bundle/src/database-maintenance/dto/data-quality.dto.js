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
exports.ResolveDataQualityViolationDto = exports.RecordDataQualityViolationDto = exports.QueryDataQualityViolationDto = exports.UpdateDataQualityRuleDto = exports.CreateDataQualityRuleDto = exports.QueryDataQualityRuleDto = void 0;
const mapped_types_1 = require("@nestjs/mapped-types");
const client_1 = require("@prisma/client");
const class_validator_1 = require("class-validator");
const pagination_query_dto_1 = require("../../common/dto/pagination-query.dto");
class QueryDataQualityRuleDto extends pagination_query_dto_1.PaginationQueryDto {
}
exports.QueryDataQualityRuleDto = QueryDataQualityRuleDto;
__decorate([
    (0, class_validator_1.IsEnum)(client_1.DataQualityRuleState),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], QueryDataQualityRuleDto.prototype, "state", void 0);
__decorate([
    (0, class_validator_1.IsEnum)(client_1.DataQualitySeverity),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], QueryDataQualityRuleDto.prototype, "severity", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], QueryDataQualityRuleDto.prototype, "keyword", void 0);
class CreateDataQualityRuleDto {
    constructor() {
        this.severity = client_1.DataQualitySeverity.MEDIUM;
    }
}
exports.CreateDataQualityRuleDto = CreateDataQualityRuleDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(150),
    __metadata("design:type", String)
], CreateDataQualityRuleDto.prototype, "name", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateDataQualityRuleDto.prototype, "category", void 0);
__decorate([
    (0, class_validator_1.IsEnum)(client_1.DataQualitySeverity),
    __metadata("design:type", String)
], CreateDataQualityRuleDto.prototype, "severity", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], CreateDataQualityRuleDto.prototype, "description", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateDataQualityRuleDto.prototype, "sqlSnippet", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], CreateDataQualityRuleDto.prototype, "owner", void 0);
__decorate([
    (0, class_validator_1.IsEnum)(client_1.DataQualityRuleState),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], CreateDataQualityRuleDto.prototype, "state", void 0);
__decorate([
    (0, class_validator_1.IsEnum)(client_1.MaintenanceRunStatus),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], CreateDataQualityRuleDto.prototype, "lastStatus", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.IsString)({ each: true }),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", Array)
], CreateDataQualityRuleDto.prototype, "tags", void 0);
class UpdateDataQualityRuleDto extends (0, mapped_types_1.PartialType)(CreateDataQualityRuleDto) {
}
exports.UpdateDataQualityRuleDto = UpdateDataQualityRuleDto;
class QueryDataQualityViolationDto extends pagination_query_dto_1.PaginationQueryDto {
}
exports.QueryDataQualityViolationDto = QueryDataQualityViolationDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], QueryDataQualityViolationDto.prototype, "ruleId", void 0);
__decorate([
    (0, class_validator_1.IsEnum)(client_1.DataQualityViolationStatus),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], QueryDataQualityViolationDto.prototype, "status", void 0);
class RecordDataQualityViolationDto {
    constructor() {
        this.rowCount = 0;
    }
}
exports.RecordDataQualityViolationDto = RecordDataQualityViolationDto;
__decorate([
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Object)
], RecordDataQualityViolationDto.prototype, "rowCount", void 0);
__decorate([
    (0, class_validator_1.IsObject)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", Object)
], RecordDataQualityViolationDto.prototype, "sample", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], RecordDataQualityViolationDto.prototype, "notes", void 0);
class ResolveDataQualityViolationDto {
}
exports.ResolveDataQualityViolationDto = ResolveDataQualityViolationDto;
__decorate([
    (0, class_validator_1.IsEnum)(client_1.DataQualityViolationStatus),
    __metadata("design:type", String)
], ResolveDataQualityViolationDto.prototype, "status", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], ResolveDataQualityViolationDto.prototype, "resolvedBy", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], ResolveDataQualityViolationDto.prototype, "notes", void 0);
