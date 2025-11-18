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
exports.UpdateIndexInsightDto = exports.CreateIndexInsightDto = exports.QueryIndexInsightDto = void 0;
const mapped_types_1 = require("@nestjs/mapped-types");
const client_1 = require("@prisma/client");
const class_validator_1 = require("class-validator");
const pagination_query_dto_1 = require("../../common/dto/pagination-query.dto");
class QueryIndexInsightDto extends pagination_query_dto_1.PaginationQueryDto {
}
exports.QueryIndexInsightDto = QueryIndexInsightDto;
__decorate([
    (0, class_validator_1.IsEnum)(client_1.IndexIssueType),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], QueryIndexInsightDto.prototype, "issueType", void 0);
__decorate([
    (0, class_validator_1.IsEnum)(client_1.IndexInsightStatus),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], QueryIndexInsightDto.prototype, "status", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], QueryIndexInsightDto.prototype, "tableName", void 0);
class CreateIndexInsightDto {
}
exports.CreateIndexInsightDto = CreateIndexInsightDto;
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateIndexInsightDto.prototype, "tableName", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], CreateIndexInsightDto.prototype, "indexName", void 0);
__decorate([
    (0, class_validator_1.IsEnum)(client_1.IndexIssueType),
    __metadata("design:type", String)
], CreateIndexInsightDto.prototype, "issueType", void 0);
__decorate([
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], CreateIndexInsightDto.prototype, "impactScore", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(500),
    __metadata("design:type", String)
], CreateIndexInsightDto.prototype, "recommendation", void 0);
__decorate([
    (0, class_validator_1.IsEnum)(client_1.IndexInsightStatus),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], CreateIndexInsightDto.prototype, "status", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], CreateIndexInsightDto.prototype, "notes", void 0);
class UpdateIndexInsightDto extends (0, mapped_types_1.PartialType)(CreateIndexInsightDto) {
}
exports.UpdateIndexInsightDto = UpdateIndexInsightDto;
